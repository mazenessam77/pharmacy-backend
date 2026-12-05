import { Request, Response } from 'express';
import { Message } from '../models/Message';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { getPagination } from '../utils/helpers';
import { toObjectId } from '../utils/objectId';
import { ERROR_CODES, DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from '../utils/constants';
import { getChatAccess } from '../services/chatAccess.service';
import { createChatMessage } from '../services/chat.service';

/**
 * Every handler authorizes against the order before touching messages. A
 * caller who is not the order's patient or its accepted pharmacy gets the same
 * 404 as for an order that does not exist, so ids cannot be probed.
 */
const CHAT_NOT_FOUND = () => new AppError('Chat not found.', 404, ERROR_CODES.ORDER_NOT_FOUND);

// GET /api/messages/:orderId/:recipientId — recipientId is accepted for
// backward compatibility but ignored; the participants come from the order.
export const getChatHistory = asyncHandler(async (req: Request, res: Response) => {
  const access = await getChatAccess(req.user, req.params.orderId);
  if (!access) throw CHAT_NOT_FOUND();

  const page = Math.max(parseInt(req.query.page as string) || DEFAULT_PAGE, 1);
  const limit = Math.min(parseInt(req.query.limit as string) || DEFAULT_LIMIT, MAX_LIMIT);
  const skip = (page - 1) * limit;

  // Only messages this user sent or received on this order.
  const filter = {
    orderId: access.orderId,
    $or: [{ senderId: req.user!._id }, { receiverId: req.user!._id }],
  };

  const [messages, total] = await Promise.all([
    Message.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Message.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: messages.reverse(),
    pagination: getPagination(page, limit, total),
  });
});

// POST /api/messages — receiverId in the body is ignored; the receiver is the
// other participant of the order.
export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const access = await getChatAccess(req.user, req.body.orderId);
  if (!access) throw CHAT_NOT_FOUND();

  const { content, messageType, imageUrl, alternativeData } = req.body;
  const message = await createChatMessage(req.user!, access, { content, messageType, imageUrl, alternativeData });

  res.status(201).json({
    success: true,
    data: message,
  });
});

export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  const message = await Message.findOneAndUpdate(
    { _id: toObjectId(req.params.id), receiverId: req.user!._id },
    { isRead: true },
    { new: true }
  );

  if (!message) {
    throw new AppError('Message not found.', 404, 'MESSAGE_NOT_FOUND');
  }

  res.json({
    success: true,
    data: message,
  });
});

export const markAllAsRead = asyncHandler(async (req: Request, res: Response) => {
  const access = await getChatAccess(req.user, req.params.orderId);
  if (!access) throw CHAT_NOT_FOUND();

  await Message.updateMany(
    { orderId: access.orderId, receiverId: req.user!._id, isRead: false },
    { isRead: true }
  );

  res.json({
    success: true,
    data: { message: 'All messages marked as read.' },
  });
});
