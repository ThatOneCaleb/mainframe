/**
 * Template Extractor — given a URL, pulls all design + animation code
 * and saves a structured reference package to ./template-reference/
 *
 * Usage: node extract-template.mjs https://example.com [label]
 */

import puppeteer from 'puppeteer';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const url = process.argv[2];
const label = process.argv[3] || 'site';

if (!url) {
  console.error('Usage: node extract-template.mjs <url> [label]');
  process.exit(1);
}

const outDir = join(__dirname, 'template-reference', label);
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

console.log(`\n🔍 Extracting: ${url}`);
console.log(`📁 Output: template-reference/${label}/\n`);

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });

// Collect all network responses (CSS, JS)
const resourceMap = {};
page.on('response', async (response) => {
  const resUrl = response.url();
  const ct = response.headers()['content-type'] || '';
  if (ct.includes('css') || ct.includes('javascript')) {
    try {
      const text = await response.text();
      resourceMap[resUrl] = { type: ct.includes('css') ? 'css' : 'js', text };
    } catch {}
  }
});

await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });

// Wait a moment for any deferred animations to initialize
await new Promise(r => setTimeout(r, 3000));

// ── Extract everything from the page ──────────────────────────────────────────
const extracted = await page.evaluate(() => {
  const result = {};

  // Full HTML
  result.html = document.documentElement.outerHTML;

  // All <link> CSS hrefs
  result.cssLinks = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map(l => l.href);

  // All <script> srcs
  result.scriptSrcs = [...document.querySelectorAll('script[src]')]
    .map(s => s.src);

  // Inline <style> blocks
  result.inlineStyles = [...document.querySelectorAll('style')]
    .map(s => s.textContent);

  // Inline <script> blocks (non-src)
  result.inlineScripts = [...document.querySelectorAll('script:not([src])')]
    .map(s => s.textContent)
    .filter(t => t.trim().length > 0);

  // CSS custom properties (design tokens)
  const tokens = {};
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.selectorText === ':root') {
          const styles = rule.style;
          for (let i = 0; i < styles.length; i++) {
            const prop = styles[i];
            if (prop.startsWith('--')) tokens[prop] = styles.getPropertyValue(prop).trim();
          }
        }
      }
    } catch {}
  }
  result.cssTokens = tokens;

  // Computed styles on key elements
  const selectors = ['body', 'h1', 'h2', 'h3', 'p', 'a', 'button', 'nav', 'header', 'footer', 'section'];
  result.computedStyles = {};
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const cs = getComputedStyle(el);
    result.computedStyles[sel] = {
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      padding: cs.padding,
      margin: cs.margin,
    };
  }

  // Colors in use (background + text from all elements, deduplicated)
  const colorSet = new Set();
  document.querySelectorAll('*').forEach(el => {
    const cs = getComputedStyle(el);
    ['color', 'backgroundColor', 'borderColor', 'outlineColor'].forEach(prop => {
      const v = cs[prop];
      if (v && v !== 'rgba(0, 0, 0, 0)' && v !== 'transparent') colorSet.add(v);
    });
  });
  result.colorsInUse = [...colorSet];

  // Font families used
  const fontSet = new Set();
  document.querySelectorAll('*').forEach(el => {
    const ff = getComputedStyle(el).fontFamily;
    if (ff) fontSet.add(ff.split(',')[0].trim().replace(/['"]/g, ''));
  });
  result.fontsInUse = [...fontSet];

  // Google Fonts links
  result.googleFonts = [...document.querySelectorAll('link[href*="fonts.googleapis.com"]')]
    .map(l => l.href);

  // Page structure: sections/containers
  result.pageStructure = [...document.querySelectorAll('section, [class*="section"], [class*="hero"], [class*="container"]')]
    .slice(0, 30)
    .map(el => ({
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      classes: [...el.classList].join(' '),
      childCount: el.children.length,
    }));

  // Animation libraries detected
  result.animLibraries = {
    gsap: typeof window.gsap !== 'undefined',
    three: typeof window.THREE !== 'undefined',
    framerMotion: !!document.querySelector('[data-framer-name], [data-framer-component-type]'),
    lenis: typeof window.Lenis !== 'undefined' || typeof window.lenis !== 'undefined',
    locomotive: typeof window.LocomotiveScroll !== 'undefined',
    anime: typeof window.anime !== 'undefined',
    aos: typeof window.AOS !== 'undefined',
    scrollTrigger: typeof window.ScrollTrigger !== 'undefined',
    swiper: typeof window.Swiper !== 'undefined',
  };

  // Canvas elements (Three.js / WebGL indicators)
  result.canvasElements = [...document.querySelectorAll('canvas')].map(c => ({
    id: c.id,
    classes: [...c.classList].join(' '),
    width: c.width,
    height: c.height,
  }));

  return result;
});

// ── Filter animation-related code from scripts ────────────────────────────────
const animKeywords = ['gsap', 'ScrollTrigger', 'THREE', 'WebGL', 'canvas', 'Lenis',
  'locomotive', 'anime(', 'framer', 'motion', 'keyframe', '@keyframe',
  'transform', 'translate', 'rotate', 'scale', 'opacity', 'easing',
  'timeline', 'tween', 'from(', 'to(', 'fromTo('];

function extractAnimationBlocks(code) {
  const lines = code.split('\n');
  const blocks = [];
  let inBlock = false;
  let buffer = [];
  let depth = 0;

  for (const line of lines) {
    const lower = line.toLowerCase();
    const hasKw = animKeywords.some(kw => lower.includes(kw.toLowerCase()));
    if (hasKw || inBlock) {
      buffer.push(line);
      depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
      inBlock = depth > 0 || hasKw;
    } else {
      if (buffer.length > 0) {
        blocks.push(buffer.join('\n'));
        buffer = [];
        depth = 0;
        inBlock = false;
      }
    }
  }
  if (buffer.length) blocks.push(buffer.join('\n'));
  return blocks;
}

// ── Screenshots ───────────────────────────────────────────────────────────────
console.log('📸 Taking screenshots...');

await page.screenshot({ path: join(outDir, 'screenshot-desktop.png'), fullPage: true });

await page.setViewport({ width: 375, height: 812 });
await new Promise(r => setTimeout(r, 1000));
await page.screenshot({ path: join(outDir, 'screenshot-mobile.png'), fullPage: true });

await page.setViewport({ width: 1440, height: 900 });

// Above-fold hero screenshot
await page.screenshot({ path: join(outDir, 'screenshot-hero.png'), fullPage: false });

console.log('✅ Screenshots saved');

// ── Collect external CSS/JS content ──────────────────────────────────────────
const animationCode = [];

for (const [resUrl, { type, text }] of Object.entries(resourceMap)) {
  if (type === 'js') {
    const blocks = extractAnimationBlocks(text);
    if (blocks.length > 0) {
      animationCode.push({ source: resUrl, blocks });
    }
  }
}

// Also scan inline scripts
for (const script of extracted.inlineScripts) {
  const blocks = extractAnimationBlocks(script);
  if (blocks.length > 0) {
    animationCode.push({ source: 'inline', blocks });
  }
}

// ── Save all CSS ──────────────────────────────────────────────────────────────
let allCss = extracted.inlineStyles.join('\n\n/* --- next inline style block --- */\n\n');
for (const [resUrl, { type, text }] of Object.entries(resourceMap)) {
  if (type === 'css') {
    allCss += `\n\n/* === ${resUrl} === */\n${text}`;
  }
}
writeFileSync(join(outDir, 'all-styles.css'), allCss);

// ── Save full HTML ────────────────────────────────────────────────────────────
writeFileSync(join(outDir, 'page.html'), extracted.html);

// ── Save animation code ───────────────────────────────────────────────────────
let animOutput = `/* ANIMATION CODE EXTRACTED FROM: ${url} */\n\n`;
for (const { source, blocks } of animationCode) {
  animOutput += `\n/* ========== Source: ${source} ========== */\n`;
  animOutput += blocks.join('\n/* --- --- */\n');
}
writeFileSync(join(outDir, 'animation-code.js'), animOutput);

// ── Save all external JS ──────────────────────────────────────────────────────
let allJs = '';
for (const [resUrl, { type, text }] of Object.entries(resourceMap)) {
  if (type === 'js') allJs += `\n/* === ${resUrl} === */\n${text}\n`;
}
writeFileSync(join(outDir, 'all-scripts.js'), allJs);

// ── Build summary report ──────────────────────────────────────────────────────
const report = {
  url,
  extractedAt: new Date().toISOString(),
  animationLibraries: extracted.animLibraries,
  canvasElements: extracted.canvasElements,
  cssTokens: extracted.cssTokens,
  colorsInUse: extracted.colorsInUse.slice(0, 60),
  fontsInUse: extracted.fontsInUse,
  googleFonts: extracted.googleFonts,
  computedStyles: extracted.computedStyles,
  pageStructure: extracted.pageStructure,
  cssLinks: extracted.cssLinks,
  scriptSrcs: extracted.scriptSrcs,
  animationBlocksFound: animationCode.reduce((n, { blocks }) => n + blocks.length, 0),
};

writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));

