/* ============================================================
   MAINFRAME v2 — cinematic scroll choreography
   Lenis + GSAP ScrollTrigger. Reveals use IntersectionObserver
   (reliable around pins); GSAP drives scrub-only effects that
   never hide content permanently.
   ============================================================ */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 860px)').matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);
  document.documentElement.classList.add('lenis');

  /* ---------- Loader ---------- */
  var loader = document.getElementById('loader');
  var bar = document.getElementById('loader-bar');
  var pct = document.getElementById('loader-percent');
  var p = 0, started = false;
  document.body.style.overflow = 'hidden';

  var tick = setInterval(function () {
    p += Math.random() * 15 + 5;
    if (p >= 100) { p = 100; clearInterval(tick); setTimeout(done, 300); }
    if (bar) bar.style.width = p + '%';
    if (pct) pct.textContent = String(Math.floor(p)).padStart(2, '0');
  }, 110);
  setTimeout(function () { if (!started) { p = 100; if (bar) bar.style.width = '100%'; done(); } }, 4000);

  function done() {
    if (started) return; started = true;
    loader && loader.classList.add('done');
    document.body.style.overflow = '';
    heroIntro();
    if (hasGSAP) setTimeout(function () { ScrollTrigger.refresh(); }, 80);
  }

  /* ---------- Lenis + GSAP ticker ---------- */
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    if (hasGSAP) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      requestAnimationFrame(function raf(t) { lenis.raf(t); requestAnimationFrame(raf); });
    }
  } else if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ---------- anchor scrolling ---------- */
  document.querySelectorAll('[data-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id && id.charAt(0) === '#') {
        var t = document.querySelector(id);
        if (t) { e.preventDefault(); if (lenis) lenis.scrollTo(t, { offset: 0, duration: 1.4 }); else t.scrollIntoView({ behavior: 'smooth' }); closeMenu(); }
      }
    });
  });

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  function onScroll() { if (nav) nav.classList.toggle('scrolled', (window.scrollY || window.pageYOffset) > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var toggle = document.getElementById('nav-toggle'), menu = document.getElementById('mobile-menu');
  function closeMenu() { toggle && toggle.classList.remove('active'); menu && menu.classList.remove('active'); }
  if (toggle) toggle.addEventListener('click', function () { toggle.classList.toggle('active'); menu.classList.toggle('active'); });

  /* ---------- word splitter for cinematic reveals ---------- */
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = '';
    var inners = [];
    words.forEach(function (w, i) {
      var outer = document.createElement('span'); outer.className = 'rw';
      var inner = document.createElement('span'); inner.textContent = w;
      outer.appendChild(inner); el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      inners.push(inner);
    });
    return inners;
  }

  /* ---------- prepare reveal-lines ---------- */
  var lineSets = [];
  document.querySelectorAll('.reveal-lines').forEach(function (el) {
    var inners = splitWords(el);
    if (reduce || !hasGSAP) { inners.forEach(function (s) { s.style.transform = 'none'; }); }
    else { gsap.set(inners, { yPercent: 116 }); lineSets.push({ el: el, inners: inners, done: false }); }
  });

  /* ---------- reveals via IntersectionObserver (reliable) ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        if (el.classList.contains('reveal-lines')) {
          var set = lineSets.filter(function (s) { return s.el === el; })[0];
          if (set && !set.done && hasGSAP && !reduce) {
            set.done = true;
            gsap.to(set.inners, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.05 });
          }
          el.classList.add('in');
        } else {
          el.classList.add('in');
        }
        io.unobserve(el);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal, .reveal-lines').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal, .reveal-lines').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- hero intro (after loader) ---------- */
  function heroIntro() {
    if (!hasGSAP || reduce) {
      document.querySelectorAll('[data-hero-inner] > *, [data-hero-device], [data-hero-cue]').forEach(function (el) { el.style.opacity = 1; });
      return;
    }
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('[data-hero-inner] > *', { y: 34, opacity: 0, duration: 1.1, stagger: 0.09 })
      .from('[data-hero-device]', { y: 70, opacity: 0, scale: 0.97, duration: 1.3 }, '-=0.8')
      .from('[data-hero-cue]', { opacity: 0, duration: 0.6 }, '-=0.5');
  }

  /* ---------- scrub-only GSAP effects (never hide content) ---------- */
  if (hasGSAP && !reduce) {
    var hero = document.getElementById('hero');
    if (hero) {
      var ht = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('[data-hero-word]', { xPercent: -14, yPercent: -18, ease: 'none', scrollTrigger: ht });
      gsap.to('[data-hero-device]', { yPercent: -16, scale: 1.05, ease: 'none', scrollTrigger: ht });
      gsap.to('[data-hero-inner]', { yPercent: -28, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: '62% top', scrub: true } });
    }

    gsap.to('[data-scrolltext]', { xPercent: -34, ease: 'none',
      scrollTrigger: { trigger: '.scrolltext-band', start: 'top bottom', end: 'bottom top', scrub: true } });

    var track = document.querySelector('[data-process-track]');
    var pin = document.querySelector('.process-pin');
    if (track && pin && !mobile) {
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + (dist() + window.innerHeight * 0.15); }, pin: true, scrub: 1, invalidateOnRefresh: true } });
    }

    gsap.to('[data-closer-word]', { xPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '.closer', start: 'top bottom', end: 'bottom top', scrub: true } });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();
