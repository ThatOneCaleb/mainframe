/* ============================================
   MAINFRAME — Work page interactions
   Lenis + GSAP ScrollTrigger
   ============================================ */

(function () {
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }

  document.addEventListener('DOMContentLoaded', init);

  var lenis;

  function init() {
    initLenis();
    initCursor();
    initRollupHeadings();
    initSpreadText();
    initReveals();
    initHorizontalTrack();
    initParallax();
    initStats();
    initScrollProgress();
    initMobileMenu();

    // Recompute pin/scroll positions once images have loaded.
    window.addEventListener('load', function () {
      ScrollTrigger.refresh();
    });
    setTimeout(function () { ScrollTrigger.refresh(); }, 600);
  }

  /* ---------- Lenis smooth scroll ---------- */
  function initLenis() {
    if (typeof Lenis === 'undefined') return;
    lenis = new Lenis({
      duration: 1.2,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    var cursor = document.getElementById('cursor');
    var dot = document.getElementById('cursor-dot');
    if (!cursor || !dot) return;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

    var x = window.innerWidth / 2, y = window.innerHeight / 2;
    var cx = x, cy = y, shown = false;

    gsap.set([cursor, dot], { xPercent: -50, yPercent: -50, opacity: 0 });

    window.addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY;
      gsap.set(dot, { x: x, y: y });
      if (!shown) { shown = true; gsap.to([cursor, dot], { opacity: 1, duration: 0.3 }); }
    });

    gsap.ticker.add(function () {
      cx += (x - cx) * 0.18;
      cy += (y - cy) * 0.18;
      gsap.set(cursor, { x: cx, y: cy });
    });

    document.querySelectorAll('a, button, [data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        cursor.classList.add('is-hover');
        if (el.getAttribute('data-cursor') === 'view') cursor.classList.add('is-view');
      });
      el.addEventListener('mouseleave', function () {
        cursor.classList.remove('is-hover', 'is-view');
      });
    });

    document.addEventListener('mouseleave', function () {
      gsap.to([cursor, dot], { opacity: 0, duration: 0.3 });
    });
    document.addEventListener('mouseenter', function () {
      gsap.to([cursor, dot], { opacity: 1, duration: 0.3 });
    });
  }

  /* ---------- Char rollup headings (word-grouped — no mid-word breaks) ---------- */
  function initRollupHeadings() {
    var headings = document.querySelectorAll('[data-rollup]');
    if (!headings.length) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    headings.forEach(function (heading) {
      var lines = splitHeadingToLines(heading);
      if (!lines.length || reduce) return;
      lines.forEach(function (lineChars, lineIdx) {
        gsap.fromTo(lineChars,
          { yPercent: 60, opacity: 0 },
          {
            yPercent: 0, opacity: 1, duration: 0.9, ease: 'power4.out',
            stagger: 0.02, delay: lineIdx * 0.08,
            scrollTrigger: { trigger: heading, start: 'top 88%', toggleActions: 'play none none none' }
          }
        );
      });
    });
  }

  function splitHeadingToLines(heading) {
    var sourceNodes = Array.prototype.slice.call(heading.childNodes);
    var allLineChars = [];
    var lines = [[]];
    sourceNodes.forEach(function (node) {
      if (node.nodeName === 'BR') lines.push([]);
      else lines[lines.length - 1].push(node);
    });
    heading.innerHTML = '';

    lines.forEach(function (lineNodes) {
      var lineEl = document.createElement('span');
      lineEl.className = 'rollup-line';
      var charsInLine = [];
      lineNodes.forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          appendChars(node.textContent, lineEl, charsInLine);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          var wrapper = node.cloneNode(true);
          wrapper.classList.add('rollup-char');
          lineEl.appendChild(wrapper);
          charsInLine.push(wrapper);
        }
      });
      heading.appendChild(lineEl);
      if (charsInLine.length) allLineChars.push(charsInLine);
    });
    return allLineChars;
  }

  function appendChars(text, parent, collector) {
    var tokens = text.split(/(\s+)/);
    tokens.forEach(function (tok) {
      if (tok === '') return;
      if (/^\s+$/.test(tok)) { parent.appendChild(document.createTextNode(' ')); return; }
      var word = document.createElement('span');
      word.className = 'rollup-word';
      for (var i = 0; i < tok.length; i++) {
        var span = document.createElement('span');
        span.className = 'rollup-char';
        span.textContent = tok[i];
        word.appendChild(span);
        collector.push(span);
      }
      parent.appendChild(word);
    });
  }

  /* ---------- Spread text ---------- */
  function initSpreadText() {
    var els = document.querySelectorAll('[data-spread]');
    if (!els.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    els.forEach(function (el) {
      gsap.fromTo(el,
        { letterSpacing: '-0.04em', wordSpacing: '0em' },
        {
          letterSpacing: '0.01em', wordSpacing: '0.28em', ease: 'none',
          scrollTrigger: {
            trigger: el.closest('.work-cta, .section') || el,
            start: 'top bottom', end: 'center 60%', scrub: 0.6
          }
        }
      );
    });
  }

  /* ---------- Reveal-on-scroll ---------- */
  function initReveals() {
    gsap.utils.toArray('.reveal-el').forEach(function (el) {
      gsap.from(el, {
        y: 48, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' }
      });
    });
  }

  /* ---------- Horizontal pinned gallery ---------- */
  function initHorizontalTrack() {
    var section = document.getElementById('h-track');
    var inner = document.getElementById('h-track-inner');
    if (!section || !inner) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () {
      var amount = function () { return Math.max(inner.scrollWidth - window.innerWidth, 0); };
      var tween = gsap.to(inner, { x: function () { return -amount(); }, ease: 'none' });
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: function () { return '+=' + amount(); },
        pin: true,
        animation: tween,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1
      });
    });
  }

  /* ---------- Parallax media ---------- */
  function initParallax() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var img = document.querySelector('.flagship-img');
    if (img) {
      gsap.fromTo(img, { yPercent: -2 }, {
        yPercent: -14, ease: 'none',
        scrollTrigger: { trigger: '.flagship-media', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }
  }

  /* ---------- Count-up stats ---------- */
  function initStats() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var suf = el.getAttribute('data-suffix') || '';
      var pre = el.getAttribute('data-prefix') || '';
      var obj = { v: 0 };
      gsap.to(obj, {
        v: target, duration: 1.9, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' },
        onUpdate: function () { el.textContent = pre + obj.v.toFixed(dec) + suf; },
        onComplete: function () { el.textContent = pre + target.toFixed(dec) + suf; }
      });
    });
  }

  /* ---------- Scroll progress bar ---------- */
  function initScrollProgress() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;
    function update() {
      var doc = document.documentElement;
      var max = (doc.scrollHeight - window.innerHeight) || 1;
      var p = Math.min(Math.max((window.scrollY || window.pageYOffset) / max, 0), 1);
      bar.style.transform = 'scaleX(' + p + ')';
    }
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update });
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- Mobile menu ---------- */
  function initMobileMenu() {
    var toggle = document.getElementById('nav-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;
    toggle.addEventListener('click', function () {
      var active = toggle.classList.toggle('active');
      menu.classList.toggle('active');
      document.body.style.overflow = active ? 'hidden' : '';
      if (lenis) { active ? lenis.stop() : lenis.start(); }
    });
    menu.querySelectorAll('.mobile-link').forEach(function (link) {
      link.addEventListener('click', function () {
        toggle.classList.remove('active');
        menu.classList.remove('active');
        document.body.style.overflow = '';
        if (lenis) lenis.start();
      });
    });
  }

})();
