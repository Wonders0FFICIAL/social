import type { VercelRequest, VercelResponse } from '@vercel/node';
import { profiles, toPublic } from './_lib/db.js';
import { imageToDataUri } from './_lib/imgfetch.js';
import { renderOgCard } from './_lib/ogcard.js';
import { LOOKUP_RE } from './_lib/validate.js';

// GET /api/og?u=<username> -> 1200x630 PNG link-preview card
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const username = String(req.query.u ?? '').toLowerCase();
    if (!LOOKUP_RE.test(username)) return res.status(404).end();

    const doc = await (await profiles()).findOne({ username });
    if (!doc || doc.disabled) return res.status(404).end();
    const p = toPublic(doc);

    // Images are fetched through a guarded helper (own uploads, or public https images only).
    const [avatar, bg] = await Promise.all([
      imageToDataUri(p.avatarUrl),
      p.theme.bgType === 'image' ? imageToDataUri(p.theme.bgImage) : Promise.resolve(''),
    ]);
    const links: string[] = [];
    for (const b of p.pages[0]?.blocks ?? []) {
      if (b.hidden) continue;
      if (b.type === 'link' && b.title) links.push(b.title);
      if (links.length >= 3) break;
    }

    const png = await renderOgCard({
      username: p.username,
      displayName: p.displayName,
      bio: p.bio,
      theme: p.theme,
      avatar,
      bg,
      links,
      host: String(req.headers['x-forwarded-host'] || req.headers.host || 'social.jrofficial.org'),
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(png);
  } catch (e) {
    console.error(e);
    return res.status(500).end();
  }
}
