import { useCallback, useEffect, useState } from 'react';
import { LuArrowLeft, LuBan, LuCheck, LuEye, LuFlag, LuSearch, LuShieldCheck, LuTrash2, LuX } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { api } from './api';
import './admin.css';
import Logo from './Logo';
import PhoneFrame from './PhoneFrame';
import ProfileScreen from './ProfileScreen';
import type { SocialProfile } from './types';

type Act = 'disable' | 'enable' | 'dismiss' | 'delete';
type Report = { username: string; count: number; latest: string; reasons: string[]; details: string[]; displayName: string; exists: boolean; disabled: boolean };
type Disabled = { username: string; displayName: string };
type Found = { username: string; displayName: string; disabled: boolean; open: number };
type View = { profile: SocialProfile | null; disabled: boolean; reports: { reason: string; details: string; status: string; createdAt: string }[] };
type Tab = 'reports' | 'disabled' | 'lookup';
type Load =
  | { s: 'loading' }
  | { s: 'denied'; info: string }
  | { s: 'failed'; info: string }
  | { s: 'ok'; reports: Report[]; disabled: Disabled[]; total: number; raw: string };

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const when = (d: string) => {
  const t = new Date(d);
  return isNaN(+t) ? '' : t.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// Server data is untrusted shape-wise: coerce everything so rendering can never throw.
function normalise(j: any): { reports: Report[]; disabled: Disabled[]; total: number } {
  return {
    reports: arr(j?.reports).map((r: any) => ({
      username: str(r?.username),
      count: Number(r?.count) || 0,
      latest: str(r?.latest),
      reasons: arr(r?.reasons).map(str).filter(Boolean),
      details: arr(r?.details).map(str).filter(Boolean),
      displayName: str(r?.displayName),
      exists: r?.exists !== false,
      disabled: r?.disabled === true,
    })).filter((r) => r.username),
    disabled: arr(j?.disabled).map((d: any) => ({ username: str(d?.username), displayName: str(d?.displayName) })).filter((d) => d.username),
    total: Number(j?.totalPages) || 0,
  };
}

export default function AdminPage() {
  const [data, setData] = useState<Load>({ s: 'loading' });
  const [tab, setTab] = useState<Tab>('reports');
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Found | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [peek, setPeek] = useState<{ username: string; view: View | null; failed?: boolean } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/social/admin', { credentials: 'same-origin', cache: 'no-store' });
      const text = await r.text();
      if (r.status === 401 || r.status === 403) return setData({ s: 'denied', info: `HTTP ${r.status}` });
      if (!r.ok) return setData({ s: 'failed', info: `HTTP ${r.status}: ${text.slice(0, 200)}` });
      let j: unknown;
      try {
        j = JSON.parse(text);
      } catch {
        return setData({ s: 'failed', info: `Response was not JSON: ${text.slice(0, 200)}` });
      }
      setData({ s: 'ok', ...normalise(j), raw: text.slice(0, 2000) });
    } catch (e) {
      setData({ s: 'failed', info: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    document.title = 'Moderation · social';
    load();
  }, [load]);

  useEffect(() => {
    if (!peek && !confirm) return;
    const f = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirm) setConfirm(null);
      else setPeek(null);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [peek, confirm]);

  async function act(action: Act, username: string) {
    setBusy(true);
    setErr('');
    try {
      await api.adminAct(action, username);
      await load();
      if (found?.username === username) setFound((await api.adminFind(username).catch(() => null))?.found ?? undefined);
      if (peek?.username === username) {
        if (action === 'delete') setPeek(null);
        else setPeek({ username, view: (await api.adminView(username).catch(() => null)) as View | null });
      }
    } catch (e) {
      setErr((e as Error).message || 'That did not work. Try again.');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  async function review(username: string) {
    setPeek({ username, view: null });
    try {
      setPeek({ username, view: (await api.adminView(username)) as View });
    } catch {
      setPeek({ username, view: null, failed: true });
    }
  }

  async function find(e: React.FormEvent) {
    e.preventDefault();
    const name = q.trim().replace(/^@/, '').toLowerCase();
    if (!name) return;
    setFound(undefined);
    try {
      setFound((await api.adminFind(name)).found);
    } catch {
      setFound(null);
    }
  }

  if (data.s === 'loading') {
    return <div className="mod"><div className="mod-center"><p>Loading…</p></div></div>;
  }
  if (data.s === 'denied' || data.s === 'failed') {
    const denied = data.s === 'denied';
    return (
      <div className="mod">
        <div className="mod-center">
          <Logo size={36} />
          <h2>{denied ? 'Not authorized' : 'Could not load moderation'}</h2>
          <p>
            {denied
              ? 'This page is for site admins. If you just added your email to ADMIN_EMAILS, sign out and sign back in.'
              : 'The server did not answer as expected.'}
          </p>
          <p>{data.info}</p>
          <div className="mod-acts" style={{ justifyContent: 'center' }}>
            {!denied && <button className="mod-btn primary" onClick={() => { setData({ s: 'loading' }); load(); }}>Try again</button>}
            <Link className="mod-btn" to="/edit">Back to editor</Link>
          </div>
        </div>
      </div>
    );
  }

  const { reports, disabled, total, raw } = data;
  const Acts = ({ u, isDisabled, review: showReview = true, dismiss = false }: { u: string; isDisabled: boolean; review?: boolean; dismiss?: boolean }) => (
    <div className="mod-acts">
      {showReview && <button className="mod-btn" onClick={() => review(u)}><LuEye size={15} />Review</button>}
      {dismiss && <button className="mod-btn" disabled={busy} onClick={() => act('dismiss', u)}><LuX size={15} />Dismiss</button>}
      {isDisabled ? (
        <button className="mod-btn" disabled={busy} onClick={() => act('enable', u)}><LuCheck size={15} />Enable</button>
      ) : (
        <button className="mod-btn" disabled={busy} onClick={() => act('disable', u)}><LuBan size={15} />Disable</button>
      )}
      <button className="mod-btn danger icon" disabled={busy} onClick={() => setConfirm(u)} aria-label={`Delete @${u}`}><LuTrash2 size={15} /></button>
    </div>
  );

  return (
    <div className="mod">
      <header className="mod-bar">
        <Link className="mod-brand" to="/"><Logo size={28} /><b>Moderation</b></Link>
        <Link className="mod-btn" to="/edit"><LuArrowLeft size={15} />Editor</Link>
      </header>

      <main className="mod-main">
        <div className="mod-stats">
          <div className="mod-stat"><b>{reports.length}</b><span>reported</span></div>
          <div className="mod-stat"><b>{disabled.length}</b><span>disabled</span></div>
          <div className="mod-stat"><b>{total}</b><span>pages</span></div>
        </div>

        <div className="mod-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'reports'} onClick={() => setTab('reports')}>
            Reports {reports.length > 0 && <span className="mod-pill">{reports.length}</span>}
          </button>
          <button role="tab" aria-selected={tab === 'disabled'} onClick={() => setTab('disabled')}>
            Disabled {disabled.length > 0 && <span className="mod-pill grey">{disabled.length}</span>}
          </button>
          <button role="tab" aria-selected={tab === 'lookup'} onClick={() => setTab('lookup')}>Look up</button>
        </div>

        {err && <div className="mod-err">{err}</div>}

        {tab === 'reports' && (
          <section className="mod-card">
            {reports.length === 0 && <div className="mod-empty"><LuShieldCheck size={26} color="#16a34a" /><b>All clear</b>No open reports right now.</div>}
            {reports.map((r) => (
              <article key={r.username} className="mod-item">
                <div className="mod-row">
                  <div className="mod-who">
                    <b>@{r.username}</b>
                    <small>
                      <LuFlag size={11} /> {r.count} report{r.count === 1 ? '' : 's'}
                      {when(r.latest) ? ` · latest ${when(r.latest)}` : ''}
                      {r.displayName ? ` · ${r.displayName}` : ''}
                      {!r.exists ? ' · page deleted' : r.disabled ? ' · disabled' : ''}
                    </small>
                  </div>
                  {r.exists ? (
                    <Acts u={r.username} isDisabled={r.disabled} dismiss />
                  ) : (
                    <div className="mod-acts"><button className="mod-btn" disabled={busy} onClick={() => act('dismiss', r.username)}><LuX size={15} />Dismiss</button></div>
                  )}
                </div>
                {r.reasons.length > 0 && <div className="mod-tags">{r.reasons.map((x) => <span key={x}>{x}</span>)}</div>}
                {r.details.slice(0, 3).map((d, i) => <p key={i} className="mod-quote">“{d}”</p>)}
              </article>
            ))}
          </section>
        )}

        {tab === 'disabled' && (
          <section className="mod-card">
            {disabled.length === 0 && <div className="mod-empty"><b>Nothing disabled</b>Pages you disable show up here.</div>}
            {disabled.map((d) => (
              <article key={d.username} className="mod-item">
                <div className="mod-row">
                  <div className="mod-who"><b>@{d.username}</b>{d.displayName && <small>{d.displayName}</small>}</div>
                  <Acts u={d.username} isDisabled />
                </div>
              </article>
            ))}
          </section>
        )}

        {tab === 'lookup' && (
          <section className="mod-card">
            <form className="mod-find" onSubmit={find}>
              <input placeholder="username" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Username" autoCapitalize="none" autoCorrect="off" />
              <button className="mod-btn primary"><LuSearch size={15} />Find</button>
            </form>
            {found === null && <div className="mod-empty" style={{ paddingTop: 8 }}>No page with that username.</div>}
            {found && (
              <article className="mod-item">
                <div className="mod-row">
                  <div className="mod-who">
                    <b>@{found.username}</b>
                    <small>{found.displayName} · {found.disabled ? 'disabled' : 'live'}{found.open ? ` · ${found.open} open report${found.open === 1 ? '' : 's'}` : ''}</small>
                  </div>
                  <Acts u={found.username} isDisabled={found.disabled} />
                </div>
              </article>
            )}
          </section>
        )}

        <details className="mod-diag">
          <summary>Technical details</summary>
          <pre>{raw}</pre>
        </details>
      </main>

      {peek && (
        <div className="mod-back" onClick={() => setPeek(null)}>
          <div className="mod-dlg wide" role="dialog" aria-modal="true" aria-label={`Review @${peek.username}`} onClick={(e) => e.stopPropagation()}>
            <button className="mod-x" onClick={() => setPeek(null)} aria-label="Close"><LuX size={18} /></button>
            <h3>@{peek.username}</h3>
            {!peek.view && !peek.failed && <p>Loading…</p>}
            {peek.failed && <p>Could not load this page.</p>}
            {peek.view && (
              <div className="mod-peek">
                <div className="mod-peek-phone">
                  {peek.view.profile ? (
                    <PhoneFrame scale={0.6}><ProfileScreen profile={peek.view.profile} preview /></PhoneFrame>
                  ) : (
                    <p>This page no longer exists.</p>
                  )}
                </div>
                <div className="mod-peek-side">
                  <p>Links are not clickable here. Admins can see disabled pages.</p>
                  <h4>Reports ({arr(peek.view.reports).length})</h4>
                  <ul className="mod-reps">
                    {arr(peek.view.reports).map((x: any, i) => (
                      <li key={i} className={str(x?.status)}>
                        <b>{str(x?.reason)}</b> <small>{when(str(x?.createdAt))} · {str(x?.status)}</small>
                        {str(x?.details) && <p>“{str(x.details)}”</p>}
                      </li>
                    ))}
                  </ul>
                  {peek.view.profile && <Acts u={peek.username} isDisabled={peek.view.disabled} review={false} dismiss />}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {confirm && (
        <div className="mod-back" style={{ zIndex: 60 }} onClick={() => setConfirm(null)}>
          <div className="mod-dlg" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Delete @{confirm}?</h3>
            <p>This permanently removes the page, its uploaded images and its inbox. It cannot be undone. Disabling is reversible.</p>
            <div className="mod-acts" style={{ justifyContent: 'flex-end' }}>
              <button className="mod-btn" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="mod-btn danger" disabled={busy} onClick={() => act('delete', confirm)}>Delete forever</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
