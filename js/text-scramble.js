/* ============================================
   MAINFRAME — Text Scramble Effect
   Vanilla JS port of React TextScramble
   ============================================ */

(function () {
  var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*';

  function initScramble(el) {
    var originalText = el.textContent;
    var interval = null;
    var frame = 0;

    el.addEventListener('mouseenter', function () {
      frame = 0;
      var duration = originalText.length * 3;

      if (interval) clearInterval(interval);

      interval = setInterval(function () {
        frame++;
        var progress = frame / duration;
        var revealedLength = Math.floor(progress * originalText.length);

        var newText = originalText
          .split('')
          .map(function (char, i) {
            if (char === ' ') return ' ';
            if (i < revealedLength) return originalText[i];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join('');

        el.textContent = newText;

        if (frame >= duration) {
          clearInterval(interval);
          interval = null;
          el.textContent = originalText;
        }
      }, 30);
    });

    el.addEventListener('mouseleave', function () {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
      el.textContent = originalText;
    });
  }

  // Apply to elements with data-scramble attribute
  document.querySelectorAll('[data-scramble]').forEach(initScramble);
})();
