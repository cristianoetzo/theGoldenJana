// Fotografa nemici e personaggi e ne fa i fogli di src/assets/figures: npm run figure.
// Servono Playwright con il suo Chromium (npm install --no-save playwright && npx playwright install chromium), e Python con Pillow.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../..', import.meta.url)), out = join(root, 'src/assets/figures'), raw = mkdtempSync(join(tmpdir(), 'figure-'));
const server = await createServer({ root, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch(), sheets = {};

const open = async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', (e) => { throw e; });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.stage);
  await page.evaluate(() => { window.stage.render = () => {}; });
  return page;
};
const keep = (name, url) => writeFileSync(join(raw, `${name}.png`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));

const first = await open();
const { list, from, faces } = await first.evaluate(async () => {
  const { CAST, poses } = await import('/src/cast.ts'), { fingerprint } = await import('/src/fingerprint.ts');
  return { list: [...poses()], from: fingerprint(), faces: Object.keys(CAST) };
});
keep('volti', await first.evaluate((kinds) => {
  const c = document.createElement('canvas'), g = (c.width = 8 * 40, c.height = Math.ceil(kinds.length / 8) * 40, c.getContext('2d'));
  kinds.forEach((k, i) => g.drawImage(window.stage.shootFace(k), i % 8 * 40, Math.floor(i / 8) * 40));
  return c.toDataURL();
}, faces));

list.sort(([, a], [, b]) => a.steps.length - b.steps.length); // si prende dal fondo: prima i più lunghi
await Promise.all([first, open(), open(), open()].map(async (coming) => {
  const page = await coming;
  for (let next; (next = list.pop());) {
    const [kind, { steps, turns }] = next;
    const { url, ...sheet } = await page.evaluate(([kind, steps, turns]) => {
      const seen = new Map(), shots = [], at = {};
      for (let d = 0; d < turns; d++) for (const s of steps) {
        const c = window.stage.shoot(kind, s, d), key = c.toDataURL();
        if (!seen.has(key)) { seen.set(key, shots.length); shots.push(c); }
        at[`${s}-${d}`] = seen.get(key);
      }
      const { width: w, height: h } = shots[0], cols = Math.min(shots.length, Math.floor(2048 / w), Math.ceil(Math.sqrt(shots.length * h / w))), c = document.createElement('canvas');
      c.width = cols * w; c.height = Math.ceil(shots.length / cols) * h;
      const g = c.getContext('2d');
      shots.forEach((s, i) => g.drawImage(s, i % cols * w, Math.floor(i / cols) * h));
      return { w, h, cols, at, url: c.toDataURL() };
    }, [kind, steps, turns]);
    keep(kind, url);
    sheets[kind] = sheet;
    console.log(kind, Object.keys(sheet.at).length);
  }
}));
await browser.close();
await server.close();

for (const f of readdirSync(out)) rmSync(join(out, f));
execFileSync('python3', ['-c', `
import sys, glob, os
from multiprocessing import Pool
from PIL import Image
def pack(f): Image.open(f).save(os.path.join(sys.argv[2], os.path.basename(f)[:-4] + '.webp'), lossless=True, quality=100, method=6)
if __name__ == '__main__':
    with Pool() as p: p.map(pack, glob.glob(os.path.join(sys.argv[1], '*.png')))
`, raw, out], { stdio: 'inherit' });
rmSync(raw, { recursive: true });
writeFileSync(join(out, 'figures.json'), `${JSON.stringify({ from, faces, sheets: Object.fromEntries(Object.entries(sheets).sort(([a], [b]) => (a < b ? -1 : 1))) })}\n`);
