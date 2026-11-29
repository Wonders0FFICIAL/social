import type { VercelRequest, VercelResponse } from '@vercel/node';
import { OAuth2Client } from 'google-auth-library';
import { profiles, toPublic } from '../_lib/db.js';
import {
  AccountLimitError, MAX_ACCOUNTS, clearSession, createSession, getAccounts, getSession, removeSession, switchSession,
} from '../_lib/session.js';

const google = new OAuth2Client();

// GET    /api/social/auth                   -> the accounts signed in on this browser (max 3)
// POST   /api/social/auth  { credential }   -> verify Google sign-in, add the account and make it active
// POST   /api/social/auth  { switch: sub }  -> make another signed-in account active
// DELETE /api/social/auth[?sub=..|?all=1]   -> sign out the active account / one account / all of them
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    res.setHeader('Cache-Control', 'private, no-store');

    if (req.method === 'GET') {
      const accts = await getAccounts(req);
      const active = (await getSession(req))?.sub;
      const docs = accts.length
        ? await (await profiles())
            .find({ googleSub: { $in: accts.map((a) => a.session.sub) } }, { projection: { googleSub: 1, username: 1, displayName: 1, avatarUrl: 1 } })
            .toArray()
        : [];
      const bySub = new Map(docs.map((d) => [d.googleSub, d]));
      return res.status(200).json({
        max: MAX_ACCOUNTS,
        accounts: accts.map((a) => {
          const d = bySub.get(a.session.sub);
          return {
            id: a.session.sub,
            name: d?.displayName || a.session.name || '',
            email: a.session.email || '',
            picture: d?.avatarUrl || a.session.picture || '',
            username: d?.username ?? null,
            active: a.session.sub === active,
          };
        }),
      });
    }

    if (req.method === 'DELETE') {
      if (req.query.all) {
        clearSession(req, res);
        return res.status(200).json({ remaining: 0 });
      }
      const sub = typeof req.query.sub === 'string' && req.query.sub ? req.query.sub : undefined;
      return res.status(200).json({ remaining: await removeSession(req, res, sub) });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    if (typeof req.body?.switch === 'string') {
      const ok = await switchSession(req, res, req.body.switch);
      return ok ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'That account is not signed in here' });
    }

    const credential = req.body?.credential;
    if (typeof credential !== 'string') {
      return res.status(400).json({ error: 'Missing credential' });
    }

    let payload;
    try {
      const ticket = await google.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ error: 'Invalid Google sign-in' });
    }
    if (!payload?.sub) return res.status(401).json({ error: 'Invalid Google sign-in' });

    try {
      await createSession(req, res, {
        sub: payload.sub,
        name: payload.name,
        picture: payload.picture,
        email: payload.email_verified ? payload.email : undefined,
      });
    } catch (e) {
      if (e instanceof AccountLimitError) {
        return res.status(409).json({ error: `You can be signed in to ${MAX_ACCOUNTS} accounts at most. Sign one out first.` });
      }
      throw e;
    }
    const doc = await (await profiles()).findOne({ googleSub: payload.sub });
    return res.status(200).json({ ok: true, profile: doc ? toPublic(doc) : null });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Server error' });
  }
}
