import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SUNJACK_KEY,
  ORBIT_KEY,
  SAUCERS_KEY,
  ARCADE_MEDALS,
  ORBIT_START_CLOCK,
  ORBIT_BULLSEYE_TOLERANCE,
  ORBIT_MAX_COMBO,
  sunjackMultiplier,
  scoreSunjackHand,
  createSunjackSession,
  orbitTimeExtension,
  orbitDifficulty,
  createOrbitSession,
  saucerRoundConfig,
  createSaucerSession,
  medalTier,
  formatScore
} from './arcadeScore.js';

function mockStorage(seed = {}) {
  const map = new Map(Object.entries(seed).map(([k, v]) => [k, String(v)]));
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    dump() { return Object.fromEntries(map); }
  };
}

test('Sunjack hand scoring combines base, exact-11, clean no-swap, and 1.0x..3.0x streak multiplier', () => {
  assert.equal(sunjackMultiplier(1), 1.0);
  assert.equal(sunjackMultiplier(2), 1.5);
  assert.equal(sunjackMultiplier(3), 2.0);
  assert.equal(sunjackMultiplier(4), 2.5);
  assert.equal(sunjackMultiplier(5), 3.0);
  assert.equal(sunjackMultiplier(9), 3.0);

  // Hand 1 standard win with swap: 400 * 1.0 = 400
  const h1 = scoreSunjackHand({ total: 10, swapped: true, streak: 1 });
  assert.equal(h1.points, 400);
  assert.equal(h1.exact, false);
  assert.equal(h1.clean, false);

  // Hand 1 exact 11, clean (no swap): (400 + 500 + 250) * 1.0 = 1150
  const h1Exact = scoreSunjackHand({ total: 11, swapped: false, streak: 1 });
  assert.equal(h1Exact.points, 1150);
  assert.equal(h1Exact.exactBonus, 500);
  assert.equal(h1Exact.cleanBonus, 250);

  // Hand 2 clean non-11: (400 + 250) * 1.5 = 975
  const h2 = scoreSunjackHand({ total: 9, swapped: false, streak: 2 });
  assert.equal(h2.points, 975);
  assert.equal(h2.multiplier, 1.5);

  // Hand 5+ exact 11, clean: (400 + 500 + 250) * 3.0 = 3450
  const h5 = scoreSunjackHand({ total: 11, swapped: false, streak: 5 });
  assert.equal(h5.points, 3450);
  assert.equal(h5.multiplier, 3.0);
});

test('Sunjack session banks 100% on bank() and keeps 50% of unbanked pot on mid-streak bust', () => {
  const storage = mockStorage();
  const s = createSunjackSession(storage);

  // Win hand 1 (exact 11, clean): pot = 1150
  const r1 = s.winHand({ total: 11, swapped: false });
  assert.equal(r1.pot, 1150);
  assert.equal(r1.streak, 1);
  assert.equal(r1.nextMultiplier, 1.5);
  // Not banked yet until player banks or busts
  assert.equal(storage.getItem(SUNJACK_KEY), null);

  // Press streak -> win hand 2 (total 10, swapped): +400 * 1.5 = +600 -> pot = 1750
  const r2 = s.winHand({ total: 10, swapped: true });
  assert.equal(r2.points, 600);
  assert.equal(r2.pot, 1750);
  assert.equal(r2.streak, 2);
  assert.equal(r2.nextMultiplier, 2.0);

  // Bust on hand 3 -> keeps 50% of unbanked pot (875) and persists it
  const bust = s.loseHand();
  assert.equal(bust.hadPot, true);
  assert.equal(bust.salvaged, 875);
  assert.equal(bust.lostPot, 875);
  assert.equal(bust.best, 875);
  assert.equal(bust.improved, true);
  assert.equal(storage.getItem(SUNJACK_KEY), '875');
  assert.equal(s.getState().pot, 0);
  assert.equal(s.getState().streak, 0);

  // Hand 1 loss with empty pot does not overwrite best
  const coldLoss = s.loseHand();
  assert.equal(coldLoss.hadPot, false);
  assert.equal(coldLoss.salvaged, 0);
  assert.equal(coldLoss.best, 875);
  assert.equal(storage.getItem(SUNJACK_KEY), '875');

  // New sitting: win 2 clean hands and bank 100%
  s.winHand({ total: 11, swapped: false }); // 1150
  s.winHand({ total: 11, swapped: false }); // +1725 = 2875
  const banked = s.bank();
  assert.equal(banked.total, 2875);
  assert.equal(banked.handsWon, 2);
  assert.equal(banked.exact11Count, 2);
  assert.equal(banked.best, 2875);
  assert.equal(banked.improved, true);
  assert.equal(storage.getItem(SUNJACK_KEY), '2875');

  // Lower bank later never regresses stored best
  s.winHand({ total: 9, swapped: true }); // 400
  const smaller = s.bank();
  assert.equal(smaller.total, 400);
  assert.equal(smaller.best, 2875);
  assert.equal(smaller.improved, false);
  assert.equal(storage.getItem(SUNJACK_KEY), '2875');
});

