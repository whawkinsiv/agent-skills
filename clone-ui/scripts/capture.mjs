#!/usr/bin/env node
// clone-ui capture script.
// It opens a web page in a headless browser and saves screenshots and design data for each screen size.
//
// Usage:
//   node capture.mjs <url> [--out <folder>] [--viewports 1440x900,768x1024,390x844]
//                          [--wait <ms>] [--max-slices <n>] [--no-hover] [--channel chrome]
//
// The script needs the "playwright" package (or "playwright-core" with an installed Chrome).

import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const opts = { out: '.clone-ui', viewports: '1440x900,768x1024,390x844', wait: 1000, maxSlices: 20, hover: true, snapshot: true, channel: '' };
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--out') opts.out = argv[++i];
    else if (a === '--viewports') opts.viewports = argv[++i];
    else if (a === '--wait') opts.wait = Number(argv[++i]);
    else if (a === '--max-slices') opts.maxSlices = Number(argv[++i]);
    else if (a === '--channel') opts.channel = argv[++i];
    else if (a === '--no-hover') opts.hover = false;
    else if (a === '--no-snapshot') opts.snapshot = false;
    else if (a === '-h' || a === '--help') opts.help = true;
    else rest.push(a);
  }
  opts.url = rest[0];
  return opts;
}

async function loadPlaywright(outRoot) {
  // Look in the capture folder first, then in the current project, then next to this script.
  const bases = [pathToFileURL(path.join(outRoot, 'x.js')).href, pathToFileURL(path.join(process.cwd(), 'x.js')).href, import.meta.url];
  for (const name of ['playwright', 'playwright-core']) {
    for (const base of bases) {
      try {
        const resolved = createRequire(base).resolve(name);
        const mod = await import(pathToFileURL(resolved).href);
        return mod.chromium || mod.default.chromium;
      } catch {
        // Try the next location.
      }
    }
  }
  console.error(
    [
      'The capture script cannot find Playwright.',
      'If Google Chrome is installed, run this command, then run the capture script again:',
      `  npm install --prefix "${outRoot}" playwright-core`,
      'If Google Chrome is not installed, run these two commands instead:',
      `  npm install --prefix "${outRoot}" playwright`,
      `  npx --prefix "${outRoot}" playwright install chromium`,
    ].join('\n'),
  );
  process.exit(2);
}

async function launch(chromium, channel) {
  if (channel) return chromium.launch({ channel });
  try {
    return await chromium.launch();
  } catch (first) {
    try {
      return await chromium.launch({ channel: 'chrome' }); // Use the installed Google Chrome.
    } catch {
      console.error('The capture script cannot start a browser. Install Google Chrome, or run: npx playwright install chromium');
      console.error(String(first.message).split('\n')[0]);
      process.exit(2);
    }
  }
}

function labelFor(width) {
  if (width >= 1024) return 'desktop';
  if (width >= 600) return 'tablet';
  return 'mobile';
}

// Scroll through the page so that lazy content loads, then go back to the top.
async function loadLazyContent(page) {
  await page.evaluate(async () => {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 40; i += 1) {
      const before = scrollY;
      scrollBy(0, innerHeight);
      await pause(150);
      if (scrollY === before) break;
    }
    scrollTo(0, 0);
    await pause(200);
  });
}

const HOVER_PROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'boxShadow', 'transform', 'opacity', 'textDecorationLine', 'filter', 'outlineColor'];

