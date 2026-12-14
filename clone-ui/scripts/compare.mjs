#!/usr/bin/env node
// Compare the screenshots of the source page with the screenshots of the clone.
//
// Usage: node compare.mjs [--source .clone-ui] [--clone .clone-ui/check]
//
// For each screen size, the script reports the page heights and the share of pixels that differ
// in each band of the page (one band is one screen high). It writes diff.png into the clone folder:
// different pixels are red. For each band with a difference, it reports where the different pixels are
// and writes three cut-outs of that area: band-NN-source.png, band-NN-copy.png, and band-NN-diff.png.

import { createRequire } from 'node:module';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const sourceRoot = path.resolve(arg('--source', '.clone-ui'));
const cloneRoot = path.resolve(arg('--clone', path.join(sourceRoot, 'check')));

async function loadChromium() {
  for (const base of [sourceRoot, process.cwd()]) {
    for (const name of ['playwright', 'playwright-core']) {
      try { return createRequire(path.join(base, 'x.js'))(name).chromium; } catch { /* try the next one */ }
    }
  }
  throw new Error('Playwright is missing. Run the capture script first.');
}

async function main() {
  const chromium = await loadChromium();
  let browser;
  try { browser = await chromium.launch(); } catch { browser = await chromium.launch({ channel: 'chrome' }); }
  const page = await browser.newPage();
  const sizes = (await readdir(cloneRoot, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  let worst = 0;

  for (const size of sizes) {
    let a; let b;
    try {
      a = await readFile(path.join(sourceRoot, size, 'full.png'));
      b = await readFile(path.join(cloneRoot, size, 'full.png'));
    } catch { continue; }
    const band = Number(size.split('x')[1]) || 900;
    const result = await page.evaluate(async ({ a, b, band }) => {
      const load = (data) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = 'data:image/png;base64,' + data;
      });
      const [ia, ib] = [await load(a), await load(b)];
      const width = Math.min(ia.width, ib.width);
      const height = Math.min(ia.height, ib.height);
      const canvas = (img) => {
        const c = document.createElement('canvas');
        c.width = width; c.height = height;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        return ctx;
      };
      const [ca, cb] = [canvas(ia), canvas(ib)];
      const out = document.createElement('canvas');
      out.width = width; out.height = height;
      const octx = out.getContext('2d');
      const bands = [];
      for (let y = 0; y < height; y += band) {
        const h = Math.min(band, height - y);
        const da = ca.getImageData(0, y, width, h).data;
        const db = cb.getImageData(0, y, width, h).data;
        const diff = octx.createImageData(width, h);
        let count = 0;
        let box = null;
        for (let i = 0; i < da.length; i += 4) {
          const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
          const gray = (db[i] + db[i + 1] + db[i + 2]) / 6;
          if (d > 24) {
            count += 1; diff.data[i] = 255; diff.data[i + 1] = 0; diff.data[i + 2] = 0;
            const px = (i / 4) % width; const py = y + Math.floor(i / 4 / width);
            box = box ? { x1: Math.min(box.x1, px), y1: Math.min(box.y1, py), x2: Math.max(box.x2, px), y2: Math.max(box.y2, py) } : { x1: px, y1: py, x2: px, y2: py };
          } else { diff.data[i] = gray; diff.data[i + 1] = gray; diff.data[i + 2] = gray; }
          diff.data[i + 3] = 255;
        }
        octx.putImageData(diff, 0, y);
        bands.push({ top: y, bottom: y + h, pct: Math.round((count / (width * h)) * 1000) / 10, box });
      }
      // Cut out the area of difference in each band that differs by 0.5% or more.
      const crop = (ctx, box) => {
        const x = Math.max(0, box.x1 - 20); const yy = Math.max(0, box.y1 - 20);
        const w = Math.min(width, box.x2 + 21) - x; const hh = Math.min(height, box.y2 + 21) - yy;
        const c = document.createElement('canvas');
        c.width = w; c.height = hh;
        c.getContext('2d').putImageData(ctx.getImageData(x, yy, w, hh), 0, 0);
        return c.toDataURL('image/png').split(',')[1];
      };
      for (const b of bands) {
        if (b.pct >= 0.5 && b.box) b.crops = { source: crop(ca, b.box), copy: crop(cb, b.box), diff: crop(octx, b.box) };
      }
      return { sourceHeight: ia.height, cloneHeight: ib.height, bands, png: out.toDataURL('image/png').split(',')[1] };
    }, { a: a.toString('base64'), b: b.toString('base64'), band });

    await writeFile(path.join(cloneRoot, size, 'diff.png'), Buffer.from(result.png, 'base64'));
    console.log(`\n${size}: source height ${result.sourceHeight}px, clone height ${result.cloneHeight}px${result.sourceHeight === result.cloneHeight ? ' (equal)' : ' (DIFFERENT)'}`);
    for (const [i, b] of result.bands.entries()) {
      worst = Math.max(worst, b.pct);
      if (b.pct < 0.5) continue;
      const nn = String(i + 1).padStart(2, '0');
      console.log(`  band ${nn} (page y ${b.top} to ${b.bottom}px): ${b.pct}% of pixels differ, inside the area x ${b.box.x1} to ${b.box.x2}, y ${b.box.y1} to ${b.box.y2}`);
      for (const [kind, data] of Object.entries(b.crops)) await writeFile(path.join(cloneRoot, size, `band-${nn}-${kind}.png`), Buffer.from(data, 'base64'));
      console.log(`    look at ${path.join(cloneRoot, size, `band-${nn}-source.png`)}, band-${nn}-copy.png, and band-${nn}-diff.png`);
    }
    const ok = result.bands.filter((b) => b.pct < 0.5).length;
    console.log(`  ${ok} of ${result.bands.length} bands differ by less than 0.5%`);
  }
  await browser.close();
  console.log(`\nLargest difference in one band: ${worst}%. For each band in the list, look at its three cut-out images.`);
  console.log('Parts that move (a carousel, a rotating headline, a video) differ in each capture. That difference is not a defect.');
}

main().catch((err) => { console.error('The comparison failed: ' + err.message.split('\n')[0]); process.exit(1); });
