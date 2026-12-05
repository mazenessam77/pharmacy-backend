import mongoose, { Schema, Document } from 'mongoose';
import { IPrescription } from '../types';

export interface PrescriptionDocument extends Omit<IPrescription, '_id'>, Document {}

const prescriptionSchema = new Schema<PrescriptionDocument>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    imageUrl: { type: String, required: true },
    extractedText: { type: String },
    extractedMeds: [
      {
        name: { type: String },
        confidence: { type: Number, min: 0, max: 1 },
      },
    ],
    isVerified: { type: Boolean, default: false },
    doctorName: { type: String },
    // S3 upload fields (absent on legacy Cloudinary uploads). New uploads go
    // straight to REVIEW_REQUIRED for manual pharmacy review. UPLOADED /
    // QUEUED / PROCESSING / PROCESSED / FAILED and the timestamp fields below
    // are kept only so records from the retired SQS/Lambda pipeline (removed
    // in #65) still load.
    s3Key: { type: String },
    status: {
      type: String,
      enum: ['UPLOADED', 'QUEUED', 'PROCESSING', 'PROCESSED', 'FAILED', 'REVIEW_REQUIRED'],
    },
    queuedAt: { type: Date },
    processingStartedAt: { type: Date },
    processedAt: { type: Date },
    failedAt: { type: Date },
    errorDetails: { type: String, maxlength: 1000 },
    processingNotes: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

prescriptionSchema.index({ patientId: 1, createdAt: -1 });
// Built for the retired Lambda, which looked prescriptions up by s3Key. No
// current query uses it; left in place because dropping an index is a DB
// change. Sparse because legacy (Cloudinary) prescriptions have no s3Key.
prescriptionSchema.index({ s3Key: 1 }, { sparse: true });

export const Prescription = mongoose.model<PrescriptionDocument>('Prescription', prescriptionSchema);