// ── Human-readable summary ────────────────────────────────────────────────────
const summary = `# Template Reference — ${url}
Extracted: ${new Date().toLocaleString()}

## Animation Libraries Detected
${Object.entries(extracted.animLibraries).filter(([, v]) => v).map(([k]) => `- ${k}`).join('\n') || '- None detected'}

## Canvas / WebGL Elements
${extracted.canvasElements.length ? extracted.canvasElements.map(c => `- <canvas id="${c.id}" class="${c.classes}" ${c.width}x${c.height}>`).join('\n') : '- None'}

## Fonts
${extracted.fontsInUse.slice(0, 10).join(', ')}

## Google Fonts
${extracted.googleFonts.join('\n') || 'None'}

## CSS Custom Properties (Design Tokens)
${Object.entries(extracted.cssTokens).map(([k, v]) => `${k}: ${v}`).join('\n') || 'None found'}

## Key Computed Styles
${Object.entries(extracted.computedStyles).map(([sel, styles]) =>
  `### ${sel}\n${Object.entries(styles).map(([k, v]) => `  ${k}: ${v}`).join('\n')}`
).join('\n\n')}

## Page Structure (sections/containers)
${extracted.pageStructure.map(s => `- <${s.tag}> id="${s.id || ''}" class="${s.classes}" (${s.childCount} children)`).join('\n')}

## Colors In Use (sample)
${extracted.colorsInUse.slice(0, 30).join('\n')}

## Script Sources
${extracted.scriptSrcs.join('\n')}

## Stylesheet Sources
${extracted.cssLinks.join('\n')}

## Animation Code Blocks Found
${report.animationBlocksFound} blocks saved to animation-code.js

## Files Saved
- page.html          — full page HTML
- all-styles.css     — all CSS (inline + external)
- all-scripts.js     — all JS (external)
- animation-code.js  — animation-related code only
- report.json        — machine-readable full report
- screenshot-desktop.png
- screenshot-mobile.png
- screenshot-hero.png
`;

writeFileSync(join(outDir, 'SUMMARY.md'), summary);

await browser.close();

console.log('\n✅ Extraction complete!');
console.log(`\n📂 Files saved to: template-reference/${label}/`);
console.log('   page.html             — full HTML');
console.log('   all-styles.css        — all CSS');
console.log('   all-scripts.js        — all external JS');
console.log('   animation-code.js     — animation blocks only');
console.log('   report.json           — structured data');
console.log('   SUMMARY.md            — human-readable summary ← paste into Claude');
console.log('   screenshot-*.png      — desktop / mobile / hero shots\n');