async function captureHover(page) {
  // Mark up to 20 different interactive elements.
  const count = await page.evaluate(() => {
    const seen = new Set();
    let n = 0;
    for (const el of document.querySelectorAll('a, button, [role="button"], input[type="submit"], [class*="card" i]')) {
      if (n >= 20) break;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') continue;
      const key = el.tagName + '|' + (typeof el.className === 'string' ? el.className : '');
      if (seen.has(key)) continue;
      seen.add(key);
      el.setAttribute('data-clone-ui-hover', String(n));
      n += 1;
    }
    return n;
  });

  const read = (i) =>
    page.evaluate(
      ([index, props]) => {
        const el = document.querySelector(`[data-clone-ui-hover="${index}"]`);
        if (!el) return null;
        const read = (node) => { const cs = getComputedStyle(node); const style = {}; for (const p of props) style[p] = cs[p]; return style; };
        const name = (node) => { const cls = typeof node.className === 'string' ? node.className.trim().split(/\s+/).slice(0, 3).join('.') : ''; return node.tagName.toLowerCase() + (cls ? '.' + cls : ''); };
        // A hover can also change the parts inside the element, such as a name or an icon in a card.
        const parts = [...el.querySelectorAll('*')].filter((n) => !n.closest('svg') || n.tagName.toLowerCase() === 'svg').filter((n) => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).slice(0, 12);
        const text = (node, n) => (node.innerText || '').replace(/\s+/g, ' ').trim().slice(0, n);
        return { el: name(el), text: text(el, 40), style: read(el), parts: parts.map((n) => ({ el: name(n), text: text(n, 30), style: read(n) })) };
      },
      [i, HOVER_PROPS],
    );

  const results = [];
  for (let i = 0; i < count; i += 1) {
    try {
      const before = await read(i);
      if (!before) continue;
      await page.locator(`[data-clone-ui-hover="${i}"]`).hover({ timeout: 1500 });
      await page.waitForTimeout(350);
      const after = await read(i);
      const diff = (a, b) => { const c = {}; for (const p of HOVER_PROPS) if (b && a[p] !== b[p]) c[p] = { rest: a[p], hover: b[p] }; return c; };
      const changes = diff(before.style, after && after.style);
      // Leave out a change of an inner part that only repeats the change of the element (an inherited color).
      const own = (c) => { for (const [k, v] of Object.entries(c)) if (changes[k] && changes[k].rest === v.rest && changes[k].hover === v.hover) delete c[k]; return c; };
      const partChanges = before.parts.map((part, j) => ({ el: part.el, text: part.text, changes: own(diff(part.style, after && after.parts[j] && after.parts[j].style)) })).filter((x) => Object.keys(x.changes).length);
      const entry = { el: before.el, text: before.text, changes: Object.keys(changes).length ? changes : 'no visible style change' };
      if (partChanges.length) entry.partChanges = partChanges;
      results.push(entry);
    } catch {
      // The element is covered or off screen. Skip it.
    }
  }
  await page.mouse.move(0, 0);
  return results;
}

// ---------- digest: a short text summary that an agent can read in full ----------
// Find the parts of the page that a script changes with time, such as a headline that rotates through a list.
// The snapshot has no scripts, so the agent must write a small script for each of these parts.
async function captureChangingParts(page) {
  await page.evaluate(() => {
    window.__cloneUiChanges = new Map();
    const describe = (el) => {
      const parts = [];
      for (let n = el; n && n !== document.body && parts.length < 5; n = n.parentElement) {
        const cls = typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
        parts.unshift(n.tagName.toLowerCase() + cls);
      }
      return parts.join(' > ');
    };
    new MutationObserver((records) => {
      for (const r of records) {
        const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (!el) continue;
        const key = describe(el);
        const entry = window.__cloneUiChanges.get(key) || { element: key, changes: 0, kinds: [], states: [], top: Math.round(el.getBoundingClientRect().top + scrollY) };
        entry.changes += 1;
        const kind = r.type === 'attributes' ? 'attribute ' + r.attributeName : r.type === 'childList' ? 'children' : 'text';
        if (!entry.kinds.includes(kind)) entry.kinds.push(kind);
        const state = r.type === 'attributes' ? `${r.attributeName}="${(el.getAttribute(r.attributeName) || '').slice(0, 160)}"` : (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        if (entry.states.length < 6 && !entry.states.includes(state)) entry.states.push(state);
        window.__cloneUiChanges.set(key, entry);
      }
    }).observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true });
  });
  await page.waitForTimeout(12000);
  return page.evaluate(() => [...window.__cloneUiChanges.values()].sort((x, y) => y.changes - x.changes).slice(0, 40));
}

