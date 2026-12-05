import { Server, Socket } from 'socket.io';
import { Types } from 'mongoose';
import { z } from 'zod';
import { Message } from '../models/Message';
import { getChatAccess, orderRoom } from '../services/chatAccess.service';
import { createChatMessage } from '../services/chat.service';
import { sendMessageSchema } from '../validations/message.validation';
import { isValidObjectId } from '../utils/objectId';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

/**
 * Chat over Socket.IO. Every event re-authorizes against the order with the
 * authenticated socket.user; client-supplied receiverId / userId values are
 * ignored. Failures emit a generic error so nothing about other orders leaks.
 */

const alternativeSchema = z.object({
  orderId: z.string(),
  originalMedicine: z.string().min(1).max(200),
  suggestedMedicine: z.string().min(1).max(200),
  suggestedPrice: z.number().min(0),
});

const respondSchema = z.object({
  messageId: z.string(),
  status: z.enum(['accepted', 'rejected']),
});

const fail = (socket: Socket, error: unknown, fallback: string): void => {
  // AppErrors carry messages written for the client; anything else stays generic.
  const message = error instanceof AppError && error.statusCode < 500 ? error.message : fallback;
  socket.emit('error', { message });
};

export const registerChatHandlers = (io: Server, socket: Socket): void => {
  // Send message
  socket.on('chat:send-message', async (data: unknown) => {
    try {
      const parsed = sendMessageSchema.safeParse(data);
      if (!parsed.success) return fail(socket, null, 'Invalid message');

      const access = await getChatAccess(socket.user, parsed.data.orderId);
      if (!access) return fail(socket, null, 'Chat not found');

      const { content, messageType, imageUrl, alternativeData } = parsed.data;
      await createChatMessage(socket.user!, access, { content, messageType, imageUrl, alternativeData });
    } catch (error) {
      logger.error('Socket chat:send-message error:', error);
      fail(socket, error, 'Failed to send message');
    }
  });

  // Typing indicators: only relayed by sockets that were authorized into the
  // order room (see order:join), and only with the sender's real user id.
  const relayTyping = (isTyping: boolean) => (data: { orderId?: unknown }) => {
    if (!isValidObjectId(data?.orderId)) return;
    const room = orderRoom(data.orderId);
    if (!socket.rooms.has(room)) return;
    socket.to(room).emit('chat:typing', {
      orderId: data.orderId,
      userId: socket.user!._id,
      isTyping,
    });
  };
  socket.on('chat:start-typing', relayTyping(true));
  socket.on('chat:stop-typing', relayTyping(false));

  // Send alternative suggestion (accepted pharmacy only)
  socket.on('chat:send-alternative', async (data: unknown) => {
    try {
      const parsed = alternativeSchema.safeParse(data);
      if (!parsed.success) return fail(socket, null, 'Invalid suggestion');

      const access = await getChatAccess(socket.user, parsed.data.orderId);
      if (!access) return fail(socket, null, 'Chat not found');

      const { originalMedicine, suggestedMedicine, suggestedPrice } = parsed.data;
      await createChatMessage(socket.user!, access, {
        messageType: 'alternative',
        alternativeData: { originalMedicine, suggestedMedicine, suggestedPrice },
      });
    } catch (error) {
      logger.error('Socket chat:send-alternative error:', error);
      fail(socket, error, 'Failed to send suggestion');
    }
  });

  // Respond to alternative (the order's patient only, once)
  socket.on('chat:respond-alternative', async (data: unknown) => {
    try {
      const parsed = respondSchema.safeParse(data);
      if (!parsed.success || !isValidObjectId(parsed.data.messageId)) return fail(socket, null, 'Suggestion not found');

      const message = await Message.findById(new Types.ObjectId(parsed.data.messageId));
      if (!message || message.messageType !== 'alternative' || !message.alternativeData) {
        return fail(socket, null, 'Suggestion not found');
      }

      const access = await getChatAccess(socket.user, message.orderId.toString());
      if (!access || access.role !== 'patient' || !message.receiverId.equals(socket.user!._id)) {
        return fail(socket, null, 'Suggestion not found');
      }
      if (message.alternativeData.status !== 'pending') {
        return fail(socket, null, 'This suggestion was already answered');
      }

      message.alternativeData.status = parsed.data.status;
      await message.save();

      io.to(orderRoom(access.orderId)).emit('chat:alternative-response', {
        messageId: message._id.toString(),
        status: parsed.data.status,
      });
    } catch (error) {
      logger.error('Socket chat:respond-alternative error:', error);
      fail(socket, error, 'Failed to answer suggestion');
    }
  });
};
