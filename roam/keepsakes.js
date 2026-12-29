import {cues} from './foley.js';

export const TAPES_KEY = 'km.tapes.v1';
export const GOLD_KEY = 'km.skiff.gold.v1';

export const ALBA_POSTSCRIPT = Object.freeze({
  heading: 'Postscript from Alba',
  title: 'Postscript from Alba',
  body: 'You found all eight reels. Most travellers only chase the loud landmarks and miss the quiet corners where people actually leave their voices behind. I had the dockyard brush gold leaf across the skiff trim while you were out on the ice. It catches the desert sun properly now, and you can spot it from half a crater away. Keep flying well.',
  short: 'I had the dockyard brush gold leaf across the skiff trim while you were out on the ice. Keep flying well.'
});

// Verified 3D anchors and field notes for all eight Lost Tapes across Elsewhere.
export const TAPES = Object.freeze([
  Object.freeze({
    id: 'arrakis',
    number: 1,
    code: 'TAPE 01',
    hub: 'dunes',
    world: 'Arrakis',
    landmark: 'Red Steps west condenser pipes',
    title: 'Tape 01: Red Steps Condenser',
    clue: 'Arrakis, Red Steps. Check the shade behind the west condenser pipes.',
    note: 'Ama taped forty minutes of desert wind to prove the west valve was whistling. Halfway through side A she gives up on the pipe and starts dictating a mango chutney recipe. Stilgar interrupts twice to ask if the salt is weighed or guessed.',
    x: -109.40,
    y: 0.331,
    z: -80.60,
    groundOffset: 0.08,
    anchor: Object.freeze({x: -109.40, y: 0.331, z: -80.60})
  }),
  Object.freeze({
    id: 'nami',
    number: 2,
    code: 'TAPE 02',
    hub: 'city',
    world: 'Port Nami',
    landmark: 'Chiefs south corner kerb',
    title: 'Tape 02: Chiefs Late Set',
    clue: 'Port Nami, Ocean Drive. Look near the south corner kerb outside Chiefs.',
    note: 'Recorded from the pavement outside Chiefs at 1:14 am with the doors propped open on a milk crate. You can hear Ren counting in the tenor solo, a taxi braking too late on wet asphalt, and somebody dropping a pocket full of Mox\'s tokens into the gutter.',
    x: 5.45,
    y: 0.08,
    z: 13.80,
    groundOffset: 0.08,
    anchor: Object.freeze({x: 5.45, y: 0.08, z: 13.80})
  }),
  Object.freeze({
    id: 'salt',
    number: 3,
    code: 'TAPE 03',
    hub: 'circuit',
    world: 'Salt Circuit',
    landmark: 'Salt Gallery outer apron',
    title: 'Tape 03: Harbour Pit Wall',
    clue: 'Salt Circuit, Salt Gallery. Hug the bright outer lane along the stone columns.',
    note: 'A pit-wall voice memo from the track surveyor testing the express ferry ramp. The first lap sounds calm and scientific. On lap two he forgets to lift before the gold jump, yells one clean Melbourne swear word, and still beats his own sector split by half a second.',
    x: 152.61,
    y: 2.51,
    z: -84.49,
    sRatio: 0.260,
    lane: 5.20,
    lift: 0.90,
    driveThrough: true,
    groundOffset: 0,
    anchor: Object.freeze({x: 152.61, y: 2.51, z: -84.49, sRatio: 0.260, lane: 5.20, lift: 0.90})
  }),
  Object.freeze({
    id: 'vale',
    number: 4,
    code: 'TAPE 04',
    hub: 'valley',
    world: 'Blossom Vale',
    landmark: 'Tea House skylight ledge',
    title: 'Tape 04: Skylight Rain',
    clue: 'Blossom Vale, Tea House. Look up toward the skylight timber ledge.',
    note: 'Yui left a pocket recorder beside the tea house skylight during a spring storm. Between the rain on the glass and two cedar chimes knocking together in the draught, she notes that anyone who climbs onto the roof just to check a glint has the exact right temperament for the deep mine.',
    x: 11.50,
    y: 12.15,
    z: -11.50,
    groundOffset: 0,
    anchor: Object.freeze({x: 11.50, y: 12.15, z: -11.50})
  }),
  Object.freeze({
    id: 'melbourne',
    number: 5,
    code: 'TAPE 05',
    hub: 'melbourne',
    world: 'Melbourne',
    landmark: 'Chinatown Red Gate, Little Bourke St',
    title: 'Tape 05: Little Bourke Gate',
    clue: 'Melbourne, Chinatown. Check the footpath just east of the red gate plinth.',
    note: 'Tram 86 rattles past Swanston Street while two cooks argue over whether the chilli oil needs another minute on the heat. At the end of the tape a magpie lands on the red gate roof and mimics the pedestrian crossing clicker so accurately that three people step off the kerb early.',
    x: 22.65,
    y: 10.505,
    z: -791.25,
    groundOffset: 0,
    anchor: Object.freeze({x: 22.65, y: 10.505, z: -791.25})
  }),
  Object.freeze({
    id: 'nyc',
    number: 6,
    code: 'TAPE 06',
    hub: 'nyc',
    world: 'Times Square',
    landmark: 'The Lyrebird north showcase window',
    title: 'Tape 06: Lyrebird Sleeve Note',
    clue: 'Times Square, The Lyrebird. Check the pavement beside the north showcase window.',
    note: 'Pressed onto a recycled demo cassette by the night clerk at The Lyrebird. He lists five records worth crossing an ocean to hear in person, then admits the best track in the shop is still the sound of Broadway rain hitting the neon awning at midnight.',
    x: 32.26,
    y: 0.08,
    z: 114.79,
    groundOffset: 0.08,
    anchor: Object.freeze({x: 32.26, y: 0.08, z: 114.79})
  }),
  Object.freeze({
    id: 'liner',
    number: 7,
    code: 'TAPE 07',
    hub: 'liner',
    world: 'Death Star',
    landmark: 'Hangar Bay 02 "NIGHT SHIFT" alcove',
    title: 'Tape 07: Bay Two Night Shift',
    clue: 'Death Star, Hangar Deck. Walk into empty Bay 02 under the Night Shift strip.',
    note: 'Shuttle 02\'s flight log addendum, left wedged beside the bulkhead lights. The pilot confirms the drive core is spotless, the postbags are sorted, and the sole reason the ship is four hours overdue is that Chiefs finally put the baked snapper back on the board.',
    x: -21.35,
    y: 0.08,
    z: -4.60,
    groundOffset: 0.08,
    anchor: Object.freeze({x: -21.35, y: 0.08, z: -4.60})
  }),
  Object.freeze({
    id: 'vesper',
    number: 8,
    code: 'TAPE 08',
    hub: 'moon',
    world: 'Vesper Ice Shelf',
    landmark: 'Weather station dish sightline',
    title: 'Tape 08: Vesper Dish Log',
    clue: 'Vesper Ice Shelf. Follow the weather dish sightline west into the cold.',
    note: 'Day 841, recorded before the desk blew away. The anemometer hums a steady D major against the blue seracs while the observer reads off wind chill figures and notes that a skiff painted in warm metal is much easier to spot from orbit than plain red.',
    x: -14.50,
    y: 0.08,
    z: -31.50,
    groundOffset: 0.08,
    anchor: Object.freeze({x: -14.50, y: 0.08, z: -31.50})
  })
]);

