import { z } from 'zod';
import { DELIVERY_OTP, DISPUTE_REASONS } from '../utils/constants';

export const confirmDeliverySchema = z.object({
  code: z.string().trim().regex(new RegExp(`^\\d{${DELIVERY_OTP.DIGITS}}$`), `Code must be ${DELIVERY_OTP.DIGITS} digits`),
});

export const createDisputeSchema = z.object({
  reason: z.enum(DISPUTE_REASONS),
  description: z.string().trim().max(1000).optional(),
});

export const resolveDisputeSchema = z.object({
  status: z.enum(['resolved', 'rejected']),
  note: z.string().trim().min(1).max(1000),
});
