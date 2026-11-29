import { useCallback, useEffect, useRef, useState } from 'react';
import { LuCheck, LuChevronDown, LuLogOut, LuPlus, LuX } from 'react-icons/lu';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import type { AccountInfo } from './types';

function Avatar({ a, size = 28 }: { a: Pick<AccountInfo, 'picture' | 'name' | 'email'>; size?: number }) {
  const letter = (a.name || a.email || '?').charAt(0).toUpperCase();
  return a.picture ? (
    <img className="acct-av" src={a.picture} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
  ) : (
    <span className="acct-av acct-av-fallback" style={{ width: size, height: size }}>{letter}</span>
  );
}

/**
 * Switch between up to 3 signed-in Google accounts. `inline` shows the list directly
 * (used in the mobile layout), otherwise it is an avatar button with a popover.
 */
export default function AccountMenu({
  me,
  inline,
  beforeLeave,
}: {
  me: { name?: string; picture?: string };
  inline?: boolean;
  /** return false to cancel switching (for example unsaved changes) */
  beforeLeave?: () => boolean;
}) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<AccountInfo[] | null>(null);
  const [max, setMax] = useState(3);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    api.accounts().then((r) => { setList(r.accounts); setMax(r.max); }).catch(() => setErr('Could not load your accounts.'));
  }, []);

  useEffect(() => {
    if (inline || open) load();
  }, [inline, open, load]);

  useEffect(() => {
    if (!open || inline) return;
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open, inline]);

  async function run(fn: () => Promise<{ remaining?: number } | unknown>, after: (r: any) => void) {
    if (beforeLeave && !beforeLeave()) return;
    setBusy(true);
    setErr('');
    try {
      after(await fn());
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }
  // a full reload so the editor starts clean for the other account
  const reload = () => location.assign('/edit');

  const switchTo = (a: AccountInfo) => !a.active && run(() => api.switchAccount(a.id), reload);
  const signOut = (a: AccountInfo) =>
    run(() => api.logout(a.active ? undefined : a.id), (r: { remaining: number }) => {
      if (!a.active) { setBusy(false); load(); }
      else if (r.remaining > 0) reload();
      else location.assign('/');
    });
  const signOutAll = () => run(() => api.logoutAll(), () => location.assign('/'));
  const add = () => { if (!beforeLeave || beforeLeave()) nav('/login?add=1'); };

  const panel = (
    <div className={`acct-panel${inline ? ' inline' : ''}`} role="menu">
      <div className="acct-head">Accounts <em>{list ? `${list.length} of ${max}` : ''}</em></div>
      {!list && !err && <div className="acct-note">Loading…</div>}
      {list?.map((a) => (
        <div key={a.id} className={`acct-row${a.active ? ' on' : ''}`}>
          <button type="button" className="acct-pick" onClick={() => switchTo(a)} disabled={busy} role="menuitem" aria-current={a.active ? 'true' : undefined}>
            <Avatar a={a} />
            <span className="acct-text">
              <b>{a.name || a.email || 'Account'}</b>
              <small>{a.username ? `@${a.username}` : 'No page yet'}{a.email ? ` · ${a.email}` : ''}</small>
            </span>
            {a.active && <LuCheck size={16} className="acct-check" aria-label="Current account" />}
          </button>
          <button type="button" className="acct-x" onClick={() => signOut(a)} disabled={busy} title={`Sign out ${a.name || a.email}`} aria-label={`Sign out ${a.name || a.email}`}>
            <LuX size={15} />
          </button>
        </div>
      ))}
      {err && <div className="acct-err">{err}</div>}
      <button type="button" className="acct-add" onClick={add} disabled={busy || !list || list.length >= max}>
        <LuPlus size={15} />
        {list && list.length >= max ? `Limit of ${max} accounts reached` : 'Add another account'}
      </button>
      {list && list.length > 1 && (
        <button type="button" className="acct-all" onClick={signOutAll} disabled={busy}>
          <LuLogOut size={14} /> Sign out of all
        </button>
      )}
    </div>
  );

  if (inline) return <div className="acct inline">{panel}</div>;

  return (
    <div className="acct" ref={box}>
      <button type="button" className="acct-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} title="Accounts">
        <Avatar a={{ picture: me.picture ?? '', name: me.name ?? '', email: '' }} size={26} />
        <LuChevronDown size={14} />
      </button>
      {open && panel}
    </div>
  );
}
