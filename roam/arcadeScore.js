// Pure, DOM-free scoring, streak, combo, escalation, and persistence engine
// for Elsewhere's three playable arcades: Sunjack, Low Orbit, and Last Saucer.

export const SUNJACK_KEY = 'km.arcade.sunjack.v1';
export const ORBIT_KEY = 'km.arcade.orbit.v1';
export const SAUCERS_KEY = 'km.arcade.saucers.streak.v1';

export const ARCADE_MEDALS = {
  sunjack: [1200, 3500, 7500],
  orbit: [1000, 2800, 5500],
  saucers: [1, 3, 5]
};

export const SUNJACK_BASE = 400;
export const SUNJACK_EXACT_11 = 500;
export const SUNJACK_CLEAN = 250;
export const SUNJACK_MAX_MULT = 3;

export const ORBIT_START_CLOCK = 35;
export const ORBIT_STANDARD_POINTS = 150;
export const ORBIT_BULLSEYE_POINTS = 300;
export const ORBIT_BULLSEYE_TOLERANCE = 0.028;
export const ORBIT_RING_RADIUS = 0.092;
export const ORBIT_MAX_COMBO = 8;
export const ORBIT_TOKEN_RING = 5;

const TIER_NAMES = ['', 'Bronze', 'Silver', 'Gold'];

export function readBest(storage, key) {
  if (!storage || typeof storage.getItem !== 'function') return 0;
  try {
    const raw = storage.getItem(key);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function writeBest(storage, key, score) {
  const prev = readBest(storage, key);
  const value = Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
  if (value <= prev) return { best: prev, improved: false };
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(key, String(value));
    } catch {
      // Keep running even when browser storage is full or restricted.
    }
  }
  return { best: value, improved: true };
}

export function medalTier(game, score) {
  const marks = ARCADE_MEDALS[game];
  if (!marks) return { tier: 0, name: '', nextName: '', nextTarget: null };
  const v = Number.isFinite(score) ? score : 0;
  let tier = 0;
  for (let i = 0; i < marks.length; i++) {
    if (v >= marks[i]) tier = i + 1;
  }
  const nextIdx = tier < marks.length ? tier : -1;
  return {
    tier,
    name: TIER_NAMES[tier],
    nextName: nextIdx >= 0 ? TIER_NAMES[nextIdx + 1] : '',
    nextTarget: nextIdx >= 0 ? marks[nextIdx] : null
  };
}

