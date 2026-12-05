import mongoose, { Schema, Document, Types } from 'mongoose';
import { DISPUTE_REASONS, DISPUTE_STATUSES } from '../utils/constants';

export type DisputeReason = (typeof DISPUTE_REASONS)[number];
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export interface DisputeEvent {
  status: DisputeStatus;
  at: Date;
  actorId: Types.ObjectId;
  actorRole: 'patient' | 'admin';
  note?: string;
}

export interface DeliveryDisputeDocument extends Document {
  orderId: Types.ObjectId;
  patientId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  reason: DisputeReason;
  description?: string;
  /** Order status when the dispute was opened (out_for_delivery or delivered). */
  orderStatusAtOpen: string;
  status: DisputeStatus;
  resolutionNote?: string;
  resolvedAt?: Date;
  resolvedBy?: Types.ObjectId;
  history: DisputeEvent[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A patient's report that an order was not (fully) delivered. Disputes are
 * append-only: they are resolved, never deleted, and every change is kept in
 * `history`.
 */
const deliveryDisputeSchema = new Schema<DeliveryDisputeDocument>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pharmacyId: { type: Schema.Types.ObjectId, ref: 'Pharmacy', required: true },
    reason: { type: String, enum: DISPUTE_REASONS, required: true },
    description: { type: String, maxlength: 1000, trim: true },
    orderStatusAtOpen: { type: String, required: true },
    status: { type: String, enum: DISPUTE_STATUSES, default: 'open' },
    resolutionNote: { type: String, maxlength: 1000, trim: true },
    resolvedAt: { type: Date },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    history: [
      {
        _id: false,
        status: { type: String, enum: DISPUTE_STATUSES, required: true },
        at: { type: Date, required: true },
        actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        actorRole: { type: String, enum: ['patient', 'admin'], required: true },
        note: { type: String, maxlength: 1000 },
      },
    ],
  },
  { timestamps: true }
);

// At most one OPEN dispute per order; the database enforces it, so two
// simultaneous reports cannot both succeed.
deliveryDisputeSchema.index(
  { orderId: 1 },
  { unique: true, partialFilterExpression: { status: 'open' }, name: 'one_open_dispute_per_order' }
);
deliveryDisputeSchema.index({ status: 1, createdAt: -1 });
deliveryDisputeSchema.index({ patientId: 1, createdAt: -1 });

export const DeliveryDispute = mongoose.model<DeliveryDisputeDocument>('DeliveryDispute', deliveryDisputeSchema);
