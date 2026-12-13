# Elsewhere

Fly across the dunes, earn a stamp in four different places and find the answer to the meaning of life on Alba. The weather station on Vesper makes a good first detour. You can land there without a stamp.

## Play on a computer

Use Node 22.14 or newer. In the repository root, run the following commands.

```sh
npm ci
npm run build
```

Open [the game](roam/index.html) in a browser with WebGL 2. If you send the generated file to a friend, the geometry, textures, audio and reading archive travel with it. Web fonts and outbound links still need a connection. The browser keeps progress separately for each player name.

[Controls and routes](roam/README.md) · [Art direction and review criteria](production/Elsewhere.md) · [Scene timings](production/journey-timings.json) · [Flight timings](production/flight-timings.json)

The site and game have separate release steps. A merge to this repository does not update the website. The site owner can use the packaging instructions in the full workspace.

## Check a change

Install the Chromium build used by the tests. Run the build first so that the tests open the same code you edited.

```sh
npx playwright install chromium
npm run build
npm test
```

The flight test flies to both moons from 81 starting positions at two speeds. The browser checks cover the four stamps, the optional landing on Vesper, the final delivery and saved progress.

Run the focused checks from the game folder. They use disposable browser profiles.

```sh
cd roam
node audio.cjs
node voices.cjs
node continuity.cjs /tmp/elsewhere/return
node approach.cjs /tmp/elsewhere/alba
node approach.cjs /tmp/elsewhere/vesper --ice
node approach.cjs /tmp/elsewhere/vesper --ice --touch --low
node flightBench.cjs
node ../production/measure.cjs index.html 3 > /tmp/elsewhere/timings.json
```

The timing scripts were tested on macOS with Chromium and Metal. Run them alone. The touch tests use Chromium emulation. Check a physical phone before making a claim about mobile frame rate.

## Compare two builds

Keep a copy of the earlier standalone HTML before rebuilding. From `roam`, run the following commands with its path.

```sh
node journeys.cjs /tmp/elsewhere/previous-full /path/to/earlier.html
node journeys.cjs /tmp/elsewhere/final-full
node journeys.cjs /tmp/elsewhere/mobile --touch
node ../production/proofs.cjs /tmp/elsewhere
```

Open the generated [camera gallery](production/Journeys.html) and press B for the earlier build, N for the current one and P for the phone view. Additional JPEGs in `/tmp/elsewhere/extras` appear after the matched views. The gallery and review movies stay local.

## Rebuild the lighting

The game includes the baked data. After moving a wall or a light in the house or Chiefs, run `node production/bake.cjs 256` from the repository root with a C++17 compiler available. The baker extracts the room triangles and calculates the light on the floor and in the surrounding air. Rebuild the game and inspect each room in daylight and shadow.

The cooler mesh is a separate asset. [Its generator](production/cooler.py) uses Blender 4.5 and Cycles. The game can run without Blender.

## Source material

Read the [Three.js licence](THREE-LICENSE.txt), [surface credits](roam/surfaces/README.md) and [type credits](assets/fonts/NOTICE.md). The flight study used [Ben Davis’s Vesper](https://vesper.davis7.sh/#story) as a reference for staging. The cloud renderer draws on the techniques in [Lovis Odin’s Cloud Lab](https://github.com/lovisdotio/cloud-lab). No ships, scenes or film files from First Fleet are included.
