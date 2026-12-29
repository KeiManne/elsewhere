// Pure 35mm lens math, aspect cropping, zero-VRAM film stock LUT grading,
// and quartz data-back stamp layout. Zero DOM or WebGL dependencies.

export const STOCKS = Object.freeze([
  Object.freeze({
    id: 'natural',
    label: 'Natural',
    filter: 'none',
    veil: '',
    grain: 0
  }),
  Object.freeze({
    id: 'portra',
    label: 'Portra Warm',
    filter: 'contrast(0.96) saturate(0.92) sepia(0.14) brightness(1.03)',
    veil: 'radial-gradient(ellipse at center, transparent 52%, rgba(255, 226, 188, 0.14) 100%)',
    grain: 5
  }),
  Object.freeze({
    id: 'gold',
    label: 'Kodak Gold',
    filter: 'contrast(1.08) saturate(1.16) sepia(0.18) hue-rotate(-6deg)',
    veil: 'linear-gradient(180deg, rgba(255, 204, 126, 0.06), rgba(32, 76, 88, 0.05))',
    grain: 7
  }),
  Object.freeze({
    id: 'silver',
    label: 'Monochrome Silver',
    filter: 'grayscale(1) contrast(1.18) brightness(0.98)',
    veil: 'radial-gradient(ellipse at center, transparent 56%, rgba(16, 12, 10, 0.18) 100%)',
    grain: 9
  }),
  Object.freeze({
    id: 'tungsten',
    label: 'Night Tungsten',
    filter: 'contrast(1.10) saturate(1.06) hue-rotate(-11deg) brightness(0.97)',
    veil: 'radial-gradient(ellipse at center, rgba(255, 196, 128, 0.04) 0%, rgba(22, 68, 94, 0.18) 100%)',
    grain: 8
  })
]);

export const ASPECTS = Object.freeze([
  Object.freeze({ id: '3:2', label: '3:2', ratio: 3 / 2 }),
  Object.freeze({ id: '16:9', label: '16:9', ratio: 16 / 9 }),
  Object.freeze({ id: '4:5', label: '4:5', ratio: 4 / 5 }),
  Object.freeze({ id: 'full', label: 'Full', ratio: 0 })
]);

export const FOCAL_STOPS = Object.freeze([24, 35, 50, 85]);

const STOCK_MAP = new Map(STOCKS.map(s => [s.id, s]));
const ASPECT_MAP = new Map(ASPECTS.map(a => [a.id, a]));
const LUT_CACHE = new Map();

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampByte = v => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));

function nearestEven(val, max) {
  const cap = Math.max(2, Math.floor(max) & ~1);
  return clamp(Math.round(val / 2) * 2, 2, cap);
}

// Map 35mm prime focal length (mm) to vertical field of view in degrees.
// Portrait viewports scale smoothly via Math.min(aspect, 1) so horizontal
// framing stays balanced while 24/35/50/85mm remain strictly monotonic in [18, 86].
export function focalToFov(mm, aspect = 16 / 9) {
  const focal = clamp(Number(mm) || 35, 16, 135);
  const ar = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
  const scale = 0.48 + 0.52 * Math.min(1, Math.max(0.35, ar));
  const deg = (2 * Math.atan(13.6 / (focal * scale)) * 180) / Math.PI;
  return clamp(deg, 18, 86);
}

// Compute a centred, even-dimensioned crop rectangle strictly inside [0..srcW, 0..srcH].
export function computeCrop(srcW, srcH, aspectId = '3:2') {
  const w = Math.max(2, Math.floor(Number(srcW) || 2));
  const h = Math.max(2, Math.floor(Number(srcH) || 2));
  const spec = ASPECT_MAP.get(aspectId);
  if (!spec || !(spec.ratio > 0)) {
    const sw = Math.max(2, w & ~1);
    const sh = Math.max(2, h & ~1);
    return {
      sx: Math.floor((w - sw) / 2),
      sy: Math.floor((h - sh) / 2),
      sw,
      sh,
      ratio: sw / sh
    };
  }
  const target = spec.ratio;
  let sw, sh;
  if (w / h > target) {
    sh = Math.max(2, h & ~1);
    sw = nearestEven(sh * target, w);
  } else {
    sw = Math.max(2, w & ~1);
    sh = nearestEven(sw / target, h);
  }
  const sx = Math.floor((w - sw) / 2);
  const sy = Math.floor((h - sh) / 2);
  return { sx, sy, sw, sh, ratio: sw / sh };
}

