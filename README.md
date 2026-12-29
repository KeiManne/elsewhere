# Elsewhere

https://github.com/user-attachments/assets/922a543a-8055-4b75-b77b-93b573b7d0fd

Elsewhere is a browser game I built for my personal site. You start on a sand skiff on Arrakis, earn four stamps across four different worlds, and eventually fly out through the solar system to Alba to find the answer to the meaning of life. Play it live at [keithjmenezes.com/elsewhere](https://keithjmenezes.com/elsewhere).

I wanted a personal site that felt like a place you walk around rather than a static list of links. You can drive Ocean Drive and spar at Integr8 MMA in GTA 5.5, drift karts on Salt Circuit, mine and build in Blossom Vale, or catch a tram down Swanston Street in Melbourne. Times Square and the Death Star are in there too. If you want a detour before chasing stamps, fly straight to the weather station on Vesper and land without a single one.

Everything runs in WebGL 2 with Three.js and AgX tone mapping. There are 162 sampled sound effects across 176 cues (four takes per walking surface) and 279 voiced lines with room reflections tuned to each venue. It runs on desktop and mobile browsers with an adaptive frame-time governor, and it also compiles down to one self-contained HTML file that works offline.

Across the worlds you can pull out a 35mm field camera (`O` or the camera icon) with five film stocks and a 12-shot film roll, shift outdoor worlds between Original, Golden hour, Blue hour, and Late night, chase 36 Bronze, Silver, and Gold medals in the Elsewhere Passport, or hunt down eight hidden Lost Tapes to unlock Golden Skiff hull trim and a postscript from Alba.

## Play locally

You will need Node 22.14 or newer and a browser with WebGL 2. From the repository root, install dependencies and build the standalone file:

```sh
npm ci
npm run build
```

Open `roam/index.html` in a WebGL 2 browser. Geometry, textures, voice recordings, sound banks, and the reading archive all live inside that single file, so you can send it to a friend and play offline (only web fonts and outbound links need a connection). Progress saves per player name.

Controls, routes, and detours live in [roam/README.md](roam/README.md). See [production/Elsewhere.md](production/Elsewhere.md) for art direction notes and [production/Release.md](production/Release.md) for release checks.

## Web build

Hosting works better when the media stays separate from the HTML, so players can land straight on Arrakis without waiting for every voice line and sound bank upfront:

```sh
npm run web
```

This writes `dist/elsewhere.html` alongside `dist/assets/elsewhere/` (voices, sampled sound effects, surfaces, music, and split room chunks). Serve the whole `dist` folder together.

For the personal site, run `node roam/web.cjs /path/to/staged/site/elsewhere.html` on the staged wrapper. It rewrites the page and places hashed assets under `assets/elsewhere` at the site root, keeping older files intact for anyone who still has an earlier tab open.

## Tests and checks

Install Playwright's Chromium build, rebuild the game, and run the main suite:

```sh
npx playwright install chromium
npm run build
npm test
```

The unit suite covers 591 checks across physics, drifting, camera framing, lighting, mobile controls, container queries, audio banks, the 35mm field camera, Passport medals, Lost Tapes, arcade scoring, and flight mechanics. Browser checks cover the opening flow, all four stamps, the Vesper detour, the Alba landing, saved progress, and session reporting.

Audio and cross-browser runs from the repository root:

```sh
node roam/sfx.cjs
node roam/voices.cjs
node roam/audio.cjs
EW_BROWSER=webkit node roam/sfx.cjs
EW_BROWSER=webkit node roam/smoke.cjs
EW_BROWSER=webkit node roam/intro.cjs
```

Extra scripts in `roam/` and `production/` check weapons, the Blossom Vale mine, Salt Circuit races, solar system tours, and mobile memory (`production/phone.cjs`). Desktop emulation catches regressions fast, though you still need a physical phone to judge touch feel and thermal throttling.

## Updating voices, sound effects, or lighting

The 14 mono 24 kHz sound-effect banks live in [roam/sfx/](roam/sfx/README.md) with cut timings in `roam/sfx/sprites.json`. After editing a bank, run `node roam/sfx.cjs` and `EW_BROWSER=webkit node roam/sfx.cjs`.

When you replace or add a voice line in `roam/voices/`, run `node roam/audio.cjs --bake` to rebuild `mouth.json` for muted play. Rebuild and check the result with `node roam/voices.cjs` and `node roam/audio.cjs`.

Baked lighting for Keith's house and Chiefs ships in the repo. After moving a wall or lamp in either room, run `node production/bake.cjs 256` from the repository root with a C++17 compiler available, then rebuild. The cooler generator in [production/cooler.py](production/cooler.py) uses Blender 4.5 and Cycles, though normal builds work without Blender.

## Credits and source material

See [THREE-LICENSE.txt](THREE-LICENSE.txt), [roam/surfaces/README.md](roam/surfaces/README.md), [roam/music/README.md](roam/music/README.md), [roam/sfx/README.md](roam/sfx/README.md), and [assets/fonts/NOTICE.md](assets/fonts/NOTICE.md) for licences and asset credits.

The orbital flight staging took inspiration from [Ben Davis's Vesper](https://vesper.davis7.sh/#story), and the cloud renderer draws on techniques from [Lovis Odin's Cloud Lab](https://github.com/lovisdotio/cloud-lab). Lunar surface maps come from [NASA's Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720/).
