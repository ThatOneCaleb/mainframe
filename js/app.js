/* ============================================
   MAINFRAME — App Logic
   Lenis + GSAP + ScrollTrigger + Interactions
   ============================================ */

(function () {
  // Wait for DOM
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    initPreloader();
    initLenis();
    initScrollReveal();
    initNavBehavior();
    initServiceTabs();
    initMobileMenu();
    initSmoothScrollLinks();
    initLamp();
    initPhysicsPin();
    initFlowArt();
    initStatCounters();
    initHeroBottomBar();
    initRollupHeadings();
    initScrollProgress();
    initSpreadText();
    initApproachFlow();
    initHero3D();
  }

  /* ==========================================
     HERO 3D — cursor-driven tilt with per-word
     depth, so the headline floats in 3D space.
     ========================================== */

  function initHero3D() {
    var hero = document.getElementById('hero');
    var heading = document.getElementById('hero-heading');
    if (!hero || !heading) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;

    // Stagger the words in depth so they parallax as the heading tilts.
    var words = heading.querySelectorAll('.word');
    words.forEach(function (w, i) {
      gsap.set(w, { z: 6 + (i % 5) * 24 });
    });

    var rx = 0, ry = 0, trx = 0, try_ = 0, raf = null;

    function render() {
      rx += (trx - rx) * 0.1;
      ry += (try_ - ry) * 0.1;
      gsap.set(heading, { rotationY: ry, rotationX: rx });
      if (Math.abs(trx - rx) > 0.01 || Math.abs(try_ - ry) > 0.01) {
        raf = requestAnimationFrame(render);
      } else { raf = null; }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(render); }

    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;   // -0.5 … 0.5
      var py = (e.clientY - r.top) / r.height - 0.5;
      trx = -py * 18;   // tilt up/down
      try_ = px * 20;   // tilt left/right
      kick();
    });
    hero.addEventListener('mouseleave', function () {
      trx = 0; try_ = 0; kick();
    });
  }

  /* ==========================================
     OUR APPROACH — timeline draw + step reveal
     ========================================== */

  function initApproachFlow() {
    var flow = document.getElementById('approach-flow');
    if (!flow) return;

    var fill = flow.querySelector('.approach-track-fill');
    var steps = flow.querySelectorAll('.approach-step');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce) { flow.classList.add('is-active'); return; }

    var tl = gsap.timeline({
      scrollTrigger: { trigger: flow, start: 'top 78%', toggleActions: 'play none none none' },
      onStart: function () { flow.classList.add('is-active'); }
    });

    if (fill) {
      tl.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power3.inOut' });
    }
    tl.from(steps, {
      y: 28, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.14
    }, '-=0.85');
  }

  /* ==========================================
     PRELOADER
     ========================================== */

  function initPreloader() {
    const loader = document.getElementById('loader');
    const bar = document.getElementById('loader-bar');
    const percent = document.getElementById('loader-percent');
    const status = document.getElementById('loader-status');
    if (!loader) return;

    var statusMessages = [
      'INITIALIZING SYSTEMS',
      'LOADING ASSETS',
      'COMPILING SHADERS',
      'BUILDING SCENE',
      'RENDERING PARTICLES',
      'ESTABLISHING CONNECTION',
      'FINALIZING'
    ];
    var lastStatusIndex = -1;

    let progress = 0;
    const target = 100;

    function tick() {
      // Simulate loading — accelerates as Three.js loads
      const increment = window.__heroReady ? 8 : 2;
      progress = Math.min(progress + increment + Math.random() * 3, target);

      bar.style.width = progress + '%';
      // Zero-padded percentage
      var p = Math.floor(progress);
      percent.textContent = String(p).padStart(3, '0');

      // Cycle status messages based on progress
      if (status) {
        var idx = Math.min(Math.floor(progress / (100 / statusMessages.length)), statusMessages.length - 1);
        if (idx !== lastStatusIndex) {
          lastStatusIndex = idx;
          status.textContent = statusMessages[idx];
        }
      }

      if (progress >= target) {
        setTimeout(function () {
          loader.classList.add('loaded');
          animateHeroEntrance();
        }, 300);
        return;
      }

      requestAnimationFrame(tick);
    }

    // Start after a brief delay so Three.js can initialize
    setTimeout(tick, 200);
  }

  /* ==========================================
     HERO ENTRANCE
     ========================================== */

  function animateHeroEntrance() {
    const label = document.querySelector('.hero .section-label');
    const words = document.querySelectorAll('.hero-heading .word');
    const scrollInd = document.getElementById('scroll-indicator');

    const tl = gsap.timeline({ delay: 0.2 });

    // Label fades in
    if (label) {
      tl.fromTo(label,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
      );
    }

    // Words stagger in
    if (words.length) {
      tl.fromTo(words,
        { opacity: 0, y: 40 },
        {
          opacity: 1, y: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.06
        },
        '-=0.3'
      );
    }

    // Scroll indicator
    if (scrollInd) {
      tl.fromTo(scrollInd,
        { opacity: 0 },
        { opacity: 0.6, duration: 0.8, ease: 'power2.out' },
        '-=0.3'
      );
    }
  }

  /* ==========================================
     LENIS SMOOTH SCROLL
     ========================================== */

  let lenis;

  function initLenis() {
    if (typeof Lenis === 'undefined') return;

    lenis = new Lenis({
      duration: 1.2,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true
    });

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  }

  /* ==========================================
     SCROLL-TRIGGERED REVEALS
     ========================================== */

  function initScrollReveal() {
    const revealEls = document.querySelectorAll('.reveal-el');

    revealEls.forEach(function (el) {
      const parent = el.closest('.section, .cta-section, .site-footer');
      let fromProps = { y: 50, opacity: 0 };

      if (parent) {
        if (parent.classList.contains('philosophy')) {
          fromProps = { x: 60, opacity: 0 };
        } else if (parent.classList.contains('services')) {
          fromProps = { scale: 0.95, opacity: 0 };
        }
      }

      // Set initial hidden state
      gsap.set(el, fromProps);

      gsap.to(el, {
        y: 0,
        x: 0,
        scale: 1,
        opacity: 1,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          toggleActions: 'play none none none'
        }
      });
    });

    // Project cards get staggered reveal
    const projectCards = document.querySelectorAll('.project-card');
    if (projectCards.length) {
      gsap.set(projectCards, { y: 60, opacity: 0 });

      ScrollTrigger.create({
        trigger: '.project-grid',
        start: 'top 85%',
        onEnter: function () {
          gsap.to(projectCards, {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            stagger: 0.12
          });
        }
      });
    }
  }

  /* ==========================================
     NAV BEHAVIOR
     ========================================== */

  function initNavBehavior() {
    const nav = document.getElementById('site-nav');
    const scrollInd = document.getElementById('scroll-indicator');
    if (!nav) return;

    // Scrolled state (backdrop)
    ScrollTrigger.create({
      start: 100,
      onUpdate: function (self) {
        if (self.scroll() > 100) {
          nav.classList.add('scrolled');
        } else {
          nav.classList.remove('scrolled');
        }
      }
    });

    // Hide scroll indicator after scrolling
    if (scrollInd) {
      ScrollTrigger.create({
        start: 200,
        onUpdate: function (self) {
          if (self.scroll() > 200) {
            scrollInd.classList.add('hidden');
          } else {
            scrollInd.classList.remove('hidden');
          }
        }
      });
    }

    // Nav theme switching based on sections
    var themeSections = document.querySelectorAll('[data-nav-theme]');
    themeSections.forEach(function (section) {
      var theme = section.getAttribute('data-nav-theme');

      ScrollTrigger.create({
        trigger: section,
        start: 'top 40px',
        end: 'bottom 40px',
        onEnter: function () {
          nav.classList.toggle('nav-light', theme === 'light');
        },
        onEnterBack: function () {
          nav.classList.toggle('nav-light', theme === 'light');
        }
      });
    });
  }


  /* ==========================================
     SERVICE TABS (Accordion)
     ========================================== */

  function initServiceTabs() {
    var triggers = document.querySelectorAll('.service-trigger');

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var tab = this.closest('.service-tab');
        var isActive = tab.classList.contains('active');
        var expanded = this.getAttribute('aria-expanded') === 'true';

        // Close all
        document.querySelectorAll('.service-tab').forEach(function (t) {
          t.classList.remove('active');
          t.querySelector('.service-trigger').setAttribute('aria-expanded', 'false');
        });

        // Open clicked (if it wasn't already open)
        if (!isActive) {
          tab.classList.add('active');
          this.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ==========================================
     MOBILE MENU
     ========================================== */

  function initMobileMenu() {
    var toggle = document.getElementById('nav-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function () {
      var isActive = toggle.classList.contains('active');
      toggle.classList.toggle('active');
      menu.classList.toggle('active');

      // Prevent body scroll when menu is open
      if (!isActive) {
        document.body.style.overflow = 'hidden';
        if (lenis) lenis.stop();
      } else {
        document.body.style.overflow = '';
        if (lenis) lenis.start();
      }
    });

    // Close menu when clicking a link
    menu.querySelectorAll('.mobile-link').forEach(function (link) {
      link.addEventListener('click', function () {
        toggle.classList.remove('active');
        menu.classList.remove('active');
        document.body.style.overflow = '';
        if (lenis) lenis.start();
      });
    });
  }

  /* ==========================================
     SMOOTH SCROLL LINKS
     ========================================== */

  function initSmoothScrollLinks() {
    document.querySelectorAll('[data-scroll]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var target = this.getAttribute('href');
        if (!target || target === '#') return;

        var el = document.querySelector(target);
        if (el && lenis) {
          lenis.scrollTo(el, { offset: -40 });
        } else if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  /* ==========================================
     LAMP EFFECT
     ========================================== */

  function initLamp() {
    var lamp = document.getElementById('lamp');
    if (!lamp) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          lamp.classList.add('lamp-active');
        }
      });
    }, { threshold: 0.2 });

    observer.observe(lamp);
  }

  /* ==========================================
     PHYSICS PIN — hold the jack cluster as a
     sustained scroll moment (lusion's core
     mechanic), with a gentle overlay parallax.
     ========================================== */

  function initPhysicsPin() {
    var sec = document.getElementById('physics-playground');
    if (!sec) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth < 768) return; // don't pin on mobile

    var overlay = sec.querySelector('.physics-overlay');

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: '+=200%',     // hold for an extra ~2 viewports of scroll
        pin: true,
        pinSpacing: true,
        scrub: 0.6
      }
    });

    if (overlay) {
      // Heading drifts gently up and softens while the jacks stay centre stage.
      tl.fromTo(overlay,
        { yPercent: 6, opacity: 1 },
        { yPercent: -10, opacity: 0.85, ease: 'none' }
      );
    }
  }

  /* ==========================================
     FLOW ART — Story Scroll
     ========================================== */

  function initFlowArt() {
    var container = document.getElementById('flow-art');
    if (!container) return;

    // Respect reduced motion
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    var sections = container.querySelectorAll('.flow-section');
    if (sections.length === 0) return;

    sections.forEach(function (section, i) {
      gsap.set(section, { zIndex: i + 1 });

      var inner = section.querySelector('.flow-inner');
      if (!inner) return;

      // Rotate in from 30deg (except first section)
      if (i > 0) {
        gsap.set(inner, { rotation: 30, transformOrigin: 'bottom left' });
        gsap.to(inner, {
          rotation: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'top 25%',
            scrub: true
          }
        });
      }

      // Pin each section (except last) so next one stacks over it
      if (i < sections.length - 1) {
        ScrollTrigger.create({
          trigger: section,
          start: 'bottom bottom',
          end: 'bottom top',
          pin: true,
          pinSpacing: false
        });
      }
    });

    ScrollTrigger.refresh();
  }


  /* ==========================================
     STAT COUNTERS — landonorris pattern
     ========================================== */

  function initStatCounters() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    counters.forEach(function(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var prefix = el.getAttribute('data-prefix') || '';
      var isZero = target === 0;

      if (isZero) {
        el.textContent = prefix + '0' + suffix;
        return;
      }

      var obj = { val: 0 };

      gsap.to(obj, {
        val: target,
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        onUpdate: function() {
          var display = Math.round(obj.val);
          el.textContent = prefix + display + suffix;
        },
        onComplete: function() {
          el.textContent = prefix + target + suffix;
        }
      });
    });
  }

  /* ==========================================
     HERO BOTTOM BAR — fade in after loader
     ========================================== */

  function initHeroBottomBar() {
    var bar = document.getElementById('hero-bottom-bar');
    if (!bar) return;
    gsap.set(bar, { opacity: 0, y: 10 });
    gsap.to(bar, {
      opacity: 1,
      y: 0,
      duration: 1,
      ease: 'power3.out',
      delay: 2.2
    });
  }

  /* ==========================================
     CHAR ROLLUP HEADINGS — lusion.co signature
     Split each [data-rollup] heading into lines
     (on <br>) then characters, and roll each
     character up out of a clip mask on scroll.
     Constants mirror lusion: 20ms char stagger,
     ~1s duration, 0.4s line delay.
     ========================================== */

  function initRollupHeadings() {
    var headings = document.querySelectorAll('[data-rollup]');
    if (!headings.length) return;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    headings.forEach(function (heading) {
      var lines = splitHeadingToLines(heading);
      if (!lines.length) return;

      if (reduceMotion) return; // CSS already shows chars; nothing to animate

      // Each line's chars rise + fade in (no clip mask, so nothing is cut).
      lines.forEach(function (lineChars, lineIdx) {
        gsap.fromTo(lineChars,
          { yPercent: 60, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            ease: 'power4.out',
            stagger: 0.02,            // 20ms per char — TITLE_STAGGER
            delay: 0.4 + lineIdx * 0.08, // 0.4s TITLE_DELAY + per-line offset
            scrollTrigger: {
              trigger: heading,
              start: 'top 85%',
              toggleActions: 'play none none none'
            }
          }
        );
      });
    });
  }

  // Rebuilds a heading's markup as lines of clip-masked characters.
  // Preserves inline wrapper elements (e.g. .text-gradient) so their
  // styling still applies to the characters inside them.
  function splitHeadingToLines(heading) {
    var sourceNodes = Array.prototype.slice.call(heading.childNodes);
    var allLineChars = [];

    // Group source nodes into lines, breaking on <br>.
    var lines = [[]];
    sourceNodes.forEach(function (node) {
      if (node.nodeName === 'BR') {
        lines.push([]);
      } else {
        lines[lines.length - 1].push(node);
      }
    });

    heading.innerHTML = '';

    lines.forEach(function (lineNodes) {
      var lineEl = document.createElement('span');
      lineEl.className = 'rollup-line';
      var charsInLine = [];

      lineNodes.forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE) {
          appendChars(node.textContent, lineEl, charsInLine, null);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          // Gradient/coloured words use background-clip:text, which breaks if we
          // split them into per-char spans. Roll the whole word up as one unit
          // so its text stays intact and the gradient still renders.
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
    // Words go in non-breaking .rollup-word wrappers so lines only break
    // between words, never mid-word ("yo"/"ur" splits).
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

  /* ==========================================
     SPREAD TEXT — lusion.co end-section signature
     Heading words start tight and spread apart to
     fill the width as the section scrolls through.
     ========================================== */

  function initSpreadText() {
    var els = document.querySelectorAll('[data-spread]');
    if (!els.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    els.forEach(function (el) {
      gsap.fromTo(el,
        { letterSpacing: '-0.04em', wordSpacing: '0em' },
        {
          letterSpacing: '0.01em',
          wordSpacing: '0.28em',
          ease: 'none',
          scrollTrigger: {
            trigger: el.closest('.section, .cta-section') || el,
            start: 'top bottom',
            end: 'center 60%',
            scrub: 0.6
          }
        }
      );
    });
  }

  /* ==========================================
     SCROLL PROGRESS INDICATOR — lusion.co style
     ========================================== */

  function initScrollProgress() {
    var bar = document.getElementById('scroll-progress');
    if (!bar) return;

    function update() {
      var doc = document.documentElement;
      var max = (doc.scrollHeight - window.innerHeight) || 1;
      var p = Math.min(Math.max((window.scrollY || window.pageYOffset) / max, 0), 1);
      bar.style.transform = 'scaleX(' + p + ')';
    }

    // Drive off ScrollTrigger's update (synced with Lenis) plus native fallback.
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update });
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

})();
