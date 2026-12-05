import { Message, MessageDocument } from '../models/Message';
import { createNotification } from './notification.service';
import { ChatAccess, orderRoom } from './chatAccess.service';
import { getIO } from '../socket';
import { AppError } from '../utils/AppError';
import { ERROR_CODES } from '../utils/constants';

export interface ChatMessageInput {
  content?: string;
  messageType?: 'text' | 'image' | 'alternative';
  imageUrl?: string;
  alternativeData?: {
    originalMedicine: string;
    suggestedMedicine: string;
    suggestedPrice: number;
  };
}

/**
 * Creates a chat message for an already-authorized participant (see
 * getChatAccess). Sender, role and receiver all come from the server-side
 * access record; nothing identity-related is taken from the client.
 */
export async function createChatMessage(
  sender: { _id: unknown; name?: string },
  access: ChatAccess,
  input: ChatMessageInput
): Promise<MessageDocument> {
  if (!access.counterpartUserId) {
    throw new AppError('Chat opens once an offer is accepted.', 400, ERROR_CODES.ORDER_INVALID_STATUS);
  }

  const messageType = input.messageType ?? 'text';
  if (messageType === 'alternative' && access.role !== 'pharmacy') {
    throw new AppError('Only the pharmacy can suggest an alternative.', 403, ERROR_CODES.FORBIDDEN);
  }

  const message = await Message.create({
    orderId: access.orderId,
    senderId: sender._id,
    receiverId: access.counterpartUserId,
    senderRole: access.role,
    content: input.content,
    messageType,
    imageUrl: messageType === 'image' ? input.imageUrl : undefined,
    alternativeData:
      messageType === 'alternative' && input.alternativeData
        ? {
            originalMedicine: input.alternativeData.originalMedicine,
            suggestedMedicine: input.alternativeData.suggestedMedicine,
            suggestedPrice: input.alternativeData.suggestedPrice,
            status: 'pending',
          }
        : undefined,
  });

  getIO()?.to(orderRoom(access.orderId)).emit('chat:new-message', { message });

  await createNotification({
    userId: access.counterpartUserId.toString(),
    type: 'new_message',
    title: messageType === 'alternative' ? 'Alternative Suggestion' : 'New Message',
    body:
      messageType === 'alternative' && input.alternativeData
        ? `${sender.name ?? 'The pharmacy'} suggested ${input.alternativeData.suggestedMedicine} as alternative for ${input.alternativeData.originalMedicine}`
        : input.content?.substring(0, 100) || 'New message',
    data: { orderId: access.orderId.toString(), messageId: message._id.toString() },
  });

  return message;
}
