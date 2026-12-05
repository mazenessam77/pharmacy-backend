/**
 * Chat object-level authorization (IDOR / BOLA) for the REST message API and
 * the chat-related Socket.IO events.
 *
 * Participants of an order's chat: the order's patient and the owner of the
 * accepted pharmacy. Everyone else — other patients, other pharmacies
 * (including ones that sent an offer), admins, forged or missing tokens — must
 * be refused without learning anything about the order.
 */
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app';
import { User } from '../models/User';
import { Pharmacy } from '../models/Pharmacy';
import { Order } from '../models/Order';
import { Message } from '../models/Message';
import { Notification } from '../models/Notification';
import { generateAccessToken } from '../utils/jwt';
import { registerChatHandlers } from '../socket/chat.handler';
import { registerOrderHandlers } from '../socket/order.handler';
import { socketAuth } from '../socket/auth.socket';

jest.setTimeout(120_000);

let mongod: MongoMemoryServer;
type U = { _id: mongoose.Types.ObjectId; role: string; name: string };
let patientA: U, patientB: U, pharmA: U, pharmB: U, admin: U;
let tPatientA: string, tPatientB: string, tPharmA: string, tPharmB: string, tAdmin: string;
let orderId: string, openOrderId: string;

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const history = (t: string, id = orderId, recipient = pharmA._id.toString()) =>
  request(app).get(`/api/messages/${id}/${recipient}`).set(auth(t));
const send = (t: string, body: Record<string, unknown>) =>
  request(app).post('/api/messages').set(auth(t)).send(body);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const mk = async (name: string, role: 'patient' | 'pharmacy' | 'admin'): Promise<U> => {
    const u = await User.create({ name, email: `${name}@chat.dev`, password: 'secret123', role, location: { type: 'Point', coordinates: [31, 30] } });
    return { _id: u._id, role, name };
  };
  [patientA, patientB, pharmA, pharmB, admin] = await Promise.all([
    mk('PatientA', 'patient'), mk('PatientB', 'patient'), mk('PharmA', 'pharmacy'), mk('PharmB', 'pharmacy'), mk('Admin', 'admin'),
  ]);
  tPatientA = generateAccessToken(patientA._id.toString(), 'patient');
  tPatientB = generateAccessToken(patientB._id.toString(), 'patient');
  tPharmA = generateAccessToken(pharmA._id.toString(), 'pharmacy');
  tPharmB = generateAccessToken(pharmB._id.toString(), 'pharmacy');
  tAdmin = generateAccessToken(admin._id.toString(), 'admin');

  const loc = { type: 'Point', coordinates: [31, 30] };
  const phA = await Pharmacy.create({ userId: pharmA._id, pharmacyName: 'A', governorate: 'Giza', isVerified: true, location: loc });
  await Pharmacy.create({ userId: pharmB._id, pharmacyName: 'B', governorate: 'Giza', isVerified: true, location: loc });

  const base = { medicines: [{ name: 'Panadol', quantity: 1 }], governorate: 'Giza', deliveryType: 'delivery', paymentMethod: 'cash' };
  const confirmed = await Order.create({ ...base, patientId: patientA._id, status: 'confirmed', acceptedPharmacy: phA._id });
  const open = await Order.create({ ...base, patientId: patientA._id, status: 'offered' });
  orderId = confirmed._id.toString();
  openOrderId = open._id.toString();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('REST chat — participants', () => {
  it('lets the patient and the accepted pharmacy exchange messages', async () => {
    const r1 = await send(tPatientA, { orderId, content: 'Is it in stock?' });
    expect(r1.status).toBe(201);
    expect(r1.body.data.receiverId).toBe(pharmA._id.toString());
    expect(r1.body.data.senderRole).toBe('patient');

    const r2 = await send(tPharmA, { orderId, content: 'Yes' });
    expect(r2.status).toBe(201);
    expect(r2.body.data.receiverId).toBe(patientA._id.toString());

    const h = await history(tPatientA);
    expect(h.status).toBe(200);
    expect(h.body.data.map((m: any) => m.content)).toEqual(['Is it in stock?', 'Yes']);
    expect((await history(tPharmA, orderId, patientA._id.toString())).status).toBe(200);
  });

  it('still accepts the legacy receiverId field when it is correct', async () => {
    const r = await send(tPatientA, { orderId, receiverId: pharmA._id.toString(), content: 'ok' });
    expect(r.status).toBe(201);
  });

  it('marks all messages read for a participant', async () => {
    const r = await request(app).put(`/api/messages/read-all/${orderId}`).set(auth(tPharmA));
    expect(r.status).toBe(200);
  });
});

