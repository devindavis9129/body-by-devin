// Renders public/icons/icon.svg into the PNG sizes phones need.
// Run with: node scripts/make-icons.mjs   (needs Playwright + Chromium)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const out = (name) => new URL(`../public/icons/${name}`, import.meta.url).pathname;

const targets = [
  { name: 'icon-192.png', size: 192, pad: 0, round: true },
  { name: 'icon-512.png', size: 512, pad: 0, round: true },
  { name: 'apple-touch-icon.png', size: 180, pad: 0, round: false },
  { name: 'icon-maskable-512.png', size: 512, pad: 0.1, round: false },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  // Square versions drop the rounded corners: the phone adds its own.
  const body = t.round ? svg : svg.replace(/rx="112"/, 'rx="0"');
  const inner = Math.round(t.size * (1 - t.pad * 2));
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<body style="margin:0;background:${t.round ? 'transparent' : '#3b7a69'};display:grid;place-items:center;width:${t.size}px;height:${t.size}px">
       <div style="width:${inner}px;height:${inner}px">${body.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div>
     </body>`,
  );
  await page.screenshot({ path: out(t.name), omitBackground: t.round });
  console.log('wrote', t.name);
}
await browser.close();
