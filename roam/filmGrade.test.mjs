import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCKS,
  ASPECTS,
  FOCAL_STOPS,
  focalToFov,
  computeCrop,
  buildLut,
  gradePixels,
  stampLayout
} from './filmGrade.js';

test('STOCKS, ASPECTS, and FOCAL_STOPS expose expected presets with clean Keith-voice labels', () => {
  assert.deepEqual(STOCKS.map(s => s.id), ['natural', 'portra', 'gold', 'silver', 'tungsten']);
  assert.deepEqual(ASPECTS.map(a => a.id), ['3:2', '16:9', '4:5', 'full']);
  assert.deepEqual([...FOCAL_STOPS], [24, 35, 50, 85]);
  for (const s of STOCKS) {
    assert.doesNotMatch(s.label, /[\u2012\u2013\u2014\u2015\u00b7]/);
  }
});

test('computeCrop returns exact bounded even-dimension crops across aspect ratios and viewports', () => {
  const buffers = [
    [390, 844],
    [844, 390],
    [800, 800],
    [2560, 1080],
    [391, 845]
  ];
  for (const [w, h] of buffers) {
    for (const spec of ASPECTS) {
      const c = computeCrop(w, h, spec.id);
      assert.ok(Number.isInteger(c.sx) && c.sx >= 0, `${w}x${h} ${spec.id} sx`);
      assert.ok(Number.isInteger(c.sy) && c.sy >= 0, `${w}x${h} ${spec.id} sy`);
      assert.ok(Number.isInteger(c.sw) && c.sw >= 2 && c.sw % 2 === 0, `${w}x${h} ${spec.id} sw even`);
      assert.ok(Number.isInteger(c.sh) && c.sh >= 2 && c.sh % 2 === 0, `${w}x${h} ${spec.id} sh even`);
      assert.ok(c.sx + c.sw <= w, `${w}x${h} ${spec.id} right bound`);
      assert.ok(c.sy + c.sh <= h, `${w}x${h} ${spec.id} bottom bound`);
      if (spec.ratio > 0) {
        assert.ok(Math.abs(c.sw / c.sh - spec.ratio) < 0.015, `${w}x${h} ${spec.id} ratio ${c.sw / c.sh}`);
      } else {
        assert.equal(c.sw, w & ~1);
        assert.equal(c.sh, h & ~1);
      }
    }
  }
});

test('focalToFov decreases monotonically across prime stops and stays within [18, 86] deg', () => {
  const aspects = [390 / 844, 0.75, 1, 4 / 3, 16 / 9, 2560 / 1080];
  for (const ar of aspects) {
    const fovs = FOCAL_STOPS.map(mm => focalToFov(mm, ar));
    for (let i = 0; i < fovs.length; i++) {
      assert.ok(fovs[i] >= 18 && fovs[i] <= 86, `fov ${fovs[i]} out of bounds at ar=${ar}`);
      if (i > 0) assert.ok(fovs[i] < fovs[i - 1], `non-monotonic at ar=${ar}: ${fovs}`);
    }
  }
  assert.ok(focalToFov(16, 0.35) <= 86);
  assert.ok(focalToFov(135, 2.5) >= 18);
});

test('buildLut returns cached 256-entry typed curves for every stock', () => {
  for (const s of STOCKS) {
    const lut = buildLut(s.id);
    assert.equal(lut, buildLut(s.id));
    assert.equal(lut.r.length, 256);
    assert.equal(lut.g.length, 256);
    assert.equal(lut.b.length, 256);
    assert.equal(lut.luma.length, 256);
  }
  assert.equal(buildLut('unknown-stock').id, 'natural');
});

test('gradePixels preserves natural pixels byte-for-byte', () => {
  const src = new Uint8ClampedArray([
    0, 0, 0, 255,
    128, 128, 128, 255,
    255, 255, 255, 255,
    200, 60, 30, 180
  ]);
  const copy = new Uint8ClampedArray(src);
  gradePixels(copy, 2, 2, 'natural', 42);
  assert.deepEqual(copy, src);
});

