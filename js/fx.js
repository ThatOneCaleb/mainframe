/* ============================================================
   MAINFRAME — FX LAYER (21st.dev-inspired, vanilla)
   Spotlight + 3D tilt cards · Animated beam diagram · Meteors
   Pairs with the .fx-* / .beam-* / .meteor-* CSS in style.css.
   Pure vanilla JS. Every init guards for its elements and bails
   on reduced-motion / touch where motion would not help.
   ============================================================ */

(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COARSE = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function init() {
    initSpotlightTilt();
    initBeamDiagram();
    initMeteors();
  }

  /* ==========================================================
     1. SPOTLIGHT + 3D TILT
     For each [data-fx="spot-tilt"] card:
       - inject a glow layer + cursor-border layer (.fx-spot)
       - track the pointer to set --mx/--my (px) for the glow
       - tilt the card (--rx/--ry deg) toward the pointer
     Skips tilt on touch / reduced-motion but keeps a static card.
     ========================================================== */

  function initSpotlightTilt() {
    var cards = document.querySelectorAll('[data-fx="spot-tilt"]');
    if (!cards.length) return;

    cards.forEach(function (card) {
      card.classList.add('fx-spot');

      // Inject the two visual layers once.
      if (!card.querySelector('.fx-spot-glow')) {
        var glow = document.createElement('span');
        glow.className = 'fx-spot-glow';
        glow.setAttribute('aria-hidden', 'true');
        card.appendChild(glow);

        var border = document.createElement('span');
        border.className = 'fx-spot-border';
        border.setAttribute('aria-hidden', 'true');
        card.appendChild(border);
      }

      // Tilt is opt-in (cards may want glow only) and motion-gated.
      var wantsTilt = card.hasAttribute('data-fx-tilt') && !REDUCED && !COARSE;
      // Max tilt in degrees (small + premium, not gimmicky).
      var MAX = parseFloat(card.getAttribute('data-fx-tilt-max')) || 6;
      var tiltEl = wantsTilt ? (card.matches('.fx-tilt') ? card : card) : null;
      if (wantsTilt) card.classList.add('fx-tilt');

      var rect = null;
      var raf = 0;
      var pending = { mx: 50, my: 50, rx: 0, ry: 0 };

      function apply() {
        raf = 0;
        card.style.setProperty('--mx', pending.mx + 'px');
        card.style.setProperty('--my', pending.my + 'px');
        if (wantsTilt) {
          card.style.setProperty('--rx', pending.rx.toFixed(2) + 'deg');
          card.style.setProperty('--ry', pending.ry.toFixed(2) + 'deg');
        }
      }

      function onMove(e) {
        if (!rect) rect = card.getBoundingClientRect();
        var px = e.clientX - rect.left;
        var py = e.clientY - rect.top;
        pending.mx = px;
        pending.my = py;
        if (wantsTilt) {
          // Normalize to -0.5..0.5 around centre, then scale to degrees.
          var nx = px / rect.width - 0.5;
          var ny = py / rect.height - 0.5;
          pending.ry = nx * MAX * 2;     // horizontal pointer -> rotateY
          pending.rx = -ny * MAX * 2;    // vertical pointer  -> rotateX (inverted)
        }
        if (!raf) raf = requestAnimationFrame(apply);
      }

      card.addEventListener('pointerenter', function () {
        rect = card.getBoundingClientRect();
        card.classList.add('is-tilting');
      });

      card.addEventListener('pointermove', onMove);

      card.addEventListener('pointerleave', function () {
        card.classList.remove('is-tilting');
        rect = null;
        if (wantsTilt) {
          pending.rx = 0;
          pending.ry = 0;
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        }
      });

      // Recompute rect if layout shifts under the pointer.
      window.addEventListener('resize', function () { rect = null; });
      window.addEventListener('scroll', function () { rect = null; }, { passive: true });
    });
  }

  /* ==========================================================
     2. ANIMATED BEAM DIAGRAM
     Lays out four nodes (a hub + three capabilities) over an SVG
     and draws curved beams between them. Each beam has a static
     track path plus a bright animated gradient stroke whose
     gradient sweeps along the curve (like Magic UI's Animated
     Beam). The sweep is done by animating an SVG <linearGradient>
     in JS for crisp, perf-friendly motion.
     ========================================================== */

  function initBeamDiagram() {
    var wrap = document.querySelector('[data-fx="beam-diagram"]');
    if (!wrap) return;

    var svg = wrap.querySelector('svg');
    var hub = wrap.querySelector('[data-beam-hub]');
    var nodes = wrap.querySelectorAll('[data-beam-node]');
    if (!svg || !hub || !nodes.length) return;

    var SVGNS = 'http://www.w3.org/2000/svg';
    var W = 560, H = 220;                  // viewBox units (matches CSS aspect)
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'none');

    var defs = document.createElementNS(SVGNS, 'defs');
    svg.appendChild(defs);

    var beams = [];

    // Build one beam (track + animated overlay + moving gradient) per node.
    nodes.forEach(function (node, i) {
      var gradId = 'beamGrad' + i;

      var grad = document.createElementNS(SVGNS, 'linearGradient');
      grad.setAttribute('id', gradId);
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      // Three stops: transparent -> bright core -> transparent. We slide
      // the whole gradient window along the path by moving x1/x2.
      var stops = [
        ['0%', 'rgba(10,132,255,0)'],
        ['45%', 'rgba(10,132,255,0.9)'],
        ['55%', 'rgba(0,240,118,0.95)'],
        ['100%', 'rgba(0,240,118,0)']
      ];
      stops.forEach(function (s) {
        var st = document.createElementNS(SVGNS, 'stop');
        st.setAttribute('offset', s[0]);
        st.setAttribute('stop-color', s[1]);
        grad.appendChild(st);
      });
      defs.appendChild(grad);

      var track = document.createElementNS(SVGNS, 'path');
      track.setAttribute('class', 'beam-path-bg');
      svg.appendChild(track);

      var fg = document.createElementNS(SVGNS, 'path');
      fg.setAttribute('class', 'beam-path-fg');
      fg.setAttribute('stroke', 'url(#' + gradId + ')');
      svg.appendChild(fg);

      beams.push({
        node: node,
        track: track,
        fg: fg,
        grad: grad,
        // Stagger each beam's sweep so they don't pulse in unison.
        phase: i / nodes.length
      });
    });

    // Position the gradient window for a beam at progress t (0..1),
    // spanning from just before the hub to just past the node.
    function layout() {
      var wrapRect = wrap.getBoundingClientRect();
      if (!wrapRect.width) return;
      var sx = W / wrapRect.width;
      var sy = H / wrapRect.height;

      var hubRect = hub.getBoundingClientRect();
      var hx = (hubRect.left + hubRect.width / 2 - wrapRect.left) * sx;
      var hy = (hubRect.top + hubRect.height / 2 - wrapRect.top) * sy;

      beams.forEach(function (b) {
        var r = b.node.getBoundingClientRect();
        var nx = (r.left + r.width / 2 - wrapRect.left) * sx;
        var ny = (r.top + r.height / 2 - wrapRect.top) * sy;

        // Curved control point: bow outward vertically from the midline.
        var mx = (hx + nx) / 2;
        var my = (hy + ny) / 2;
        var curve = (ny - hy) * 0.5 + (nx < hx ? -18 : 18);
        var cx = mx;
        var cy = my + curve * 0.3;

        var d = 'M ' + hx + ' ' + hy + ' Q ' + cx + ' ' + cy + ' ' + nx + ' ' + ny;
        b.track.setAttribute('d', d);
        b.fg.setAttribute('d', d);

        // Cache endpoints for the gradient sweep.
        b.hx = hx; b.hy = hy; b.nx = nx; b.ny = ny;
        b.len = Math.hypot(nx - hx, ny - hy);
      });
    }

    var start = null;
    var DURATION = 2600; // ms per full sweep

    function frame(ts) {
      if (REDUCED) return; // static beams only
      if (start === null) start = ts;
      var elapsed = ts - start;

      beams.forEach(function (b) {
        if (b.len === undefined) return;
        var t = ((elapsed / DURATION) + b.phase) % 1;
        // Window width as a fraction of the beam length.
        var winFrac = 0.5;
        var ux = (b.nx - b.hx) / (b.len || 1);
        var uy = (b.ny - b.hy) / (b.len || 1);
        // Travel the gradient window from behind the hub to past the node.
        var headDist = (t * (1 + winFrac) - winFrac) * b.len;
        var x1 = b.hx + ux * headDist;
        var y1 = b.hy + uy * headDist;
        var x2 = b.hx + ux * (headDist + winFrac * b.len);
        var y2 = b.hy + uy * (headDist + winFrac * b.len);
        b.grad.setAttribute('x1', x1);
        b.grad.setAttribute('y1', y1);
        b.grad.setAttribute('x2', x2);
        b.grad.setAttribute('y2', y2);
      });

      requestAnimationFrame(frame);
    }

    // Lay out now and whenever size/scroll could move the nodes.
    function relayout() { layout(); }
    layout();
    window.addEventListener('resize', relayout);
    // Re-measure after fonts settle (node widths depend on text metrics).
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { setTimeout(layout, 0); });
    }
    setTimeout(layout, 300);

    // Only animate while the diagram is on screen (save cycles).
    var running = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !running && !REDUCED) {
          running = true;
          start = null;
          requestAnimationFrame(frame);
        } else if (!e.isIntersecting) {
          running = false;
          start = null;
        }
      });
    }, { threshold: 0.05 });
    io.observe(wrap);
  }

  /* ==========================================================
     3. METEORS
     Inject N meteor streaks into [data-fx="meteors"] with random
     horizontal start, delay, duration, tail length and travel
     distance. A subset burn blue for brand accent. CSS owns the
     fall animation; JS only seeds the randomized variables.
     ========================================================== */

  function initMeteors() {
    var layer = document.querySelector('[data-fx="meteors"]');
    if (!layer || REDUCED) return;

    // Fewer on small / low-power screens to keep it tasteful + cheap.
    var base = parseInt(layer.getAttribute('data-count'), 10) || 16;
    var count = window.innerWidth < 700 ? Math.round(base * 0.5) : base;

    var W = layer.clientWidth || window.innerWidth;
    var H = layer.clientHeight || 600;
    // Travel must cross the layer diagonally regardless of size.
    var travel = Math.round(Math.hypot(W, H) * 1.1);

    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var m = document.createElement('span');
      m.className = 'meteor' + (Math.random() < 0.28 ? ' meteor--blue' : '');
      // Start above the top edge, spread across (and a bit past) the width
      // so the diagonal trajectory still covers the right side.
      var left = Math.random() * 130 - 15;            // -15%..115%
      var top = Math.random() * -40 - 5;              // -45%..-5%
      var delay = (Math.random() * 6).toFixed(2);     // 0..6s
      var dur = (4 + Math.random() * 6).toFixed(2);   // 4..10s
      var tail = Math.round(40 + Math.random() * 90); // 40..130px
      m.style.left = left + '%';
      m.style.top = top + '%';
      m.style.setProperty('--delay', delay + 's');
      m.style.setProperty('--dur', dur + 's');
      m.style.setProperty('--tail', tail + 'px');
      m.style.setProperty('--travel', travel + 'px');
      m.style.setProperty('--angle', '215deg');
      frag.appendChild(m);
    }
    layer.appendChild(frag);
  }

})();
