import mongoose, { Schema, Document, Types } from 'mongoose';

/**
 * Proof-of-delivery state for one order. Kept out of the Order document on
 * purpose: orders are serialized to clients in many places, and the OTP hash
 * must never leave the server. Only the HMAC of the code is stored.
 */
export type ConfirmationState = 'active' | 'locked' | 'used' | 'void';

export interface DeliveryConfirmationEvent {
  type: 'issued' | 'reissued' | 'verify_failed' | 'locked' | 'verified' | 'voided';
  at: Date;
  actorId?: Types.ObjectId;
}

export interface DeliveryConfirmationDocument extends Document {
  orderId: Types.ObjectId;
  patientId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  otpHash?: string;
  otpExpiresAt: Date;
  failedAttempts: number;
  issueCount: number;
  lastIssuedAt: Date;
  state: ConfirmationState;
  verifiedAt?: Date;
  verifiedBy?: Types.ObjectId;
  history: DeliveryConfirmationEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const deliveryConfirmationSchema = new Schema<DeliveryConfirmationDocument>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pharmacyId: { type: Schema.Types.ObjectId, ref: 'Pharmacy', required: true },
    // HMAC-SHA256 hex of the current code. Never selected by default; cleared
    // once the code is used so it can never be matched again.
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, required: true },
    failedAttempts: { type: Number, default: 0, min: 0 },
    issueCount: { type: Number, default: 1, min: 1 },
    lastIssuedAt: { type: Date, required: true },
    state: { type: String, enum: ['active', 'locked', 'used', 'void'], default: 'active' },
    verifiedAt: { type: Date },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    history: [
      {
        _id: false,
        type: { type: String, enum: ['issued', 'reissued', 'verify_failed', 'locked', 'verified', 'voided'], required: true },
        at: { type: Date, required: true },
        actorId: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  { timestamps: true }
);

export const DeliveryConfirmation = mongoose.model<DeliveryConfirmationDocument>(
  'DeliveryConfirmation',
  deliveryConfirmationSchema
);
