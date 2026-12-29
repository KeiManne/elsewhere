import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import * as T from 'three';

import {TAPES, TAPES_KEY, GOLD_KEY, ALBA_POSTSCRIPT, findTape, createKeepsakes} from './keepsakes.js';
import {mountKeepsake} from './keepsakeProp.js';
import {applyGoldTrim, GOLD_TRIM_PALETTE} from './skiffTrim.js';
import {makeSkiff} from '../sun/skiff.js';
import {iceRun} from './iceRun.js';
import {places} from './places.js';
import {height, steps} from './terrain.js';
import {entrance, lockWall} from './airlock.js';
import {blockedWalk} from './passage.js';
import {lanes} from './lanes.js';
import {streetLevel, northWalk, streetObstacle} from './tramStreets.js';
import {timesStreet} from './timesStreet.js';

const bundle = entry => {
  const {outputFiles} = buildSync({
    absWorkingDir: import.meta.dirname,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'esm',
    loader: {'.jpg': 'empty', '.webp': 'empty', '.png': 'empty'}
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
};

const {sietches} = await bundle('sietch.js');
const {plateHull} = await bundle('airframe.js');

function makeStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); }
  };
}

function makeMockApi(seed = {}, extra = {}) {
  const storage = makeStorage(seed);
  const foleyCalls = [];
  const notes = [];
  const passportSubmissions = [];
  let beepCalled = false;
  const api = {
    storage,
    audible: true,
    reduced: false,
    speaking: false,
    cover: false,
    motion: {amount: 1},
    foley: (...args) => foleyCalls.push(args),
    beep: () => { beepCalled = true; },
    note: (text, seconds) => notes.push({text, seconds}),
    prompt: () => {},
    buttons: () => {},
    vehicle: () => {},
    has: () => false,
    discover: () => {},
    passport: {
      submit: (trackId, value, meta) => passportSubmissions.push({trackId, value, meta})
    },
    ...extra
  };
  return {api, storage, foleyCalls, notes, passportSubmissions, get beepCalled() { return beepCalled; }};
}

function assertCleanIncludes(source, label) {
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('#include')) {
      assert.match(lines[i], /^\s*#include\s+<[^>]+>\s*$/, `${label} line ${i + 1} must have #include on its own line: ${lines[i]}`);
    }
  }
}

test('manifest defines all 8 unique Lost Tapes with valid places, zero banned dashes, and zero middle dots', () => {
  assert.equal(TAPES.length, 8);
  const ids = new Set(TAPES.map(t => t.id));
  assert.deepEqual([...ids], ['arrakis', 'nami', 'salt', 'vale', 'melbourne', 'nyc', 'liner', 'vesper']);

  const bannedDash = /[—–‒―]|--/;
  const bannedDot = /[·•]/;

  for (let i = 0; i < TAPES.length; i++) {
    const t = TAPES[i];
    assert.equal(t.number, i + 1);
    assert.equal(t.code, `TAPE 0${i + 1}`);
    assert.ok(places[t.hub], `hub "${t.hub}" exists in roam/places.js`);
    assert.equal(findTape(t.id), t);
    assert.equal(findTape(t.hub), t);
    for (const field of [t.title, t.clue, t.note, t.landmark, t.world, t.code]) {
      assert.equal(typeof field, 'string');
      assert.ok(field.length > 0);
      assert.equal(bannedDash.test(field), false, `banned dash in ${t.id}: ${field}`);
      assert.equal(bannedDot.test(field), false, `banned middle dot in ${t.id}: ${field}`);
    }
  }

  for (const field of [ALBA_POSTSCRIPT.heading, ALBA_POSTSCRIPT.title, ALBA_POSTSCRIPT.body, ALBA_POSTSCRIPT.short]) {
    assert.equal(bannedDash.test(field), false, `banned dash in ALBA_POSTSCRIPT: ${field}`);
    assert.equal(bannedDot.test(field), false, `banned middle dot in ALBA_POSTSCRIPT: ${field}`);
  }
  assert.ok(ALBA_POSTSCRIPT.body.includes('travellers'), 'Australian spelling preserved');
});

