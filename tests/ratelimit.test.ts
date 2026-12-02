import { beforeEach, describe, expect, it, vi } from 'vitest';

// a tiny in-memory stand-in for the rate-limit collection
const rows: { key: string; createdAt: Date }[] = [];
const col = {
  countDocuments: async (q: { key: string; createdAt: { $gt: Date } }) => rows.filter((r) => r.key === q.key && r.createdAt > q.createdAt.$gt).length,
  insertOne: async (d: { key: string; createdAt: Date }) => void rows.push(d),
  createIndex: async () => 'ok',
};
vi.mock('mongodb', () => ({
  MongoClient: class {
    connect = async () => this;
    db = () => ({ collection: () => col });
  },
}));

beforeEach(() => {
  process.env.MONGODB_URI = 'mongodb://test';
  rows.length = 0;
});

describe('rateLimit', () => {
  it('allows up to the limit, then refuses', async () => {
    const { rateLimit } = await import('../api/_lib/db');
    expect(await rateLimit('k', 2, 60)).toBe(true);
    expect(await rateLimit('k', 2, 60)).toBe(true);
    expect(await rateLimit('k', 2, 60)).toBe(false);
  });
  it('counts keys separately and forgets old hits', async () => {
    const { rateLimit } = await import('../api/_lib/db');
    expect(await rateLimit('a', 1, 60)).toBe(true);
    expect(await rateLimit('b', 1, 60)).toBe(true);
    rows.find((r) => r.key === 'a')!.createdAt = new Date(Date.now() - 120_000);
    expect(await rateLimit('a', 1, 60)).toBe(true);
  });
  it('hashes the client address instead of keeping it', async () => {
    const { clientKey } = await import('../api/_lib/db');
    const k = clientKey({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' } });
    expect(k).toMatch(/^[a-f0-9]{16}$/);
    expect(k).not.toContain('203');
    expect(clientKey({ headers: { 'x-forwarded-for': '203.0.113.10' } })).not.toBe(k);
  });
});
