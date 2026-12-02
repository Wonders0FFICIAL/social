import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clientKey, profiles, rateLimit, stats, upgradePages } from '../_lib/db.js';
import { getSession } from '../_lib/session.js';
import { LOOKUP_RE } from '../_lib/validate.js';

// POST /api/social/stats   public: { u: username, b?: blockId }  -> counts one visit (no b) or one click
// GET  /api/social/stats   owner:  the last 30 days
//
// Privacy: no cookies, no IP address and no browser details are stored. A visit or a click is just a
// number added to that day's total. The IP is only used (hashed, expires in a day) to stop spam.

const BOT = /bot|crawl|spider|preview|facebookexternalhit|slurp|embedly|headless/i;
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const day = (d = new Date()) => d.toISOString().slice(0, 10);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'POST') {
      const raw = req.body;
      let b: any = raw;
      if (typeof raw === 'string') {
        try { b = JSON.parse(raw); } catch { b = {}; }
      }
      b = b ?? {};
      res.setHeader('Cache-Control', 'no-store');
      if (BOT.test(String(req.headers['user-agent'] ?? ''))) return res.status(204).end();

      const username = String(b.u ?? '').toLowerCase();
      if (!LOOKUP_RE.test(username)) return res.status(204).end();
      const blockId = b.b === undefined ? '' : String(b.b);
      if (blockId && !ID.test(blockId)) return res.status(204).end();

      const ip = clientKey(req);
      const ok = blockId
        ? await rateLimit(`sc:${ip}:${username}`, 60, 3600)
        : await rateLimit(`sv:${ip}:${username}`, 3, 3600);
      if (!ok) return res.status(204).end();

      const doc = await (await profiles()).findOne({ username }, { projection: { googleSub: 1, disabled: 1, pages: 1, links: 1, homeTitle: 1 } as any });
      if (!doc || doc.disabled) return res.status(204).end();

      // owners looking at their own page don't count
      const me = await getSession(req);
      if (me?.sub === doc.googleSub) return res.status(204).end();

      if (blockId) {
        // only ids that exist on this page (links, or a social icon inside a socials block)
        const known = upgradePages(doc as any).flatMap((p) =>
          p.blocks.flatMap((x) => (x.type === 'link' ? [x.id] : x.type === 'socials' ? x.items.map((i) => i.id) : [])),
        );
        if (!known.includes(blockId)) return res.status(204).end();
      }

      const today = day();
      await (await stats()).updateOne(
        { _id: `${doc.googleSub}:${today}` },
        {
          $inc: blockId ? { [`clicks.${blockId}`]: 1 } : { views: 1 },
          $setOnInsert: { owner: doc.googleSub, day: today, createdAt: new Date() },
        },
        { upsert: true },
      );
      return res.status(204).end();
    }

    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'private, no-store');
      const session = await getSession(req);
      if (!session) return res.status(401).json({ error: 'Sign in first' });

      const since = day(new Date(Date.now() - 29 * 86400_000));
      const rows = await (await stats()).find({ owner: session.sub, day: { $gte: since } }).toArray();
      const byDay = new Map(rows.map((r) => [r.day, r]));
      const days: { day: string; views: number; clicks: number }[] = [];
      const byBlock: Record<string, number> = {};
      let views = 0;
      let clicks = 0;
      for (let i = 29; i >= 0; i--) {
        const k = day(new Date(Date.now() - i * 86400_000));
        const r = byDay.get(k);
        const c = Object.values(r?.clicks ?? {}).reduce((a, n) => a + n, 0);
        days.push({ day: k, views: r?.views ?? 0, clicks: c });
        views += r?.views ?? 0;
        clicks += c;
        for (const [id, n] of Object.entries(r?.clicks ?? {})) byBlock[id] = (byBlock[id] ?? 0) + n;
      }
      return res.status(200).json({ views, clicks, days, byBlock });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