test('all 8 Lost Tape coordinates satisfy live world collision-clearance proofs', () => {
  // 1. Arrakis: Red Steps west condenser pipes
  const arrakis = findTape('arrakis');
  const arrakisGround = height(arrakis.x, arrakis.z);
  assert.ok(Math.abs(arrakisGround + 0.08 - arrakis.y) < 0.01, 'Arrakis anchor matches terrain height + 0.08');
  assert.equal(entrance(arrakis.x, arrakis.z), null, 'clear of airlock entrance');
  assert.equal(lockWall(arrakis.x, arrakis.z), false, 'clear of airlock walls');
  const site = sietches(T, new T.Scene(), {has: () => false}, {ground: height});
  assert.equal(site.blocked(arrakis.x, arrakis.z), false, 'clear of Red Steps masonry, pipes, and villagers');
  assert.equal(site.blocked(arrakis.x, arrakis.z, false), false);
  assert.ok(Math.hypot(arrakis.x - steps.x, arrakis.z - steps.z) > 10);

  // 2. Port Nami: Chiefs south corner kerb (clear of signal pole base)
  const nami = findTape('nami');
  assert.equal(nami.x, 5.45);
  assert.equal(nami.y, 0.08);
  assert.equal(nami.z, 13.80);
  assert.equal(nami.anchor.x, 5.45);
  assert.equal(blockedWalk(nami.x, nami.z, false), false, 'Port Nami kerb clear of passage');
  assert.equal(Math.abs(nami.x - 15) < 9.62 && Math.abs(nami.z - 0) < 13.6, false, 'clear of Chiefs corner building block');
  assert.ok(nami.x - 4.85 >= 0.55, 'clear east of the traffic-signal pole pedestal');
  const road = lanes((x, z, vehicle) => blockedWalk(x, z, vehicle), [], []);
  assert.equal(road.safe(nami.x, nami.z, null, 0), true, 'Port Nami anchor walkable via lanes.safe');
  assert.ok(Math.hypot(nami.x - 4.83, nami.z - 9.19) > 3.4, 'clear of Chiefs door prompt');
  assert.ok(Math.hypot(nami.x - 5.2, nami.z - 4.0) > 2.87, 'clear of Sunjack prompt');

  // 3. Salt Circuit: Salt Gallery outer apron
  const salt = findTape('salt');
  assert.equal(salt.driveThrough, true);
  assert.ok(Math.abs(salt.lane) < 6.055, 'lane sits inside drivable kart half-width');
  const curve = new T.CatmullRomCurve3([
    [0, 0, 5], [0, 0.2, -53], [24, 5, -109], [85, 11, -146], [145, 6, -116], [157, -4, -38],
    [99, -4, -15], [87, 2, 30], [153, 9, 39], [201, 6, 83], [187, -6, 143], [115, -8, 158],
    [79, -2, 108], [37, 7, 94], [4, 6, 118], [-45, -3, 123], [-85, -6, 69], [-58, -1, 45], [-14, 0.45, 49], [0, 0, 28]
  ].map(p => new T.Vector3(...p)), true);
  curve.arcLengthDivisions = 2500;
  const len = curve.getLength();
  const s = len * salt.sRatio;
  const v = curve.getPointAt(salt.sRatio);
  const f = curve.getTangentAt(salt.sRatio);
  const right = new T.Vector3(-f.z, 0, f.x).normalize();
  const up = right.clone().cross(f);
  const bend = curve.getTangentAt(((s + 3) % len) / len).sub(curve.getTangentAt(((s - 3 + len) % len) / len)).dot(right) / 6;
  const bank = Math.max(-0.24, Math.min(0.24, bend * 6.3));
  right.applyAxisAngle(f, bank);
  up.applyAxisAngle(f, bank);
  v.addScaledVector(right, salt.lane).addScaledVector(up, salt.lift);
  assert.ok(v.distanceTo(new T.Vector3(salt.x, salt.y, salt.z)) < 0.05, 'Salt anchor matches exact spline sample');

  // 4. Blossom Vale: Tea House skylight ledge
  const vale = findTape('vale');
  assert.ok(vale.x >= 9 && vale.x <= 12 && vale.y >= 11 && vale.y <= 13 && vale.z >= -12 && vale.z <= -10);

  // 5. Melbourne: Chinatown Red Gate, Little Bourke St
  const melb = findTape('melbourne');
  assert.equal(streetLevel(melb.x, melb.z), 10.505);
  assert.equal(northWalk(melb.x, melb.z), true);
  assert.equal(streetObstacle(melb.x, melb.z), false);

  // 6. Times Square: The Lyrebird north showcase window
  const nyc = findTape('nyc');
  const street = timesStreet();
  assert.equal(street.blocked(nyc.x, nyc.z), false);
  assert.equal(street.ground(nyc.x, nyc.z), 0);
  assert.ok(Math.hypot(nyc.x - 32.96, nyc.z - 118.93) > 3.5, 'clear of Lyrebird shop door');

  // 7. Death Star: Hangar Bay 02 alcove
  const liner = findTape('liner');
  assert.ok(liner.x > -22.67, 'inside west hangar bulkhead');
  assert.ok(Math.abs(liner.z - (-3)) < 3, 'inside empty Bay 02');

  // 8. Vesper Ice Shelf: weather station dish sightline
  const vesper = findTape('vesper');
  const r = Math.hypot(vesper.x, vesper.z);
  assert.ok(r < 94, 'inside Vesper walkable shelf radius');
  assert.ok(r > 4.0 + 2.4, 'clear of parked Skiff obstacle and takeoff prompt');
  assert.ok(Math.hypot(vesper.x, vesper.z + 26) > 3.6 + 2.4, 'clear of Weather Station obstacle and prompt');
});

