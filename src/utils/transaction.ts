import mongoose, { ClientSession } from 'mongoose';
import { logger } from './logger';

let supported: boolean | null = null;

/**
 * Multi-document transactions need a replica set or sharded cluster. A
 * standalone mongod (what the production Docker Compose runs) rejects them,
 * so check once and cache the answer.
 */
export async function transactionsSupported(): Promise<boolean> {
  if (supported !== null) return supported;
  try {
    const db = mongoose.connection.db;
    if (!db) return false;
    const hello = await db.admin().command({ hello: 1 });
    supported = Boolean(hello.setName) || hello.msg === 'isdbgrid';
  } catch (err) {
    logger.warn('Could not detect MongoDB transaction support; using single-document atomic updates.', err);
    supported = false;
  }
  return supported;
}

/** Test hook: forget the cached answer (e.g. after reconnecting). */
export function resetTransactionSupportCache(): void {
  supported = null;
}

/**
 * Runs `fn` inside a transaction when the deployment supports one, otherwise
 * without a session. `fn` must be written so it is still correct without a
 * transaction (each step a conditional single-document update), the
 * transaction only adds all-or-nothing on top.
 */
export async function withTransactionIfSupported<T>(fn: (session?: ClientSession) => Promise<T>): Promise<T> {
  if (!(await transactionsSupported())) return fn(undefined);

  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