describe('REST chat — unauthorized users', () => {
  it('rejects unauthenticated requests (401)', async () => {
    expect((await request(app).get(`/api/messages/${orderId}/${pharmA._id}`)).status).toBe(401);
    expect((await request(app).post('/api/messages').send({ orderId, content: 'x' })).status).toBe(401);
    expect((await request(app).put(`/api/messages/read-all/${orderId}`)).status).toBe(401);
  });

  it('rejects a token signed with the wrong secret (401)', async () => {
    const forged = jwt.sign({ id: patientA._id.toString(), role: 'patient' }, 'not-the-real-secret');
    expect((await history(forged)).status).toBe(401);
  });

  it("hides another patient's chat behind a 404 with no order data", async () => {
    const h = await history(tPatientB);
    expect(h.status).toBe(404);
    expect(h.body.data).toBeUndefined();
    expect(JSON.stringify(h.body)).not.toContain('Is it in stock?');
    expect((await send(tPatientB, { orderId, content: 'hi' })).status).toBe(404);
  });

  it('refuses a pharmacy that is not the accepted one', async () => {
    expect((await history(tPharmB)).status).toBe(404);
    expect((await send(tPharmB, { orderId, content: 'cheaper here' })).status).toBe(404);
    expect((await request(app).put(`/api/messages/read-all/${orderId}`).set(auth(tPharmB))).status).toBe(404);
  });

  it('refuses admins on the participant chat API', async () => {
    expect((await history(tAdmin)).status).toBe(404);
    expect((await send(tAdmin, { orderId, content: 'x' })).status).toBe(404);
  });

  it('returns the same 404 for a non-existent order (no existence oracle)', async () => {
    const missing = new mongoose.Types.ObjectId().toString();
    const a = await history(tPatientB, missing);
    const b = await history(tPatientB);
    expect(a.status).toBe(404);
    expect(a.body).toEqual(b.body);
  });

  it('ignores a role claim forged into the token: identity comes from the database', async () => {
    // Patient B's id with a "pharmacy" role claim, signed with the real secret.
    const t = generateAccessToken(patientB._id.toString(), 'pharmacy');
    expect((await history(t)).status).toBe(404);
  });

  it('rejects malformed and operator-injection order ids', async () => {
    expect((await history(tPatientA, 'not-an-id')).status).toBe(404);
    expect((await send(tPatientA, { orderId: { $ne: null }, content: 'x' })).status).toBe(400);
  });
});

