import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { ObjectId } from 'mongodb';
import { OWN_IMG } from './clean.js';
import { images } from './db.js';

const MAX = 1_500_000;

export function privateIp(ip: string): boolean {
  if (ip.includes(':')) {
    const l = ip.toLowerCase();
    return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:');
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

/** Turns a profile image reference into a data: URI, or '' when it can't be done safely. */
export async function imageToDataUri(src: string): Promise<string> {
  try {
    if (!src) return '';
    if (/^data:image\/(jpeg|png|webp);base64,/.test(src)) return src.length < MAX * 1.4 ? src : '';
    if (OWN_IMG.test(src)) {
      const img = await (await images()).findOne({ _id: new ObjectId(src.split('=')[1]) });
      if (img && img.size < MAX && /^image\/(jpeg|png|webp)$/.test(img.mime)) return `data:${img.mime};base64,${Buffer.from(img.data.buffer).toString('base64')}`;
      return '';
    }
    const u = new URL(src);
    if (u.protocol !== 'https:' || u.port || u.username || !u.hostname.includes('.') || isIP(u.hostname)) return '';
    const addrs = await lookup(u.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => privateIp(a.address))) return '';
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(3500), headers: { accept: 'image/jpeg,image/png,image/webp' } });
    const mime = (r.headers.get('content-type') || '').split(';')[0].trim();
    if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(mime)) return '';
    const len = Number(r.headers.get('content-length') || 0);
    if (len > MAX) return '';
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) return '';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  }
}
