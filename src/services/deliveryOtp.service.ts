import crypto from 'crypto';
import { Types } from 'mongoose';
import { DeliveryConfirmation, DeliveryConfirmationDocument } from '../models/DeliveryConfirmation';
import { Order, OrderDocument } from '../models/Order';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { DELIVERY_OTP, ERROR_CODES } from '../utils/constants';
import { withTransactionIfSupported } from '../utils/transaction';

/**
 * Proof of delivery with a one-time code.
 *
 * - When an order goes out for delivery a random 6-digit code is created. Only
 *   its HMAC is stored; the plain code goes to the patient once and is never
 *   persisted.
 * - The patient tells the code to whoever hands over the order. The accepted
 *   pharmacy enters it; a correct code is the only way an order becomes
 *   `delivered`.
 * - Each code expires, allows a limited number of wrong guesses, and can be
 *   used once. The patient can request a replacement a limited number of times.
 *
 * Concurrency: every state change is a conditional single-document update, so
 * two requests can never both win. When MongoDB supports transactions the
 * final "mark used + mark delivered" pair also runs in one transaction.
 */

// Domain-separated key derived from the access-token secret (which production
// refuses to boot without), so no new secret has to be provisioned.
const otpKey = (): Buffer =>
  crypto.createHmac('sha256', env.JWT_ACCESS_SECRET).update('pharmalink:delivery-otp:v1').digest();

/** HMAC binds the code to its order and issue number: a hash can't be replayed elsewhere. */
export function hashOtp(orderId: Types.ObjectId | string, issueCount: number, code: string): string {
  return crypto.createHmac('sha256', otpKey()).update(`${orderId}:${issueCount}:${code}`).digest('hex');
}