describe('REST chat — forged fields', () => {
  it('never delivers to a forged receiverId', async () => {
    const before = await Notification.countDocuments({ userId: patientB._id });
    const r = await send(tPharmA, { orderId, receiverId: patientB._id.toString(), content: 'spoofed' });
    expect(r.status).toBe(201);
    expect(r.body.data.receiverId).toBe(patientA._id.toString());
    expect(await Notification.countDocuments({ userId: patientB._id })).toBe(before);
  });

  it('ignores forged sender fields in the body', async () => {
    const r = await send(tPatientA, { orderId, content: 'me', senderId: pharmB._id.toString(), senderRole: 'pharmacy' });
    expect(r.status).toBe(201);
    expect(r.body.data.senderId).toBe(patientA._id.toString());
    expect(r.body.data.senderRole).toBe('patient');
  });

  it('only lets the pharmacy send an alternative suggestion', async () => {
    const alt = { orderId, messageType: 'alternative', alternativeData: { originalMedicine: 'A', suggestedMedicine: 'B', suggestedPrice: 1 } };
    expect((await send(tPatientA, alt)).status).toBe(403);
    const ok = await send(tPharmA, { ...alt, alternativeData: { ...alt.alternativeData, status: 'accepted' } });
    expect(ok.status).toBe(201);
    expect(ok.body.data.alternativeData.status).toBe('pending');
  });

  it('rejects non-https image attachments', async () => {
    const r = await send(tPatientA, { orderId, messageType: 'image', imageUrl: 'http://evil.example/x.png' });
    expect(r.status).toBe(400);
  });

  it('does not open a chat before an offer is accepted', async () => {
    expect((await send(tPatientA, { orderId: openOrderId, content: 'x' })).status).toBe(400);
    expect((await send(tPharmA, { orderId: openOrderId, content: 'x' })).status).toBe(404);
  });

  it("does not show the accepted pharmacy messages it wasn't part of", async () => {
    await Message.create({ orderId, senderId: pharmB._id, receiverId: patientA._id, senderRole: 'pharmacy', content: 'legacy stray' });
    const h = await history(tPharmA, orderId, patientA._id.toString());
    expect(h.body.data.map((m: any) => m.content)).not.toContain('legacy stray');
  });
});

// ── Socket.IO ──────────────────────────────────────────────────────────────

type Emitted = [string, unknown];
function fakeSocket(user: U | undefined) {
  const handlers: Record<string, (d: unknown) => unknown> = {};
  const emitted: Emitted[] = [];
  const broadcast: [string, string, unknown][] = [];
  const rooms = new Set<string>(['self']);
  const socket: any = {
    user: user ? { _id: user._id, role: user.role, name: user.name } : undefined,
    rooms,
    handshake: { auth: {}, headers: {} },
    on: (e: string, f: (d: unknown) => unknown) => { handlers[e] = f; },
    emit: (e: string, d: unknown) => { emitted.push([e, d]); },
    join: (r: string) => { rooms.add(r); },
    leave: (r: string) => { rooms.delete(r); },
    to: (r: string) => ({ emit: (e: string, d: unknown) => { broadcast.push([r, e, d]); } }),
  };
  const io: any = { to: (r: string) => ({ emit: (e: string, d: unknown) => { broadcast.push([r, e, d]); } }) };
  registerOrderHandlers(io, socket);
  registerChatHandlers(io, socket);
  const fire = async (event: string, data: unknown) => { await handlers[event](data); };
  return { socket, emitted, broadcast, rooms, fire };
}

describe('Socket — authentication', () => {
  const run = (handshake: any) =>
    new Promise<Error | undefined>((resolve) => socketAuth({ handshake } as any, (err) => resolve(err)));

  it('rejects a connection without a token', async () => {
    expect(await run({ auth: {}, headers: {} })).toBeInstanceOf(Error);
  });

  it('rejects a forged token', async () => {
    const forged = jwt.sign({ id: patientA._id.toString(), role: 'patient' }, 'not-the-real-secret');
    expect(await run({ auth: { token: forged }, headers: {} })).toBeInstanceOf(Error);
  });

  it('accepts a valid token', async () => {
    expect(await run({ auth: { token: tPatientA }, headers: {} })).toBeUndefined();
  });
});

describe('Socket — order room subscription', () => {
  it('lets participants join the order room', async () => {
    for (const u of [patientA, pharmA]) {
      const s = fakeSocket(u);
      await s.fire('order:join', { orderId });
      expect(s.rooms.has(`order:${orderId}`)).toBe(true);
    }
  });

  it('refuses other patients, other pharmacies and admins', async () => {
    for (const u of [patientB, pharmB, admin]) {
      const s = fakeSocket(u);
      await s.fire('order:join', { orderId });
      expect(s.rooms.has(`order:${orderId}`)).toBe(false);
      expect(s.emitted).toContainEqual(['order:error', { message: 'Order not found' }]);
    }
  });

  it('refuses injected or malformed order ids', async () => {
    const s = fakeSocket(patientA);
    await s.fire('order:join', { orderId: { $ne: null } });
    await s.fire('order:join', { orderId: 'x' });
    await s.fire('order:join', null);
    expect([...s.rooms]).toEqual(['self']);
  });
});