test('createKeepsakes persists tapes, unlocks Golden Skiff on 8/8, supports live toggle and reload isolation', () => {
  const {api, storage, foleyCalls, notes, passportSubmissions} = makeMockApi();
  const goldEvents = [];
  const changeEvents = [];
  const keepsakes = createKeepsakes(api, {
    onChange: e => changeEvents.push(e),
    onGoldChange: on => goldEvents.push(on)
  });

  assert.equal(keepsakes.count(), 0);
  assert.equal(keepsakes.goldUnlocked, false);
  assert.equal(keepsakes.goldActive, false);
  assert.equal(keepsakes.setGoldTrim(true), false, 'cannot enable gold trim before 8/8');
  assert.equal(keepsakes.getByHub('dunes').id, 'arrakis');
  assert.equal(keepsakes.getByHub('moon').id, 'vesper');
  assert.equal(keepsakes.getByHub('vesper').id, 'vesper');

  // Collect tapes 1 through 7.
  for (let i = 0; i < 7; i++) {
    const res = keepsakes.collect(TAPES[i].id);
    assert.equal(res.collected, true);
    assert.equal(res.unlockedGold, false);
    assert.equal(keepsakes.has(TAPES[i].id), true);
    assert.equal(keepsakes.goldUnlocked, false);
    assert.equal(keepsakes.goldActive, false);
  }
  assert.equal(keepsakes.count(), 7);
  assert.equal(goldEvents.length, 0);

  // Duplicate collect is a clean no-op.
  const dup = keepsakes.collect('arrakis');
  assert.equal(dup.collected, false);
  assert.equal(dup.alreadyFound, true);
  assert.equal(keepsakes.count(), 7);

  // Collect tape 8 -> auto-enables Golden Skiff, notifies Passport, plays medalGold/stamp + toast.
  const eighth = keepsakes.collect('vesper');
  assert.equal(eighth.collected, true);
  assert.equal(eighth.unlockedGold, true);
  assert.equal(keepsakes.count(), 8);
  assert.equal(keepsakes.goldUnlocked, true);
  assert.equal(keepsakes.goldActive, true);
  assert.equal(storage.getItem(GOLD_KEY), '1');
  assert.deepEqual(JSON.parse(storage.getItem(TAPES_KEY)), TAPES.map(t => t.id));
  assert.deepEqual(goldEvents, [true]);
  assert.equal(passportSubmissions.at(-1).trackId, 'secrets_tapes');
  assert.equal(passportSubmissions.at(-1).value, 8);
  assert.ok(foleyCalls.some(([cue]) => cue === 'medalGold' || cue === 'stamp'));
  assert.ok(notes.at(-1).text.includes('Golden Skiff trim is ready in your Passport.'));

  // Toggle Golden Skiff trim off -> persists '0' and survives reload.
  assert.equal(keepsakes.setGoldTrim(false), false);
  assert.equal(keepsakes.goldActive, false);
  assert.equal(storage.getItem(GOLD_KEY), '0');
  assert.deepEqual(goldEvents, [true, false]);

  const reloaded = createKeepsakes(api);
  assert.equal(reloaded.count(), 8);
  assert.equal(reloaded.goldUnlocked, true);
  assert.equal(reloaded.goldActive, false, 'persisted off preference survives reload');
  assert.equal(reloaded.list().every(t => t.found), true);

  // Toggle back on and verify reload() syncs cleanly across player switches.
  reloaded.setGoldTrim(true);
  assert.equal(storage.getItem(GOLD_KEY), '1');
  keepsakes.reload();
  assert.equal(keepsakes.goldActive, true);

  // Switching to an empty player profile clears state and notifies onGoldChange(false).
  const freshStorage = makeStorage();
  api.storage = freshStorage;
  keepsakes.reload();
  assert.equal(keepsakes.count(), 0);
  assert.equal(keepsakes.goldUnlocked, false);
  assert.equal(keepsakes.goldActive, false);
  assert.equal(goldEvents.at(-1), false);
  assert.ok(changeEvents.length >= 8);
});