export function formatScore(n) {
  const value = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// --- Sunjack ---

export function sunjackMultiplier(streakCount) {
  const hands = Math.max(1, Math.floor(streakCount || 1));
  return Math.min(SUNJACK_MAX_MULT, 1 + (hands - 1) * 0.5);
}

export function scoreSunjackHand({ total, swapped = false, streak = 1 }) {
  const exact = total === 11;
  const clean = !swapped;
  const base = SUNJACK_BASE;
  const exactBonus = exact ? SUNJACK_EXACT_11 : 0;
  const cleanBonus = clean ? SUNJACK_CLEAN : 0;
  const raw = base + exactBonus + cleanBonus;
  const multiplier = sunjackMultiplier(streak);
  const points = Math.round(raw * multiplier);
  return { base, exactBonus, cleanBonus, raw, multiplier, points, exact, clean };
}

export function createSunjackSession(storage = null) {
  let pot = 0;
  let streak = 0;
  let exact11Count = 0;
  let best = readBest(storage, SUNJACK_KEY);

  function winHand({ total, swapped = false }) {
    streak += 1;
    const hand = scoreSunjackHand({ total, swapped, streak });
    if (hand.exact) exact11Count += 1;
    pot += hand.points;
    const nextMultiplier = sunjackMultiplier(streak + 1);
    return {
      ...hand,
      pot,
      streak,
      exact11Count,
      nextMultiplier,
      best,
      medal: medalTier('sunjack', Math.max(best, pot))
    };
  }

  function bank() {
    const total = pot;
    const handsWon = streak;
    const exacts = exact11Count;
    const saved = writeBest(storage, SUNJACK_KEY, total);
    best = Math.max(best, saved.best);
    pot = 0;
    streak = 0;
    exact11Count = 0;
    return {
      total,
      handsWon,
      exact11Count: exacts,
      best,
      improved: saved.improved,
      medal: medalTier('sunjack', best)
    };
  }

  function loseHand() {
    const previousPot = pot;
    const handsWon = streak;
    const exacts = exact11Count;
    pot = 0;
    streak = 0;
    exact11Count = 0;
    if (previousPot <= 0) {
      return {
        hadPot: false,
        salvaged: 0,
        lostPot: 0,
        handsWon,
        exact11Count: exacts,
        best,
        improved: false,
        medal: medalTier('sunjack', best)
      };
    }
    const salvaged = Math.floor(previousPot * 0.5);
    const saved = writeBest(storage, SUNJACK_KEY, salvaged);
    best = Math.max(best, saved.best);
    return {
      hadPot: true,
      salvaged,
      lostPot: previousPot - salvaged,
      handsWon,
      exact11Count: exacts,
      best,
      improved: saved.improved,
      medal: medalTier('sunjack', best)
    };
  }

  function getState() {
    return {
      pot,
      streak,
      exact11Count,
      best,
      nextMultiplier: sunjackMultiplier(streak + 1),
      medal: medalTier('sunjack', Math.max(best, pot))
    };
  }

  return { winHand, bank, loseHand, getState };
}

// --- Low Orbit ---

export function orbitTimeExtension(ringsCleared) {
  const n = Math.max(1, Math.floor(ringsCleared || 1));
  if (n <= 10) return 2.5;
  if (n <= 18) return 1.8;
  return 1.0;
}

export function orbitDifficulty(ringsCleared) {
  const n = Math.max(0, Math.floor(ringsCleared || 0));
  if (n < 6) {
    return {
      overdrive: n >= ORBIT_TOKEN_RING,
      speed: 0.28 + n * 0.018,
      bobAmp: 0,
      slalomChance: 0,
      thermalLift: 0,
      speedLines: false
    };
  }
  if (n <= 10) {
    const p = (n - 6) / 4;
    return {
      overdrive: true,
      speed: 0.40 + p * 0.14,
      bobAmp: 0.034 + p * 0.021,
      slalomChance: 0,
      thermalLift: 0,
      speedLines: n > 8
    };
  }
  return {
    overdrive: true,
    speed: Math.min(0.66, 0.54 + (n - 10) * 0.012),
    bobAmp: 0.055,
    slalomChance: Math.min(0.45, 0.26 + (n - 11) * 0.024),
    thermalLift: 0.08,
    speedLines: true
  };
}

export function createOrbitSession(storage = null) {
  let score = 0;
  let rings = 0;
  let combo = 1;
  let maxCombo = 1;
  let bullseyes = 0;
  let seconds = ORBIT_START_CLOCK;
  let tokenAwarded = false;
  let finished = false;
  let best = readBest(storage, ORBIT_KEY);

  function reset() {
    score = 0;
    rings = 0;
    combo = 1;
    maxCombo = 1;
    bullseyes = 0;
    seconds = ORBIT_START_CLOCK;
    tokenAwarded = false;
    finished = false;
  }

  function passRing(offsetY) {
    const bullseye = Math.abs(offsetY) < ORBIT_BULLSEYE_TOLERANCE;
    const appliedCombo = combo;
    const points = (bullseye ? ORBIT_BULLSEYE_POINTS : ORBIT_STANDARD_POINTS) * appliedCombo;
    rings += 1;
    score += points;
    if (bullseye) bullseyes += 1;
    if (appliedCombo > maxCombo) maxCombo = appliedCombo;
    combo = Math.min(ORBIT_MAX_COMBO, combo + 1);
    const timeAdded = orbitTimeExtension(rings);
    seconds += timeAdded;
    const justUnlockedToken = !tokenAwarded && rings >= ORBIT_TOKEN_RING;
    if (justUnlockedToken) tokenAwarded = true;
    return {
      bullseye,
      points,
      combo: appliedCombo,
      nextCombo: combo,
      rings,
      score,
      timeAdded,
      seconds,
      justUnlockedToken,
      difficulty: orbitDifficulty(rings),
      best: Math.max(best, score)
    };
  }

  function missRing() {
    const hadStreak = combo > 1;
    combo = 1;
    return { combo, reset: hadStreak };
  }

  function tick(dt) {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    seconds = Math.max(0, seconds - step);
    return { seconds, expired: seconds <= 0 };
  }

  function finish() {
    if (finished) {
      return {
        score,
        rings,
        maxCombo,
        bullseyes,
        wonToken: tokenAwarded,
        best,
        improved: false,
        medal: medalTier('orbit', best)
      };
    }
    finished = true;
    const saved = score > 0 ? writeBest(storage, ORBIT_KEY, score) : { best, improved: false };
    best = Math.max(best, saved.best);
    return {
      score,
      rings,
      maxCombo,
      bullseyes,
      wonToken: tokenAwarded,
      best,
      improved: saved.improved,
      medal: medalTier('orbit', best)
    };
  }

  function getState() {
    return {
      score,
      rings,
      combo,
      maxCombo,
      bullseyes,
      seconds,
      tokenAwarded,
      best,
      difficulty: orbitDifficulty(rings),
      medal: medalTier('orbit', Math.max(best, score))
    };
  }

  return { reset, passRing, missRing, tick, finish, getState };
}

// --- Last Saucer ---

export function saucerRoundConfig(round) {
  const n = Math.max(1, Math.floor(round || 1));
  if (n === 1) {
    return { round: 1, stackSize: 8, shotClock: 0, timed: false, paxOpens: false };
  }
  const stackSize = Math.min(15, 7 + n);
  const shotClock = n === 2 ? 10 : n === 3 ? 7 : 5;
  return {
    round: n,
    stackSize,
    shotClock,
    timed: true,
    // Misere Nim (take 1 or 2, loser takes last): stacks with n % 3 === 1
    // (10, 13) are unwinnable for the first mover against optimal play, so
    // Pax opens those rounds to deal a sharp, winnable tactical puzzle.
    paxOpens: stackSize % 3 === 1
  };
}

export function createSaucerSession(storage = null) {
  let round = 1;
  let streak = 0;
  let bestStreak = readBest(storage, SAUCERS_KEY);

  function currentRound() {
    return saucerRoundConfig(round);
  }

  function nextRound() {
    return saucerRoundConfig(round + 1);
  }

  function recordWin() {
    streak += 1;
    const saved = writeBest(storage, SAUCERS_KEY, streak);
    bestStreak = Math.max(bestStreak, saved.best);
    const completedRound = round;
    round += 1;
    return {
      streak,
      bestStreak,
      improved: saved.improved,
      completedRound,
      next: saucerRoundConfig(round),
      medal: medalTier('saucers', bestStreak)
    };
  }

  function recordLoss() {
    const lostStreak = streak;
    streak = 0;
    round = 1;
    return {
      lostStreak,
      streak: 0,
      bestStreak,
      next: saucerRoundConfig(1),
      medal: medalTier('saucers', bestStreak)
    };
  }

  function resetSitting() {
    streak = 0;
    round = 1;
    return saucerRoundConfig(1);
  }

  function getState() {
    return {
      round,
      streak,
      bestStreak,
      config: saucerRoundConfig(round),
      medal: medalTier('saucers', bestStreak)
    };
  }

  return { currentRound, nextRound, recordWin, recordLoss, resetSitting, getState };
}
