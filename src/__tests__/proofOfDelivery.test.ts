/**
 * Proof of delivery (one-time code) and delivery disputes.
 *
 * Runs on a standalone in-memory mongod (like production), so this covers the
 * non-transaction path; proofOfDeliveryTxn.test.ts covers the transaction path.
 */
import crypto from 'crypto';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app';
import { User } from '../models/User';
import { Pharmacy } from '../models/Pharmacy';
import { Order } from '../models/Order';
import { Notification } from '../models/Notification';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation';
import { DeliveryDispute } from '../models/DeliveryDispute';
import { generateAccessToken } from '../utils/jwt';
import { DELIVERY_OTP } from '../utils/constants';
import { resetTransactionSupportCache, transactionsSupported } from '../utils/transaction';

jest.setTimeout(120_000);

let mongod: MongoMemoryServer;
type U = { _id: mongoose.Types.ObjectId };
let patientA: U, patientB: U, pharmAUser: U, pharmBUser: U, admin: U;
let tPatientA: string, tPatientB: string, tPharmA: string, tPharmB: string, tAdmin: string;
let pharmA: mongoose.Types.ObjectId;

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const setStatus = (t: string, id: string, status: string) =>
  request(app).put(`/api/orders/${id}/status`).set(auth(t)).send({ status });
const confirm = (t: string, id: string, code: unknown) =>
  request(app).post(`/api/orders/${id}/confirm-delivery`).set(auth(t)).send({ code });
const newCode = (t: string, id: string) => request(app).post(`/api/orders/${id}/delivery-code`).set(auth(t));
const dispute = (t: string, id: string, body: Record<string, unknown> = { reason: 'not_received' }) =>
  request(app).post(`/api/orders/${id}/disputes`).set(auth(t)).send(body);

/** Makes the next generated code predictable (randomInt is the only RNG call). */
const nextCodeWillBe = (code: string) => jest.spyOn(crypto, 'randomInt').mockImplementationOnce(() => Number(code));

async function preparingOrder(): Promise<string> {
  const o = await Order.create({
    patientId: patientA._id,
    medicines: [{ name: 'Panadol', quantity: 1 }],
    governorate: 'Giza',
    deliveryType: 'delivery',
    paymentMethod: 'cash',
    status: 'preparing',
    acceptedPharmacy: pharmA,
  });
  return o._id.toString();
}

/** Order out for delivery with a known code. */
async function outForDelivery(code = '123456'): Promise<string> {
  const id = await preparingOrder();
  nextCodeWillBe(code);
  const r = await setStatus(tPharmA, id, 'out_for_delivery');
  expect(r.status).toBe(200);
  return id;
}

/** Lets the patient request a new code immediately (skips the 60s cooldown). */
const skipCooldown = (id: string) =>
  DeliveryConfirmation.updateOne({ orderId: id }, { $set: { lastIssuedAt: new Date(Date.now() - 2 * DELIVERY_OTP.REISSUE_COOLDOWN_MS) } });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  resetTransactionSupportCache();

  const mk = async (name: string, role: 'patient' | 'pharmacy' | 'admin'): Promise<U> => {
    const u = await User.create({ name, email: `${name}@pod.dev`, password: 'secret123', role, location: { type: 'Point', coordinates: [31, 30] } });
    return { _id: u._id };
  };
  [patientA, patientB, pharmAUser, pharmBUser, admin] = await Promise.all([
    mk('PatA', 'patient'), mk('PatB', 'patient'), mk('PhA', 'pharmacy'), mk('PhB', 'pharmacy'), mk('Adm', 'admin'),
  ]);
  tPatientA = generateAccessToken(patientA._id.toString(), 'patient');
  tPatientB = generateAccessToken(patientB._id.toString(), 'patient');
  tPharmA = generateAccessToken(pharmAUser._id.toString(), 'pharmacy');
  tPharmB = generateAccessToken(pharmBUser._id.toString(), 'pharmacy');
  tAdmin = generateAccessToken(admin._id.toString(), 'admin');

  const loc = { type: 'Point', coordinates: [31, 30] };
  pharmA = (await Pharmacy.create({ userId: pharmAUser._id, pharmacyName: 'A', governorate: 'Giza', isVerified: true, location: loc }))._id;
  await Pharmacy.create({ userId: pharmBUser._id, pharmacyName: 'B', governorate: 'Giza', isVerified: true, location: loc });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('environment', () => {
  it('runs on a standalone mongod without transactions (like production)', async () => {
    expect(await transactionsSupported()).toBe(false);
  });
});

