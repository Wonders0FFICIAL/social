import { SignJWT, jwtVerify } from 'jose';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const COOKIE = 'jr_social';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface Session {
  sub: string;
  name?: string;
  picture?: string;
  email?: string;
}

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set (32+ characters)');
  }
  return new TextEncoder().encode(secret);
}

function cookieFlags(req: VercelRequest) {
  const local = (req.headers.host || '').startsWith('localhost');
  return `HttpOnly; SameSite=Lax; Path=/${local ? '' : '; Secure'}`;
}

export const MAX_ACCOUNTS = 3;
const ALL = 'jr_social_all'; // every signed-in account's token ("~" separated), so people can switch

function readCookie(req: VercelRequest, name: string): string {
  const m = (req.headers.cookie || '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return m ? m.slice(name.length + 1) : '';
}

async function verify(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      name: typeof payload.name === 'string' ? payload.name : undefined,
      picture: typeof payload.picture === 'string' ? payload.picture : undefined,
      email: typeof payload.email === 'string' ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}

export interface Account {
  token: string;
  session: Session;
}

/** Every valid account on this browser (the active one first), at most MAX_ACCOUNTS. */
export async function getAccounts(req: VercelRequest): Promise<Account[]> {
  const active = readCookie(req, COOKIE);
  const tokens = [active, ...readCookie(req, ALL).split('~')].filter(Boolean);
  const out: Account[] = [];
  for (const token of tokens) {
    const session = await verify(token);
    if (session && !out.some((a) => a.session.sub === session.sub)) out.push({ token, session });
  }
  return out.slice(0, MAX_ACCOUNTS);
}

function setCookies(req: VercelRequest, res: VercelResponse, active: string | null, all: string[]) {
  const flags = cookieFlags(req);
  res.setHeader('Set-Cookie', [
    active ? `${COOKIE}=${active}; Max-Age=${MAX_AGE}; ${flags}` : `${COOKIE}=; Max-Age=0; ${flags}`,
    all.length ? `${ALL}=${all.join('~')}; Max-Age=${MAX_AGE}; ${flags}` : `${ALL}=; Max-Age=0; ${flags}`,
  ]);
}

export class AccountLimitError extends Error {}

/** Signs in (and makes active) one more account. Throws AccountLimitError past the limit. */
export async function createSession(req: VercelRequest, res: VercelResponse, s: Session) {
  const token = await new SignJWT({ name: s.name, picture: s.picture, email: s.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(s.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
  const others = (await getAccounts(req)).filter((a) => a.session.sub !== s.sub);
  if (others.length >= MAX_ACCOUNTS) throw new AccountLimitError('limit');
  setCookies(req, res, token, [token, ...others.map((a) => a.token)]);
}

/** Makes another signed-in account the active one. */
export async function switchSession(req: VercelRequest, res: VercelResponse, sub: string): Promise<boolean> {
  const accts = await getAccounts(req);
  const target = accts.find((a) => a.session.sub === sub);
  if (!target) return false;
  setCookies(req, res, target.token, accts.map((a) => a.token));
  return true;
}

/** Signs one account out (default: the active one). Returns how many remain. */
export async function removeSession(req: VercelRequest, res: VercelResponse, sub?: string): Promise<number> {
  const accts = await getAccounts(req);
  const target = sub ?? accts[0]?.session.sub;
  const rest = accts.filter((a) => a.session.sub !== target);
  const activeSub = (await getSession(req))?.sub;
  const keepActive = rest.find((a) => a.session.sub === activeSub) ?? rest[0];
  setCookies(req, res, keepActive?.token ?? null, rest.map((a) => a.token));
  return rest.length;
}

export function clearSession(req: VercelRequest, res: VercelResponse) {
  setCookies(req, res, null, []);
}

export async function getSession(req: VercelRequest): Promise<Session | null> {
  const token = readCookie(req, COOKIE);
  return token ? verify(token) : null;
}

/** Admins are Google accounts listed in the ADMIN_EMAILS env var (comma separated). */
export function isAdmin(s: Session | null): boolean {
  const list = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return !!s?.email && list.includes(s.email.toLowerCase());
}