// Precompute 256-entry R/G/B/luma curves for a stock and cache them.
export function buildLut(stockId = 'natural') {
  const id = STOCK_MAP.has(stockId) ? stockId : 'natural';
  const cached = LUT_CACHE.get(id);
  if (cached) return cached;

  const r = new Uint8Array(256);
  const g = new Uint8Array(256);
  const b = new Uint8Array(256);
  const luma = new Uint8Array(256);

  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    if (id === 'natural') {
      r[i] = g[i] = b[i] = luma[i] = i;
    } else if (id === 'portra') {
      const mid = Math.sin(Math.PI * t);
      const liftR = t + 0.035 * mid;
      const liftG = t + 0.02 * mid;
      const liftB = t - 0.015 * mid;
      r[i] = clampByte(10 + liftR * 236);
      g[i] = clampByte(7 + liftG * 237);
      b[i] = clampByte(4 + liftB * 234);
      luma[i] = clampByte(7 + liftG * 237);
    } else if (id === 'gold') {
      const sc = t + 0.06 * Math.sin(Math.PI * 2 * (t - 0.5));
      const mid = Math.sin(Math.PI * t);
      const shd = (1 - t) * (1 - t) * t * 4;
      r[i] = clampByte(sc * 255 + 12 * mid);
      g[i] = clampByte(sc * 255 + 5 * mid + 3 * shd);
      b[i] = clampByte(sc * 255 - 8 * mid + 7 * shd);
      luma[i] = clampByte(sc * 255);
    } else if (id === 'silver') {
      const sc = t + 0.095 * Math.sin(Math.PI * 2 * (t - 0.5));
      const base = clampByte(sc * 255);
      const mid = Math.sin(Math.PI * t);
      luma[i] = base;
      r[i] = clampByte(base + 3 * mid);
      g[i] = clampByte(base + 1 * mid);
      b[i] = clampByte(base - 2 * mid);
    } else if (id === 'tungsten') {
      const sc = t + 0.045 * Math.sin(Math.PI * 2 * (t - 0.5));
      const sh = Math.max(0, 1 - i / 110);
      const hi = Math.max(0, (i - 150) / 105);
      r[i] = clampByte(sc * 255 - 10 * sh + 14 * hi);
      g[i] = clampByte(sc * 255 + 4 * sh + 4 * hi);
      b[i] = clampByte(sc * 255 + 16 * sh - 10 * hi);
      luma[i] = clampByte(sc * 255);
    }
  }

  const lut = Object.freeze({ id, r, g, b, luma });
  LUT_CACHE.set(id, lut);
  return lut;
}

