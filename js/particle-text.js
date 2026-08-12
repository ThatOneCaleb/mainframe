/* ============================================
   MAINFRAME — Interactive Particle Text
   Vanilla JS port of React ParticleTextEffect
   ============================================ */

(function () {
  var canvas = document.getElementById('particle-text-canvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var TEXT = 'DESIGN • DEVELOP • ANIMATE • LAUNCH';
  var COLORS = ['0A84FF', '3DA8FF', '00F076', '0A84FF', '00CC62'];
  var DENSITY = 3;
  var FORCE = 80;
  var INTERACTION_RADIUS = 100;

  var particles = [];
  var pointer = {};
  var hasPointer = false;
  var animationId = null;
  var textBox = { str: TEXT };

  function rand(max, min, dec) {
    max = max || 1;
    min = min || 0;
    dec = dec || 0;
    return +(min + Math.random() * (max - min)).toFixed(dec);
  }

  function createParticle(x, y, rgb) {
    var r = rand(5, 1);
    return {
      ox: x,
      oy: y,
      cx: x,
      cy: y,
      or: r,
      cr: r,
      pv: 0,
      ov: 0,
      f: rand(FORCE + 15, FORCE - 15),
      rgb: rgb.map(function (c) { return Math.max(0, c + rand(13, -13)); })
    };
  }

  function drawParticle(p) {
    ctx.fillStyle = 'rgb(' + p.rgb.join(',') + ')';
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, p.cr, 0, 2 * Math.PI);
    ctx.fill();
  }

  function moveParticle(p) {
    if (hasPointer && pointer.x !== undefined && pointer.y !== undefined) {
      var dx = p.cx - pointer.x;
      var dy = p.cy - pointer.y;
      var dist = Math.hypot(dx, dy);
      if (dist < INTERACTION_RADIUS && dist > 0) {
        var force = Math.min(p.f, (INTERACTION_RADIUS - dist) / dist * 2);
        p.cx += (dx / dist) * force;
        p.cy += (dy / dist) * force;
      }
    }

    var odx = p.ox - p.cx;
    var ody = p.oy - p.cy;
    var od = Math.hypot(odx, ody);

    if (od > 1) {
      var restore = Math.min(od * 0.1, 3);
      p.cx += (odx / od) * restore;
      p.cy += (ody / od) * restore;
    }

    drawParticle(p);
  }

  function dottify() {
    if (!textBox.x || !textBox.y || !textBox.w || !textBox.h) return;

    var data = ctx.getImageData(textBox.x, textBox.y, textBox.w, textBox.h).data;
    var pixels = [];

    for (var i = 0; i < data.length; i += 4) {
      var idx = i / 4;
      var px = idx % textBox.w;
      var py = Math.floor(idx / textBox.w);

      if (data[i + 3] && !(px % DENSITY) && !(py % DENSITY)) {
        pixels.push({
          x: px,
          y: py,
          rgb: [data[i], data[i + 1], data[i + 2]]
        });
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles = [];
    for (var j = 0; j < pixels.length; j++) {
      var p = createParticle(
        textBox.x + pixels[j].x,
        textBox.y + pixels[j].y,
        pixels[j].rgb
      );
      drawParticle(p);
      particles.push(p);
    }
  }

  function write() {
    textBox.str = TEXT;

    // Size to fit the canvas width with some padding
    var targetWidth = canvas.width * 0.9;
    textBox.h = 100; // starting guess
    ctx.font = '800 ' + textBox.h + 'px Sora, Verdana, sans-serif';
    var measured = ctx.measureText(textBox.str).width;
    textBox.h = Math.floor(textBox.h * (targetWidth / measured));
    if (textBox.h > 140) textBox.h = 140;
    if (textBox.h < 20) textBox.h = 20;

    INTERACTION_RADIUS = Math.max(50, textBox.h * 1.5);

    ctx.font = '800 ' + textBox.h + 'px Sora, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    textBox.w = Math.round(ctx.measureText(textBox.str).width);
    textBox.x = Math.floor(0.5 * (canvas.width - textBox.w));
    textBox.y = Math.floor(0.5 * (canvas.height - textBox.h));

    var gradient = ctx.createLinearGradient(textBox.x, textBox.y, textBox.x + textBox.w, textBox.y + textBox.h);
    var N = COLORS.length - 1;
    for (var i = 0; i < COLORS.length; i++) {
      gradient.addColorStop(i / N, '#' + COLORS[i]);
    }
    ctx.fillStyle = gradient;
    ctx.fillText(textBox.str, 0.5 * canvas.width, 0.5 * canvas.height);

    dottify();
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < particles.length; i++) {
      moveParticle(particles[i]);
    }
    animationId = requestAnimationFrame(animate);
  }

  function resize() {
    var container = canvas.parentElement;
    canvas.width = container.offsetWidth;
    canvas.height = container.offsetHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    write();
  }

  // Events
  canvas.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvas.width / rect.width;
    var scaleY = canvas.height / rect.height;
    pointer.x = (e.clientX - rect.left) * scaleX;
    pointer.y = (e.clientY - rect.top) * scaleY;
    hasPointer = true;

    if (!animationId) animate();
  });

  canvas.addEventListener('pointerleave', function () {
    hasPointer = false;
    pointer.x = undefined;
    pointer.y = undefined;
    if (!animationId) animate();
  });

  canvas.addEventListener('pointerenter', function () {
    hasPointer = true;
  });

  // Pause when not visible
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
    }
  });

  // Init
  resize();
  animate();

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  });
})();
