/**
 * Proof of delivery on a replica set, where the final "code used + order
 * delivered" step runs inside a MongoDB transaction.
 */
import crypto from 'crypto';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import app from '../app';
import { User } from '../models/User';
import { Pharmacy } from '../models/Pharmacy';
import { Order } from '../models/Order';
import { DeliveryConfirmation } from '../models/DeliveryConfirmation';
import { generateAccessToken } from '../utils/jwt';
import { resetTransactionSupportCache, transactionsSupported } from '../utils/transaction';

jest.setTimeout(180_000);

let rs: MongoMemoryReplSet;
let tPharm: string;
let orderId: string;

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  await mongoose.connect(rs.getUri());
  resetTransactionSupportCache();

  const patient = await User.create({ name: 'TxP', email: 'txp@pod.dev', password: 'secret123', role: 'patient', location: { type: 'Point', coordinates: [31, 30] } });
  const phu = await User.create({ name: 'TxPh', email: 'txph@pod.dev', password: 'secret123', role: 'pharmacy', location: { type: 'Point', coordinates: [31, 30] } });
  tPharm = generateAccessToken(phu._id.toString(), 'pharmacy');
  const ph = await Pharmacy.create({ userId: phu._id, pharmacyName: 'Tx', governorate: 'Giza', isVerified: true, location: { type: 'Point', coordinates: [31, 30] } });

  // Collections must exist before a transaction writes to them.
  await Promise.all([Order.createCollection(), DeliveryConfirmation.createCollection()]);

  const o = await Order.create({ patientId: patient._id, medicines: [{ name: 'X', quantity: 1 }], governorate: 'Giza', deliveryType: 'delivery', paymentMethod: 'cash', status: 'preparing', acceptedPharmacy: ph._id });
  orderId = o._id.toString();
  jest.spyOn(crypto, 'randomInt').mockImplementationOnce(() => 246810);
  const r = await request(app).put(`/api/orders/${orderId}/status`).set('Authorization', `Bearer ${tPharm}`).send({ status: 'out_for_delivery' });
  expect(r.status).toBe(200);
});

afterAll(async () => {
  await mongoose.disconnect();
  await rs.stop();
});

it('detects transaction support on a replica set', async () => {
  expect(await transactionsSupported()).toBe(true);
});

it('confirms delivery inside a transaction, exactly once under concurrency', async () => {
  const send = () => request(app).post(`/api/orders/${orderId}/confirm-delivery`).set('Authorization', `Bearer ${tPharm}`).send({ code: '246810' });
  const results = await Promise.all([send(), send()]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  expect((await Order.findById(orderId))!.status).toBe('delivered');
  const conf = await DeliveryConfirmation.findOne({ orderId }).lean();
  expect(conf!.state).toBe('used');
  expect(conf!.history.filter((h) => h.type === 'verified')).toHaveLength(1);
});
