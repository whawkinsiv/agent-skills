// clone-ui page extractor.
// This file is one JavaScript expression. It runs inside a web page and returns a JSON-safe object.
// capture.mjs runs it automatically. You can also paste it into any browser tool that runs JavaScript.
// It reads the page only. It does not change the page and it does not send data anywhere.
(() => {
  const MAX_ELEMENTS = 6000;
  const MAX_OUTLINE_NODES = 160;
  const MAX_OUTLINE_DEPTH = 6;
  const MIN_OUTLINE_DEPTH = 3;
  const TRANSPARENT = new Set(['rgba(0, 0, 0, 0)', 'transparent']);

  const round = (n) => Math.round(n);
  const clip = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);

  const isVisible = (el, cs) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  };

  const describe = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean) : [];
    if (cls.length) s += '.' + cls.slice(0, 3).join('.');
    const role = el.getAttribute('role');
    if (role) s += `[role=${role}]`;
    return clip(s, 90);
  };

  const ownText = (el) => {
    let t = '';
    for (const n of el.childNodes) if (n.nodeType === 3) t += n.textContent;
    return t.replace(/\s+/g, ' ').trim();
  };

  const tally = (map, key, sample) => {
    const hit = map.get(key);
    if (hit) hit.count += 1;
    else map.set(key, { count: 1, sample });
  };

  const top = (map, n) =>
    [...map.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, n)
      .map(([value, v]) => ({ value, count: v.count, sample: v.sample }));

  // ---------- Pass 1: count the styles that visible elements use ----------
  const colors = { text: new Map(), background: new Map(), border: new Map() };
  const gradients = new Map();
  const typography = new Map();
  const spacing = new Map();
  const gaps = new Map();
  const radii = new Map();
  const shadows = new Map();
  const transitions = new Map();
  const animations = new Map();
  const pinned = [];
  const backgroundImages = [];

  const all = [...document.body.querySelectorAll('*')].slice(0, MAX_ELEMENTS);
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!isVisible(el, cs)) continue;
    const name = describe(el);
    const text = ownText(el);

    if (text) {
      tally(colors.text, cs.color, name);
      const typeKey = [
        cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
        cs.fontSize,
        cs.fontWeight,
        'lh ' + cs.lineHeight,
        'ls ' + cs.letterSpacing,
        cs.textTransform !== 'none' ? cs.textTransform : '',
      ]
        .filter(Boolean)
        .join(' / ');
      tally(typography, typeKey, `${name} "${clip(text, 40)}"`);
    }
    if (!TRANSPARENT.has(cs.backgroundColor)) tally(colors.background, cs.backgroundColor, name);
    if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') tally(colors.border, cs.borderTopColor, name);

    if (cs.backgroundImage !== 'none') {
      if (cs.backgroundImage.includes('gradient')) tally(gradients, clip(cs.backgroundImage, 220), name);
      if (cs.backgroundImage.includes('url(') && backgroundImages.length < 20) {
        backgroundImages.push({ el: name, image: clip(cs.backgroundImage, 200), size: cs.backgroundSize, position: cs.backgroundPosition });
      }
    }

    for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom']) {
      const v = cs[p];
      if (v && v !== '0px' && v.endsWith('px') && parseFloat(v) > 0) tally(spacing, v, name);
    }
    if ((cs.display.includes('flex') || cs.display.includes('grid')) && cs.gap !== 'normal' && cs.gap !== '0px') tally(gaps, cs.gap, name);
    if (cs.borderTopLeftRadius !== '0px') tally(radii, cs.borderRadius, name);
    if (cs.boxShadow !== 'none') tally(shadows, cs.boxShadow, name);

    if (cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0)) {
      tally(transitions, `${cs.transitionProperty} ${cs.transitionDuration} ${cs.transitionTimingFunction}`, name);
    }
    if (cs.animationName !== 'none') {
      tally(animations, `${cs.animationName} ${cs.animationDuration} ${cs.animationTimingFunction} ${cs.animationIterationCount}`, name);
    }
    if ((cs.position === 'fixed' || cs.position === 'sticky') && pinned.length < 15) {
      const r = el.getBoundingClientRect();
      pinned.push({ el: name, position: cs.position, top: cs.top, bottom: cs.bottom, zIndex: cs.zIndex, size: `${round(r.width)}x${round(r.height)}` });
    }
  }

  // ---------- Pass 2: an outline of the page structure and layout ----------
  let outlineNodes = 0;
  let depthLimit = MAX_OUTLINE_DEPTH;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'BR']);

  const layoutOf = (cs) => {
    if (cs.display.includes('flex')) {
      return `flex ${cs.flexDirection}${cs.flexWrap !== 'nowrap' ? ' wrap' : ''} justify:${cs.justifyContent} align:${cs.alignItems}${cs.gap !== 'normal' ? ' gap:' + cs.gap : ''}`;
    }
    if (cs.display.includes('grid')) {
      const cols = cs.gridTemplateColumns.split(' ').length;
      return `grid ${cols} cols (${clip(cs.gridTemplateColumns, 80)})${cs.gap !== 'normal' ? ' gap:' + cs.gap : ''}`;
    }
    return cs.display;
  };

  const walk = (el, depth) => {
    if (SKIP.has(el.tagName) || outlineNodes >= MAX_OUTLINE_NODES) return null;
    const cs = getComputedStyle(el);
    if (!isVisible(el, cs)) return null;

    const isLeafMedia = ['IMG', 'SVG', 'VIDEO', 'CANVAS', 'IFRAME', 'PICTURE'].includes(el.tagName.toUpperCase());
    const kids = [];
    if (!isLeafMedia && depth < depthLimit) {
      for (const child of el.children) {
        const k = walk(child, depth + 1);
        if (k) kids.push(k);
      }
    }

    const hasBox =
      !TRANSPARENT.has(cs.backgroundColor) || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none';
    const text = ownText(el);
    const hasPadding = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].some((p) => parseFloat(cs[p]) > 0);
    const isLayout = cs.display.includes('flex') || cs.display.includes('grid');
    const isSemantic = /^(HEADER|NAV|MAIN|SECTION|ARTICLE|ASIDE|FOOTER|FORM|UL|OL|TABLE|H[1-6]|BUTTON|A|INPUT|TEXTAREA|SELECT|LABEL)$/.test(el.tagName);

    // Remove plain wrappers that add no visual or layout information.
    if (kids.length === 1 && !hasBox && !text && !hasPadding && !isLayout && !isSemantic) return kids[0];

    outlineNodes += 1;
    const r = el.getBoundingClientRect();
    const node = {
      el: describe(el),
      rect: [round(r.left + scrollX), round(r.top + scrollY), round(r.width), round(r.height)],
    };
    if (isLayout) node.layout = layoutOf(cs);
    const style = {};
    if (!TRANSPARENT.has(cs.backgroundColor)) style.bg = cs.backgroundColor;
    if (cs.backgroundImage !== 'none') style.bgImage = clip(cs.backgroundImage, 120);
    if (hasPadding) style.padding = cs.padding;
    if (parseFloat(cs.borderTopWidth) > 0) style.border = `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`;
    if (cs.borderTopLeftRadius !== '0px') style.radius = cs.borderRadius;
    if (cs.boxShadow !== 'none') style.shadow = clip(cs.boxShadow, 120);
    if (cs.position !== 'static' && cs.position !== 'relative') style.position = cs.position;
    if (cs.maxWidth !== 'none') style.maxWidth = cs.maxWidth;
    if (cs.textAlign !== 'start' && cs.textAlign !== 'left') style.textAlign = cs.textAlign;
    if (Object.keys(style).length) node.style = style;
    if (text) {
      node.text = clip(text, 80);
      node.font = `${cs.fontSize}/${cs.lineHeight} ${cs.fontWeight} ${cs.color}`;
    }
    if (el.tagName === 'IMG') node.img = { alt: el.alt || '', fit: cs.objectFit };
    if (kids.length) node.children = kids;
    return node;
  };
  // Use the deepest outline that fits in the node limit. A cut-off outline loses the bottom of the page.
  let outline = null;
  for (; depthLimit >= MIN_OUTLINE_DEPTH; depthLimit -= 1) {
    outlineNodes = 0;
    outline = walk(document.body, 0);
    if (outlineNodes < MAX_OUTLINE_NODES) break;
  }

  // ---------- Pass 3: the repeated interface parts ----------
  const PROPS = [
    'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'textDecorationLine',
    'color', 'backgroundColor', 'backgroundImage', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderRadius',
    'padding', 'height', 'boxShadow', 'transitionProperty', 'transitionDuration', 'cursor',
  ];
  const variants = (selector, limit) => {
    const seen = new Map();
    for (const el of document.querySelectorAll(selector)) {
      const cs = getComputedStyle(el);
      if (!isVisible(el, cs)) continue;
      const style = {};
      for (const p of PROPS) style[p] = clip(String(cs[p]), 160);
      const key = JSON.stringify(style);
      const hit = seen.get(key);
      if (hit) hit.count += 1;
      else if (seen.size < limit) {
        const r = el.getBoundingClientRect();
        seen.set(key, {
          el: describe(el),
          text: clip((el.innerText || el.value || el.placeholder || '').replace(/\s+/g, ' ').trim(), 50),
          count: 1,
          size: `${round(r.width)}x${round(r.height)}`,
          style,
        });
      }
    }
    return [...seen.values()].sort((a, b) => b.count - a.count);
  };

  const components = {
    buttons: variants('button, [role="button"], input[type="submit"], input[type="button"], a[class*="btn" i], a[class*="button" i]', 8),
    links: variants('a', 8),
    inputs: variants('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select', 6),
    headings: variants('h1, h2, h3, h4, h5, h6', 10),
    bodyText: variants('p, li', 6),
  };

  // ---------- Pass 4: media ----------
  const images = [];
  for (const img of document.images) {
    if (images.length >= 40) break;
    const cs = getComputedStyle(img);
    if (!isVisible(img, cs)) continue;
    const r = img.getBoundingClientRect();
    images.push({
      src: clip(img.currentSrc || img.src || '', 200),
      alt: img.alt || '',
      rendered: `${round(r.width)}x${round(r.height)}`,
      fit: cs.objectFit,
      radius: cs.borderRadius,
    });
  }
  const media = {
    images,
    backgroundImages,
    inlineSvgCount: document.querySelectorAll('svg').length,
    videoCount: document.querySelectorAll('video').length,
    iframeCount: document.querySelectorAll('iframe').length,
    canvasCount: document.querySelectorAll('canvas').length,
  };

  // ---------- Pass 5: style sheet rules (variables, breakpoints, fonts, keyframes) ----------
  const cssVariables = {};
  const breakpoints = new Map();
  const fontFaces = [];
  const keyframes = [];
  let unreadableSheets = 0;

  const readRules = (rules) => {
    for (const rule of rules) {
      const kind = rule.constructor.name;
      if (kind === 'CSSStyleRule') {
        if (/^(:root|html|body)(\b|$|,|\s|\.|\[)/.test(rule.selectorText || '')) {
          for (const prop of rule.style) {
            if (prop.startsWith('--') && Object.keys(cssVariables).length < 250) {
              cssVariables[`${prop} @ ${clip(rule.selectorText, 40)}`] = clip(rule.style.getPropertyValue(prop).trim(), 120);
            }
          }
        }
      } else if (kind === 'CSSMediaRule') {
        tally(breakpoints, rule.conditionText || rule.media.mediaText, '');
        readRules(rule.cssRules);
      } else if (kind === 'CSSFontFaceRule') {
        if (fontFaces.length < 40) {
          fontFaces.push({
            family: rule.style.getPropertyValue('font-family').replace(/["']/g, ''),
            weight: rule.style.getPropertyValue('font-weight') || 'normal',
            style: rule.style.getPropertyValue('font-style') || 'normal',
            src: clip(rule.style.getPropertyValue('src'), 160),
          });
        }
      } else if (kind === 'CSSKeyframesRule') {
        if (keyframes.length < 15) keyframes.push({ name: rule.name, css: clip(rule.cssText.replace(/\s+/g, ' '), 500) });
      } else if (rule.cssRules) {
        readRules(rule.cssRules);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      readRules(sheet.cssRules);
    } catch (e) {
      unreadableSheets += 1; // The browser blocks access to style sheets from another origin.
    }
  }

  const fontLinks = [...document.querySelectorAll('link[rel="stylesheet"], link[rel="preload"][as="font"]')]
    .map((l) => l.href)
    .filter((h) => /font|typekit|fontshare/i.test(h))
    .slice(0, 10);

  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);

  return {
    page: {
      url: location.href,
      title: document.title,
      lang: document.documentElement.lang || '',
      viewport: `${innerWidth}x${innerHeight}`,
      documentHeight: document.documentElement.scrollHeight,
      colorScheme: root.colorScheme,
      bodyBackground: body.backgroundColor,
      bodyColor: body.color,
      bodyFont: `${body.fontFamily} ${body.fontSize}/${body.lineHeight}`,
      elementCount: all.length,
    },
    tokens: {
      textColors: top(colors.text, 12),
      backgroundColors: top(colors.background, 12),
      borderColors: top(colors.border, 8),
      gradients: top(gradients, 6),
      typography: top(typography, 20),
      spacing: top(spacing, 16),
      gaps: top(gaps, 10),
      radii: top(radii, 8),
      shadows: top(shadows, 8),
    },
    fonts: {
      loaded: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/["']/g, '')} ${f.weight} ${f.style}`))].slice(0, 40),
      fontFaces,
      fontLinks,
    },
    cssVariables,
    breakpoints: top(breakpoints, 20).map((b) => ({ query: b.value, rules: b.count })),
    motion: { transitions: top(transitions, 10), animations: top(animations, 10), keyframes },
    pinned,
    components,
    media,
    outline,
    notes: {
      unreadableSheets,
      outlineTruncated: outlineNodes >= MAX_OUTLINE_NODES,
      outlineDepth: Math.max(depthLimit, MIN_OUTLINE_DEPTH),
      elementsTruncated: all.length >= MAX_ELEMENTS,
    },
  };
})()