test('mountKeepsake renders cassette prop, respects WebKit GLSL rules, reduced motion, stereo tapeHum, pickup motes, driveCheck, and dispose', () => {
  const mock = makeMockApi();
  const {api, foleyCalls} = mock;
  api.keepsakes = createKeepsakes(api);
  const scene = new T.Scene();

  const prop = mountKeepsake(T, scene, api, 'city');
  assert.equal(prop.tape.id, 'nami');
  assert.equal(prop.root.parent, scene);

  // Verify every ShaderMaterial has #include on its own line (WebKit requirement).
  const shaders = [];
  let motePoints = null;
  prop.root.traverse(o => {
    if (o.material?.isShaderMaterial) shaders.push(o.material);
    if (o.isPoints) motePoints = o;
  });
  assert.equal(shaders.length, 2, 'halo and motes shader materials');
  for (const mat of shaders) {
    assertCleanIncludes(mat.vertexShader, 'keepsakeProp vertex');
    assertCleanIncludes(mat.fragmentShader, 'keepsakeProp fragment');
  }
  assert.ok(motePoints);
  assert.equal(motePoints.geometry.attributes.position.count, 8, '8 brass dust motes');

  const holder = prop.root.children[0];
  const halo = prop.root.children[1];

  // Glint fades completely out beyond 34 m and stays visible close up.
  prop.update(1 / 60, 1.0, prop.anchor.x + 40, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(halo.visible, false);
  assert.equal(prop.prompt, '');

  prop.update(1 / 60, 2.0, prop.anchor.x - 6, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(halo.visible, true);
  assert.ok(halo.material.uniforms.uFade.value > 0.99);

  // Hover & spin freeze cleanly under api.reduced.
  api.reduced = true;
  prop.update(1 / 60, 3.0, prop.anchor.x - 6, prop.anchor.y, prop.anchor.z, 0);
  const reducedY = holder.position.y;
  const reducedRot = holder.rotation.y;
  prop.update(1 / 60, 9.5, prop.anchor.x - 6, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(holder.position.y, reducedY);
  assert.equal(holder.rotation.y, reducedRot);
  api.reduced = false;

  // Spatial stereo-panned tapeHum: tape at +6 X (to player's right when yaw = 0) pans right.
  for (let i = 0; i < 6; i++) {
    prop.update(0.1, 10 + i * 0.1, prop.anchor.x - 6, prop.anchor.y, prop.anchor.z, 0);
  }
  const rightHum = foleyCalls.find(([cue]) => cue === 'tapeHum');
  assert.ok(rightHum, 'tapeHum fired within 16 m');
  assert.ok(rightHum[2] > 0.7, `expected right pan, got ${rightHum[2]}`);

  // Tape to player's left (-6 X from player) pans left.
  foleyCalls.length = 0;
  for (let i = 0; i < 20; i++) {
    prop.update(0.1, 12 + i * 0.1, prop.anchor.x + 6, prop.anchor.y, prop.anchor.z, 0);
  }
  const leftHum = foleyCalls.find(([cue]) => cue === 'tapeHum');
  assert.ok(leftHum);
  assert.ok(leftHum[2] < -0.7, `expected left pan, got ${leftHum[2]}`);

  // Pauses when muted or dialogue open.
  foleyCalls.length = 0;
  api.audible = false;
  for (let i = 0; i < 30; i++) prop.update(0.1, 20 + i * 0.1, prop.anchor.x - 4, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(foleyCalls.length, 0, 'silent when api.audible is false');

  api.audible = true;
  api.speaking = true;
  for (let i = 0; i < 30; i++) prop.update(0.1, 25 + i * 0.1, prop.anchor.x - 4, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(foleyCalls.length, 0, 'paused during dialogue');
  api.speaking = false;

  // Vertical proximity guard: cannot pick up from 10 m below.
  prop.update(1 / 60, 30, prop.anchor.x, prop.anchor.y - 10, prop.anchor.z, 0);
  assert.equal(prop.prompt, '');
  assert.equal(prop.use(), false);

  // Walk within 2.4 m -> prompt appears, use() collects with fade + 8 dust motes.
  prop.update(1 / 60, 31, prop.anchor.x + 1.2, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(prop.prompt, 'Pick up Lost Tape');
  assert.equal(prop.use(), true);
  assert.equal(prop.collected, true);
  assert.equal(prop.prompt, '');
  assert.equal(motePoints.visible, true);
  for (let i = 0; i < 10; i++) prop.update(0.1, 31.1 + i * 0.1, prop.anchor.x + 1.2, prop.anchor.y, prop.anchor.z, 0);
  assert.equal(prop.root.visible, false, 'hides cleanly after pickup fade and motes finish');
  assert.equal(mock.beepCalled, false, 'never calls api.beep()');

  prop.dispose();
  assert.equal(prop.root.parent, null);

  // Salt Circuit driveCheck collects at speed in lane +5.20 and ignores wrong lane.
  const saltScene = new T.Scene();
  const saltProp = mountKeepsake(T, saltScene, api, 'circuit', {driveLength: 1137.48});
  const targetS = 1137.48 * 0.260;
  assert.equal(saltProp.driveCheck(targetS, 0), false, 'wrong lane ignored');
  assert.equal(saltProp.driveCheck(targetS + 30, 5.20), false, 'too far along track ignored');
  assert.equal(saltProp.driveCheck(targetS + 1.5, 5.10), true, 'drive-through in outer gallery lane collects');
  assert.equal(api.keepsakes.has('salt'), true);
  saltProp.dispose();
});

test('skiffTrim, makeSkiff roughness contrast, and plateHull wire uGoldTrim cleanly with real-time setGold', () => {
  const scene = new T.Scene();
  const skiff = makeSkiff(T, scene, null, {dust: false});
  assert.equal(skiff.gold, false);
  assert.equal(typeof skiff.setGold, 'function');

  // Attach a mock wing mesh under skiff.root to verify propagation across fuselage + wings.
  const wingMat = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.44, metalness: 0.24});
  plateHull(T, scene, skiff.fairing, 'skiff');
  plateHull(T, scene, wingMat, 'wing');
  const wingMesh = new T.Mesh(new T.BoxGeometry(), wingMat);
  skiff.root.children[0].add(wingMesh);

  assert.equal(typeof skiff.fairing.setGold, 'function');
  assert.equal(typeof wingMat.setGold, 'function');

  // Compile both shaders against real Three.js standard shaders and validate GLSL integrity.
  for (const [label, mat] of [['skiff.fairing', skiff.fairing], ['wings.paint', wingMat]]) {
    const shader = {
      uniforms: {},
      vertexShader: T.ShaderLib.standard.vertexShader,
      fragmentShader: T.ShaderLib.standard.fragmentShader
    };
    mat.onBeforeCompile(shader, null);
    assert.ok(shader.uniforms.uGoldTrim, `${label} exposes uGoldTrim uniform`);
    assert.equal(shader.uniforms.uGoldTrim.value, 0);
    const decls = shader.fragmentShader.match(/uniform float uGoldTrim;/g) || [];
    assert.equal(decls.length, 1, `${label} declares uGoldTrim exactly once`);
    assertCleanIncludes(shader.vertexShader, `${label} vertex`);
    assertCleanIncludes(shader.fragmentShader, `${label} fragment`);
    assert.ok(shader.fragmentShader.includes('goldTrimMask'), `${label} computes goldTrimMask`);
    if (label === 'skiff.fairing') {
      assert.ok(shader.fragmentShader.includes('rGrain'), 'skiff.fairing includes Architect C Upgrade 3 #1 roughness contrast');
    }
  }

  // Real-time toggle mutates uniform in place with zero geometry rebuild.
  const hullMeshes = [];
  skiff.root.traverse(o => { if (o.isMesh && o.material === skiff.fairing) hullMeshes.push(o); });
  const geoIdsBefore = hullMeshes.map(m => m.geometry.uuid);

  skiff.setGold(true);
  assert.equal(skiff.gold, true);
  assert.equal(skiff.fairing.goldTrim.value, 1);
  assert.equal(wingMat.goldTrim.value, 1);
  assert.deepEqual(hullMeshes.map(m => m.geometry.uuid), geoIdsBefore, 'zero geometry rebuild on toggle');

  skiff.setGold(false);
  assert.equal(skiff.gold, false);
  assert.equal(skiff.fairing.goldTrim.value, 0);
  assert.equal(wingMat.goldTrim.value, 0);

  // Parked skiff also exposes setGold and gold option.
  const parked = makeSkiff(T, new T.Scene(), null, {parked: true, gold: true});
  assert.equal(parked.gold, true);
  assert.equal(parked.fairing.goldTrim.value, 1);
  parked.setGold(false);
  assert.equal(parked.gold, false);

  // Calling applyGoldTrim again on an already-trimmed material stays idempotent.
  const keyBefore = skiff.fairing.customProgramCacheKey();
  applyGoldTrim(skiff.fairing, {gold: true});
  assert.equal(skiff.fairing.customProgramCacheKey(), keyBefore);
  assert.equal(skiff.fairing.goldTrim.value, 1);

  // Verify the exact GLSL mask formula preserves ivory/gunmetal and selects red/ochre/brass.
  const ss = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const maskFor = hex => {
    const c = new T.Color(hex);
    return ss(0.30, 0.40, c.r - c.b) * (1 - ss(0.16, 0.34, c.b));
  };
  for (const hex of [0xc84218, 0xe5a04f, 0xc08447, 0xbd3015, 0xb4804a]) {
    assert.ok(maskFor(hex) > 0.9, `accent 0x${hex.toString(16)} should map to gold`);
  }
  for (const hex of [0xf5dfb4, 0xffe8bb, 0x413737, 0x211e23, 0x46261c, 0x783922]) {
    assert.ok(maskFor(hex) < 0.01, `body/frame 0x${hex.toString(16)} must stay untouched`);
  }
  assert.equal(GOLD_TRIM_PALETTE.burnished, 0xf2b93b);
});

test('iceRun mounts Vesper Tape #8, unlocks Golden Skiff live on the ice shelf, and disposes cleanly', () => {
  // Pre-seed 7 tapes so Vesper Tape #8 completes the 8/8 set right on the shelf!
  const firstSeven = TAPES.slice(0, 7).map(t => t.id);
  const prompts = [];
  const {api} = makeMockApi(
    {[TAPES_KEY]: JSON.stringify(firstSeven)},
    {prompt: label => prompts.push(label)}
  );
  api.keepsakes = createKeepsakes(api);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(64, 1.5, 0.1, 1000);
  const skiff = makeSkiff(T, scene, null, {dust: false});
  const readout = {textContent: ''};
  const status = {textContent: ''};
  const basin = {
    ground: () => 0.25,
    sun: new T.Vector3(0.245, 0.119, -1).normalize(),
    gear() {},
    print() {},
    cloudCover() {},
    update() {},
    dispose() {},
    feet: {print() {}, kick() {}}
  };

  const run = iceRun(T, camera, api, skiff, () => {}, () => 0, readout, status, basin);
  const tapeNode = scene.getObjectByName('Keepsake_vesper');
  assert.ok(tapeNode, 'Vesper Tape #8 mounted in scene');
  assert.ok(Math.abs(tapeNode.position.x - (-14.50)) < 1e-6);
  assert.ok(Math.abs(tapeNode.position.y - (0.25 + 0.08)) < 1e-6);
  assert.ok(Math.abs(tapeNode.position.z - (-31.50)) < 1e-6);
  assert.equal(skiff.gold, false);

  // Land on the shelf (age >= park = 5.33 s).
  const idle = {x: 0, z: 0, lookX: 0, lookY: 0, boost: false};
  for (let i = 0; i < 60; i++) run.update(0.1, i * 0.1, idle);
  assert.equal(run.outside, true);

  // Walk straight toward Vesper Tape #8 at (-14.50, -31.50) from (0, -2.37).
  const dx = -14.50;
  const dz = -31.50 - (-2.37);
  const dist = Math.hypot(dx, dz);
  const walkInput = {x: dx / dist, z: -dz / dist, lookX: 0, lookY: 0, boost: true};
  let reachedPrompt = false;
  for (let i = 0; i < 140; i++) {
    run.update(0.05, 6 + i * 0.05, walkInput);
    if (prompts.at(-1) === 'Pick up Lost Tape') {
      reachedPrompt = true;
      break;
    }
  }
  assert.equal(reachedPrompt, true, 'walking to (-14.50, -31.50) shows Pick up Lost Tape prompt');

  // Collect Tape #8 -> Golden Skiff trim switches on live!
  run.use();
  assert.equal(api.keepsakes.has('vesper'), true);
  assert.equal(api.keepsakes.count(), 8);
  assert.equal(skiff.gold, true, 'Skiff on Vesper shelf upgrades to Golden Skiff live');

  run.dispose();
  assert.equal(scene.getObjectByName('Keepsake_vesper'), undefined, 'Vesper tape disposed cleanly');
});