const BY_ID = new Map(TAPES.map(t => [t.id, t]));
const BY_HUB = new Map();
for (const tape of TAPES) {
  BY_HUB.set(tape.hub, tape);
  BY_HUB.set(tape.id, tape);
}

export function findTape(hubOrId) {
  if (typeof hubOrId !== 'string') return null;
  return BY_ID.get(hubOrId) || BY_HUB.get(hubOrId) || null;
}

export function createKeepsakes(api, {onChange, onGoldChange} = {}) {
  const found = new Set();
  let goldPref = null;

  function storage() {
    return api?.storage || null;
  }

  function isGoldUnlocked() {
    return found.size >= TAPES.length;
  }

  function isGoldActive() {
    return isGoldUnlocked() && goldPref !== false;
  }

  function readStorage() {
    found.clear();
    goldPref = null;
    const store = storage();
    if (!store?.getItem) return;
    try {
      const raw = store.getItem(TAPES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (BY_ID.has(id)) found.add(id);
          }
        }
      }
    } catch {
      // Ignore malformed storage entries and keep an empty set.
    }
    try {
      const rawGold = store.getItem(GOLD_KEY);
      if (rawGold === '1') goldPref = true;
      else if (rawGold === '0') goldPref = false;
    } catch {
      // Ignore storage read errors.
    }
  }

  function writeTapes() {
    const store = storage();
    if (!store?.setItem) return;
    const ordered = TAPES.filter(t => found.has(t.id)).map(t => t.id);
    try {
      store.setItem(TAPES_KEY, JSON.stringify(ordered));
    } catch {
      // Preserve in-memory state if quota is exceeded.
    }
  }

  function writeGold(on) {
    const store = storage();
    if (!store?.setItem) return;
    try {
      store.setItem(GOLD_KEY, on ? '1' : '0');
    } catch {
      // Preserve in-memory preference if quota is exceeded.
    }
  }

  readStorage();

  function has(idOrHub) {
    const tape = findTape(idOrHub);
    return !!(tape && found.has(tape.id));
  }

  function count() {
    return found.size;
  }

  function list() {
    return TAPES.map(t => ({...t, found: found.has(t.id)}));
  }

  function getByHub(hubId) {
    const tape = findTape(hubId);
    return tape ? {...tape, found: found.has(tape.id)} : null;
  }

  function setGoldTrim(enabled, {silent = false} = {}) {
    if (!isGoldUnlocked()) return false;
    const next = !!enabled;
    const prev = isGoldActive();
    goldPref = next;
    writeGold(next);
    if (!silent && prev !== next) api?.foley?.('switch', 0.75);
    if (prev !== next) {
      onGoldChange?.(next);
      onChange?.({count: found.size, total: TAPES.length, goldActive: next});
    }
    return next;
  }

  function collect(idOrHub) {
    const tape = findTape(idOrHub);
    if (!tape) {
      return {collected: false, alreadyFound: false, tape: null, count: found.size, total: TAPES.length, unlockedGold: false};
    }
    if (found.has(tape.id)) {
      return {collected: false, alreadyFound: true, tape, count: found.size, total: TAPES.length, unlockedGold: false};
    }
    const prevGold = isGoldActive();
    found.add(tape.id);
    writeTapes();
    const totalFound = found.size;
    const unlockedGold = totalFound === TAPES.length;
    api?.foley?.(cues.tapePick ? 'tapePick' : 'token', 0.9);
    if (unlockedGold) {
      goldPref = true;
      writeGold(true);
      api?.passport?.submit?.('secrets_tapes', totalFound, {tapeId: tape.id, total: TAPES.length, goldUnlocked: true});
      api?.foley?.(cues.medalGold ? 'medalGold' : 'stamp', 0.95, 0, 0.18);
      api?.note?.('All eight Lost Tapes logged. Golden Skiff trim is ready in your Passport.', 5.2);
      if (!prevGold) onGoldChange?.(true);
    } else {
      api?.note?.(`${tape.title}. Logged in Passport (${totalFound} of ${TAPES.length}).`, 4.2);
      api?.passport?.submit?.('secrets_tapes', totalFound, {tapeId: tape.id, total: TAPES.length});
    }
    onChange?.({tape, count: totalFound, total: TAPES.length, unlockedGold, goldActive: isGoldActive()});
    return {collected: true, alreadyFound: false, tape, count: totalFound, total: TAPES.length, unlockedGold};
  }

  function reload() {
    const prevGold = isGoldActive();
    const prevIds = [...found].sort().join(',');
    readStorage();
    const nextGold = isGoldActive();
    const nextIds = [...found].sort().join(',');
    if (prevGold !== nextGold) onGoldChange?.(nextGold);
    if (prevIds !== nextIds || prevGold !== nextGold) {
      onChange?.({count: found.size, total: TAPES.length, goldActive: nextGold, reloaded: true});
    }
    return found.size;
  }

  return {
    has,
    collect,
    count,
    list,
    getByHub,
    get goldUnlocked() {
      return isGoldUnlocked();
    },
    get goldActive() {
      return isGoldActive();
    },
    setGoldTrim,
    reload,
    total: TAPES.length,
    postscript: ALBA_POSTSCRIPT
  };
}
