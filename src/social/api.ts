import type { AccountInfo, Me, SocialProfile, InboxMessage, AdminReport, Stats } from './types';

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.error || `Request failed (${r.status})`);
  return data as T;
}

const post = <T,>(url: string, body: unknown) =>
  req<T>(url, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  me: () => req<Me>('/api/social/me'),
  login: (credential: string) => post<{ ok: true }>('/api/social/auth', { credential }),
  /** signs out one account (default: the active one); `remaining` is how many are still signed in */
  logout: (sub?: string) => req<{ remaining: number }>(`/api/social/auth${sub ? `?sub=${encodeURIComponent(sub)}` : ''}`, { method: 'DELETE' }),
  logoutAll: () => req<{ remaining: number }>('/api/social/auth?all=1', { method: 'DELETE' }),
  accounts: () => req<{ max: number; accounts: AccountInfo[] }>('/api/social/auth'),
  switchAccount: (sub: string) => post<{ ok: true }>('/api/social/auth', { switch: sub }),
  get: (username: string) =>
    req<{ profile: SocialProfile }>(`/api/social/profile?username=${encodeURIComponent(username)}`),
  save: (profile: SocialProfile) =>
    req<{ profile: SocialProfile }>('/api/social/profile', { method: 'PUT', body: JSON.stringify(profile) }),

  stats: () => req<Stats>('/api/social/stats'),
  /** counts a visit (no block id) or a click; fire-and-forget, never throws */
  track: (u: string, b?: string) => {
    try {
      const body = JSON.stringify(b ? { u, b } : { u });
      if (!navigator.sendBeacon?.('/api/social/stats', new Blob([body], { type: 'application/json' }))) {
        void fetch('/api/social/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
      }
    } catch {
      /* statistics must never break a page */
    }
  },
  deleteAccount: () => req<{ ok: true; remaining: number }>('/api/social/account', { method: 'DELETE', body: JSON.stringify({ confirm: 'DELETE' }) }),

  /** base64 (no prefix) -> stored image url */
  upload: (mime: string, data: string) => post<{ url: string; size: number }>('/api/social/img', { mime, data }),

  contact: (b: {
    username: string;
    blockId: string;
    email: string;
    name?: string;
    message?: string;
    website?: string;
  }) => post<{ ok: true }>('/api/social/contact', b),
  inbox: () => req<{ messages: InboxMessage[] }>('/api/social/contact'),
  deleteMessage: (id: string) => req<null>(`/api/social/contact?id=${id}`, { method: 'DELETE' }),
  clearInbox: () => req<null>('/api/social/contact?all=1', { method: 'DELETE' }),

  report: (b: { username: string; reason: string; details: string }) =>
    post<{ ok: true }>('/api/social/report', b),

  admin: () =>
    req<{ reports: AdminReport[]; disabled: { username: string; displayName: string }[]; totalPages: number }>(
      '/api/social/admin',
    ),
  adminFind: (q: string) =>
    req<{ found: { username: string; displayName: string; disabled: boolean; open: number } | null }>(
      `/api/social/admin?q=${encodeURIComponent(q)}`,
    ),
  adminView: (username: string) =>
    req<{
      profile: SocialProfile | null;
      disabled: boolean;
      reports: { reason: string; details: string; status: string; createdAt: string }[];
    }>(`/api/social/admin?view=${encodeURIComponent(username)}`),
  adminAct: (action: 'disable' | 'enable' | 'dismiss' | 'delete', username: string) =>
    post<{ ok: true }>('/api/social/admin', { action, username }),
};
