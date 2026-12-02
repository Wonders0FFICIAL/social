import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('shared files', () => {
  it('the server and browser embed parsers are identical', () => {
    expect(readFileSync('src/social/embed.ts', 'utf8')).toBe(readFileSync('api/_lib/embed.ts', 'utf8'));
  });
});
