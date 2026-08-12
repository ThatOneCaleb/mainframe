/* ============================================
   scroll-capture.mjs
   Gradually wheel-scrolls a page so Lenis / GSAP
   ScrollTrigger animations actually fire, and
   screenshots at evenly spaced checkpoints.

   Usage:
     node scroll-capture.mjs <url> <label> [shots] [viewport]

   Examples:
     node scroll-capture.mjs https://lusion.co lusion 16
     node scroll-capture.mjs https://lusion.co lusion 16 mobile

   Output:
     template-reference/<label>/scroll/desktop-NN.png  (or mobile-NN.png)
   ============================================ */

import puppeteer from 'puppeteer';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const url      = process.argv[2];
const label    = process.argv[3] || 'capture';
const SHOTS     = parseInt(process.argv[4] || '16', 10);
const viewport  = (process.argv[5] || 'desktop').toLowerCase();

if (!url) {
  console.error('Usage: node scroll-capture.mjs <url> <label> [shots] [desktop|mobile]');
  process.exit(1);
}

const isMobile = viewport === 'mobile';
const VW = isMobile ? 390 : 1440;
const VH = isMobile ? 844 : 900;

const outDir = join(__dirname, 'template-reference', label, 'scroll');
mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // Minimal flags — forcing --use-gl=swiftshader breaks WebGL2 context
  // creation in this environment, which freezes WebGL sites (lusion) on
  // their preloader. Chrome's default path renders them fine.
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 });

  console.log(`Loading ${url} (${viewport} ${VW}x${VH}) ...`);
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});

  // Let preloaders / intro animations finish. Many showcase sites (lusion etc.)
  // run a multi-second counter intro before the hero appears.
  await sleep(8000);
  // Nudge once to dismiss any "scroll to enter" intro state, then settle.
  await page.mouse.move(VW / 2, VH / 2);
  await page.mouse.wheel({ deltaY: 40 });
  await sleep(1500);

  // Measure the full scrollable height
  const metrics = await page.evaluate(() => ({
    scrollHeight: Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    ),
    innerHeight: window.innerHeight
  }));

  const totalScroll = Math.max(metrics.scrollHeight - metrics.innerHeight, 1);
  const prefix = isMobile ? 'mobile' : 'desktop';

  // Virtual-scroll sites (Lenis/canvas experiences) keep document height at the
  // viewport and intercept the wheel. Detect that and switch to "blind wheel":
  // fire a fixed wheel delta per checkpoint and never stop on measured progress.
  const virtualScroll = totalScroll <= metrics.innerHeight + 4;
  const stepPx = virtualScroll
    ? metrics.innerHeight * 1.15        // blind: ~1 viewport of wheel per checkpoint
    : totalScroll / (SHOTS - 1);        // measured: even spread across the range

  console.log(`Page height: ${metrics.scrollHeight}px, scrollable: ${totalScroll}px`);
  console.log(virtualScroll
    ? `Virtual-scroll detected -> blind-wheel mode, ${Math.round(stepPx)}px/checkpoint`
    : `Native scroll -> measured mode`);
  console.log(`Capturing ${SHOTS} checkpoints ...`);

  let lastY = -1;
  for (let i = 0; i < SHOTS; i++) {
    // Read where Lenis / native scroll actually is (may stay 0 in virtual mode)
    const y = await page.evaluate(() => window.scrollY || window.pageYOffset || 0);

    const n = String(i).padStart(2, '0');
    const file = join(outDir, `${prefix}-${n}.png`);
    await page.screenshot({ path: file });
    const pct = virtualScroll ? Math.round((i / (SHOTS - 1)) * 100)
                              : Math.round((y / totalScroll) * 100);
    console.log(`  [${n}] scrollY=${Math.round(y)}px (~${pct}%) -> ${prefix}-${n}.png`);

    // Only stop early in measured mode (virtual mode can't trust scrollY).
    if (!virtualScroll && i > 0 && Math.abs(y - lastY) < 4 && y >= totalScroll - 8) {
      console.log('  Reached bottom early.');
      break;
    }
    lastY = y;

    if (i < SHOTS - 1) {
      // Wheel in a few small increments so Lenis eases smoothly and
      // ScrollTrigger callbacks fire, rather than jumping.
      const micro = 6;
      for (let m = 0; m < micro; m++) {
        await page.mouse.wheel({ deltaY: stepPx / micro });
        await sleep(70);
      }
      // Let the animation for this checkpoint settle before the shot
      await sleep(750);
    }
  }

  await browser.close();
  console.log(`\nDone. Screenshots in: template-reference/${label}/scroll/`);
})();