describe('issuing the code', () => {
  it('creates a code when the order goes out for delivery and stores only its hash', async () => {
    const id = await outForDelivery('482913');
    const conf = await DeliveryConfirmation.findOne({ orderId: id }).select('+otpHash').lean();
    expect(conf?.state).toBe('active');
    expect(conf?.otpHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(conf)).not.toContain('482913');
    expect(conf!.otpExpiresAt.getTime()).toBeGreaterThan(Date.now() + DELIVERY_OTP.TTL_MS - 60_000);

    const notes = await Notification.find({ userId: patientA._id, 'data.orderId': id }).lean();
    expect(JSON.stringify(notes)).not.toContain('482913');
  });

  it('never returns the hash in API responses', async () => {
    const id = await outForDelivery('111111');
    const r = await request(app).get(`/api/orders/${id}`).set(auth(tPatientA));
    expect(JSON.stringify(r.body)).not.toMatch(/otpHash|111111/);
  });

  it('does not let the pharmacy set "delivered" directly', async () => {
    const id = await outForDelivery();
    const r = await setStatus(tPharmA, id, 'delivered');
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('DELIVERY_OTP_REQUIRED');
    expect((await Order.findById(id))!.status).toBe('out_for_delivery');
  });

  it('handles a duplicated "out for delivery" request once', async () => {
    const id = await preparingOrder();
    const [a, b] = await Promise.all([setStatus(tPharmA, id, 'out_for_delivery'), setStatus(tPharmA, id, 'out_for_delivery')]);
    expect([a.status, b.status].sort()).toEqual([200, expect.any(Number)]);
    expect([a.status, b.status].filter((s) => s === 200)).toHaveLength(1);
    expect(await DeliveryConfirmation.countDocuments({ orderId: id })).toBe(1);
  });
});

describe('verifying the code', () => {
  it('a valid code delivers the order and burns the code', async () => {
    const id = await outForDelivery('654321');
    const r = await confirm(tPharmA, id, '654321');
    expect(r.status).toBe(200);
    expect(r.body.data.status).toBe('delivered');

    const order = await Order.findById(id);
    expect(order!.status).toBe('delivered');
    expect(order!.deliveredAt).toBeInstanceOf(Date);

    const conf = await DeliveryConfirmation.findOne({ orderId: id }).select('+otpHash').lean();
    expect(conf!.state).toBe('used');
    expect(conf!.otpHash).toBeUndefined();
    expect(conf!.verifiedBy!.toString()).toBe(pharmAUser._id.toString());
    expect(conf!.history.map((h) => h.type)).toEqual(['issued', 'verified']);
  });

  it('rejects reusing a code (409) and never confirms twice', async () => {
    const id = await outForDelivery('222222');
    expect((await confirm(tPharmA, id, '222222')).status).toBe(200);
    const again = await confirm(tPharmA, id, '222222');
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('DELIVERY_ALREADY_CONFIRMED');
  });

  it('rejects a wrong code and counts the attempt', async () => {
    const id = await outForDelivery('333333');
    const r = await confirm(tPharmA, id, '000000');
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe('DELIVERY_OTP_INVALID');
    expect(r.body.error.message).toContain('4 attempts left');
    expect((await Order.findById(id))!.status).toBe('out_for_delivery');
  });

  it('rejects an expired code even when it is correct (410)', async () => {
    const id = await outForDelivery('444444');
    await DeliveryConfirmation.updateOne({ orderId: id }, { $set: { otpExpiresAt: new Date(Date.now() - 1000) } });
    const r = await confirm(tPharmA, id, '444444');
    expect(r.status).toBe(410);
    expect(r.body.error.code).toBe('DELIVERY_OTP_EXPIRED');
    expect((await Order.findById(id))!.status).toBe('out_for_delivery');
  });

  it('rejects malformed codes without using an attempt', async () => {
    const id = await outForDelivery('555555');
    for (const bad of ['12345', '1234567', 'abcdef', { $ne: null }, '', null]) {
      expect((await confirm(tPharmA, id, bad)).status).toBe(400);
    }
    const conf = await DeliveryConfirmation.findOne({ orderId: id }).lean();
    expect(conf!.failedAttempts).toBe(0);
  });
});

