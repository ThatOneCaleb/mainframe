/* ============================================
   MAINFRAME — Three.js Particle Grid Hero
   ============================================ */

(function () {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const PARTICLE_COUNT = 5000;
  const SPREAD_X = 24;
  const SPREAD_Y = 14;
  const SPREAD_Z = 12;
  const MOUSE_INFLUENCE = 4.0;
  const MOUSE_RADIUS = 6;

  // Brand colors
  const COLOR_PRIMARY = new THREE.Color(0x0A84FF);
  const COLOR_ACCENT = new THREE.Color(0x00F076);
  const COLOR_DIM = new THREE.Color(0x2A2D35);

  let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let time = 0;
  let animationId;

  // Scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 14;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  // Create particles
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);
  const sizes = new Float32Array(PARTICLE_COUNT);
  const originalPositions = new Float32Array(PARTICLE_COUNT * 3);
  const velocities = new Float32Array(PARTICLE_COUNT * 3);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;

    // Distribute in a loose grid with some randomness
    const x = (Math.random() - 0.5) * SPREAD_X;
    const y = (Math.random() - 0.5) * SPREAD_Y;
    const z = (Math.random() - 0.5) * SPREAD_Z;

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    originalPositions[i3] = x;
    originalPositions[i3 + 1] = y;
    originalPositions[i3 + 2] = z;

    velocities[i3] = 0;
    velocities[i3 + 1] = 0;
    velocities[i3 + 2] = 0;

    // Color distribution: vivid primary blue, accent green, minimal dim
    const colorRoll = Math.random();
    let color;
    if (colorRoll < 0.55) {
      color = COLOR_PRIMARY.clone().lerp(COLOR_DIM, Math.random() * 0.3);
    } else if (colorRoll < 0.78) {
      color = COLOR_ACCENT.clone().lerp(COLOR_DIM, Math.random() * 0.35);
    } else {
      color = COLOR_PRIMARY.clone().lerp(new THREE.Color(0x4DA8FF), Math.random() * 0.5);
    }

    colors[i3] = color.r;
    colors[i3 + 1] = color.g;
    colors[i3 + 2] = color.b;

    // Size variation — closer particles are larger
    const depth = (z + SPREAD_Z / 2) / SPREAD_Z;
    sizes[i] = Math.random() * 3.5 + 1.0 + depth * 2.0;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  // Custom shader material for better-looking particles
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    },
    vertexShader: `
      attribute float size;
      varying vec3 vColor;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * uPixelRatio * (12.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;

      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;

        float alpha = 1.0 - smoothstep(0.2, 0.5, dist);
        alpha *= 0.85;

        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const particles = new THREE.Points(geometry, material);
  scene.add(particles);

  // Mouse tracking
  function onMouseMove(e) {
    mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  function onTouchMove(e) {
    if (e.touches.length > 0) {
      mouse.targetX = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
      mouse.targetY = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
    }
  }

  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  // Animation loop
  function animate() {
    animationId = requestAnimationFrame(animate);
    time += 0.008;

    // Smooth mouse lerp
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    const posAttr = geometry.attributes.position;
    const posArray = posAttr.array;

    // Mouse position in world space (approximate)
    const mouseWorldX = mouse.x * SPREAD_X * 0.5;
    const mouseWorldY = mouse.y * SPREAD_Y * 0.5;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const ox = originalPositions[i3];
      const oy = originalPositions[i3 + 1];
      const oz = originalPositions[i3 + 2];

      // Ambient sine wave motion
      const waveX = Math.sin(time + ox * 0.3 + oz * 0.2) * 0.15;
      const waveY = Math.cos(time * 0.7 + oy * 0.4 + ox * 0.15) * 0.2;
      const waveZ = Math.sin(time * 0.5 + oz * 0.25) * 0.1;

      // Mouse repulsion
      const dx = ox + waveX - mouseWorldX;
      const dy = oy + waveY - mouseWorldY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let repelX = 0;
      let repelY = 0;

      if (dist < MOUSE_RADIUS && dist > 0.01) {
        const force = (1 - dist / MOUSE_RADIUS) * MOUSE_INFLUENCE;
        repelX = (dx / dist) * force;
        repelY = (dy / dist) * force;
      }

      // Apply with spring-like return
      const targetX = ox + waveX + repelX;
      const targetY = oy + waveY + repelY;
      const targetZ = oz + waveZ;

      posArray[i3] += (targetX - posArray[i3]) * 0.08;
      posArray[i3 + 1] += (targetY - posArray[i3 + 1]) * 0.08;
      posArray[i3 + 2] += (targetZ - posArray[i3 + 2]) * 0.08;
    }

    posAttr.needsUpdate = true;

    // Subtle camera sway
    camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.02;
    camera.position.y += (mouse.y * 0.5 - camera.position.y) * 0.02;
    camera.lookAt(0, 0, 0);

    material.uniforms.uTime.value = time;
    renderer.render(scene, camera);
  }

  // Resize handler
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
  }

  window.addEventListener('resize', onResize, { passive: true });

  // Start animation
  animate();

  // Expose for preloader
  window.__heroReady = true;

  // Cleanup on page hide
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      cancelAnimationFrame(animationId);
    } else {
      animate();
    }
  });
})();
