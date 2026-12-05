import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { Order } from '../models/Order';
import { Pharmacy } from '../models/Pharmacy';
import { DeliveryDispute } from '../models/DeliveryDispute';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { toObjectId } from '../utils/objectId';
import { getPagination } from '../utils/helpers';
import { ERROR_CODES, DISPUTE_WINDOW_MS, DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../utils/constants';
import { reissueOtp, verifyOtp } from '../services/deliveryOtp.service';
import { createNotification } from '../services/notification.service';
import { getIO } from '../socket';

const notFound = () => new AppError('Order not found.', 404, ERROR_CODES.ORDER_NOT_FOUND);

/** POST /api/orders/:id/delivery-code — the order's patient gets a fresh code. */
export const requestDeliveryCode = asyncHandler(async (req: Request, res: Response) => {
  const issued = await reissueOtp(toObjectId(req.params.id), req.user!._id as Types.ObjectId);
  // No caching anywhere between the server and the patient's screen.
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { code: issued.code, expiresAt: issued.expiresAt } });
});

/**
 * POST /api/orders/:id/confirm-delivery — the accepted pharmacy submits the
 * patient's code. This is the only way an order becomes `delivered`.
 */
export const confirmDelivery = asyncHandler(async (req: Request, res: Response) => {
  const orderId = toObjectId(req.params.id);
  const pharmacy = await Pharmacy.findOne({ userId: req.user!._id }).select('_id');
  if (!pharmacy) throw notFound();

  // Same 404 for "no such order" and "not your order".
  const owned = await Order.exists({ _id: orderId, acceptedPharmacy: pharmacy._id });
  if (!owned) throw notFound();

  const { order } = await verifyOtp({
    orderId,
    pharmacyId: pharmacy._id as Types.ObjectId,
    actorUserId: req.user!._id as Types.ObjectId,
    code: req.body.code,
  });

  getIO()?.to(`order:${order._id}`).emit('order:status-updated', {
    orderId: order._id,
    status: 'delivered',
    updatedBy: 'pharmacy',
  });
  await createNotification({
    userId: order.patientId,
    type: 'order_status',
    title: 'Order delivered',
    body: 'Your order was delivered. If something is missing, you can report a problem from the order.',
    data: { orderId: order._id.toString(), status: 'delivered' },
  });

  res.json({ success: true, data: order });
});

/** POST /api/orders/:id/disputes — the patient reports a delivery problem. */
export const createDispute = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findOne({ _id: toObjectId(req.params.id), patientId: req.user!._id })
    .select('status deliveredAt acceptedPharmacy patientId');
  if (!order) throw notFound();

  if (!['out_for_delivery', 'delivered'].includes(order.status) || !order.acceptedPharmacy) {
    throw new AppError('You can report a delivery problem once the order is out for delivery.', 400, ERROR_CODES.ORDER_INVALID_STATUS);
  }
  if (order.status === 'delivered' && order.deliveredAt && Date.now() - order.deliveredAt.getTime() > DISPUTE_WINDOW_MS) {
    throw new AppError('Delivery problems can be reported up to 7 days after delivery.', 400, ERROR_CODES.ORDER_INVALID_STATUS);
  }

  // Claim the order's single "open dispute" slot atomically. Only one of two
  // simultaneous reports can match `openDisputeId: null`.
  const now = new Date();
  const disputeId = new Types.ObjectId();
  const claimed = await Order.updateOne(
    { _id: order._id, patientId: req.user!._id, openDisputeId: null },
    { $set: { openDisputeId: disputeId } }
  );
  if (claimed.modifiedCount !== 1) {
    throw new AppError('A report for this order is already open.', 409, ERROR_CODES.DISPUTE_EXISTS);
  }

  let dispute;
  try {
    dispute = await DeliveryDispute.create({
      _id: disputeId,
      orderId: order._id,
      patientId: req.user!._id,
      pharmacyId: order.acceptedPharmacy,
      reason: req.body.reason,
      description: req.body.description,
      orderStatusAtOpen: order.status,
      status: 'open',
      history: [{ status: 'open', at: now, actorId: req.user!._id, actorRole: 'patient', note: req.body.description }],
    });
  } catch (err: any) {
    // Release the slot so the patient can try again.
    await Order.updateOne({ _id: order._id, openDisputeId: disputeId }, { $unset: { openDisputeId: 1 } });
    if (err?.code === 11000) {
      throw new AppError('A report for this order is already open.', 409, ERROR_CODES.DISPUTE_EXISTS);
    }
    throw err;
  }

  const pharmacy = await Pharmacy.findById(order.acceptedPharmacy).select('userId');
  if (pharmacy?.userId) {
    await createNotification({
      userId: pharmacy.userId,
      type: 'order_status',
      title: 'Delivery problem reported',
      body: 'A patient reported a problem with the delivery of an order.',
      data: { orderId: order._id.toString(), disputeId: dispute._id.toString() },
    });
  }

  res.status(201).json({ success: true, data: dispute });
});

