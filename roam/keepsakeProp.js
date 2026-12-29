import {appendPart, surfaceNormals} from './surfaceNormals.js';
import {findTape} from './keepsakes.js';

const {sin, cos, abs, hypot, min, max, PI} = Math;
const TAU = 2 * PI;
const GLINT_PERIOD = 3.2;
const GLINT_FADE_START = 22;
const GLINT_FADE_END = 34;
const HUM_NEAR = 3;
const HUM_FAR = 16;
const PICKUP_FADE = 0.35;
const MOTE_COUNT = 8;
const MOTE_DURATION = 0.68;
const DEFAULT_TRACK_LENGTH = 1137.48;

const clamp = (v, a, b) => max(a, min(b, v));

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Build the pocket micro-cassette resting in a weathered tin sleeve from
// five merged primitives in one vertex-coloured draw call (0 KiB textures).
function buildCassetteGeometry(T) {
  const pos = [];
  const rgb = [];
  const idx = [];
  const dummy = new T.Object3D();
  const colour = new T.Color();
  const cube = new T.BoxGeometry(1, 1, 1);
  const cyl = new T.CylinderGeometry(1, 1, 1, 12);

  function add(geo, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    appendPart(pos, rgb, idx, geo, dummy.matrix, colour.setHex(hex));
  }

  // 1. Weathered tin sleeve cradling the lower half of the cassette.
  add(cube, 0x4b4c52, 0, -0.036, 0, 0.258, 0.118, 0.056);
  // 2. Matte charcoal micro-cassette housing emerging above the sleeve lip.
  add(cube, 0x242126, 0, 0.022, 0, 0.236, 0.148, 0.044);
  // 3. Warm cream paper label spanning both faces cleanly.
  add(cube, 0xefe5cc, 0, 0.034, 0, 0.194, 0.072, 0.048);
  // 4. Left anodized brass reel hub.
  add(cyl, 0xe3a845, -0.054, 0.032, 0, 0.024, 0.056, 0.024, PI * 0.5, 0, 0);
  // 5. Right anodized brass reel hub.
  add(cyl, 0xe3a845, 0.054, 0.032, 0, 0.024, 0.056, 0.024, PI * 0.5, 0, 0);

  cube.dispose();
  cyl.dispose();

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(idx);
  surfaceNormals(T, geo);
  geo.computeBoundingSphere();
  return geo;
}

