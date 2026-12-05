import { Types } from 'mongoose';

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: 'patient' | 'pharmacy' | 'admin';
  avatar?: string;
  location: {
    type: string;
    coordinates: number[];
  };
  address?: string;
  searchRadius: number;
  fcmToken?: string;
  isActive: boolean;
  isBanned: boolean;
  googleId?: string;
  refreshToken?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
}

export interface IPharmacy {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  pharmacyName: string;
  license?: string;
  licenseImage?: string;
  location: {
    type: string;
    coordinates: number[];
  };
  workingHours: {
    open?: string;
    close?: string;
  };
  rating: number;
  totalReviews: number;
  governorate: string;
  isVerified: boolean;
  isOpen: boolean;
  verifiedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
}

export interface IOrder {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  medicines: {
    name: string;
    quantity: number;
    medicineId?: Types.ObjectId;
  }[];
  prescriptionId?: Types.ObjectId;
  governorate: string;
  patientLocation?: {
    type: string;
    coordinates: number[];
  };
  status: 'pending' | 'offered' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  deliveryType: 'delivery' | 'pickup';
  paymentMethod: 'cash' | 'instapay';
  acceptedPharmacy?: Types.ObjectId;
  acceptedResponse?: Types.ObjectId;
  notes?: string;
  cancelReason?: string;
  deliveredAt?: Date;
  openDisputeId?: Types.ObjectId;
  createdAt: Date;
}

// ─────────────────────────────────────────────────────────────────────────────
// Live delivery tracking domain (additive — does not change Order.status)
// ─────────────────────────────────────────────────────────────────────────────

export type DeliveryStatus =
  | 'assigned'
  | 'picked_up'
  | 'in_transit'
  | 'nearby'
  | 'delivered'
  | 'cancelled';

/** GeoJSON point — coordinates are ALWAYS [lng, lat]. */
export interface GeoPoint {
  type: 'Point';
  coordinates: number[];
}

/** A single GPS fix from the driver device. */
export interface IDriverLocationFix {
  lng: number;
  lat: number;
  heading?: number; // degrees, 0-360 (clockwise from north)
  speed?: number; // metres / second
  accuracy?: number; // metres
  recordedAt: Date;
}

export interface IDriver {
  _id: Types.ObjectId;
  userId?: Types.ObjectId; // optional link to a User (driver login), if any
  name: string;
  phone: string;
  photoUrl?: string;
  vehicleType: string;
  vehiclePlate: string;
  rating: number;
  status: 'online' | 'offline' | 'on_delivery';
  createdAt: Date;
}

export interface IDelivery {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  patientId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  driverId?: Types.ObjectId;
  status: DeliveryStatus;
  pickup: { point: GeoPoint; address?: string };
  dropoff: { point: GeoPoint; address?: string };
  route?: { polyline: string; distanceM: number; durationS: number; fetchedAt: Date };
  eta?: { seconds: number; distanceM: number; updatedAt: Date };
  lastLocation?: IDriverLocationFix;
  timeline: { status: DeliveryStatus; at: Date }[];
  cancelReason?: string;
  assignedAt?: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/** Sampled GPS history (TTL-expired) — NOT every ping. */
export interface IDriverLocation {
  _id: Types.ObjectId;
  deliveryId: Types.ObjectId;
  driverId: Types.ObjectId;
  point: GeoPoint;
  heading?: number;
  speed?: number;
  accuracy?: number;
  recordedAt: Date;
}

export interface IOrderResponse {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  availableMeds: {
    name: string;
    quantity: number;
    price: number;
    inStock: boolean;
  }[];
  alternatives: {
    originalName: string;
    alternativeName: string;
    alternativePrice: number;
  }[];
  totalPrice: number;
  deliveryFee: number;
  distanceKm?: number;
  estimatedTime?: string;
  /** Pharmacist note shown to the patient alongside the offer. */
  notes?: string;
  /** Order-level fulfilment: everything / some items / nothing in stock. */
  availability: 'full' | 'partial' | 'none';
  status: 'offered' | 'accepted' | 'rejected' | 'expired';
  createdAt: Date;
}

export interface IPrescription {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  imageUrl: string;
  extractedText?: string;
  extractedMeds: {
    name: string;
    confidence: number;
  }[];
  isVerified: boolean;
  doctorName?: string;
  // Presigned S3 upload → REVIEW_REQUIRED → manual pharmacy review. Absent on
  // legacy Cloudinary-uploaded prescriptions. All values except REVIEW_REQUIRED
  // are legacy, from the retired SQS/Lambda pipeline, kept for old records.
  s3Key?: string;
  status?: 'UPLOADED' | 'QUEUED' | 'PROCESSING' | 'PROCESSED' | 'FAILED' | 'REVIEW_REQUIRED';
  queuedAt?: Date;
  processingStartedAt?: Date;
  processedAt?: Date;
  failedAt?: Date;
  errorDetails?: string;
  processingNotes?: string;
  createdAt: Date;
}

export interface IMessage {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  senderRole: 'patient' | 'pharmacy';
  content?: string;
  messageType: 'text' | 'image' | 'alternative';
  imageUrl?: string;
  alternativeData?: {
    originalMedicine: string;
    suggestedMedicine: string;
    suggestedPrice: number;
    status: 'pending' | 'accepted' | 'rejected';
  };
  isRead: boolean;
  createdAt: Date;
}

export interface IMedicine {
  _id: Types.ObjectId;
  name: string;
  genericName?: string;
  category?: string;
  requiresPrescription: boolean;
  description?: string;
  alternatives: Types.ObjectId[];
  isActive: boolean;
  createdAt: Date;
}

export interface ISavedMedication {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  medicineId: Types.ObjectId;
  notes?: string;
  reminderFrequency: 'none' | 'daily' | 'weekly' | 'monthly';
  createdAt: Date;
  updatedAt: Date;
}

export interface ISavedBasketItem {
  medicineId: Types.ObjectId;
  quantity: number;
}

export interface ISavedBasket {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  name: string;
  items: ISavedBasketItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IInventory {
  _id: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  medicineId?: Types.ObjectId;
  medicineName: string;
  genericName?: string;
  price: number;
  quantity: number;
  isAvailable: boolean;
  updatedAt: Date;
}

export interface IReview {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  orderId: Types.ObjectId;
  rating: number;
  comment?: string;
  createdAt: Date;
}

export interface INotification {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: 'new_offer' | 'order_confirmed' | 'order_status' | 'new_message' | 'new_order' | 'medicine_available' | 'pharmacy_verified' | 'system';
  title: string;
  body: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: Date;
}

export interface ISideEffectReport {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  medicineName: string;
  medicineId?: Types.ObjectId;
  condition?: string;
  sideEffects: string[];
  severity: 'mild' | 'moderate' | 'severe';
  notes?: string;
  aiRecommendation?: {
    alternatives: {
      name: string;
      genericName?: string;
      reason: string;
      avoidedSideEffect: string;
      requiresPrescription: boolean;
    }[];
    summary: string;
    disclaimer: string;
    generatedAt: Date;
    model: string;
  };
  status: 'pending_ai' | 'pending_review' | 'approved' | 'rejected';
  reviewedBy?: Types.ObjectId;
  doctorNotes?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginationResult {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  pagination?: PaginationResult;
  error?: {
    message: string;
    code: string;
    stack?: string;
  };
}