/** GET /api/orders/:id/disputes — the order's patient, its accepted pharmacy, or an admin. */
export const getOrderDisputes = asyncHandler(async (req: Request, res: Response) => {
  const orderId = toObjectId(req.params.id);
  const user = req.user!;

  let filter: Record<string, unknown> | null = null;
  if (user.role === 'admin') {
    filter = { _id: orderId };
  } else if (user.role === 'patient') {
    filter = { _id: orderId, patientId: user._id };
  } else if (user.role === 'pharmacy') {
    const pharmacy = await Pharmacy.findOne({ userId: user._id }).select('_id');
    if (pharmacy) filter = { _id: orderId, acceptedPharmacy: pharmacy._id };
  }
  if (!filter || !(await Order.exists(filter))) throw notFound();

  const disputes = await DeliveryDispute.find({ orderId }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: disputes });
});

/** GET /api/admin/disputes — admin queue, open first. */
export const listDisputes = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(parseInt(req.query.page as string) || DEFAULT_PAGE, 1);
  const limit = Math.min(parseInt(req.query.limit as string) || DEFAULT_LIMIT, MAX_LIMIT);
  const status = req.query.status;
  const filter = typeof status === 'string' && ['open', 'resolved', 'rejected'].includes(status) ? { status } : {};

  const [disputes, total] = await Promise.all([
    DeliveryDispute.find(filter)
      .sort({ status: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('patientId', 'name email phone')
      .populate('pharmacyId', 'pharmacyName')
      .lean(),
    DeliveryDispute.countDocuments(filter),
  ]);
  res.json({ success: true, data: disputes, pagination: getPagination(page, limit, total) });
});

/** PATCH /api/admin/disputes/:id — resolve or reject an open dispute (history kept). */
export const resolveDispute = asyncHandler(async (req: Request, res: Response) => {
  const now = new Date();
  // Conditional on `open`: a dispute is resolved once; a second admin request
  // finds nothing to update.
  const dispute = await DeliveryDispute.findOneAndUpdate(
    { _id: toObjectId(req.params.id), status: 'open' },
    {
      $set: { status: req.body.status, resolutionNote: req.body.note, resolvedAt: now, resolvedBy: req.user!._id },
      $push: { history: { status: req.body.status, at: now, actorId: req.user!._id, actorRole: 'admin', note: req.body.note } },
    },
    { new: true }
  );
  if (!dispute) {
    const exists = await DeliveryDispute.exists({ _id: toObjectId(req.params.id) });
    if (!exists) throw new AppError('Dispute not found.', 404, ERROR_CODES.DISPUTE_NOT_FOUND);
    throw new AppError('This dispute was already closed.', 409, ERROR_CODES.DISPUTE_EXISTS);
  }

  // Free the order's slot so a new problem can be reported later.
  await Order.updateOne({ _id: dispute.orderId, openDisputeId: dispute._id }, { $unset: { openDisputeId: 1 } });

  await createNotification({
    userId: dispute.patientId,
    type: 'order_status',
    title: 'Your delivery report was reviewed',
    body: req.body.note,
    data: { orderId: dispute.orderId.toString(), disputeId: dispute._id.toString(), status: dispute.status },
  });

  res.json({ success: true, data: dispute });
});