export function mountKeepsake(T, scene, api, hubId, opts = {}) {
  const tape = api?.keepsakes?.getByHub?.(hubId) || findTape(hubId);
  if (!tape) {
    return {
      tape: null,
      root: null,
      get collected() { return true; },
      get near() { return false; },
      get prompt() { return ''; },
      update() {},
      use() { return false; },
      driveCheck() { return false; },
      dispose() {}
    };
  }

  const parent = opts.parent || scene;
  const radius = opts.radius ?? 2.4;
  const promptLabel = opts.promptLabel || 'Pick up Lost Tape';
  const baseYaw = opts.yaw ?? 0.42;
  const humCue = opts.humCue || 'tapeHum';
  const driveLength = opts.driveLength ?? DEFAULT_TRACK_LENGTH;
  const driveS = opts.driveS ?? (driveLength * (tape.sRatio ?? 0.260));
  const driveLane = opts.driveLane ?? (tape.lane ?? 5.20);
  const restHeight = opts.restHeight ?? 0.22;

  let ax = tape.x;
  let ay = tape.y;
  let az = tape.z;
  if (opts.position) {
    if (Array.isArray(opts.position)) {
      ax = opts.position[0];
      ay = opts.position[1];
      az = opts.position[2];
    } else {
      ax = opts.position.x;
      ay = opts.position.y;
      az = opts.position.z;
    }
  } else if (typeof opts.ground === 'function') {
    ay = opts.ground(ax, az) + (opts.groundOffset ?? tape.groundOffset ?? 0);
  }

  const root = new T.Group();
  root.name = 'Keepsake_' + tape.id;
  root.position.set(ax, ay, az);
  parent?.add(root);

  const holder = new T.Group();
  holder.position.set(0, restHeight, 0);
  holder.rotation.set(0.22, baseYaw, -0.14, 'YXZ');
  root.add(holder);

  const bodyGeo = buildCassetteGeometry(T);
  const bodyMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.46
  });
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = false;
  bodyMesh.receiveShadow = true;
  holder.add(bodyMesh);

  // View-aligned warm Fresnel glint halo fading cleanly out beyond 34 m.
  const haloGeo = new T.PlaneGeometry(1, 1);
  const haloMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uPulse: {value: 0.28},
      uFade: {value: 1},
      uScale: {value: 0.76}
    },
    vertexShader: [
      'uniform float uScale;',
      'varying vec2 vQuad;',
      'void main() {',
      '  vQuad = uv * 2.0 - 1.0;',
      '  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
      '  mv.xy += position.xy * uScale;',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uPulse;',
      'uniform float uFade;',
      'varying vec2 vQuad;',
      'void main() {',
      '  float r2 = dot(vQuad, vQuad);',
      '  if (r2 >= 1.0) discard;',
      '  float r = sqrt(r2);',
      '  float core = exp(-r2 * 6.2);',
      '  float crossRay = (exp(-abs(vQuad.x) * 8.5) + exp(-abs(vQuad.y) * 8.5)) * exp(-r2 * 3.2) * 0.42;',
      '  float fresnelRing = exp(-pow((r - 0.54) * 6.8, 2.0)) * 0.24;',
      '  float edge = 1.0 - smoothstep(0.68, 1.0, r);',
      '  float alpha = clamp((core + crossRay + fresnelRing) * edge * uPulse * uFade, 0.0, 1.0);',
      '  vec3 glint = mix(vec3(1.0, 0.74, 0.32), vec3(1.0, 0.94, 0.78), core);',
      '  gl_FragColor = vec4(glint, alpha);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  });
  const haloMesh = new T.Mesh(haloGeo, haloMat);
  haloMesh.position.set(0, restHeight, 0);
  haloMesh.frustumCulled = false;
  haloMesh.renderOrder = 2;
  root.add(haloMesh);

  // Pre-allocated 8 brass dust motes for the pickup flourish (zero runtime alloc).
  const moteCoords = new Float32Array(MOTE_COUNT * 3);
  const moteAngles = new Float32Array(MOTE_COUNT);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  const moteLifts = new Float32Array(MOTE_COUNT);
  const moteTones = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i++) {
    moteAngles[i] = (i / MOTE_COUNT) * TAU + (i % 2) * 0.24;
    moteSpeeds[i] = 0.28 + (i % 3) * 0.11;
    moteLifts[i] = 0.46 + (i % 4) * 0.09;
    moteTones[i] = (i % 3) * 0.45;
  }
  const motesGeo = new T.BufferGeometry();
  const moteAttr = new T.BufferAttribute(moteCoords, 3);
  moteAttr.setUsage(T.DynamicDrawUsage);
  motesGeo.setAttribute('position', moteAttr);
  motesGeo.setAttribute('aSize', new T.BufferAttribute(moteTones, 1));
  const motesMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uAlpha: {value: 0}
    },
    vertexShader: [
      'attribute float aSize;',
      'varying float vTone;',
      'void main() {',
      '  vTone = aSize;',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_PointSize = clamp((16.0 + 10.0 * aSize) / max(0.35, -mv.z), 2.0, 14.0);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uAlpha;',
      'varying float vTone;',
      'void main() {',
      '  vec2 q = gl_PointCoord * 2.0 - 1.0;',
      '  float r2 = dot(q, q);',
      '  if (r2 >= 1.0) discard;',
      '  float glow = exp(-r2 * 4.5) * (1.0 - smoothstep(0.6, 1.0, r2));',
      '  vec3 brass = mix(vec3(0.95, 0.68, 0.22), vec3(1.0, 0.90, 0.54), vTone);',
      '  gl_FragColor = vec4(brass, glow * uAlpha);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  });
  const motesPoints = new T.Points(motesGeo, motesMat);
  motesPoints.visible = false;
  motesPoints.frustumCulled = false;
  motesPoints.renderOrder = 3;
  root.add(motesPoints);

  const bookEl = typeof document !== 'undefined' && document.querySelector ? document.querySelector('#book') : null;
  const arcadeEl = typeof document !== 'undefined' && document.querySelector ? document.querySelector('#arcade') : null;

  let collected = !!(api?.keepsakes?.has?.(tape.id));
  let fading = false;
  let fadeAge = 0;
  let near = false;
  let humTimer = 0.35;
  let disposed = false;

  if (collected) root.visible = false;

  function isPaused() {
    if (opts.isPaused?.()) return true;
    if (api?.speaking || api?.cover) return true;
    if (bookEl?.open) return true;
    if (arcadeEl && !arcadeEl.hidden) return true;
    return false;
  }

  function triggerCollect() {
    if (collected || fading || disposed) return false;
    collected = true;
    near = false;
    api?.keepsakes?.collect?.(tape.id);
    if (api?.reduced) {
      fading = false;
      root.visible = false;
      motesPoints.visible = false;
    } else {
      fading = true;
      fadeAge = 0;
      bodyMat.transparent = true;
      bodyMat.opacity = 1;
      bodyMat.needsUpdate = true;
      motesPoints.visible = true;
      motesMat.uniforms.uAlpha.value = 1;
    }
    return true;
  }

  function update(dt, t, px, py, pz, yaw = 0) {
    if (disposed) return;
    if (px && typeof px === 'object') {
      yaw = py ?? 0;
      pz = px.z;
      py = px.y;
      px = px.x;
    }
    const step = dt > 0 ? min(0.2, dt) : 0;

    // Sync external profile changes (e.g. player switch / reload).
    const external = !!(api?.keepsakes?.has?.(tape.id));
    if (!fading && external !== collected) {
      collected = external;
      near = false;
      root.visible = !collected;
      if (!collected) {
        bodyMat.transparent = false;
        bodyMat.opacity = 1;
        bodyMesh.visible = true;
        haloMesh.visible = true;
        motesPoints.visible = false;
      }
    }

    if (fading) {
      fadeAge += step;
      const bodyU = clamp(fadeAge / PICKUP_FADE, 0, 1);
      const bodyAlpha = 1 - bodyU;
      bodyMat.opacity = bodyAlpha;
      bodyMesh.visible = bodyAlpha > 0.01;
      holder.position.y = restHeight + bodyU * 0.22;
      holder.scale.setScalar(1 - bodyU * 0.18);
      haloMat.uniforms.uFade.value = bodyAlpha;
      haloMesh.visible = bodyAlpha > 0.01;

      const moteU = clamp(fadeAge / MOTE_DURATION, 0, 1);
      const easeOut = 1 - (1 - moteU) * (1 - moteU);
      for (let i = 0; i < MOTE_COUNT; i++) {
        const a = moteAngles[i] + moteU * 1.4;
        const r = moteSpeeds[i] * easeOut;
        const k = i * 3;
        moteCoords[k] = cos(a) * r;
        moteCoords[k + 1] = restHeight + moteLifts[i] * easeOut - 0.12 * moteU * moteU;
        moteCoords[k + 2] = sin(a) * r;
      }
      moteAttr.needsUpdate = true;
      motesMat.uniforms.uAlpha.value = 1 - smoothstep(0.35, 1, moteU);

      if (fadeAge >= MOTE_DURATION) {
        fading = false;
        root.visible = false;
        motesPoints.visible = false;
      }
      return;
    }

    if (collected) {
      near = false;
      return;
    }

    const reduced = !!api?.reduced;
    const hover = reduced ? restHeight : restHeight + 0.035 * sin(t * 1.6);
    holder.position.y = hover;
    holder.rotation.y = reduced ? baseYaw : baseYaw + t * 0.55;
    haloMesh.position.y = hover;

    const dx = ax - px;
    const dy = ay - py;
    const dz = az - pz;
    const horiz = hypot(dx, dz);
    const dist = hypot(horiz, dy);

    const fade = 1 - smoothstep(GLINT_FADE_START, GLINT_FADE_END, dist);
    const pulse = reduced ? 0.28 : 0.15 + 0.33 * (0.5 + 0.5 * sin(t * (TAU / GLINT_PERIOD)));
    haloMat.uniforms.uPulse.value = pulse;
    haloMat.uniforms.uFade.value = fade;
    haloMesh.visible = fade > 0.002;

    near = horiz <= radius && abs(dy) <= 2.5;

    if (dist <= HUM_FAR) {
      if (api?.audible && !isPaused() && step > 0) {
        humTimer -= step;
        if (humTimer <= 0) {
          const u = clamp((dist - HUM_NEAR) / (HUM_FAR - HUM_NEAR), 0, 1);
          const interval = 0.75 + (2.6 - 0.75) * u;
          const strength = 0.44 - (0.44 - 0.14) * u;
          const pan = horiz > 0.001
            ? clamp((dx * cos(yaw) - dz * sin(yaw)) / horiz, -0.85, 0.85)
            : 0;
          api?.foley?.(humCue, strength, pan);
          humTimer = interval;
        }
      }
    } else if (humTimer > 0.35) {
      humTimer = 0.35;
    }
  }

  function use() {
    if (!near || collected || fading || disposed) return false;
    return triggerCollect();
  }

  function driveCheck(s, lane, {length = driveLength, sTolerance = 4.5, laneTolerance = 2.6} = {}) {
    if (collected || fading || disposed) return false;
    if (!Number.isFinite(s) || !Number.isFinite(lane) || !(length > 0)) return false;
    const wrappedS = ((s % length) + length) % length;
    const targetS = ((driveS % length) + length) % length;
    let ds = abs(wrappedS - targetS);
    if (ds > length * 0.5) ds = length - ds;
    if (ds < sTolerance && abs(lane - driveLane) < laneTolerance) {
      return triggerCollect();
    }
    return false;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    near = false;
    root.removeFromParent();
    bodyGeo.dispose();
    bodyMat.dispose();
    haloGeo.dispose();
    haloMat.dispose();
    motesGeo.dispose();
    motesMat.dispose();
  }

  return {
    tape,
    root,
    anchor: {x: ax, y: ay, z: az},
    get collected() { return collected; },
    get near() { return near; },
    get prompt() { return near && !collected && !fading ? promptLabel : ''; },
    update,
    use,
    driveCheck,
    dispose
  };
}