// Write one self-contained copy of the page: the real markup, the real style rules, and the real fonts.
// Scripts are removed. Image addresses point to the source site.
async function captureSnapshot(page, fontUrls) {
  const dom = await page.evaluate(() => {
    const abs = (u) => { try { return new URL(u, location.href).href; } catch { return u; } };
    const sheets = [...document.querySelectorAll('link[rel~="stylesheet"], style')].map((el) =>
      el.tagName === 'LINK' ? { href: abs(el.getAttribute('href')), media: el.media || '' } : { text: el.textContent, media: el.media || '' });
    // A script starts these videos on the source page. The copy has no scripts, so mark them to start by themselves.
    document.querySelectorAll('video').forEach((v) => {
      if (!v.paused || v.autoplay) { v.setAttribute('autoplay', ''); v.setAttribute('playsinline', ''); }
      if (v.muted || !v.paused) v.setAttribute('muted', '');
    });
    const root = document.documentElement.cloneNode(true);
    root.querySelectorAll('script, noscript, template, link, style, meta[http-equiv], base').forEach((el) => el.remove());
    root.querySelectorAll('[src]').forEach((el) => el.setAttribute('src', abs(el.getAttribute('src'))));
    root.querySelectorAll('[href]').forEach((el) => el.setAttribute('href', abs(el.getAttribute('href'))));
    root.querySelectorAll('[poster]').forEach((el) => el.setAttribute('poster', abs(el.getAttribute('poster'))));
    root.querySelectorAll('[srcset]').forEach((el) => el.setAttribute('srcset', el.getAttribute('srcset').split(',').map((part) => {
      const [u, ...rest] = part.trim().split(/\s+/);
      return [abs(u), ...rest].join(' ');
    }).join(', ')));
    root.querySelectorAll('[style*="url("]').forEach((el) => el.setAttribute('style', el.getAttribute('style').replace(/url\((['"]?)(?!data:)([^)'"]+)\1\)/g, (m, q, u) => `url("${abs(u)}")`)));
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) for (const attr of [...walker.currentNode.attributes]) if (/^on/i.test(attr.name)) walker.currentNode.removeAttribute(attr.name);
    const attrs = (el) => [...el.attributes].map((a) => ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`).join('');
    return {
      sheets,
      htmlAttrs: attrs(root),
      head: root.querySelector('head').innerHTML,
      bodyAttrs: attrs(root.querySelector('body')),
      body: root.querySelector('body').innerHTML,
    };
  });

  const request = page.context().request;
  const used = new Set(fontUrls);
  let css = '';
  for (const sheet of dom.sheets) {
    let text = sheet.text || '';
    const base = sheet.href || page.url();
    if (sheet.href) {
      try { text = await (await request.get(sheet.href)).text(); } catch { text = `/* The style sheet ${sheet.href} did not load. */`; }
    }
    const urls = [...new Set([...text.matchAll(/url\((['"]?)(?!data:)([^)'"]+)\1\)/g)].map((m) => m[2]))];
    for (const u of urls) {
      let full;
      try { full = new URL(u, base).href; } catch { continue; }
      let replacement = full;
      // Put the fonts that the page loaded into the file. A browser blocks a font from a different site.
      if (/\.(woff2?|ttf|otf)(\?|$)/i.test(full) && used.has(full)) {
        try {
          const res = await request.get(full);
          const type = /\.woff2/i.test(full) ? 'font/woff2' : /\.woff/i.test(full) ? 'font/woff' : 'font/ttf';
          replacement = `data:${type};base64,${(await res.body()).toString('base64')}`;
        } catch { /* keep the address */ }
      }
      text = text.split(`(${u})`).join(`("${replacement}")`).split(`("${u}")`).join(`("${replacement}")`).split(`('${u}')`).join(`("${replacement}")`);
    }
    css += sheet.media && sheet.media !== 'all' ? `@media ${sheet.media} {\n${text}\n}\n` : text + '\n';
  }
  return `<!DOCTYPE html>\n<html${dom.htmlAttrs}>\n<head>\n<meta charset="utf-8">\n${dom.head.replace(/<meta charset[^>]*>/i, '')}\n<style>\n${css.replace(/<\/style/gi, '<\\/style')}</style>\n</head>\n<body${dom.bodyAttrs}>\n${dom.body}\n</body>\n</html>\n`;
}

function digestViewport(name, d) {
  const out = [`## ${name}`, ''];
  const rows = (title, items, n = 10) => {
    if (!items || !items.length) return;
    out.push(`### ${title}`);
    for (const i of items.slice(0, n)) out.push(`- ${i.value}  (x${i.count}, e.g. ${String(i.sample).slice(0, 50)})`);
    out.push('');
  };
  out.push(`Page height ${d.page.documentHeight}px. Body: ${d.page.bodyFont}, text ${d.page.bodyColor}, background ${d.page.bodyBackground}.`, '');
  const t = d.tokens;
  rows('Text colors', t.textColors, 8);
  rows('Background colors', t.backgroundColors, 12);
  rows('Border colors', t.borderColors, 6);
  rows('Gradients', t.gradients, 6);
  rows('Type styles (family / size / weight / line height / letter spacing)', t.typography, 16);
  rows('Spacing values', t.spacing, 14);
  rows('Gaps', t.gaps, 8);
  rows('Corner radius values', t.radii, 8);
  rows('Shadows', t.shadows, 5);
  rows('Transitions', d.motion.transitions, 5);
  rows('Animations', d.motion.animations, 5);

  out.push('### Components');
  for (const [group, list] of Object.entries(d.components)) {
    for (const c of list.slice(0, 6)) {
      const s = c.style;
      const parts = [`${s.fontFamily.split(',')[0].replace(/["']/g, '')} ${s.fontSize}/${s.lineHeight} ${s.fontWeight}`, `color ${s.color}`];
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') parts.push(`bg ${s.backgroundColor}`);
      if (s.backgroundImage !== 'none') parts.push(`bg-image ${s.backgroundImage.slice(0, 80)}`);
      if (s.borderTopWidth !== '0px') parts.push(`border ${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`);
      if (s.borderRadius !== '0px') parts.push(`radius ${s.borderRadius}`);
      if (s.padding !== '0px') parts.push(`padding ${s.padding}`);
      if (s.textTransform !== 'none') parts.push(s.textTransform);
      if (s.boxShadow !== 'none') parts.push(`shadow ${s.boxShadow.slice(0, 60)}`);
      out.push(`- ${group} x${c.count} ${c.size}: ${parts.join('; ')}`);
    }
  }
  out.push('');

  if (d.pinned.length) {
    out.push('### Fixed and sticky elements');
    for (const p of d.pinned) out.push(`- ${p.position} ${p.size}, top ${p.top}, z-index ${p.zIndex}`);
    out.push('');
  }

  out.push('### Layout outline (tag [x, y, width, height] layout; box styles)');
  const walk = (n, depth) => {
    if (depth > 4) return;
    const tag = n.el.split(/[.#[]/)[0];
    const style = n.style ? Object.entries(n.style).map(([k, v]) => `${k}:${String(v).slice(0, 125)}`).join('; ') : '';
    const font = n.font ? ` text ${n.font}` : '';
    out.push(`${'  '.repeat(depth)}- ${tag} [${n.rect.join(', ')}] ${n.layout || ''}${style ? ' {' + style + '}' : ''}${font}`);
    const kids = n.children || [];
    // For a long run of equal leaf elements (for example icons), show the first three and count the others.
    const tagOf = (k) => k.el.split(/[.#[]/)[0];
    const sameLeaves = kids.length > 6 && kids.every((k) => !k.children && tagOf(k) === tagOf(kids[0]));
    const shown = sameLeaves ? kids.slice(0, 3) : kids;
    for (const k of shown) walk(k, depth + 1);
    if (shown.length < kids.length) out.push(`${'  '.repeat(depth + 1)}- … ${kids.length - shown.length} more children of the same type`);
  };
  if (d.outline) walk(d.outline, 0);
  out.push('');
  return out.join('\n');
}

function buildDigest(summary, hover) {
  const first = summary[0].data;
  const out = ['# Capture digest', '', `Source: ${first.page.url}`, ''];
  out.push('## Shared', '');
  out.push('### Fonts');
  for (const f of first.fonts.loaded.slice(0, 12)) out.push(`- ${f}`);
  for (const l of first.fonts.fontLinks) out.push(`- style sheet: ${l}`);
  out.push('', '### Breakpoints (media query, number of rules)');
  for (const b of first.breakpoints.slice(0, 12)) out.push(`- ${b.query}  (${b.rules})`);
  const vars = Object.entries(first.cssVariables).filter(([k]) => !k.startsWith('--tw-'));
  if (vars.length) {
    out.push('', '### CSS variables on the root element');
    for (const [k, v] of vars.slice(0, 40)) out.push(`- ${k}: ${v}`);
  }
  if (hover && hover.length) {
    out.push('', '### Hover changes');
    const list = (changes) => Object.entries(changes).map(([k, v]) => `${k}: ${v.rest} -> ${v.hover}`).join('; ');
    for (const h of hover) {
      if (typeof h.changes !== 'string') out.push(`- ${h.el.split('.')[0]} "${h.text}": ${list(h.changes)}`);
      for (const p of h.partChanges || []) out.push(`- ${h.el.split('.')[0]} "${h.text}", inner ${p.el.split('.')[0]}${p.text ? ` "${p.text}"` : ''}: ${list(p.changes)}`);
    }
  }
  if (first.notes.unreadableSheets) out.push('', `Note: the browser blocked ${first.notes.unreadableSheets} style sheet(s). CSS variables and breakpoints can be incomplete.`);
  out.push('');
  for (const s of summary) out.push(digestViewport(s.name, s.data));
  return out.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.url) {
    console.log('Usage: node capture.mjs <url> [--out <folder>] [--viewports 1440x900,768x1024,390x844] [--wait <ms>] [--max-slices <n>] [--no-hover] [--no-snapshot] [--channel chrome]');
    process.exit(opts.help ? 0 : 1);
  }
  if (!/^(https?|file):/.test(opts.url)) opts.url = 'https://' + opts.url;

  const extractSource = await readFile(path.join(HERE, 'extract.js'), 'utf8');
  const outRoot = path.resolve(opts.out);
  await mkdir(outRoot, { recursive: true });
  const chromium = await loadPlaywright(outRoot);
  const browser = await launch(chromium, opts.channel);

  const viewports = opts.viewports.split(',').map((v) => {
    const [width, height] = v.trim().split('x').map(Number);
    return { width, height };
  });

  const summary = [];
  let hover = [];
  try {
    for (const [index, vp] of viewports.entries()) {
      const name = `${labelFor(vp.width)}-${vp.width}x${vp.height}`;
      const dir = path.join(outRoot, name);
      await mkdir(dir, { recursive: true });

      const context = await browser.newContext({ viewport: vp, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
      const page = await context.newPage();
      const fontUrls = [];
      page.on('response', (res) => { if (res.request().resourceType() === 'font') fontUrls.push(res.url()); });
      await page.goto(opts.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
      await loadLazyContent(page);
      await page.waitForTimeout(opts.wait);

      await page.screenshot({ path: path.join(dir, 'full.png'), fullPage: true });

      // Save one screenshot for each screen of scroll. Small images keep the detail that a tall image loses.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      const slices = Math.min(opts.maxSlices, Math.max(1, Math.ceil(height / vp.height)));
      for (let i = 0; i < slices; i += 1) {
        await page.evaluate((y) => scrollTo(0, y), i * vp.height);
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(dir, `slice-${String(i + 1).padStart(2, '0')}.png`) });
      }
      await page.evaluate(() => scrollTo(0, 0));

      const data = await page.evaluate(extractSource);
      await writeFile(path.join(dir, 'extract.json'), JSON.stringify(data, null, 1));

      if (index === 0 && opts.snapshot) {
        const changing = await captureChangingParts(page);
        await writeFile(path.join(outRoot, 'changing-parts.json'), JSON.stringify(changing, null, 1));
        await writeFile(path.join(outRoot, 'snapshot.html'), await captureSnapshot(page, fontUrls));
      }

      if (index === 0) {
        if (opts.hover && vp.width >= 600) {
          hover = await captureHover(page);
          await writeFile(path.join(outRoot, 'hover.json'), JSON.stringify(hover, null, 1));
        }
      }

      summary.push({ name, height, slices, covered: slices * vp.height >= height, data });
      await context.close();
    }
  } finally {
    await browser.close();
  }

  await writeFile(path.join(outRoot, 'digest.md'), buildDigest(summary, hover));

  const first = summary[0].data;
  const list = (items) => items.slice(0, 6).map((i) => i.value).join(' | ');
  console.log(`Capture complete: ${outRoot}`);
  console.log(`Page: ${first.page.title} (${first.page.url})`);
  for (const s of summary) {
    console.log(`- ${s.name}: page height ${s.height}px, ${s.slices} slice screenshots${s.covered ? '' : ' (the slices do not cover the full page; increase --max-slices)'}`);
  }
  console.log(`Body font: ${first.page.bodyFont}`);
  console.log(`Text colors: ${list(first.tokens.textColors)}`);
  console.log(`Background colors: ${list(first.tokens.backgroundColors)}`);
  console.log(`Corner radius values: ${list(first.tokens.radii)}`);
  if (first.notes.unreadableSheets) console.log(`Note: the browser blocked ${first.notes.unreadableSheets} style sheet(s). CSS variables and breakpoints can be incomplete.`);
  console.log('Files for each screen size: full.png, slice-NN.png, extract.json. Shared files: digest.md (read this first), hover.json, snapshot.html (the page copy), changing-parts.json.');
}

main().catch((err) => {
  console.error('The capture failed: ' + (err && err.message ? err.message.split('\n')[0] : err));
  process.exit(1);
});