test('Low Orbit scores standard vs bullseye, caps combo at x8, resets on miss, and tapers time extensions', () => {
  assert.equal(orbitTimeExtension(1), 2.5);
  assert.equal(orbitTimeExtension(10), 2.5);
  assert.equal(orbitTimeExtension(11), 1.8);
  assert.equal(orbitTimeExtension(18), 1.8);
  assert.equal(orbitTimeExtension(19), 1.0);
  assert.equal(orbitTimeExtension(30), 1.0);

  const storage = mockStorage();
  const orbit = createOrbitSession(storage);
  assert.equal(orbit.getState().seconds, ORBIT_START_CLOCK);

  // Ring 1: standard (+150 * 1), combo advances to 2, clock +2.5s
  const p1 = orbit.passRing(0.05);
  assert.equal(p1.bullseye, false);
  assert.equal(p1.points, 150);
  assert.equal(p1.combo, 1);
  assert.equal(p1.nextCombo, 2);
  assert.equal(p1.timeAdded, 2.5);
  assert.equal(p1.seconds, 37.5);
  assert.equal(p1.justUnlockedToken, false);

  // Ring 2: bullseye (abs < 0.028) -> +300 * 2 = 600
  const p2 = orbit.passRing(ORBIT_BULLSEYE_TOLERANCE - 0.002);
  assert.equal(p2.bullseye, true);
  assert.equal(p2.points, 600);
  assert.equal(p2.combo, 2);
  assert.equal(p2.nextCombo, 3);

  // Exact boundary 0.028 is NOT bullseye (strictly < 0.028)
  const p3 = orbit.passRing(ORBIT_BULLSEYE_TOLERANCE);
  assert.equal(p3.bullseye, false);
  assert.equal(p3.points, 450);

  // Ring 4 + Ring 5 unlocks Orbit token in-flight without stopping the session
  const p4 = orbit.passRing(0.04);
  assert.equal(p4.justUnlockedToken, false);
  const p5 = orbit.passRing(0.01);
  assert.equal(p5.justUnlockedToken, true);
  assert.equal(p5.bullseye, true);
  assert.equal(p5.points, 1500);

  // Continue straight into Overdrive past combo x8 cap
  let last;
  for (let i = 6; i <= 11; i++) {
    last = orbit.passRing(0.05);
  }
  assert.equal(last.rings, 11);
  assert.equal(last.combo, ORBIT_MAX_COMBO);
  assert.equal(last.nextCombo, ORBIT_MAX_COMBO);
  assert.equal(last.timeAdded, 1.8);
  assert.equal(last.justUnlockedToken, false);

  // Miss resets combo back to 1
  const missed = orbit.missRing();
  assert.equal(missed.combo, 1);
  assert.equal(missed.reset, true);
  const afterMiss = orbit.passRing(0.01);
  assert.equal(afterMiss.combo, 1);
  assert.equal(afterMiss.points, 300);

  // Tick clock down to expiry and persist PB
  const expired = orbit.tick(999);
  assert.equal(expired.seconds, 0);
  assert.equal(expired.expired, true);
  const done = orbit.finish();
  assert.equal(done.improved, true);
  assert.equal(done.best, done.score);
  assert.equal(done.wonToken, true);
  assert.equal(storage.getItem(ORBIT_KEY), String(done.score));
});

test('Low Orbit Overdrive difficulty escalates cleanly from ring 6 and ring 11+', () => {
  const d4 = orbitDifficulty(4);
  assert.equal(d4.overdrive, false);
  assert.equal(d4.bobAmp, 0);
  assert.equal(d4.slalomChance, 0);
  assert.equal(d4.thermalLift, 0);
  assert.equal(d4.speedLines, false);

  const d6 = orbitDifficulty(6);
  assert.equal(d6.overdrive, true);
  assert.ok(Math.abs(d6.speed - 0.40) < 1e-6);
  assert.ok(d6.bobAmp > 0);
  assert.equal(d6.speedLines, false);

  const d9 = orbitDifficulty(9);
  assert.equal(d9.speedLines, true);

  const d10 = orbitDifficulty(10);
  assert.ok(Math.abs(d10.speed - 0.54) < 1e-6);
  assert.ok(Math.abs(d10.bobAmp - 0.055) < 1e-6);

  const d12 = orbitDifficulty(12);
  assert.ok(d12.speed > 0.54);
  assert.ok(d12.slalomChance > 0);
  assert.equal(d12.thermalLift, 0.08);
  assert.equal(d12.speedLines, true);
});

