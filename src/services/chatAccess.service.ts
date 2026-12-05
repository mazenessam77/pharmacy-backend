import { Types } from 'mongoose';
import { Order } from '../models/Order';
import { Pharmacy } from '../models/Pharmacy';
import { isValidObjectId } from '../utils/objectId';

/**
 * Object-level authorization for order chats — the single source of truth used
 * by the REST message API and every chat-related socket event.
 *
 * A chat belongs to one order and has exactly two participants:
 *   - the patient who owns the order, and
 *   - the owner (user) of the pharmacy whose offer the patient accepted.
 *
 * Identity always comes from the authenticated user (req.user / socket.user),
 * never from client-supplied user, role or pharmacy ids. The counterpart a
 * message goes to is derived here, so a forged `receiverId` is never used.
 */

interface ChatUser {
  _id: Types.ObjectId | string;
  role: string;
}

export interface ChatAccess {
  orderId: Types.ObjectId;
  patientUserId: Types.ObjectId;
  /** User id of the accepted pharmacy's owner; null until an offer is accepted. */
  pharmacyUserId: Types.ObjectId | null;
  /** The other participant for this user; null while there is no accepted pharmacy. */
  counterpartUserId: Types.ObjectId | null;
  role: 'patient' | 'pharmacy';
}

/**
 * Returns the caller's access to an order's chat, or null when the order does
 * not exist, the id is malformed, or the caller is not a participant. Callers
 * must treat null as "not found" so the response does not reveal whether an
 * order exists.
 */
export async function getChatAccess(user: ChatUser | undefined, orderId: unknown): Promise<ChatAccess | null> {
  if (!user || !isValidObjectId(orderId)) return null;
  if (user.role !== 'patient' && user.role !== 'pharmacy') return null;

  const order = await Order.findById(new Types.ObjectId(orderId))
    .select('patientId acceptedPharmacy')
    .lean();
  if (!order) return null;

  const userId = new Types.ObjectId(String(user._id));
  const patientUserId = order.patientId as Types.ObjectId;

  let pharmacyUserId: Types.ObjectId | null = null;
  if (order.acceptedPharmacy) {
    const pharmacy = await Pharmacy.findById(order.acceptedPharmacy).select('userId').lean();
    pharmacyUserId = (pharmacy?.userId as Types.ObjectId | undefined) ?? null;
  }

  if (user.role === 'patient' && patientUserId.equals(userId)) {
    return { orderId: order._id as Types.ObjectId, patientUserId, pharmacyUserId, counterpartUserId: pharmacyUserId, role: 'patient' };
  }
  if (user.role === 'pharmacy' && pharmacyUserId && pharmacyUserId.equals(userId)) {
    return { orderId: order._id as Types.ObjectId, patientUserId, pharmacyUserId, counterpartUserId: patientUserId, role: 'pharmacy' };
  }
  return null;
}

export const orderRoom = (orderId: Types.ObjectId | string): string => `order:${orderId}`;
