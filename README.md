# Elsewhere

Fly across the dunes, earn a stamp in four different places and find the answer to the meaning of life on Alba. The weather station on Vesper makes a good first detour. You can land there without a stamp.

## Play on a computer

Use Node 22.14 or newer. In the repository root, run the following commands.

```sh
npm ci
npm run build
```

Open [the game](roam/index.html) in a browser with WebGL 2. If you send the generated file to a friend, the geometry, textures, audio and reading archive travel with it. Web fonts and outbound links still need a connection. The browser keeps progress separately for each player name.

[Controls and routes](roam/README.md) · [Art direction and review criteria](production/Elsewhere.md) · [Release checks and films](production/Release.md) · [Scene timings](production/journey-timings.json) · [Flight timings](production/flight-timings.json)

## Publish a web build

Run `npm run web` to make the page in `dist/elsewhere.html`. Serve the `dist` directory together. Keep the `assets` folder beside the page so that the game can request a voice when someone speaks. The original [single file](roam/index.html) still works offline.

The personal site adds its own links and page metadata. After packaging the site, run `node roam/web.cjs /path/to/staged/site/elsewhere.html` on the staged copy. This rewrites that page and writes its media under `assets/elsewhere` at the site root. Keep earlier media available for people who still have the previous page open. A merge to this repository leaves the public site unchanged.

Run `node production/web-visit.cjs` to check the local export. Use `node roam/voices.cjs --site` to check both voice banks. See the [first visit tests](production/First-visit.md) for the hosted page.

## Check a change

Install the Chromium build used by the tests. Run the build first so that the tests open the same code you edited.

```sh
npx playwright install chromium
npm run build
npm test
```

The flight test flies to both moons from 81 starting positions at two speeds. The browser checks cover the four stamps, the optional landing on Vesper, the final delivery and saved progress.

The weapons test takes one player through all three cities. The expedition starts with an empty pack and follows Bea’s route through the vault. The survival test also covers losing your pack and returning to the mine. Add `--reduce` to either mine test or the flight test to run with reduced motion.

The flight test checks that the planet maps load on takeoff. After a release, set `EW_SITE` to the directory you deployed and run the solar test with `--live`. It checks that the public game loads the same script. It blocks analytics and only reads game files.

```sh
npm run web
node production/quick-travel.cjs /tmp/elsewhere/weapons --web --weapons
node production/vale.cjs /tmp/elsewhere/expedition --expedition
node production/vale.cjs /tmp/elsewhere/mine --survival
node production/solar-tour.cjs /tmp/elsewhere/solar --fields --web
```

To record a flight at normal speed, install FFmpeg and run `node production/sirocco-reel.cjs /tmp/elsewhere/flight oval-desk slingshot-touch`. Choose a fresh output folder for each run. Set `EW_SITE=dist` to test the packaged site. The default is the offline game. Use `EW_TIMING=1` to measure frame times without recording video. Run again with `EW_TIMING=1 EW_MEMORY=1` for WebGL memory. Tracking allocations affects frame times.

To record the published oval or slingshot flight, set `EW_LIVE=1` and point `EW_SITE` at the exact directory you deployed. The recorder blocks analytics and stops if the public page differs. Streaming the music directly keeps large audio files off the connection that carries the video frames.

Run the focused checks from the game folder. They use disposable browser profiles.

```sh
cd roam
node intro.cjs /tmp/elsewhere/opening
node audio.cjs
node voices.cjs
node continuity.cjs /tmp/elsewhere/return
node approach.cjs /tmp/elsewhere/alba
node approach.cjs /tmp/elsewhere/vesper --ice
node approach.cjs /tmp/elsewhere/vesper --ice --touch --low
node flightBench.cjs
node ../production/salt-circuit.cjs /tmp/elsewhere/salt
node ../production/salt-circuit.cjs /tmp/elsewhere/salt-steady --steady
node ../production/salt-circuit.cjs /tmp/elsewhere/free-ride --cruise
node ../production/vale.cjs /tmp/elsewhere/vale
node ../production/vale.cjs /tmp/elsewhere/vale-steady --steady
node ../production/avenues.cjs index.html 3 circuit
node ../production/measure.cjs index.html 3 > /tmp/elsewhere/timings.json
```

The timing scripts were tested on macOS with Chromium and Metal. Run them alone. The touch tests use Chromium emulation. Check a physical phone before making a claim about mobile frame rate.

For a second browser engine, install the matching Playwright browsers and repeat the journey from the game folder.

```sh
npx playwright install webkit firefox
EW_BROWSER=webkit node intro.cjs
EW_BROWSER=webkit node smoke.cjs
EW_BROWSER=firefox node intro.cjs
EW_BROWSER=firefox node smoke.cjs
```

The opening checks use real input events and the browser clock. The longer story test advances time in steps and skips drawing. Its gym joystick sequence uses Chromium’s debugging protocol, so the other two engines stop after touch flight. WebKit on a Mac and Firefox with touch events cannot establish how a physical phone performs.

## Compare two builds

Keep a copy of the earlier standalone HTML before rebuilding. From `roam`, run the following commands with its path.

```sh
node journeys.cjs /tmp/elsewhere/previous-full /path/to/earlier.html
node journeys.cjs /tmp/elsewhere/previous-mobile /path/to/earlier.html --touch
node journeys.cjs /tmp/elsewhere/final-full
node journeys.cjs /tmp/elsewhere/mobile --touch
node ../production/proofs.cjs /tmp/elsewhere
```

Open the generated [camera gallery](production/Journeys.html) and press B for the earlier build, N for the current one and P to switch between desktop and phone emulation. Clicking a photo switches builds in the same framing.

To include the opening, run `node intro.cjs /tmp/elsewhere/before-intro` in the earlier build’s `roam` folder. Run `node intro.cjs /tmp/elsewhere/after-intro` in the new one. Then rerun `proofs.cjs`. Additional JPEGs in `/tmp/elsewhere/extras` appear after the matched views. The gallery and review movies stay local.

## Change a voice

[Phil and Ren](production/Voices.md) cover first meetings and return visits. After changing a recording, run `node roam/audio.cjs --bake` to update the mouth movements for players who mute the sound. Run `npm run build` and `node roam/audio.cjs` to check the result.

## Rebuild the lighting

The game includes the baked data. After moving a wall or a light in the house or Chiefs, run `node production/bake.cjs 256` from the repository root with a C++17 compiler available. The baker extracts the room triangles and calculates the light on the floor and in the surrounding air. Rebuild the game and inspect each room in daylight and shadow.

The cooler mesh is a separate asset. [Its generator](production/cooler.py) uses Blender 4.5 and Cycles. The game can run without Blender.

## Source material

Read the [Three.js licence](THREE-LICENSE.txt), [surface credits](roam/surfaces/README.md) and [type credits](assets/fonts/NOTICE.md). The flight study used [Ben Davis’s Vesper](https://vesper.davis7.sh/#story) as a reference for staging. The cloud renderer draws on the techniques in [Lovis Odin’s Cloud Lab](https://github.com/lovisdotio/cloud-lab). No ships, scenes or film files from First Fleet are included.
