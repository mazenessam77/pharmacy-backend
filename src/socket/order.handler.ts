import { Server, Socket } from 'socket.io';
import { getChatAccess, orderRoom } from '../services/chatAccess.service';
import { logger } from '../utils/logger';

export const registerOrderHandlers = (_io: Server, socket: Socket): void => {
  // Join an order's room (chat messages, typing, status updates). The room name
  // is built server-side and joining is authorized: only the order's patient or
  // the accepted pharmacy may subscribe.
  socket.on('order:join', async (data: { orderId?: unknown }) => {
    try {
      const access = await getChatAccess(socket.user, data?.orderId);
      if (!access) {
        socket.emit('order:error', { message: 'Order not found' });
        return;
      }
      socket.join(orderRoom(access.orderId));
      logger.debug(`User ${socket.user!._id} joined order room: ${access.orderId}`);
    } catch (error) {
      logger.warn('order:join failed:', error);
      socket.emit('order:error', { message: 'Order not found' });
    }
  });

  // Leaving needs no authorization: it can only remove the socket's own access.
  socket.on('order:leave', (data: { orderId?: unknown }) => {
    if (typeof data?.orderId !== 'string') return;
    socket.leave(orderRoom(data.orderId));
    logger.debug(`User ${socket.user!._id} left order room: ${data.orderId}`);
  });
};