test('gradePixels monochrome silver keeps selenium delta <= 5 and darkens blue sky vs red', () => {
  // 2x1 pixels: pure-ish red vs pure-ish blue with equal channel energy.
  const px = new Uint8ClampedArray([
    210, 40, 20, 255,
    20, 40, 210, 255
  ]);
  gradePixels(px, 2, 1, 'silver', 99);
  const redAvg = (px[0] + px[1] + px[2]) / 3;
  const blueAvg = (px[4] + px[5] + px[6]) / 3;
  assert.ok(redAvg > blueAvg + 25, `expected red (${redAvg}) brighter than blue (${blueAvg})`);
  for (let i = 0; i < 2; i++) {
    const p = i * 4;
    const spread = Math.max(px[p], px[p + 1], px[p + 2]) - Math.min(px[p], px[p + 1], px[p + 2]);
    assert.ok(spread <= 5, `selenium spread ${spread} exceeded 5`);
    assert.equal(px[p + 3], 255);
  }
});

test('gradePixels portra lifts shadows above 0 and rolls highlights <= 248', () => {
  const px = new Uint8ClampedArray([
    0, 0, 0, 255,
    255, 255, 255, 255,
    128, 128, 128, 255,
    16, 16, 16, 200
  ]);
  gradePixels(px, 2, 2, 'portra', 7);
  // Black pixel lifted strictly above 0.
  assert.ok(px[0] > 0 && px[1] > 0 && px[2] > 0, `expected lifted black, got ${px.slice(0, 3)}`);
  // White pixel gently rolled off <= 248.
  assert.ok(px[4] <= 248 && px[5] <= 248 && px[6] <= 248, `expected rolled white, got ${px.slice(4, 7)}`);
  // Midtone warm bias.
  assert.ok(px[8] > px[10], `expected warm midtone R>B, got ${px.slice(8, 11)}`);
  // Alpha untouched.
  assert.equal(px[15], 200);
});

test('gradePixels gold warms midtones and tungsten splits cool shadows vs warm highlights with halation', () => {
  const goldPx = new Uint8ClampedArray([128, 128, 128, 255]);
  gradePixels(goldPx, 1, 1, 'gold', 13);
  assert.ok(goldPx[0] > goldPx[2], `expected gold midtone R>B, got ${goldPx}`);

  // 4x1 row: shadow, bright highlight, dark pixel beside bright, dark pixel far from bright.
  const tungPx = new Uint8ClampedArray([
    45, 45, 45, 255,
    215, 215, 215, 255,
    250, 250, 250, 255,
    45, 45, 45, 255
  ]);
  gradePixels(tungPx, 4, 1, 'tungsten', 17);
  // Isolated dark pixel on the left is cool (B > R).
  assert.ok(tungPx[2] > tungPx[0], `expected cool tungsten shadow B>R, got ${tungPx.slice(0, 3)}`);
  // Bright highlight pixel is warm (R > B).
  assert.ok(tungPx[4] > tungPx[6], `expected warm tungsten highlight R>B, got ${tungPx.slice(4, 7)}`);
  // Dark pixel directly adjacent to 250 specular receives warm red halation vs isolated shadow.
  assert.ok(tungPx[12] > tungPx[0], `expected warm halation bleed onto neighbor (${tungPx[12]} > ${tungPx[0]})`);
});

test('gradePixels grain is deterministic for identical seeds and varies across seeds', () => {
  const makePatch = () => {
    const arr = new Uint8ClampedArray(64 * 4);
    for (let i = 0; i < arr.length; i += 4) {
      arr[i] = 120; arr[i + 1] = 120; arr[i + 2] = 120; arr[i + 3] = 255;
    }
    return arr;
  };
  const a = gradePixels(makePatch(), 8, 8, 'gold', 12345);
  const b = gradePixels(makePatch(), 8, 8, 'gold', 12345);
  const c = gradePixels(makePatch(), 8, 8, 'gold', 54321);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('stampLayout formats uppercase Keith-voice quartz data-back text inside print bounds', () => {
  const s1 = stampLayout(1500, 1000, 'Arrakis', 'Portra Warm');
  assert.equal(s1.text, 'ARRAKIS / PORTRA WARM');
  assert.ok(s1.x > 0 && s1.x < 1500);
  assert.ok(s1.y > s1.fontSize && s1.y < 1000);
  assert.equal(s1.fontSize, 22);

  const s2 = stampLayout(1280, 720, "Keith's House", 'Natural');
  assert.equal(s2.text, "KEITH'S HOUSE");

  const s3 = stampLayout(600, 400, 'Port Nami — Pier · 1', 'Night Tungsten');
  assert.doesNotMatch(s3.text, /[\u2012\u2013\u2014\u2015\u00b7]/);
  assert.equal(s3.text, 'PORT NAMI PIER 1 / NIGHT TUNGSTEN');
});
