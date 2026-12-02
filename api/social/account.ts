import type { VercelRequest, VercelResponse } from '@vercel/node';
import { images, messages, profiles, stats, toPublic } from '../_lib/db.js';
import { clearSession, getSession, removeSession } from '../_lib/session.js';

// GET    /api/social/account   -> a JSON copy of everything stored about me (download)
// DELETE /api/social/account   -> delete my page, uploads, inbox and numbers, then sign this account out
//        body: { confirm: "DELETE" }
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const session = await getSession(req);
    if (!session) return res.status(401).json({ error: 'Sign in first' });
    res.setHeader('Cache-Control', 'private, no-store');

    if (req.method === 'GET') {
      const doc = await (await profiles()).findOne({ googleSub: session.sub });
      const inbox = await (await messages()).find({ owner: session.sub }).sort({ createdAt: -1 }).toArray();
      const imgs = await (await images())
        .find({ owner: session.sub }, { projection: { data: 0 } })
        .toArray();
      const days = await (await stats()).find({ owner: session.sub }).sort({ day: 1 }).toArray();

      const out = {
        exportedAt: new Date().toISOString(),
        account: { name: session.name ?? null, email: session.email ?? null, picture: session.picture ?? null },
        page: doc
          ? {
              ...toPublic(doc),
              createdAt: doc.createdAt,
              updatedAt: doc.updatedAt,
              disabled: doc.disabled === true,
            }
          : null,
        inbox: inbox.map((m) => ({
          form: m.blockTitle, email: m.email, name: m.name, message: m.message, receivedAt: m.createdAt,
        })),
        uploads: imgs.map((i) => ({ url: `/api/social/img?id=${i._id.toString()}`, type: i.mime, bytes: i.size, uploadedAt: i.createdAt })),
        dailyNumbers: days.map((d) => ({ day: d.day, views: d.views, clicks: d.clicks })),
      };
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="social-data.json"');
      return res.status(200).send(JSON.stringify(out, null, 2));
    }

    if (req.method === 'DELETE') {
      const b = typeof req.body === 'string' ? safeJson(req.body) : req.body;
      if (b?.confirm !== 'DELETE') return res.status(400).json({ error: 'Type DELETE to confirm' });

      await Promise.all([
        (await profiles()).deleteMany({ googleSub: session.sub }),
        (await images()).deleteMany({ owner: session.sub }),
        (await messages()).deleteMany({ owner: session.sub }),
        (await stats()).deleteMany({ owner: session.sub }),
      ]);
      // sign out just this account; other accounts on the browser stay signed in
      const remaining = await removeSession(req, res, session.sub);
      if (remaining === 0) clearSession(req, res);
      return res.status(200).json({ ok: true, remaining });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}

function safeJson(s: string): any {
  try { return JSON.parse(s); } catch { return null; }
}
