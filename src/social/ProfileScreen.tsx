import { useRef, useState } from 'react';
import { FaCheck, FaPlay } from 'react-icons/fa6';
import { api } from './api';
import { parseEmbed } from './embed';
import { autoIconFor, hostOf, Icon, iconName } from './icons';
import { CARD_RADIUS, effectiveTheme, FONTS, imageLayer, RADIUS, themeVars } from './themes';
import type {
  Block,
  ContactBlock,
  GalleryBlock,
  LinkBlock,
  Theme,
  SocialPage,
  SocialProfile,
} from './types';

/* ---------------- icons on links ---------------- */

function LinkIcon({ icon, url, size = 20 }: { icon: string; url: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (icon === 'none') return null;

  const nm = iconName(icon);
  if (nm) return <span className="sl-ico"><Icon name={nm} size={size} /></span>;
  if (icon) {
    return (
      <span className="sl-ico">
        <img className="sl-thumb" src={icon} alt="" referrerPolicy="no-referrer" loading="lazy" />
      </span>
    );
  }
  const auto = autoIconFor(url);
  if (auto) return <span className="sl-ico"><Icon name={auto} size={size} /></span>;

  const host = hostOf(url);
  if (host && !broken) {
    return (
      <span className="sl-ico">
        <img
          className="sl-favicon"
          src={`https://www.google.com/s2/favicons?domain=${host}&sz=64`}
          alt=""
          onError={() => setBroken(true)}
        />
      </span>
    );
  }
  return <span className="sl-ico"><Icon name="link" size={size} /></span>;
}

/* ---------------- blocks ---------------- */

interface Ctx {
  /** theme the current page is drawn with */
  theme: Theme;
  preview?: boolean;
  /** landing-page example: links work, forms never send */
  demo?: boolean;
  username: string;
  open: (src: string, caption: string) => void;
  /** called with a link / social icon id when a visitor clicks it (public page only) */
  track?: (id: string) => void;
}

const linkProps = (url: string, preview?: boolean, track?: () => void) => ({
  href: url || undefined,
  target: url.startsWith('http') ? '_blank' : undefined,
  rel: 'noopener noreferrer nofollow ugc',
  onClick: preview ? (e: React.MouseEvent) => e.preventDefault() : track,
});

function linkLook(b: LinkBlock, ctx: Ctx, defaultAlign: 'left' | 'center') {
  const st = b.style ?? {};
  const th = ctx.theme;
  const css: Record<string, string> = {};
  if (st.btnColor) css['--btn'] = st.btnColor;
  if (st.btnTextColor) css['--btn-text'] = st.btnTextColor;
  if (st.btnBorder || st.btnColor) css['--btn-border'] = st.btnBorder || st.btnColor!;
  if (st.descColor) css['--desc'] = st.descColor;
  if (st.iconColor) css['--ico'] = st.iconColor;
  if (st.btnShape) {
    css['--radius'] = RADIUS[st.btnShape];
    css['--radius-card'] = CARD_RADIUS[st.btnShape];
  }
  return {
    style: Object.keys(css).length ? (css as React.CSSProperties) : undefined,
    'data-btn': st.btnStyle ?? th.btnStyle,
    'data-shadow': st.btnShadow ?? th.btnShadow,
    'data-anim': st.anim ?? th.anim,
    'data-size': st.size ?? 'md',
    'data-talign': st.textAlign ?? defaultAlign,
    'data-narrow': st.width && st.width < 100 ? '1' : undefined,
    'data-custom': st.btnColor || st.btnTextColor || st.btnBorder ? '1' : undefined,
    'data-text': st.btnTextColor ? '1' : undefined,
  };
}

/** Narrower-than-column blocks: a wrapper that sets the width and where it sits. */
const FRAME_R = { none: '0', sm: '8px', md: '14px', lg: '24px' } as const;
function Sized({
  width, place, radius, border, children,
}: { width?: number; place?: 'left' | 'center' | 'right'; radius?: keyof typeof FRAME_R; border?: string; children: React.ReactNode }) {
  const looked = !!radius || !!border;
  const vars: Record<string, string> = {};
  if (radius) vars['--fr'] = FRAME_R[radius];
  if (border) vars['--fb'] = border;
  if ((!width || width >= 100) && !looked) return <>{children}</>;
  const m = place === 'left' ? '0 auto 0 0' : place === 'right' ? '0 0 0 auto' : '0 auto';
  const narrow = !!width && width < 100;
  return (
    <div
      className={`sl-sized${looked ? ' sl-looked' : ''}`}
      data-b={border ? '1' : undefined}
      style={{ ...(narrow ? { width: `${width}%`, margin: m } : {}), ...vars } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

function LinkView({ b, ctx }: { b: LinkBlock; ctx: Ctx }) {
  return (
    <Sized width={b.style?.width} place={b.style?.place}>
      <LinkInner b={b} ctx={ctx} />
    </Sized>
  );
}

function LinkInner({ b, ctx }: { b: LinkBlock; ctx: Ctx }) {
  const text = (
    <span className="sl-link-text">
      <b>{b.title || 'Untitled'}</b>
      {b.subtitle && <small>{b.subtitle}</small>}
    </span>
  );

  if (b.variant === 'featured') {
    const look = linkLook(b, ctx, 'left');
    return (
      <a
        {...linkProps(b.url, ctx.preview, () => ctx.track?.(b.id))}
        {...look}
        className={`sl-featured${b.image ? ' has-img' : ''}`}
        style={{
          ...look.style,
          ...(b.image ? { backgroundImage: `linear-gradient(transparent 35%, rgba(0,0,0,.72)), url(${JSON.stringify(b.image)})` } : {}),
        }}
      >
        <span className="sl-featured-body">
          <LinkIcon icon={b.icon} url={b.url} size={22} />
          {text}
        </span>
      </a>
    );
  }

  if (b.variant === 'card') {
    return (
      <a {...linkProps(b.url, ctx.preview, () => ctx.track?.(b.id))} {...linkLook(b, ctx, 'left')} className="sl-cardlink">
        {b.image && <img className="sl-card-img" src={b.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}
        <span className="sl-card-body">
          <LinkIcon icon={b.icon} url={b.url} />
          {text}
        </span>
      </a>
    );
  }

  return (
    <a {...linkProps(b.url, ctx.preview, () => ctx.track?.(b.id))} {...linkLook(b, ctx, 'center')} className={`sl-link${b.icon === 'none' ? ' noicon' : ''}`}>
      <LinkIcon icon={b.icon} url={b.url} />
      {text}
    </a>
  );
}

function GalleryView({ b, ctx }: { b: GalleryBlock; ctx: Ctx }) {
  if (b.images.length === 0) return ctx.preview ? <div className="sl-empty">Add photos to this gallery</div> : null;
  return (
    <div className={`sl-gallery ${b.layout}`}>
      {b.images.map((g) => (
        <button key={g.id} className="sl-gal-item" onClick={() => ctx.open(g.src, g.caption)}>
          <img src={g.src} alt={g.caption} loading="lazy" referrerPolicy="no-referrer" />
          {g.caption && <span>{g.caption}</span>}
        </button>
      ))}
    </div>
  );
}

const SPOTIFY_H = { sm: 80, md: 152, lg: 352 } as const;

function EmbedCard({ url, preview, size }: { url: string; preview?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const info = parseEmbed(url);
  const [play, setPlay] = useState(false);
  if (!info) return preview ? <div className="sl-empty">Paste a video, post or song link</div> : null;

  const allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write';
  const sandbox = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-forms';
  const narrow = info.width ? { maxWidth: info.width } : undefined;

  // Instagram profiles can't be embedded: show a follow card
  if (info.card) {
    return (
      <a className="sl-cardlink sl-profilecard" href={info.href} target="_blank" rel="noopener noreferrer">
        <span className="sl-profilecard-ic"><Icon name="instagram" size={22} /></span>
        <span className="sl-link-text">
          <b>@{info.id}</b>
          <small>Follow on Instagram</small>
        </span>
      </a>
    );
  }

  const openLink = info.href && (
    <a className="sl-embed-open" href={info.href} target="_blank" rel="noopener noreferrer">
      Open on {info.provider === 'youtube' ? 'YouTube' : info.provider === 'instagram' ? 'Instagram' : info.provider === 'tiktok' ? 'TikTok' : info.provider}
    </a>
  );

  // YouTube: thumbnail first, player loads on click (faster, more private). Shorts are portrait.
  if (info.provider === 'youtube' && !play) {
    return (
      <div className="sl-embed-wrap" style={narrow}>
        <button
          className="sl-embed sl-yt"
          style={{ aspectRatio: info.vertical ? '9 / 16' : '16 / 9' }}
          onClick={() => setPlay(true)}
          aria-label="Play video"
        >
          <img src={info.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" />
          <span className="sl-play"><FaPlay size={18} /></span>
        </button>
      </div>
    );
  }

  // Instagram: tap to load (its embed script is heavy), with a plain link as a fallback
  if (info.provider === 'instagram' && !play) {
    return (
      <div className="sl-embed-wrap" style={narrow}>
        <button className="sl-embed sl-igfacade" style={{ height: 150 }} onClick={() => setPlay(true)}>
          <Icon name="instagram" size={28} />
          <b>Instagram post</b>
          <small>Tap to load</small>
        </button>
        {openLink}
      </div>
    );
  }

  return (
    <div className="sl-embed-wrap" style={narrow}>
      <div
        className="sl-embed"
        style={info.vertical ? { aspectRatio: '9 / 16' } : info.height ? { height: info.provider === 'spotify' && size ? SPOTIFY_H[size] : info.height } : { aspectRatio: '16 / 9' }}
      >
        <iframe
          src={info.provider === 'youtube' ? `${info.src}?autoplay=1&rel=0&playsinline=1` : info.src}
          title={`${info.provider} embed`}
          loading="lazy"
          allow={allow}
          sandbox={sandbox}
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      {info.provider !== 'spotify' && info.provider !== 'vimeo' && openLink}
    </div>
  );
}

const textStyle = (b: { color?: string; font?: Theme['font'] }): React.CSSProperties | undefined => {
  const o: Record<string, string> = {};
  if (b.color) o.color = b.color;
  if (b.font) o.fontFamily = FONTS[b.font];
  return Object.keys(o).length ? o : undefined;
};
const contactVars = (b: ContactBlock): React.CSSProperties | undefined => {
  const c = b.colors;
  if (!c) return undefined;
  const o: Record<string, string> = {};
  if (c.bg) o['--c-bg'] = c.bg;
  if (c.text) o['--c-text'] = c.text;
  if (c.btn) o['--c-btn'] = c.btn;
  if (c.btnText) o['--c-btn-text'] = c.btnText;
  if (c.border) o['--c-border'] = c.border;
  return o as React.CSSProperties;
};

function ContactForm({ b, ctx }: { b: ContactBlock; ctx: Ctx }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [hp, setHp] = useState(''); // honeypot: real people never see or fill this
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (ctx.preview || ctx.demo) {
      setState('done');
      setTimeout(() => setState('idle'), 2500);
      return;
    }
    setState('sending');
    try {
      await api.contact({ username: ctx.username, blockId: b.id, email, name, message: msg, website: hp });
      setState('done');
      setEmail('');
      setName('');
      setMsg('');
    } catch (er) {
      setErr((er as Error).message);
      setState('idle');
    }
  }

  return (
    <form className="sl-contact" data-size={b.size ?? 'md'} data-colors={b.colors ? '1' : undefined} style={contactVars(b)} onSubmit={submit}>
      {b.title && <h3>{b.title}</h3>}
      {b.subtitle && <p>{b.subtitle}</p>}
      {state === 'done' ? (
        <div className="sl-contact-done">
          <FaCheck size={14} /> {b.success}
        </div>
      ) : (
        <>
          {b.mode === 'message' && (
            <input
              className="sl-field"
              placeholder="Your name (optional)"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <input
            className="sl-field"
            type="email"
            required
            placeholder="Your email"
            value={email}
            maxLength={200}
            onChange={(e) => setEmail(e.target.value)}
          />
          {b.mode === 'message' && (
            <textarea
              className="sl-field"
              required
              rows={4}
              placeholder="Your message"
              value={msg}
              maxLength={2000}
              onChange={(e) => setMsg(e.target.value)}
            />
          )}
          <input
            className="sl-hp"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            name="website"
            value={hp}
            onChange={(e) => setHp(e.target.value)}
          />
          {err && <div className="sl-contact-err">{err}</div>}
          <button className="sl-submit" type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? 'Sending…' : b.button || 'Send'}
          </button>
        </>
      )}
    </form>
  );
}

function BlockView({ b, ctx }: { b: Block; ctx: Ctx }) {
  switch (b.type) {
    case 'link':
      return <LinkView b={b} ctx={ctx} />;

    case 'heading':
      return (
        <div className={`sl-heading ${b.align}`} data-tsize={b.size} style={textStyle(b)}>
          <h3>{b.text}</h3>
          {b.subtitle && <p>{b.subtitle}</p>}
        </div>
      );

    case 'text':
      return <p className={`sl-text ${b.align}`} data-tsize={b.size} style={textStyle(b)}>{b.text}</p>;

    case 'socials':
      return (
        <div className={`sl-socials ${b.style}`} data-size={b.size ?? 'md'}>
          {b.items.length === 0 && ctx.preview && <div className="sl-empty">Add social icons</div>}
          {b.items.map((s) => {
            const nm = iconName(s.icon) ?? autoIconFor(s.url) ?? 'link';
            const st = s.style ?? {};
            const sz = st.size ?? b.size ?? 'md';
            const vars: Record<string, string> = {};
            if (st.color) vars['--sc'] = st.color;
            if (st.iconColor) vars['--si'] = st.iconColor;
            return (
              <a
                key={s.id}
                {...linkProps(s.url, ctx.preview, () => ctx.track?.(s.id))}
                aria-label={nm}
                className="sl-social"
                data-look={st.look ?? b.style}
                data-shape={st.shape}
                data-isize={sz}
                style={Object.keys(vars).length ? (vars as React.CSSProperties) : undefined}
              >
                <Icon name={nm} size={sz === 'sm' ? 16 : sz === 'lg' ? 26 : 20} />
              </a>
            );
          })}
        </div>
      );

    case 'gallery':
      return <Sized width={b.width} place={b.place} radius={b.radius} border={b.border}><GalleryView b={b} ctx={ctx} /></Sized>;

    case 'image': {
      if (!b.src) return ctx.preview ? <div className="sl-empty">Add an image</div> : null;
      const img = (
        <img
          className="sl-image"
          src={b.src}
          alt={b.caption}
          loading="lazy"
          referrerPolicy="no-referrer"
          onClick={b.url ? undefined : () => ctx.open(b.src, b.caption)}
        />
      );
      return (
        <Sized width={b.width} place={b.place} radius={b.radius} border={b.border}>
          <figure className="sl-figure">
            {b.url ? <a {...linkProps(b.url, ctx.preview)}>{img}</a> : img}
            {b.caption && <figcaption>{b.caption}</figcaption>}
          </figure>
        </Sized>
      );
    }

    case 'embed':
      return <Sized width={b.width} place={b.place} radius={b.radius} border={b.border}><EmbedCard url={b.url} preview={ctx.preview} size={b.size} /></Sized>;

    case 'divider':
      return <div className={`sl-divider ${b.style}`} style={b.color ? ({ '--dv': b.color } as React.CSSProperties) : undefined} />;

    case 'contact':
      return <Sized width={b.width} place={b.place}><ContactForm b={b} ctx={ctx} /></Sized>;
  }
}

/** Groups blocks into rows: a block marked "beside" joins the row of the block above it. */
function rowsOf(blocks: Block[]): Block[][] {
  const rows: Block[][] = [];
  for (const b of blocks) {
    if (b.beside && rows.length && b.type !== 'divider' && rows[rows.length - 1][0].type !== 'divider') rows[rows.length - 1].push(b);
    else rows.push([b]);
  }
  return rows;
}

/** Inside a row the cell decides the width, so the block's own width is dropped. */
function bare(b: Block): Block {
  const o: any = { ...b, width: undefined, place: undefined };
  if (o.style) o.style = { ...o.style, width: undefined, place: undefined };
  return o;
}

/* ---------------- screen ---------------- */

interface Props {
  profile: SocialProfile;
  /** In the editor preview, links shouldn't navigate away and forms don't send. */
  preview?: boolean;
  /** Example page on the landing page: links open, contact forms are pretend. */
  demo?: boolean;
  /** Controlled page index (0 = home). Optional. */
  activePage?: number;
  onPageChange?: (i: number) => void;
  /** public page: report link clicks */
  onTrack?: (id: string) => void;
}

export default function ProfileScreen({ profile, preview, demo, activePage, onPageChange, onTrack }: Props) {
  const pages = profile.pages;
  const [inner, setInner] = useState(0);
  const [box, setBox] = useState<{ src: string; caption: string } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const visible = pages.map((p, i) => ({ p, i })).filter(({ p, i }) => i === 0 || !p.hidden);
  let active = Math.min(activePage ?? inner, pages.length - 1);
  if (active < 0 || !visible.some((v) => v.i === active)) active = 0;
  const page: SocialPage | undefined = pages[active];
  const t = effectiveTheme(profile.theme, page);
  const name = profile.displayName || profile.username || 'Your name';
  const layer = imageLayer(t);
  const isHome = active === 0;
  const hasNav = visible.length > 1;

  function go(i: number) {
    setInner(i);
    onPageChange?.(i);
    scroller.current?.scrollTo({ top: 0 });
  }

  const ctx: Ctx = {
    theme: t,
    preview,
    demo,
    username: profile.username,
    open: (src, caption) => setBox({ src, caption }),
    track: onTrack,
  };
  const blocks = (page?.blocks ?? []).filter((b) => !b.hidden);

  return (
    <div
      className="sl-screen"
      data-btn={t.btnStyle}
      data-shadow={t.btnShadow}
      data-anim={t.anim}
      data-nav={t.nav}
      style={themeVars(t)}
    >
      {layer && <div className="sl-bgfx" style={layer} />}
      {t.bgPattern !== 'none' && <div className={`sl-pattern ${t.bgPattern}`} />}

      <div
        ref={scroller}
        className={`sl-scroll${hasNav ? ` has-nav nav-${t.nav}` : ''}${isHome ? '' : ' sub'}`}
      >
        {isHome && (
          <div className="sl-header" data-align={t.headerAlign}>
            {profile.avatarUrl ? (
              <img
                className="sl-avatar"
                src={profile.avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
              />
            ) : (
              <div className="sl-avatar sl-avatar-fallback">{name.charAt(0).toUpperCase()}</div>
            )}
            <h1 className="sl-name">{name}</h1>
            {profile.username && <div className="sl-handle">@{profile.username}</div>}
            {profile.bio && <p className="sl-bio">{profile.bio}</p>}
          </div>
        )}

        <div className="sl-blocks" key={page?.id}>
          {blocks.length === 0 && preview && (
            <div className="sl-empty">This page is empty. Add blocks in the editor.</div>
          )}
          {rowsOf(blocks).map((row) =>
            row.length === 1 ? (
              <BlockView key={row[0].id} b={row[0]} ctx={ctx} />
            ) : (
              <div className="sl-row" key={row[0].id}>
                {row.map((b) => (
                  <div className="sl-cell" key={b.id} style={{ flex: b.type !== 'link' && 'width' in b && b.width ? `0 1 ${b.width}%` : b.type === 'link' && b.style?.width ? `0 1 ${b.style.width}%` : '1 1 0' }}>
                    <BlockView b={bare(b)} ctx={ctx} />
                  </div>
                ))}
              </div>
            ),
          )}

        </div>
      </div>

      {hasNav && (
        <nav className={`sl-tabs ${t.nav}`} aria-label="Pages">
          {visible.map(({ p, i }) => {
            const nm = iconName(p.icon);
            const showIcon = t.navLabels !== 'text' && (nm || t.navLabels === 'icons');
            const showText = t.navLabels !== 'icons' || !nm;
            return (
              <button
                key={p.id}
                className={`${i === active ? 'on' : ''}${showIcon && showText ? ' stacked' : ''}`}
                onClick={() => go(i)}
                aria-label={p.title}
              >
                {showIcon && <Icon name={nm ?? 'link'} size={18} />}
                {showText && <span>{p.title}</span>}
              </button>
            );
          })}
        </nav>
      )}

      {box && (
        <div className="sl-lightbox" onClick={() => setBox(null)}>
          <img src={box.src} alt={box.caption} referrerPolicy="no-referrer" />
          {box.caption && <p>{box.caption}</p>}
        </div>
      )}
    </div>
  );
}

/** Used by the editor's icon preview. */
export const isImageIcon = (icon: string) => icon.startsWith('data:') || icon.startsWith('https://') || icon.startsWith('/api/');