// Fast deterministic PRNG (xorshift32) for repeatable film grain.
function makeGrain(seed) {
  let s = (Number(seed) >>> 0) || 0x9e3779b9;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

// Apply stock LUT, colour balance, film grain, and optional highlight halation in-place.
export function gradePixels(rgba, width, height, stockId = 'natural', seed = 1) {
  if (!rgba || !width || !height) return rgba;
  const id = STOCK_MAP.has(stockId) ? stockId : 'natural';
  if (id === 'natural') return rgba;

  const lut = buildLut(id);
  const stock = STOCK_MAP.get(id);
  const grainAmp = stock.grain;
  const nextRand = makeGrain(seed);
  const total = Math.min(width * height, Math.floor(rgba.length / 4));

  // Pre-pass for Night Tungsten: gentle 1-pass warm halation around bright pixels (luma > 220).
  // Uses zero extra heap buffers by running symmetric horizontal glow sweeps per row.
  if (id === 'tungsten' && width > 1) {
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let glow = 0;
      for (let x = 0; x < width; x++) {
        const p = (row + x) * 4;
        if (p + 2 >= rgba.length) break;
        const lum = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
        const excess = lum > 220 ? (lum - 220) / 35 : 0;
        if (glow > 0.01) {
          rgba[p] = clampByte(rgba[p] + glow * 22);
          rgba[p + 1] = clampByte(rgba[p + 1] + glow * 8);
          rgba[p + 2] = clampByte(rgba[p + 2] + glow * 2);
        }
        glow = Math.max(excess, glow * 0.62);
      }
      glow = 0;
      for (let x = width - 1; x >= 0; x--) {
        const p = (row + x) * 4;
        if (p + 2 >= rgba.length) continue;
        const lum = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
        const excess = lum > 220 ? (lum - 220) / 35 : 0;
        if (glow > 0.01) {
          rgba[p] = clampByte(rgba[p] + glow * 22);
          rgba[p + 1] = clampByte(rgba[p + 1] + glow * 8);
          rgba[p + 2] = clampByte(rgba[p + 2] + glow * 2);
        }
        glow = Math.max(excess, glow * 0.62);
      }
    }
  }

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    let r = rgba[p];
    let g = rgba[p + 1];
    let b = rgba[p + 2];

    if (id === 'silver') {
      // Red-biased panchromatic mix darkens blue skies cleanly.
      const pan = 0.34 * r + 0.54 * g + 0.12 * b;
      const env = 0.32 + 0.68 * Math.sin(Math.PI * (pan / 255));
      const idx = clampByte(pan + nextRand() * grainAmp * env);
      rgba[p] = lut.r[idx];
      rgba[p + 1] = lut.g[idx];
      rgba[p + 2] = lut.b[idx];
      continue;
    }

    if (id === 'portra') {
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 0.9;
      r = clampByte(y + (r - y) * sat);
      g = clampByte(y + (g - y) * sat);
      b = clampByte(y + (b - y) * sat);
    } else if (id === 'gold') {
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 1.12;
      r = clampByte(y + (r - y) * sat);
      g = clampByte(y + (g - y) * sat);
      b = clampByte(y + (b - y) * sat);
    }

    let outR = lut.r[r];
    let outG = lut.g[g];
    let outB = lut.b[b];

    if (grainAmp > 0) {
      const lum = (outR + outG + outB) / 765;
      // Taper grain near deep black and highlights so toe lift and highlight roll-off stay clean.
      const env = 0.28 + 0.72 * Math.sin(Math.PI * clamp(lum, 0, 1));
      const n = nextRand() * grainAmp * env;
      outR = clampByte(outR + n);
      outG = clampByte(outG + n);
      outB = clampByte(outB + n);
      if (id === 'portra') {
        if (outR > 248) outR = 248;
        if (outG > 246) outG = 246;
        if (outB > 242) outB = 242;
      }
    }

    rgba[p] = outR;
    rgba[p + 1] = outG;
    rgba[p + 2] = outB;
  }

  return rgba;
}

// Compute quartz data-back stamp text and typography metrics for a print.
export function stampLayout(width, height, placeName = 'Elsewhere', stockLabel = '') {
  const w = Math.max(2, Math.round(Number(width) || 2));
  const h = Math.max(2, Math.round(Number(height) || 2));
  const shortEdge = Math.min(w, h);
  const fontSize = Math.max(11, Math.round(shortEdge * 0.022));
  const marginX = Math.max(14, Math.round(shortEdge * 0.036));
  const marginY = Math.max(14, Math.round(shortEdge * 0.034));

  const clean = s =>
    String(s || '')
      .replace(/[\u2012\u2013\u2014\u2015\u00b7]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

  const place = clean(placeName) || 'ELSEWHERE';
  const stock = clean(stockLabel);
  const text = stock && stock !== 'NATURAL' ? place + ' / ' + stock : place;

  return {
    text,
    fontSize,
    marginX,
    marginY,
    x: Math.max(marginX, w - marginX),
    y: Math.max(fontSize + 4, h - marginY),
    color: '#ffaa4c',
    shadowColor: 'rgba(18, 10, 6, 0.78)',
    shadowBlur: Math.max(2, Math.round(fontSize * 0.22)),
    shadowOffsetY: Math.max(1, Math.round(fontSize * 0.07)),
    font: '600 ' + fontSize + 'px "Courier New", Courier, monospace'
  };
}
