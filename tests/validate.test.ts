import { describe, expect, it } from 'vitest';
import { cleanProfile } from '../api/_lib/validate';

const base = (over: Record<string, unknown> = {}) => ({
  username: 'abc', displayName: 'Ann', bio: '', avatarUrl: '', theme: {},
  pages: [{ id: 'home', title: 'Links', blocks: [] }], ...over,
});
const ok = (r: any) => {
  if ('error' in r) throw new Error(r.error);
  return r.data;
};
const blocks = (bs: unknown[]) => ok(cleanProfile(base({ pages: [{ id: 'home', title: 'Links', blocks: bs }] }), 'a@b.c')).pages[0].blocks;

describe('usernames', () => {
  it('needs 3 characters, except for the one allowed email', () => {
    expect('error' in cleanProfile(base({ username: 'ab' }), 'a@b.c')).toBe(true);
    expect('error' in cleanProfile(base({ username: 'ab' }), 'jr.official.help@gmail.com')).toBe(false);
  });
  it('blocks reserved and malformed names', () => {
    for (const u of ['admin', 'privacy', 'terms', 'edit', 'has space', 'a'.repeat(21), 'bad-dash']) {
      expect('error' in cleanProfile(base({ username: u }), 'a@b.c')).toBe(true);
    }
  });
  it('lets only the special email take the reserved jr name', () => {
    expect('error' in cleanProfile(base({ username: 'jr' }), 'a@b.c')).toBe(true);
    expect('error' in cleanProfile(base({ username: 'jr' }), 'jr.official.help@gmail.com')).toBe(false);
  });
});

describe('blocks keep valid styles and drop bad ones', () => {
  it('per-icon social styles', () => {
    const [b] = blocks([{ id: 's', type: 'socials', style: 'filled', items: [{ id: 'i', icon: 'ic:github', url: 'https://github.com/x', style: { look: 'outline', shape: 'square', color: '#FF0000', iconColor: 'red', size: 'lg', evil: 1 } }] }]);
    expect(b.items[0].style).toEqual({ look: 'outline', shape: 'square', color: '#ff0000', size: 'lg' });
  });
  it('heading and text size and font', () => {
    const [h, t] = blocks([
      { id: 'h', type: 'heading', text: 'Hi', subtitle: '', align: 'left', size: 'xl', font: 'script' },
      { id: 't', type: 'text', text: 'x', align: 'left', size: 'huge', font: 'comic' },
    ]);
    expect(h.size).toBe('xl');
    expect(h.font).toBe('script');
    expect(t.size).toBeUndefined();
    expect(t.font).toBeUndefined();
  });
  it('image radius, border and width limits', () => {
    const [i] = blocks([{ id: 'i', type: 'image', src: 'https://a.com/c.png', caption: '', url: '', width: 50, radius: 'lg', border: '#00ff00' }]);
    expect(i.radius).toBe('lg');
    expect(i.border).toBe('#00ff00');
    expect(i.width).toBe(50);
  });
  it('contact colours and divider colour', () => {
    const [d, c] = blocks([
      { id: 'd', type: 'divider', style: 'line', color: '#abcdef' },
      { id: 'c', type: 'contact', mode: 'message', title: 'T', subtitle: '', button: 'Go', success: 'ok', colors: { bg: '#000000', text: 'nope', btn: '#fff', btnText: '#FFFFFF' } },
    ]);
    expect(d.color).toBe('#abcdef');
    expect(c.colors).toEqual({ bg: '#000000', btnText: '#ffffff' });
  });
  it('a too-narrow width is ignored', () => {
    const [i] = blocks([{ id: 'i', type: 'image', src: 'https://a.com/c.png', caption: '', url: '', width: 5 }]);
    expect(i.width).toBeUndefined();
  });
  it('drops unsafe link targets', () => {
    const out = cleanProfile(base({ pages: [{ id: 'home', title: 'L', blocks: [{ id: 'l', type: 'link', title: 'x', url: 'javascript:alert(1)', variant: 'button' }] }] }), 'a@b.c');
    const kept = 'error' in out ? [] : out.data.pages[0].blocks;
    expect(kept.every((x: any) => !String(x.url ?? '').startsWith('javascript'))).toBe(true);
  });
});

describe('navigation colours', () => {
  it('keep valid hex values, blank the rest', () => {
    const t = ok(cleanProfile(base({ theme: { navBg: '#101010', navColor: 'zzz', navActiveBg: '#FFFFFF' } }), 'a@b.c')).theme;
    expect([t.navBg, t.navColor, t.navActiveBg, t.navActiveColor]).toEqual(['#101010', '', '#ffffff', '']);
  });
});
