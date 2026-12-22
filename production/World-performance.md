# How Elsewhere runs on the Mac

We couldn’t reproduce the laptop freeze on 22 December. Across 24 races and three builds, the longest of 84,842 gaps between racing frames was 33.4 ms.

Brave completed 18 races at 2560 × 1390 with music and replays on the first test build. Across the whole Mac, swap use rose by 5.1 GiB. The browser’s memory figures don’t tell us which process caused that rise.

Brave also completed four races at 1512 × 928 with a pixel ratio of two on the final build. The longest gap during these races was 16.8 ms. Leaving the track took 333 ms under the fade. No race sounds continued in the desert.

On a 120 Hz display, Auto now limits rendering to 60 frames per second. Physics still runs at 60 steps per second. Choosing High removes the rendering limit. The racing map redraws once per frame when the simulation catches up. Scrolling the game out of view stops the game loop and pauses the office projector.

The renderer already smooths edges in the lit scene. Seven desktop images matched pixel for pixel when we switched off extra smoothing on the final canvas. Browsers that draw directly to the canvas still use it.

## What changed on the street

We used Chromium’s sixfold CPU slowdown on an M5 Mac and walked through Times Square twice. The figures below compare the original build with the final run. The [full results](world-performance.json) include the intermediate runs and the build used for each measurement.

| Walk or ride | Before | After |
| --- | ---: | ---: |
| First walk through Times Square, main thread time for 95% of frames | 35.8 ms | 22.0 ms |
| Return through Times Square, same measure | 33.6 ms | 17.5 ms |
| Longest gap in the opening desert run | 100 ms | 33.3 ms |
| Melbourne tram ride, peak tracked WebGL memory | 159.3 MiB | 155.2 MiB |

In Times Square we skip most body animation for distant walkers outside the camera and mirrors. Their feet still follow the pavement on every simulation step. In the desert we prepare the worm and Sunport before they come into view.

## Where the wait remains

The longest gap during either touch race was 16.8 ms with the CPU slowed sixfold. Leaving the track held the last 3D frame under the fade for 1.6 seconds. In a separate test after leaving the circuit, one of three landings had a 50.1 ms gap.

On 23 December we [retested the return to Arrakis](Record-shop.md#returning-to-arrakis) after moving some of the work onto the results screen. The longest gap was 300 ms after a full race and 1,067 ms across four early exits.

We also delayed the graphics driver’s ready signal by 465 ms during fast travel. The game waited for the previous scene to release its resources. Peak tracked memory fell from 209 to 120 MiB. The same trip took 1.37 seconds, up from 0.87 seconds.

The opening visit took an estimated 4.85 MB of compressed files through the first desert view. Music and other districts load separately.

The phone tests simulate screen size, rotation and touch. The Mac still renders every frame. The memory counter excludes browser surfaces, video decoders and driver copies. Real phone memory pressure and the original laptop freeze remain open.

## Repeat the checks

Run one test at a time. The memory counter can slow a frame down, so measure allocations on a separate trip.

```sh
out="$(mktemp -d)"
npm run web
npm test
node roam/audio.cjs
node production/street.cjs "$out/office" studio --pit --memory
EW_BROWSER=webkit node production/phone.cjs dist "$out/webkit" --rooms --landscape
EW_BROWSER=firefox EW_KEYBOARD=1 node production/web-visit.cjs dist "$out/firefox" --desktop
EW_STOPS='dunes city nyc melbourne nyc dunes' EW_CPU=6 EW_DWELL=6800 node production/phone.cjs dist "$out/walk" --rooms --walk
node production/phone.cjs dist "$out/turn" --landscape --rooms --rotate --walk
EW_STOPS='dunes city' node production/phone.cjs dist "$out/slow-driver" --memory --rooms --hold-link
node production/street.cjs "$out/tram" melbourne --tram --stop --memory
WIDTH=844 HEIGHT=390 DPR=2 CPU=6 TOUCH=1 node production/circuit-endurance.cjs dist "$out/touch" 2
EW_CPU=6 node production/phone.cjs dist "$out/landing" --landing --landscape
WIDTH=1512 HEIGHT=928 DPR=2 ALLOC=1 node production/circuit-endurance.cjs dist "$out/returns" 4 --returns
export BROWSER_BIN="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
WIDTH=1512 HEIGHT=928 DPR=2 node production/circuit-endurance.cjs dist "$out/laptop" 4
WIDTH=2560 HEIGHT=1390 DPR=1 node production/circuit-endurance.cjs dist "$out/long" 18
```
