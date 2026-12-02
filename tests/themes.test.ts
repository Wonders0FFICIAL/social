import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, navVars } from '../src/social/themes';

describe('navVars', () => {
  it('works out readable colours by itself', () => {
    const v = navVars(DEFAULT_THEME);
    expect(Object.keys(v).sort()).toEqual(['--nav-bg', '--nav-fg', '--nav-line', '--nav-on', '--nav-on-fg']);
  });
  it('uses the colours the user picked', () => {
    const v = navVars({ ...DEFAULT_THEME, navBg: '#7c2d12', navColor: '#fed7aa', navActiveBg: '#fbbf24', navActiveColor: '#431407' });
    expect(v['--nav-bg']).toBe('#7c2d12');
    expect(v['--nav-fg']).toBe('#fed7aa');
    expect(v['--nav-on']).toBe('#fbbf24');
    expect(v['--nav-on-fg']).toBe('#431407');
  });
  it('picks a light text colour on a dark bar when only the bar is set', () => {
    const v = navVars({ ...DEFAULT_THEME, navBg: '#000000', navColor: '', navActiveBg: '', navActiveColor: '' });
    expect(v['--nav-fg']).not.toBe('#000000');
  });
});