describe('Socket — chat events', () => {
  it('lets a participant send; the receiver is derived server-side', async () => {
    const s = fakeSocket(pharmA);
    await s.fire('chat:send-message', { orderId, receiverId: patientB._id.toString(), content: 'socket hello' });
    const saved = await Message.findOne({ content: 'socket hello' }).lean();
    expect(saved?.receiverId.toString()).toBe(patientA._id.toString());
  });

  it('refuses sends from non-participants and stores nothing', async () => {
    for (const u of [patientB, pharmB]) {
      const s = fakeSocket(u);
      await s.fire('chat:send-message', { orderId, content: `intrusion ${u.name}` });
      expect(s.emitted).toContainEqual(['error', { message: 'Chat not found' }]);
      expect(await Message.countDocuments({ content: `intrusion ${u.name}` })).toBe(0);
    }
  });

  it('only relays typing from sockets authorized into the room', async () => {
    const outsider = fakeSocket(pharmB);
    await outsider.fire('chat:start-typing', { orderId });
    expect(outsider.broadcast).toHaveLength(0);

    const member = fakeSocket(patientA);
    await member.fire('order:join', { orderId });
    await member.fire('chat:start-typing', { orderId, userId: pharmB._id.toString() });
    expect(member.broadcast).toHaveLength(1);
    const [, , payload] = member.broadcast[0] as [string, string, any];
    expect(payload.userId.toString()).toBe(patientA._id.toString());
  });

  it('only lets the accepted pharmacy send alternatives', async () => {
    const data = { orderId, originalMedicine: 'X', suggestedMedicine: 'Y-other', suggestedPrice: 2 };
    for (const u of [pharmB, patientA]) {
      const s = fakeSocket(u);
      await s.fire('chat:send-alternative', data);
    }
    expect(await Message.countDocuments({ 'alternativeData.suggestedMedicine': 'Y-other' })).toBe(0);

    await fakeSocket(pharmA).fire('chat:send-alternative', { ...data, suggestedMedicine: 'Y-ok' });
    expect(await Message.countDocuments({ 'alternativeData.suggestedMedicine': 'Y-ok' })).toBe(1);
  });

  it("only lets the order's patient answer an alternative, once", async () => {
    const alt = await Message.findOne({ 'alternativeData.suggestedMedicine': 'Y-ok' });
    const messageId = alt!._id.toString();

    const other = fakeSocket(patientB);
    await other.fire('chat:respond-alternative', { messageId, status: 'accepted' });
    const pharmacy = fakeSocket(pharmA);
    await pharmacy.fire('chat:respond-alternative', { messageId, status: 'accepted' });
    expect((await Message.findById(messageId))!.alternativeData!.status).toBe('pending');

    const owner = fakeSocket(patientA);
    await owner.fire('chat:respond-alternative', { messageId, status: 'rejected' });
    expect((await Message.findById(messageId))!.alternativeData!.status).toBe('rejected');

    await owner.fire('chat:respond-alternative', { messageId, status: 'accepted' });
    expect((await Message.findById(messageId))!.alternativeData!.status).toBe('rejected');
  });

  it('refuses to answer a non-alternative message', async () => {
    const text = await Message.findOne({ content: 'socket hello' });
    const s = fakeSocket(patientA);
    await s.fire('chat:respond-alternative', { messageId: text!._id.toString(), status: 'accepted' });
    expect(s.emitted).toContainEqual(['error', { message: 'Suggestion not found' }]);
  });
});
