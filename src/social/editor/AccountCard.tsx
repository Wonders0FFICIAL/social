import { useState } from 'react';
import { LuDownload, LuTrash2 } from 'react-icons/lu';
import { api } from '../api';

/** Download everything we store, or delete the account for good. */
export default function AccountCard({ onDeleted }: { onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function remove() {
    setBusy(true);
    setErr('');
    try {
      await api.deleteAccount();
      onDeleted();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="st-card ac-card">
      <h3>Your data</h3>
      <p className="ac-sub">Download a copy of everything stored about you, or delete it all.</p>
      <div className="ed-actions">
        <a className="ed-btn sm icon" href="/api/social/account" download="social-data.json">
          <LuDownload size={14} /><span>Download my data</span>
        </a>
        <button type="button" className="ed-btn sm icon danger" onClick={() => setOpen((o) => !o)}>
          <LuTrash2 size={14} /><span>Delete account</span>
        </button>
      </div>
      {open && (
        <div className="ac-confirm">
          <p>
            This permanently deletes your page, uploaded images, inbox messages and numbers, and frees your username.
            It cannot be undone. Type <b>DELETE</b> to confirm.
          </p>
          <input className="ed-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="DELETE" autoComplete="off" />
          {err && <div className="ed-err-sm">{err}</div>}
          <div className="ed-actions">
            <button type="button" className="ed-btn sm" onClick={() => { setOpen(false); setText(''); }}>Cancel</button>
            <button type="button" className="ed-btn sm danger" disabled={text !== 'DELETE' || busy} onClick={remove}>
              {busy ? 'Deleting…' : 'Delete everything'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
