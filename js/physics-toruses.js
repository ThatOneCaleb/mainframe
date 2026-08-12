/* ============================================
   MAINFRAME — Lusion-style 3D Object Scene
   Pipe connectors + chunky rings
   Three.js + Cannon.js
   ============================================ */

(function () {
  var canvas = document.getElementById('physics-canvas');
  if (!canvas) return;

  var isMobile = window.innerWidth < 768;
  var OBJECT_COUNT = isMobile ? 22 : 38;

  // ─── lusion.co palette — monochrome + electric blue (no green) ───────────
  // Matched from lusion's hero cluster: matte white, matte near-black,
  // and their signature electric blue #1a2ffb.
  var PALETTE = [
    // matte white / off-white (lusion's are matte, not glossy)
    { color: 0xF0F1FA, roughness: 0.55, metalness: 0.0,  clearcoat: 0.25, emissive: 0x000000, weight: 3 },
    { color: 0xE4E6EF, roughness: 0.60, metalness: 0.0,  clearcoat: 0.20, emissive: 0x000000, weight: 2 },
    // matte near-black
    { color: 0x141418, roughness: 0.50, metalness: 0.10, clearcoat: 0.25, emissive: 0x000000, weight: 3 },
    { color: 0x0A0A0E, roughness: 0.48, metalness: 0.10, clearcoat: 0.25, emissive: 0x000000, weight: 2 },
    // electric blue — lusion --color-blue #1a2ffb / --color-dark-blue #071bdf
    { color: 0x1A2FFB, roughness: 0.42, metalness: 0.05, clearcoat: 0.35, emissive: 0x050A40, weight: 3 },
    { color: 0x071BDF, roughness: 0.45, metalness: 0.05, clearcoat: 0.30, emissive: 0x02062A, weight: 1 },
  ];

  // Build weighted palette array
  var WEIGHTED = [];
  PALETTE.forEach(function (p) {
    for (var w = 0; w < p.weight; w++) WEIGHTED.push(p);
  });

  function pickPalette() {
    return WEIGHTED[Math.floor(Math.random() * WEIGHTED.length)];
  }

  // ─── Three.js Setup ──────────────────────────────────────────────────────
  var container = canvas.parentElement;
  var W = container.offsetWidth;
  var H = container.offsetHeight;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0C0C0F, 0.038);

  var camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 80);
  camera.position.set(0, 0.5, 16);
  camera.lookAt(0, 0, 0);

  var renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(W, H);
  renderer.setClearColor(0x0C0C0F, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  // ─── Environment Map (studio-grade) ─────────────────────────────────────
  function buildEnvMap() {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    var envScene = new THREE.Scene();
    var sphere = new THREE.Mesh(
      new THREE.SphereGeometry(50, 64, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: [
          'varying vec3 vDir;',
          'void main() {',
          '  vDir = normalize((modelMatrix * vec4(position,1.0)).xyz);',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'varying vec3 vDir;',
          'void main() {',
          '  vec3 d = normalize(vDir);',
          '  float y = d.y * 0.5 + 0.5;',
          // Dark studio gradient
          '  vec3 col = mix(vec3(0.01,0.01,0.015), vec3(0.06,0.07,0.10), y);',
          // Key light spot — white, from upper-right-front
          '  float key = smoothstep(0.60, 1.0, dot(d, normalize(vec3(1.2, 1.0, 0.8))));',
          '  col += vec3(1.0, 0.98, 0.95) * key * 0.9;',
          // Fill — electric blue from left
          '  float fill = smoothstep(0.55, 1.0, dot(d, normalize(vec3(-1.0, 0.3, 0.2))));',
          '  col += vec3(0.04, 0.32, 1.0) * fill * 0.55;',
          // Rim — faint mint from below-back
          '  float rim = smoothstep(0.60, 1.0, dot(d, normalize(vec3(0.0, -0.6, -0.8))));',
          '  col += vec3(0.0, 0.94, 0.46) * rim * 0.18;',
          // Ground bounce — warm white from below
          '  float bounce = smoothstep(0.5, 1.0, dot(d, normalize(vec3(0.0,-1.0,0.3))));',
          '  col += vec3(0.9, 0.85, 0.75) * bounce * 0.08;',
          '  gl_FragColor = vec4(col, 1.0);',
          '}'
        ].join('\n')
      })
    );
    envScene.add(sphere);

    var envMap = pmrem.fromScene(envScene, 0.0).texture;
    pmrem.dispose();
    sphere.geometry.dispose();
    sphere.material.dispose();
    return envMap;
  }

  var envMap = buildEnvMap();
  scene.environment = envMap;

  // ─── Lights ──────────────────────────────────────────────────────────────
  // Strong key — white, upper-right, like lusion's studio setup
  var key = new THREE.DirectionalLight(0xFFFAF0, 5.0);
  key.position.set(6, 9, 6);
  scene.add(key);

  // Blue fill from left — lusion's signature blue bounce
  var fill = new THREE.DirectionalLight(0x0A84FF, 1.8);
  fill.position.set(-7, 2, -2);
  scene.add(fill);

  // Rim from below-back — faint mint
  var rim = new THREE.DirectionalLight(0x00F076, 0.5);
  rim.position.set(0, -4, -8);
  scene.add(rim);

  // Ambient — almost zero, let reflections do the work
  scene.add(new THREE.AmbientLight(0x0a0a12, 0.4));

  // ─── Material factory ────────────────────────────────────────────────────
  function makeMat(p) {
    return new THREE.MeshPhysicalMaterial({
      color:              new THREE.Color(p.color),
      roughness:          p.roughness,
      metalness:          p.metalness,
      clearcoat:          p.clearcoat,
      clearcoatRoughness: 0.04,
      emissive:           new THREE.Color(p.emissive),
      emissiveIntensity:  0.4,
      envMap:             envMap,
      envMapIntensity:    2.2,
      reflectivity:       1.0
    });
  }

  // ─── Geometry builders ───────────────────────────────────────────────────
  // Reusable geometries
  var RING_R      = 0.65;  // torus main radius
  var RING_TUBE   = 0.27;  // torus tube radius
  var RING_SEG_R  = isMobile ? 20 : 28;
  var RING_SEG_T  = isMobile ? 10 : 16;
  var geoRing = new THREE.TorusGeometry(RING_R, RING_TUBE, RING_SEG_R, RING_SEG_T);

  var PIPE_R      = 0.22;  // pipe radius
  var PIPE_L      = 1.3;   // pipe length
  var geoPipeBody = new THREE.CylinderGeometry(PIPE_R, PIPE_R, PIPE_L, 20);
  var geoCap      = new THREE.SphereGeometry(PIPE_R, 16, 12);

  // Build a pipe segment Group (cylinder + 2 rounded caps)
  function buildPipeGroup(mat) {
    var group = new THREE.Group();
    group.add(new THREE.Mesh(geoPipeBody, mat));

    var cap1 = new THREE.Mesh(geoCap, mat);
    cap1.position.y = PIPE_L / 2;
    group.add(cap1);

    var cap2 = new THREE.Mesh(geoCap, mat);
    cap2.position.y = -PIPE_L / 2;
    group.add(cap2);

    return group;
  }

  // Build a short chunky cylinder (wide disk) — adds variety
  var geoChunkBody = new THREE.CylinderGeometry(0.5, 0.5, 0.38, 22);
  var geoChunkCap  = new THREE.SphereGeometry(0.5, 18, 12);

  function buildChunkGroup(mat) {
    var group = new THREE.Group();
    group.add(new THREE.Mesh(geoChunkBody, mat));

    var t = new THREE.Mesh(geoChunkCap, mat);
    t.position.y = 0.19;
    group.add(t);

    var b = new THREE.Mesh(geoChunkCap, mat);
    b.position.y = -0.19;
    group.add(b);

    return group;
  }

  // ─── JACK / CROSS — lusion.co's signature hero object ─────────────────────
  // Three perpendicular cylinders through a center hub = a 6-armed "jack"
  // (pipe-connector look, flat circular ends).
  var JACK_R   = 0.24;   // arm radius
  var JACK_L   = 1.4;    // arm full length (through center -> two ~0.7 arms)
  var JACK_SEG = isMobile ? 14 : 20;
  var geoJackArm = new THREE.CylinderGeometry(JACK_R, JACK_R, JACK_L, JACK_SEG);
  var geoJackRim = new THREE.TorusGeometry(JACK_R * 0.92, JACK_R * 0.30, 10, JACK_SEG); // recessed-end ring
  var geoJackHub = new THREE.SphereGeometry(JACK_R * 1.45, 18, 14);

  function addArm(group, mat, axis) {
    // Cylinder arm (default along Y); rotate to the requested axis.
    var arm = new THREE.Mesh(geoJackArm, mat);
    // Rim rings on each flat end to read as pipe connectors.
    var r1 = new THREE.Mesh(geoJackRim, mat);
    r1.position.y =  JACK_L / 2; r1.rotation.x = Math.PI / 2;
    var r2 = new THREE.Mesh(geoJackRim, mat);
    r2.position.y = -JACK_L / 2; r2.rotation.x = Math.PI / 2;
    var sub = new THREE.Group();
    sub.add(arm); sub.add(r1); sub.add(r2);
    if (axis === 'x') sub.rotation.z = Math.PI / 2;
    else if (axis === 'z') sub.rotation.x = Math.PI / 2;
    group.add(sub);
  }

  function buildJackGroup(mat) {
    var group = new THREE.Group();
    addArm(group, mat, 'y');
    addArm(group, mat, 'x');
    addArm(group, mat, 'z');
    group.add(new THREE.Mesh(geoJackHub, mat)); // center hub
    return group;
  }

  // Compound physics body for a jack: center sphere + tip spheres on each axis.
  function makeJackBody(pos, rot) {
    var body = new CANNON.Body({ mass: 1.05, material: torusMat });
    body.addShape(new CANNON.Sphere(JACK_R * 1.5)); // hub
    var tip = new CANNON.Sphere(JACK_R * 1.15);
    var d = JACK_L * 0.42;
    body.addShape(tip, new CANNON.Vec3( d, 0, 0));
    body.addShape(tip, new CANNON.Vec3(-d, 0, 0));
    body.addShape(tip, new CANNON.Vec3( 0, d, 0));
    body.addShape(tip, new CANNON.Vec3( 0,-d, 0));
    body.addShape(tip, new CANNON.Vec3( 0, 0, d));
    body.addShape(tip, new CANNON.Vec3( 0, 0,-d));
    body.position.set(pos.x, pos.y, pos.z);
    body.quaternion.setFromEuler(rot.x, rot.y, rot.z);
    body.angularDamping = 0.5;
    body.linearDamping  = 0.2;
    world.addBody(body);
    return body;
  }

  // ─── Spawn objects ───────────────────────────────────────────────────────
  var objects = [];   // { group|mesh, body }
  var allMeshes = []; // flat array of groups/meshes for rendering

  // Object types: 0 = ring, 1 = pipe, 2 = chunk, 3 = jack (lusion signature)
  // Jacks dominate, like lusion's hero cluster; rings/pipes add variety.
  var TYPES = [];
  for (var i = 0; i < OBJECT_COUNT; i++) {
    var r = Math.random();
    TYPES.push(r < 0.62 ? 3 : r < 0.78 ? 0 : r < 0.92 ? 1 : 2);
  }

  // ─── Cannon Physics ──────────────────────────────────────────────────────
  var world = new CANNON.World();
  world.gravity.set(0, 0, 0); // zero-g — objects float freely, drift comes from float forces
  world.broadphase = new CANNON.NaiveBroadphase();
  world.solver.iterations = 16;

  var torusMat = new CANNON.Material('obj');
  var wallMat  = new CANNON.Material('wall');

  world.addContactMaterial(new CANNON.ContactMaterial(torusMat, torusMat, {
    friction: 0.25, restitution: 0.45
  }));
  world.addContactMaterial(new CANNON.ContactMaterial(torusMat, wallMat, {
    friction: 0.4, restitution: 0.4
  }));

  // Compound ring body (ring of spheres)
  var COMPOUND_N = 14;
  function makeRingBody(pos, rot) {
    var body = new CANNON.Body({ mass: 1.0, material: torusMat });
    var sr = new CANNON.Sphere(RING_TUBE * 1.25);
    for (var j = 0; j < COMPOUND_N; j++) {
      var a = (j / COMPOUND_N) * Math.PI * 2;
      body.addShape(sr, new CANNON.Vec3(Math.cos(a) * RING_R, 0, Math.sin(a) * RING_R));
    }
    body.position.set(pos.x, pos.y, pos.z);
    body.quaternion.setFromEuler(rot.x, rot.y, rot.z);
    body.angularDamping = 0.5;
    body.linearDamping  = 0.2;
    world.addBody(body);
    return body;
  }

  // Capsule pipe body (two spheres)
  function makePipeBody(pos, rot) {
    var body = new CANNON.Body({ mass: 0.9, material: torusMat });
    var sp = new CANNON.Sphere(PIPE_R * 1.2);
    body.addShape(sp, new CANNON.Vec3(0,  PIPE_L * 0.38, 0));
    body.addShape(sp, new CANNON.Vec3(0, -PIPE_L * 0.38, 0));
    body.addShape(sp, new CANNON.Vec3(0, 0, 0));
    body.position.set(pos.x, pos.y, pos.z);
    body.quaternion.setFromEuler(rot.x, rot.y, rot.z);
    body.angularDamping = 0.45;
    body.linearDamping  = 0.18;
    world.addBody(body);
    return body;
  }

  // Chunk body (sphere)
  function makeChunkBody(pos, rot) {
    var body = new CANNON.Body({ mass: 1.1, material: torusMat });
    body.addShape(new CANNON.Sphere(0.5));
    body.position.set(pos.x, pos.y, pos.z);
    body.quaternion.setFromEuler(rot.x, rot.y, rot.z);
    body.angularDamping = 0.5;
    body.linearDamping  = 0.2;
    world.addBody(body);
    return body;
  }

  // Spawn
  for (var i = 0; i < OBJECT_COUNT; i++) {
    var pal  = pickPalette();
    var mat  = makeMat(pal);
    var type = TYPES[i];

    var pos = {
      x: (Math.random() - 0.5) * 11,
      y: (Math.random() - 0.5) * 7,
      z: (Math.random() - 0.5) * 4.5
    };
    var rot = {
      x: Math.random() * Math.PI * 2,
      y: Math.random() * Math.PI * 2,
      z: Math.random() * Math.PI * 2
    };

    var visual, body;

    if (type === 3) {
      // Jack / cross — lusion signature
      visual = buildJackGroup(mat);
      body   = makeJackBody(pos, rot);
    } else if (type === 0) {
      // Ring
      visual = new THREE.Mesh(geoRing, mat);
      body   = makeRingBody(pos, rot);
    } else if (type === 1) {
      // Pipe segment
      visual = buildPipeGroup(mat);
      body   = makePipeBody(pos, rot);
    } else {
      // Chunk
      visual = buildChunkGroup(mat);
      body   = makeChunkBody(pos, rot);
    }

    visual.position.set(pos.x, pos.y, pos.z);
    visual.rotation.set(rot.x, rot.y, rot.z);

    // Gentle initial drift + slow tumble so the scene is alive immediately
    body.velocity.set(
      (Math.random() - 0.5) * 1.2,
      (Math.random() - 0.5) * 1.0,
      (Math.random() - 0.5) * 0.8
    );
    body.angularVelocity.set(
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.8
    );

    scene.add(visual);
    allMeshes.push(visual);
    objects.push({ mesh: visual, body: body, mat: mat });
  }

  // Walls
  function addWall(pos, euler) {
    var b = new CANNON.Body({ mass: 0, material: wallMat });
    b.addShape(new CANNON.Plane());
    if (euler) b.quaternion.setFromEuler(euler[0], euler[1], euler[2]);
    b.position.set(pos[0], pos[1], pos[2]);
    world.addBody(b);
  }
  addWall([0, -4, 0],  [-Math.PI / 2, 0, 0]);
  addWall([0,  9, 0],  [ Math.PI / 2, 0, 0]);
  addWall([0,  0, -5], null);
  addWall([0,  0,  5], [0, Math.PI, 0]);
  addWall([-7.5, 0, 0], [0,  Math.PI / 2, 0]);
  addWall([ 7.5, 0, 0], [0, -Math.PI / 2, 0]);

  // ─── Mouse interaction ───────────────────────────────────────────────────
  var raycaster   = new THREE.Raycaster();
  var mouseNDC    = new THREE.Vector2(9999, 9999);
  var mouseWorld  = new THREE.Vector3(9999, 9999, 0);
  var prevMW      = new THREE.Vector3(9999, 9999, 0);
  var mouseVel    = new THREE.Vector3();
  var hasPointer  = false;
  var interactPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  canvas.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    mouseNDC.x =  ((e.clientX - rect.left) / rect.width)  * 2 - 1;
    mouseNDC.y = -((e.clientY - rect.top)  / rect.height) * 2 + 1;
    hasPointer = true;

    raycaster.setFromCamera(mouseNDC, camera);
    prevMW.copy(mouseWorld);
    raycaster.ray.intersectPlane(interactPlane, mouseWorld);
    if (prevMW.x < 9000) mouseVel.subVectors(mouseWorld, prevMW);
  });

  canvas.addEventListener('pointerleave', function () {
    hasPointer = false;
    mouseWorld.set(9999, 9999, 0);
    prevMW.set(9999, 9999, 0);
    mouseVel.set(0, 0, 0);
  });

  function applyMouseForces() {
    if (!hasPointer) return;
    var vLen = mouseVel.length();
    objects.forEach(function (o) {
      var b = o.body;
      var dx = b.position.x - mouseWorld.x;
      var dy = b.position.y - mouseWorld.y;
      var dz = b.position.z - mouseWorld.z;
      var dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

      // Moderate influence radius — responsive but not frantic
      if (dist < 4.0 && dist > 0.1) {
        // Directional push following cursor motion
        if (vLen > 0.003) {
          var str = Math.min(vLen * 9, 2.6) / (dist * 1.0);
          b.applyImpulse(
            new CANNON.Vec3(mouseVel.x / vLen * str, mouseVel.y / vLen * str * 0.75, 0),
            b.position
          );
        }
        // Repulsion away from cursor
        var rep = 0.45 / (dist * dist);
        b.applyImpulse(
          new CANNON.Vec3(dx/dist*rep, dy/dist*rep*0.55, dz/dist*rep*0.3),
          b.position
        );
        b.wakeUp();
      }
    });
  }

  // Click = recolor every object to a fresh palette + soft pop
  var hasGSAP = (typeof gsap !== 'undefined');
  function recolorAll() {
    objects.forEach(function (o) {
      var p = pickPalette();
      var target  = new THREE.Color(p.color);
      var targetE = new THREE.Color(p.emissive);
      if (hasGSAP) {
        gsap.to(o.mat.color, {
          r: target.r, g: target.g, b: target.b,
          duration: 0.6, ease: 'power2.out', overwrite: true
        });
        gsap.to(o.mat.emissive, {
          r: targetE.r, g: targetE.g, b: targetE.b,
          duration: 0.6, ease: 'power2.out', overwrite: true
        });
        gsap.to(o.mat, {
          roughness: p.roughness, metalness: p.metalness, clearcoat: p.clearcoat,
          duration: 0.6, ease: 'power2.out', overwrite: true
        });
      } else {
        o.mat.color.copy(target);
        o.mat.emissive.copy(targetE);
        o.mat.roughness = p.roughness;
        o.mat.metalness = p.metalness;
        o.mat.clearcoat = p.clearcoat;
      }
    });
  }

  canvas.addEventListener('click', function () {
    recolorAll();
    // very soft pop so the recolor reads, not a shockwave
    objects.forEach(function (o) {
      var b = o.body;
      b.applyImpulse(
        new CANNON.Vec3((Math.random()-0.5)*1.2, Math.random()*1.0, (Math.random()-0.5)*0.6),
        new CANNON.Vec3((Math.random()-0.5)*0.2, (Math.random()-0.5)*0.2, 0)
      );
      b.angularVelocity.x += (Math.random()-0.5)*1.5;
      b.angularVelocity.y += (Math.random()-0.5)*1.5;
      b.angularVelocity.z += (Math.random()-0.5)*1.5;
      b.wakeUp();
    });
  });

  // ─── Floating motion ─────────────────────────────────────────────────────
  var floats = objects.map(function () {
    return {
      px: Math.random() * Math.PI * 2,
      py: Math.random() * Math.PI * 2,
      pz: Math.random() * Math.PI * 2,
      sx: 0.22 + Math.random() * 0.28,
      sy: 0.16 + Math.random() * 0.22,
      sz: 0.18 + Math.random() * 0.20
    };
  });
  var elapsed = 0;
  var FLOAT   = 0.9;  // gentle constant drift in zero-g

  function applyFloat(dt) {
    elapsed += dt;
    objects.forEach(function (o, i) {
      var b = o.body, f = floats[i];
      b.applyForce(new CANNON.Vec3(
        Math.sin(elapsed * f.sx + f.px) * FLOAT,
        Math.cos(elapsed * f.sy + f.py) * FLOAT * 0.5,
        Math.sin(elapsed * f.sz + f.pz) * FLOAT * 0.3
      ), b.position);
      // Very slow idle spin
      b.angularVelocity.x += Math.sin(elapsed * 0.3 + f.px) * 0.008;
      b.angularVelocity.y += Math.cos(elapsed * 0.25 + f.py) * 0.008;
      b.wakeUp();
    });
  }

  // Soft containment — objects float freely inside a box, and only get
  // nudged back when they wander past the edges. No pull near center, so
  // they stay spread out instead of collapsing into a clump.
  var BOUND_X = 6.0, BOUND_Y = 3.4, BOUND_Z = 3.0;
  function applyCenterPull() {
    objects.forEach(function (o) {
      var b = o.body, fx = 0, fy = 0, fz = 0;
      if (b.position.x >  BOUND_X) fx = -(b.position.x - BOUND_X) * 1.2;
      else if (b.position.x < -BOUND_X) fx = -(b.position.x + BOUND_X) * 1.2;
      if (b.position.y >  BOUND_Y) fy = -(b.position.y - BOUND_Y) * 1.6;
      else if (b.position.y < -BOUND_Y) fy = -(b.position.y + BOUND_Y) * 1.6;
      if (b.position.z >  BOUND_Z) fz = -(b.position.z - BOUND_Z) * 1.2;
      else if (b.position.z < -BOUND_Z) fz = -(b.position.z + BOUND_Z) * 1.2;
      if (fx || fy || fz) b.applyForce(new CANNON.Vec3(fx, fy, fz), b.position);
    });
  }

  // ─── Post-processing (emissive bloom via additive point lights) ──────────
  // Subtle animated point lights that travel between objects to simulate glow
  var glowA = new THREE.PointLight(0x0A84FF, 0, 8);
  var glowB = new THREE.PointLight(0x00F076, 0, 6);
  scene.add(glowA);
  scene.add(glowB);

  function updateGlowLights(t) {
    glowA.position.set(
      Math.sin(t * 0.4) * 4,
      Math.cos(t * 0.3) * 2,
      Math.sin(t * 0.5) * 2
    );
    glowA.intensity = 2.5 + Math.sin(t * 1.2) * 0.8;

    glowB.position.set(
      Math.cos(t * 0.35) * 3.5,
      Math.sin(t * 0.28) * 2.5,
      Math.cos(t * 0.45) * 2
    );
    glowB.intensity = 1.8 + Math.sin(t * 0.9 + 1.5) * 0.6;
  }

  // ─── Animation loop ──────────────────────────────────────────────────────
  var FIXED_DT = 1 / 60;
  var lastTime = 0;
  var rafId    = null;
  var visible  = false;

  function animate(now) {
    rafId = requestAnimationFrame(animate);

    var dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    applyMouseForces();
    applyCenterPull();
    applyFloat(dt);

    world.step(FIXED_DT, dt, 5);

    // Sync visuals to physics
    objects.forEach(function (o) {
      o.mesh.position.copy(o.body.position);
      o.mesh.quaternion.copy(o.body.quaternion);
    });

    // Very subtle camera drift based on mouse (only when pointer is active)
    if (hasPointer) {
      camera.position.x += (mouseNDC.x * 0.25 - camera.position.x) * 0.01;
      camera.position.y += (mouseNDC.y * 0.18 - (camera.position.y - 0.5)) * 0.01;
    }
    camera.lookAt(0, 0, 0);

    updateGlowLights(elapsed);

    renderer.render(scene, camera);
  }

  // ─── Visibility gating ───────────────────────────────────────────────────
  // Start immediately — IntersectionObserver used only to pause when off-screen
  visible  = true;
  lastTime = performance.now();
  animate(lastTime);

  // Pause when section scrolls out of view to save GPU
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && !visible) {
        visible  = true;
        lastTime = performance.now();
        animate(lastTime);
      } else if (!e.isIntersecting && visible) {
        visible = false;
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    });
  }, { threshold: 0.0 });

  var playground = document.getElementById('physics-playground');
  if (playground) io.observe(playground);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      cancelAnimationFrame(rafId); rafId = null;
    } else if (visible) {
      lastTime = performance.now(); animate(lastTime);
    }
  });

  // ─── Resize ──────────────────────────────────────────────────────────────
  var resizeDebounce;
  window.addEventListener('resize', function () {
    clearTimeout(resizeDebounce);
    resizeDebounce = setTimeout(function () {
      W = container.offsetWidth;
      H = container.offsetHeight;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H);
    }, 200);
  });

})();