export function generateOtp(): string {
  return crypto.randomInt(0, 10 ** DELIVERY_OTP.DIGITS).toString().padStart(DELIVERY_OTP.DIGITS, '0');
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export interface IssuedOtp {
  code: string;
  expiresAt: Date;
}

/**
 * Creates the first code for an order that just went out for delivery. Called
 * once per order; a second call (e.g. a retried request) fails on the unique
 * orderId index instead of silently replacing a code the patient already has.
 */
export async function issueInitialOtp(order: OrderDocument, actorId: Types.ObjectId): Promise<IssuedOtp> {
  const code = generateOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + DELIVERY_OTP.TTL_MS);
  try {
    await DeliveryConfirmation.create({
      orderId: order._id,
      patientId: order.patientId,
      pharmacyId: order.acceptedPharmacy,
      otpHash: hashOtp(order._id as Types.ObjectId, 1, code),
      otpExpiresAt: expiresAt,
      failedAttempts: 0,
      issueCount: 1,
      lastIssuedAt: now,
      state: 'active',
      history: [{ type: 'issued', at: now, actorId }],
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      throw new AppError('A delivery code already exists for this order.', 409, ERROR_CODES.DELIVERY_OTP_NOT_ACTIVE);
    }
    throw err;
  }
  return { code, expiresAt };
}

/**
 * Patient asks for a new code (lost it, it expired, or it locked after wrong
 * guesses). Replaces the old one atomically, resets the guess counter, and is
 * limited by a cooldown and a total cap so it can't be used to farm guesses.
 */
export async function reissueOtp(orderId: Types.ObjectId, patientId: Types.ObjectId): Promise<IssuedOtp> {
  const order = await Order.findOne({ _id: orderId, patientId }).select('status').lean();
  if (!order) throw new AppError('Order not found.', 404, ERROR_CODES.ORDER_NOT_FOUND);
  if (order.status !== 'out_for_delivery') {
    throw new AppError('A delivery code is only available while the order is out for delivery.', 400, ERROR_CODES.ORDER_INVALID_STATUS);
  }

  const now = new Date();
  const current = await DeliveryConfirmation.findOne({ orderId, patientId }).lean();
  if (!current || !['active', 'locked'].includes(current.state)) {
    throw new AppError('No delivery code can be issued for this order.', 409, ERROR_CODES.DELIVERY_OTP_NOT_ACTIVE);
  }
  if (current.issueCount >= DELIVERY_OTP.MAX_ISSUES) {
    throw new AppError('No more delivery codes can be issued for this order. Please report a problem.', 429, ERROR_CODES.RATE_LIMIT_EXCEEDED);
  }

  const nextIssue = current.issueCount + 1;
  const code = generateOtp();
  const expiresAt = new Date(now.getTime() + DELIVERY_OTP.TTL_MS);

  // Conditional on the issue number we read: if two requests race, only one
  // matches and the other is told to wait.
  const updated = await DeliveryConfirmation.findOneAndUpdate(
    {
      _id: current._id,
      issueCount: current.issueCount,
      state: { $in: ['active', 'locked'] },
      lastIssuedAt: { $lte: new Date(now.getTime() - DELIVERY_OTP.REISSUE_COOLDOWN_MS) },
    },
    {
      $set: { otpHash: hashOtp(orderId, nextIssue, code), otpExpiresAt: expiresAt, failedAttempts: 0, state: 'active', lastIssuedAt: now },
      $inc: { issueCount: 1 },
      $push: { history: { type: 'reissued', at: now, actorId: patientId } },
    },
    { new: true }
  );
  if (!updated) {
    throw new AppError('Please wait a minute before requesting another code.', 429, ERROR_CODES.RATE_LIMIT_EXCEEDED);
  }
  return { code, expiresAt };
}

export interface VerifyResult {
  order: OrderDocument;
  confirmation: DeliveryConfirmationDocument;
}

/**
 * The accepted pharmacy submits the code the patient gave at the door. Only a
 * correct, unexpired, unused, unlocked code moves the order to `delivered`.
 */
export async function verifyOtp(params: {
  orderId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  code: string;
}): Promise<VerifyResult> {
  const { orderId, pharmacyId, actorUserId, code } = params;
  const now = new Date();

  // 1. Reserve one attempt atomically. Counting the attempt BEFORE comparing
  //    means parallel guesses can't exceed the limit.
  const claimed = await DeliveryConfirmation.findOneAndUpdate(
    {
      orderId,
      pharmacyId,
      state: 'active',
      otpExpiresAt: { $gt: now },
      failedAttempts: { $lt: DELIVERY_OTP.MAX_FAILED_ATTEMPTS },
    },
    { $inc: { failedAttempts: 1 } },
    { new: true }
  ).select('+otpHash');

  if (!claimed) throw await explainUnavailable(orderId, pharmacyId, now);

  const expected = claimed.otpHash ?? '';
  const submitted = hashOtp(orderId, claimed.issueCount, code);

  if (!expected || !safeEqualHex(submitted, expected)) {
    const exhausted = claimed.failedAttempts >= DELIVERY_OTP.MAX_FAILED_ATTEMPTS;
    await DeliveryConfirmation.updateOne(
      { _id: claimed._id },
      {
        ...(exhausted ? { $set: { state: 'locked' } } : {}),
        $push: {
          history: {
            $each: [
              { type: 'verify_failed', at: now, actorId: actorUserId },
              ...(exhausted ? [{ type: 'locked', at: now, actorId: actorUserId }] : []),
            ],
          },
        },
      }
    );
    if (exhausted) {
      throw new AppError('Too many incorrect codes. The patient needs to request a new code.', 423, ERROR_CODES.DELIVERY_OTP_LOCKED);
    }
    const left = DELIVERY_OTP.MAX_FAILED_ATTEMPTS - claimed.failedAttempts;
    throw new AppError(`Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.`, 400, ERROR_CODES.DELIVERY_OTP_INVALID);
  }

  // 2. Correct code. Mark it used and the order delivered; each update is
  //    conditional, so of two simultaneous correct submissions only one wins.
  try {
    return await confirmWithCorrectCode(claimed, orderId, pharmacyId, actorUserId, now);
  } catch (err) {
    // A correct code that lost the race to a parallel submission is not a
    // wrong guess: give its reserved attempt back.
    if (err instanceof AppError && err.code === ERROR_CODES.DELIVERY_ALREADY_CONFIRMED) {
      await DeliveryConfirmation.updateOne({ _id: claimed._id, failedAttempts: { $gt: 0 } }, { $inc: { failedAttempts: -1 } });
    }
    throw err;
  }
}

function confirmWithCorrectCode(
  claimed: DeliveryConfirmationDocument,
  orderId: Types.ObjectId,
  pharmacyId: Types.ObjectId,
  actorUserId: Types.ObjectId,
  now: Date
): Promise<VerifyResult> {
  return withTransactionIfSupported(async (session) => {
    const confirmation = await DeliveryConfirmation.findOneAndUpdate(
      { _id: claimed._id, state: 'active', issueCount: claimed.issueCount },
      {
        $set: { state: 'used', verifiedAt: now, verifiedBy: actorUserId },
        $unset: { otpHash: 1 },
        $inc: { failedAttempts: -1 }, // the reserved attempt succeeded
        $push: { history: { type: 'verified', at: now, actorId: actorUserId } },
      },
      { new: true, session }
    );
    if (!confirmation) {
      throw new AppError('This delivery was already confirmed.', 409, ERROR_CODES.DELIVERY_ALREADY_CONFIRMED);
    }

    const order = await Order.findOneAndUpdate(
      { _id: orderId, acceptedPharmacy: pharmacyId, status: 'out_for_delivery' },
      { $set: { status: 'delivered', deliveredAt: now } },
      { new: true, session }
    );
    if (!order) {
      // Only reachable if the order changed underneath us. With a transaction
      // the "used" write above is rolled back by the throw; without one, void
      // the code explicitly so it can't be retried against a changed order.
      if (!session) {
        await DeliveryConfirmation.updateOne(
          { _id: claimed._id, state: 'used' },
          { $set: { state: 'void' }, $push: { history: { type: 'voided', at: new Date(), actorId: actorUserId } } }
        );
      }
      throw new AppError('This order is no longer out for delivery.', 409, ERROR_CODES.ORDER_INVALID_STATUS);
    }
    return { order, confirmation };
  });
}

/** Builds a safe, specific error for a code that can't be checked right now. */
async function explainUnavailable(orderId: Types.ObjectId, pharmacyId: Types.ObjectId, now: Date): Promise<AppError> {
  const c = await DeliveryConfirmation.findOne({ orderId, pharmacyId }).lean();
  if (!c) return new AppError('No delivery code exists for this order.', 409, ERROR_CODES.DELIVERY_OTP_NOT_ACTIVE);
  if (c.state === 'used') return new AppError('This delivery was already confirmed.', 409, ERROR_CODES.DELIVERY_ALREADY_CONFIRMED);
  if (c.state === 'void') return new AppError('This delivery code is no longer valid.', 409, ERROR_CODES.DELIVERY_OTP_NOT_ACTIVE);
  if (c.state === 'locked' || c.failedAttempts >= DELIVERY_OTP.MAX_FAILED_ATTEMPTS) {
    return new AppError('Too many incorrect codes. The patient needs to request a new code.', 423, ERROR_CODES.DELIVERY_OTP_LOCKED);
  }
  if (c.otpExpiresAt <= now) {
    return new AppError('This code has expired. The patient can request a new one.', 410, ERROR_CODES.DELIVERY_OTP_EXPIRED);
  }
  return new AppError('This delivery code is not active.', 409, ERROR_CODES.DELIVERY_OTP_NOT_ACTIVE);
}