describe('brute force', () => {
  it('locks the code after 5 wrong guesses; even the right code is refused', async () => {
    const id = await outForDelivery('777777');
    for (let i = 0; i < DELIVERY_OTP.MAX_FAILED_ATTEMPTS - 1; i++) {
      expect((await confirm(tPharmA, id, '000001')).status).toBe(400);
    }
    const last = await confirm(tPharmA, id, '000001');
    expect(last.status).toBe(423);
    expect(last.body.error.code).toBe('DELIVERY_OTP_LOCKED');

    const right = await confirm(tPharmA, id, '777777');
    expect(right.status).toBe(423);
    expect((await Order.findById(id))!.status).toBe('out_for_delivery');
    const conf = await DeliveryConfirmation.findOne({ orderId: id }).lean();
    expect(conf!.state).toBe('locked');
    expect(conf!.failedAttempts).toBe(DELIVERY_OTP.MAX_FAILED_ATTEMPTS);
  });

  it('never allows more than 5 guesses even when they arrive in parallel', async () => {
    const id = await outForDelivery('888888');
    const results = await Promise.all(Array.from({ length: 9 }, () => confirm(tPharmA, id, '000002')));
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 400)).toHaveLength(DELIVERY_OTP.MAX_FAILED_ATTEMPTS - 1);
    expect(statuses.every((s) => [400, 423].includes(s))).toBe(true);
    const conf = await DeliveryConfirmation.findOne({ orderId: id }).lean();
    expect(conf!.failedAttempts).toBe(DELIVERY_OTP.MAX_FAILED_ATTEMPTS);
    expect(conf!.state).toBe('locked');
  });

  it('rate-limits the confirm endpoint per user and order (429)', async () => {
    const id = await outForDelivery('999999');
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await confirm(tPharmA, id, '000003')).status);
    expect(statuses.slice(0, 10).every((s) => s !== 429)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
  });
});

describe('replacement codes', () => {
  it('lets the patient replace a locked code; the old code stops working', async () => {
    const id = await outForDelivery('101010');
    for (let i = 0; i < DELIVERY_OTP.MAX_FAILED_ATTEMPTS; i++) await confirm(tPharmA, id, '000004');
    await skipCooldown(id);

    nextCodeWillBe('202020');
    const r = await newCode(tPatientA, id);
    expect(r.status).toBe(200);
    expect(r.body.data.code).toBe('202020');
    expect(r.headers['cache-control']).toBe('no-store');

    expect((await confirm(tPharmA, id, '101010')).status).toBe(400); // old code is gone
    expect((await confirm(tPharmA, id, '202020')).status).toBe(200);
  });

  it('enforces the cooldown between codes (429)', async () => {
    const id = await outForDelivery();
    const r = await newCode(tPatientA, id);
    expect(r.status).toBe(429);
  });

  it(`caps the number of codes per order at ${DELIVERY_OTP.MAX_ISSUES}`, async () => {
    const id = await outForDelivery();
    for (let i = 1; i < DELIVERY_OTP.MAX_ISSUES; i++) {
      await skipCooldown(id);
      expect((await newCode(tPatientA, id)).status).toBe(200);
    }
    await skipCooldown(id);
    expect((await newCode(tPatientA, id)).status).toBe(429);
  });

  it('issues no code once the order is delivered', async () => {
    const id = await outForDelivery('303030');
    await confirm(tPharmA, id, '303030');
    expect((await newCode(tPatientA, id)).status).toBe(400);
  });
});

describe('unauthorized actors', () => {
  it('rejects unauthenticated requests (401)', async () => {
    const id = await outForDelivery();
    expect((await request(app).post(`/api/orders/${id}/confirm-delivery`).send({ code: '123456' })).status).toBe(401);
    expect((await request(app).post(`/api/orders/${id}/delivery-code`)).status).toBe(401);
    expect((await request(app).post(`/api/orders/${id}/disputes`).send({ reason: 'other' })).status).toBe(401);
  });

  it('refuses another pharmacy even with the right code, without using an attempt', async () => {
    const id = await outForDelivery('404040');
    const r = await confirm(tPharmB, id, '404040');
    expect(r.status).toBe(404);
    expect(JSON.stringify(r.body)).not.toContain('404040');
    const conf = await DeliveryConfirmation.findOne({ orderId: id }).lean();
    expect(conf!.failedAttempts).toBe(0);
    expect((await Order.findById(id))!.status).toBe('out_for_delivery');
  });

  it('refuses patients and admins as delivery actors (403)', async () => {
    const id = await outForDelivery('505050');
    expect((await confirm(tPatientA, id, '505050')).status).toBe(403);
    expect((await confirm(tAdmin, id, '505050')).status).toBe(403);
    expect((await Order.findById(id))!.status).toBe('out_for_delivery');
  });

  it("refuses another patient's code request (404) and pharmacies (403)", async () => {
    const id = await outForDelivery();
    await skipCooldown(id);
    expect((await newCode(tPatientB, id)).status).toBe(404);
    expect((await newCode(tPharmA, id)).status).toBe(403);
  });

  it('ignores a forged role claim in the token', async () => {
    const id = await outForDelivery('606060');
    // Patient B's id with a "pharmacy" claim: the server loads the real role.
    const forged = generateAccessToken(patientB._id.toString(), 'pharmacy');
    expect((await confirm(forged, id, '606060')).status).toBe(403);
  });

  it('rejects malformed order ids', async () => {
    expect((await confirm(tPharmA, 'not-an-id', '123456')).status).toBe(400);
  });
});