test('Last Saucer preserves untimed 8-saucer Round 1 and escalates Round 2+ stack, shot clock, and streak persistence', () => {
  const r1 = saucerRoundConfig(1);
  assert.deepEqual(r1, { round: 1, stackSize: 8, shotClock: 0, timed: false, paxOpens: false });

  const r2 = saucerRoundConfig(2);
  assert.deepEqual(r2, { round: 2, stackSize: 9, shotClock: 10, timed: true, paxOpens: false });

  const r3 = saucerRoundConfig(3);
  assert.deepEqual(r3, { round: 3, stackSize: 10, shotClock: 7, timed: true, paxOpens: true });

  const r4 = saucerRoundConfig(4);
  assert.deepEqual(r4, { round: 4, stackSize: 11, shotClock: 5, timed: true, paxOpens: false });

  const r6 = saucerRoundConfig(6);
  assert.deepEqual(r6, { round: 6, stackSize: 13, shotClock: 5, timed: true, paxOpens: true });

  const r8 = saucerRoundConfig(8);
  assert.deepEqual(r8, { round: 8, stackSize: 15, shotClock: 5, timed: true, paxOpens: false });

  const r12 = saucerRoundConfig(12);
  assert.equal(r12.stackSize, 15);
  assert.equal(r12.shotClock, 5);

  const storage = mockStorage();
  const s = createSaucerSession(storage);
  assert.equal(s.currentRound().round, 1);

  const w1 = s.recordWin();
  assert.equal(w1.streak, 1);
  assert.equal(w1.bestStreak, 1);
  assert.equal(w1.next.round, 2);
  assert.equal(storage.getItem(SAUCERS_KEY), '1');

  s.recordWin();
  const w3 = s.recordWin();
  assert.equal(w3.streak, 3);
  assert.equal(w3.bestStreak, 3);
  assert.equal(w3.next.round, 4);
  assert.equal(storage.getItem(SAUCERS_KEY), '3');

  const loss = s.recordLoss();
  assert.equal(loss.lostStreak, 3);
  assert.equal(loss.streak, 0);
  assert.equal(loss.bestStreak, 3);
  assert.equal(s.currentRound().round, 1);
  assert.equal(storage.getItem(SAUCERS_KEY), '3');
});

test('medalTier and formatScore match Passport thresholds and handle null storage gracefully', () => {
  assert.deepEqual(ARCADE_MEDALS.sunjack, [1200, 3500, 7500]);
  assert.deepEqual(ARCADE_MEDALS.orbit, [1000, 2800, 5500]);
  assert.deepEqual(ARCADE_MEDALS.saucers, [1, 3, 5]);

  assert.equal(medalTier('sunjack', 1199).tier, 0);
  assert.equal(medalTier('sunjack', 1200).name, 'Bronze');
  assert.equal(medalTier('sunjack', 3500).name, 'Silver');
  assert.equal(medalTier('sunjack', 7500).name, 'Gold');
  assert.equal(medalTier('sunjack', 7500).nextTarget, null);

  assert.equal(medalTier('orbit', 999).tier, 0);
  assert.equal(medalTier('orbit', 1000).name, 'Bronze');
  assert.equal(medalTier('orbit', 2800).name, 'Silver');
  assert.equal(medalTier('orbit', 5500).name, 'Gold');

  assert.equal(medalTier('saucers', 0).tier, 0);
  assert.equal(medalTier('saucers', 1).name, 'Bronze');
  assert.equal(medalTier('saucers', 3).name, 'Silver');
  assert.equal(medalTier('saucers', 5).name, 'Gold');

  assert.equal(formatScore(0), '0');
  assert.equal(formatScore(1250), '1,250');
  assert.equal(formatScore(12500), '12,500');

  // Null / omitted storage never throws
  const s = createSunjackSession(null);
  s.winHand({ total: 11, swapped: false });
  assert.equal(s.bank().best, 1150);
  const o = createOrbitSession(undefined);
  o.passRing(0.01);
  assert.equal(o.finish().best, 300);
  const l = createSaucerSession(null);
  assert.equal(l.recordWin().bestStreak, 1);
});

test('all modified arcade files contain zero banned dashes, zero inline middle dots, and valid Safari @container rules', () => {
  const roamDir = import.meta.dirname;
  const files = [
    path.join(roamDir, 'arcadeScore.js'),
    path.join(roamDir, 'linerRec.js'),
    path.join(roamDir, 'samples.js'),
    path.join(roamDir, '../sun/arcade.js'),
    path.join(roamDir, '../sun/arcade.css')
  ];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /[\u2012\u2013\u2014\u2015]/, file + ' contains a banned dash');
    assert.doesNotMatch(text, /\u00b7/, file + ' contains an inline middle dot');
    for (const match of text.matchAll(/@container\b([^{;]+)\{/g)) {
      const prelude = match[1].trim();
      assert.ok(!prelude.includes(','), file + ' has comma in @container: ' + prelude);
    }
  }
});
