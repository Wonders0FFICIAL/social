// The server (api/_lib) and the browser (src/social) share one embed parser. Vercel bundles api/ on its
// own, so there are two copies; this fails the build if they ever drift apart.
import { readFileSync } from 'node:fs';

const pairs = [['api/_lib/embed.ts', 'src/social/embed.ts']];
let bad = 0;
for (const [a, b] of pairs) {
  if (readFileSync(a, 'utf8') !== readFileSync(b, 'utf8')) {
    console.error(`out of sync: ${a} and ${b} must be identical`);
    bad++;
  }
}
process.exit(bad ? 1 : 0);