describe('duplicate confirmations', () => {
  it('two simultaneous correct submissions deliver exactly once', async () => {
    const id = await outForDelivery('717171');
    const results = await Promise.all([confirm(tPharmA, id, '717171'), confirm(tPharmA, id, '717171'), confirm(tPharmA, id, '717171')]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 409, 409]);
    const conf = await DeliveryConfirmation.findOne({ orderId: id }).lean();
    expect(conf!.history.filter((h) => h.type === 'verified')).toHaveLength(1);
    expect(conf!.failedAttempts).toBe(0);
  });
});

describe('disputes', () => {
  it('is not available before the order leaves the pharmacy', async () => {
    const id = await preparingOrder();
    expect((await dispute(tPatientA, id)).status).toBe(400);
  });

  it('lets the patient report non-delivery while out for delivery, once at a time', async () => {
    const id = await outForDelivery();
    const r = await dispute(tPatientA, id, { reason: 'not_received', description: 'Nobody came' });
    expect(r.status).toBe(201);
    expect(r.body.data.status).toBe('open');
    expect(r.body.data.orderStatusAtOpen).toBe('out_for_delivery');
    expect((await dispute(tPatientA, id)).status).toBe(409);
  });

  it('lets only one of two simultaneous reports through', async () => {
    const id = await outForDelivery();
    const [a, b] = await Promise.all([dispute(tPatientA, id), dispute(tPatientA, id)]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await DeliveryDispute.countDocuments({ orderId: id })).toBe(1);
  });

  it('keeps one open report per order even without the unique index', async () => {
    await DeliveryDispute.collection.dropIndex('one_open_dispute_per_order').catch(() => undefined);
    const id = await outForDelivery();
    const results = await Promise.all(Array.from({ length: 4 }, () => dispute(tPatientA, id)));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409]);
    expect(await DeliveryDispute.countDocuments({ orderId: id, status: 'open' })).toBe(1);
    await DeliveryDispute.syncIndexes();
  });

  it('refuses other patients, pharmacies, invalid input', async () => {
    const id = await outForDelivery();
    expect((await dispute(tPatientB, id)).status).toBe(404);
    expect((await dispute(tPharmA, id)).status).toBe(403);
    expect((await dispute(tPatientA, id, { reason: 'refund-me-now' })).status).toBe(400);
    expect((await dispute(tPatientA, id, { reason: 'other', description: 'x'.repeat(1001) })).status).toBe(400);
  });

  it('shows disputes to the patient, the accepted pharmacy and admins only', async () => {
    const id = await outForDelivery();
    await dispute(tPatientA, id);
    const view = (t: string) => request(app).get(`/api/orders/${id}/disputes`).set(auth(t));
    expect((await view(tPatientA)).body.data).toHaveLength(1);
    expect((await view(tPharmA)).status).toBe(200);
    expect((await view(tAdmin)).status).toBe(200);
    expect((await view(tPatientB)).status).toBe(404);
    expect((await view(tPharmB)).status).toBe(404);
  });

  it('is resolved by an admin once, keeps its history, and a new report can follow', async () => {
    const id = await outForDelivery('818181');
    await confirm(tPharmA, id, '818181');
    const opened = await dispute(tPatientA, id, { reason: 'incomplete' });
    expect(opened.body.data.orderStatusAtOpen).toBe('delivered');
    const disputeId = opened.body.data._id;

    const resolve = (t: string, body: Record<string, unknown>) =>
      request(app).patch(`/api/admin/disputes/${disputeId}`).set(auth(t)).send(body);
    expect((await resolve(tPatientA, { status: 'resolved', note: 'x' })).status).toBe(403);
    expect((await resolve(tPharmA, { status: 'resolved', note: 'x' })).status).toBe(403);

    const ok = await resolve(tAdmin, { status: 'resolved', note: 'Pharmacy will send the missing item' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.history.map((h: any) => h.status)).toEqual(['open', 'resolved']);
    expect((await resolve(tAdmin, { status: 'rejected', note: 'again' })).status).toBe(409);

    expect((await dispute(tPatientA, id, { reason: 'other' })).status).toBe(201);
    expect(await DeliveryDispute.countDocuments({ orderId: id })).toBe(2);

    const list = await request(app).get('/api/admin/disputes?status=open').set(auth(tAdmin));
    expect(list.status).toBe(200);
    expect(list.body.data.every((d: any) => d.status === 'open')).toBe(true);
  });

  it('closes the reporting window 7 days after delivery', async () => {
    const id = await outForDelivery('919191');
    await confirm(tPharmA, id, '919191');
    await Order.updateOne({ _id: id }, { $set: { deliveredAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) } });
    expect((await dispute(tPatientA, id)).status).toBe(400);
  });
});
