import { LuEye, LuMousePointerClick } from 'react-icons/lu';
import type { SocialProfile, Stats } from '../types';

/** Titles for link and social-icon ids, so the "top links" list can show names. */
function names(p: SocialProfile): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pg of p.pages) {
    for (const b of pg.blocks) {
      if (b.type === 'link') out[b.id] = b.title || b.url || 'Untitled link';
      if (b.type === 'socials') for (const i of b.items) out[i.id] = i.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40) || 'Social icon';
    }
  }
  return out;
}

const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function Insights({ stats, draft }: { stats: Stats | null; draft: SocialProfile }) {
  if (!stats) return null;
  const label = names(draft);
  const top = Object.entries(stats.byBlock)
    .filter(([id]) => label[id]) // links that were deleted since drop out
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const max = Math.max(1, ...stats.days.map((d) => d.views));
  const rate = stats.views ? Math.round((stats.clicks / stats.views) * 100) : 0;

  return (
    <div className="st-card in-card">
      <div className="st-head">
        <div>
          <h3>Last 30 days</h3>
          <p>Counted without cookies or personal data. Your own visits are ignored.</p>
        </div>
      </div>
      <div className="in-nums">
        <div><LuEye size={15} /><b>{stats.views}</b><span>visits</span></div>
        <div><LuMousePointerClick size={15} /><b>{stats.clicks}</b><span>clicks</span></div>
        <div><b>{rate}%</b><span>clicked</span></div>
      </div>
      <div className="in-bars" role="img" aria-label={`Visits per day for the last 30 days, ${stats.views} in total`}>
        {stats.days.map((d) => (
          <i key={d.day} title={`${short(d.day)}: ${d.views} visits, ${d.clicks} clicks`} style={{ height: `${Math.max(4, (d.views / max) * 100)}%` }} className={d.views ? 'on' : ''} />
        ))}
      </div>
      <div className="in-axis"><span>{short(stats.days[0].day)}</span><span>{short(stats.days[stats.days.length - 1].day)}</span></div>
      {top.length > 0 ? (
        <ol className="in-top">
          {top.map(([id, n]) => (
            <li key={id}>
              <span>{label[id]}</span>
              <div><i style={{ width: `${(n / top[0][1]) * 100}%` }} /></div>
              <b>{n}</b>
            </li>
          ))}
        </ol>
      ) : (
        <p className="in-empty">No clicks yet. Share your link and they will show up here.</p>
      )}
    </div>
  );
}
