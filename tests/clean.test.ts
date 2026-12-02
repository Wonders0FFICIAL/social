import { describe, expect, it } from 'vitest';
import { cleanImage, cleanLinkUrl, cleanUrl } from '../api/_lib/clean';
import { parseEmbed } from '../api/_lib/embed';

describe('cleanUrl', () => {
  it('upgrades http and bare hosts to https', () => {
    expect(cleanUrl('http://example.com/a')).toBe('https://example.com/a');
    expect(cleanUrl('example.com')).toBe('https://example.com/');
  });
  it('rejects dangerous or odd schemes and hosts', () => {
    for (const bad of ['https://10.0.0.1/admin', 'https://127.0.0.1', 'https://[::1]/', 'javascript:alert(1)', 'data:text/html,hi', 'ftp://a.com', 'https://localhost', 'file:///etc/passwd', 'https://a b.com']) {
      expect(cleanUrl(bad)).toBeNull();
    }
  });
  it('treats empty as allowed only when asked', () => {
    expect(cleanUrl('', true)).toBe('');
    expect(cleanUrl('')).toBeNull();
  });
  it('rejects very long values and non-strings', () => {
    expect(cleanUrl(`https://a.com/${'x'.repeat(600)}`)).toBeNull();
    expect(cleanUrl(42 as never)).toBeNull();
  });
});

describe('cleanLinkUrl', () => {
  it('allows mailto and tel, nothing else exotic', () => {
    expect(cleanLinkUrl('mailto:me@example.com')).toBe('mailto:me@example.com');
    expect(cleanLinkUrl('tel:+1 555 0100')).toBe('tel:+1 555 0100');
    expect(cleanLinkUrl('mailto:not an email')).toBeNull();
    expect(cleanLinkUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('cleanImage', () => {
  it('accepts https, own uploads and tiny data images', () => {
    expect(cleanImage('https://a.com/p.png')).toBe('https://a.com/p.png');
    expect(cleanImage('/api/social/img?id=0123456789abcdef01234567')).toBe('/api/social/img?id=0123456789abcdef01234567');
    expect(cleanImage('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
    expect(cleanImage('')).toBe('');
    expect(cleanImage(undefined)).toBe('');
  });
  it('rejects svg data, script data and foreign upload paths', () => {
    expect(cleanImage('data:image/svg+xml;base64,AAAA')).toBeNull();
    expect(cleanImage('data:text/html;base64,AAAA')).toBeNull();
    expect(cleanImage('/api/social/img?id=../../etc')).toBeNull();
    expect(cleanImage('http://169.254.169.254/x.png')).toBeNull();
  });
});

describe('parseEmbed', () => {
  const id = 'dQw4w9WgXcQ';
  it('reads the common YouTube shapes', () => {
    for (const u of [`https://youtu.be/${id}`, `https://www.youtube.com/watch?v=${id}`, `youtube.com/embed/${id}`, `https://m.youtube.com/shorts/${id}`]) {
      expect(parseEmbed(u)?.id).toBe(id);
    }
    expect(parseEmbed(`https://youtube.com/shorts/${id}`)?.vertical).toBe(true);
  });
  it('only ever produces embed URLs from the allowed providers', () => {
    expect(parseEmbed(`https://youtube.com/watch?v=${id}`)?.src).toMatch(/^https:\/\/www\.youtube-nocookie\.com\//);
    expect(parseEmbed('https://evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseEmbed('https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseEmbed('javascript:alert(1)')).toBeNull();
    expect(parseEmbed('')).toBeNull();
  });
  it('knows Spotify', () => {
    expect(parseEmbed('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC')?.provider).toBe('spotify');
  });
});
