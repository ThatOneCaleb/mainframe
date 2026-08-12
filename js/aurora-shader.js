/* ============================================
   MAINFRAME — Aurora Shader Background
   Vanilla JS port of animated-shader-background
   ============================================ */

(function () {
  var container = document.getElementById('aurora-container');
  if (!container || typeof THREE === 'undefined') return;

  var scene = new THREE.Scene();
  var camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.offsetWidth, container.offsetHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // Style the canvas to fill container
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.top = '0';
  renderer.domElement.style.left = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  var material = new THREE.ShaderMaterial({
    uniforms: {
      iTime: { value: 0 },
      iResolution: { value: new THREE.Vector2(container.offsetWidth, container.offsetHeight) }
    },
    vertexShader: [
      'void main() {',
      '  gl_Position = vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float iTime;',
      'uniform vec2 iResolution;',
      '',
      '#define NUM_OCTAVES 3',
      '',
      'float rand(vec2 n) {',
      '  return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);',
      '}',
      '',
      'float noise(vec2 p) {',
      '  vec2 ip = floor(p);',
      '  vec2 u = fract(p);',
      '  u = u*u*(3.0-2.0*u);',
      '  float res = mix(',
      '    mix(rand(ip), rand(ip + vec2(1.0, 0.0)), u.x),',
      '    mix(rand(ip + vec2(0.0, 1.0)), rand(ip + vec2(1.0, 1.0)), u.x), u.y);',
      '  return res * res;',
      '}',
      '',
      'float fbm(vec2 x) {',
      '  float v = 0.0;',
      '  float a = 0.3;',
      '  vec2 shift = vec2(100);',
      '  mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));',
      '  for (int i = 0; i < NUM_OCTAVES; ++i) {',
      '    v += a * noise(x);',
      '    x = rot * x * 2.0 + shift;',
      '    a *= 0.4;',
      '  }',
      '  return v;',
      '}',
      '',
      'void main() {',
      '  vec2 shake = vec2(sin(iTime * 1.2) * 0.005, cos(iTime * 2.1) * 0.005);',
      '  vec2 p = ((gl_FragCoord.xy + shake * iResolution.xy) - iResolution.xy * 0.5) / iResolution.y * mat2(6.0, -4.0, 4.0, 6.0);',
      '  vec2 v;',
      '  vec4 o = vec4(0.0);',
      '',
      '  float f = 2.0 + fbm(p + vec2(iTime * 5.0, 0.0)) * 0.5;',
      '',
      '  for (float i = 0.0; i < 35.0; i++) {',
      '    v = p + cos(i * i + (iTime + p.x * 0.08) * 0.025 + i * vec2(13.0, 11.0)) * 3.5 + vec2(sin(iTime * 3.0 + i) * 0.003, cos(iTime * 3.5 - i) * 0.003);',
      '    float tailNoise = fbm(v + vec2(iTime * 0.5, i)) * 0.3 * (1.0 - (i / 35.0));',
      '',
      '    // Brand-tinted aurora: blue (#0A84FF) and mint (#00F076)',
      '    vec4 auroraColors = vec4(',
      '      0.04 + 0.15 * sin(i * 0.2 + iTime * 0.4),',
      '      0.3 + 0.4 * cos(i * 0.3 + iTime * 0.5),',
      '      0.8 + 0.2 * sin(i * 0.4 + iTime * 0.3),',
      '      1.0',
      '    );',
      '    vec4 currentContribution = auroraColors * exp(sin(i * i + iTime * 0.8)) / length(max(v, vec2(v.x * f * 0.015, v.y * 1.5)));',
      '    float thinnessFactor = smoothstep(0.0, 1.0, i / 35.0) * 0.6;',
      '    o += currentContribution * (1.0 + tailNoise * 0.8) * thinnessFactor;',
      '  }',
      '',
      '  o = tanh(pow(o / 100.0, vec4(1.6)));',
      '  gl_FragColor = o * 1.2;',
      '}'
    ].join('\n')
  });

  var geometry = new THREE.PlaneGeometry(2, 2);
  var mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  var animationId;
  var isVisible = false;

  function animate() {
    material.uniforms.iTime.value += 0.016;
    renderer.render(scene, camera);
    animationId = requestAnimationFrame(animate);
  }

  // Only animate when section is in viewport
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        if (!isVisible) {
          isVisible = true;
          animate();
        }
      } else {
        isVisible = false;
        if (animationId) {
          cancelAnimationFrame(animationId);
          animationId = null;
        }
      }
    });
  }, { threshold: 0.1 });

  observer.observe(container);

  function onResize() {
    var w = container.offsetWidth;
    var h = container.offsetHeight;
    renderer.setSize(w, h);
    material.uniforms.iResolution.value.set(w, h);
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResize, 200);
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    } else if (!document.hidden && isVisible) {
      animate();
    }
  });
})();
