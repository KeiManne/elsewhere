# The Lyrebird on Seventh Avenue

Choose Times Square in Quick travel. Once you arrive, open the local map and mark The Lyrebird. Walk four steps along the window, then stop under the sign for half a second.

The shop repeats the rhythm of your last four steps. You hear the footsteps through the glass, moving in the same direction you walked. The lamps follow. If the outer lamps fall outside your view on a phone, watch the four small bulbs on the sign. If you mute the game, the lamps still respond. Reduced motion keeps the sound and skips the flashes.

You can look four metres into the shop from the pavement. The bins hold sixteen record sleeves. Rain stays outside. Walk away and come back to try a different rhythm. Drawing a weapon interrupts the reply.

Coats in Times Square and Melbourne now bend at the waist and knees. Watch a passenger sit down on a tram.

## Two more draw calls

With the camera in the same spot opposite the bins, the renderer drew the main view in 80 calls, up from 78. On a 390 × 844 simulated phone, tracked graphics memory rose from 118.64 MiB to 121.68 MiB. Across two shots following the same pedestrian on each build, the longest gap was 16.8 ms. We tested the lamps separately with the on-screen joystick and keyboard.

The street comparison used instrumented offline builds. The web tests used the packaged game. Both Chromium and WebKit visited Times Square and Melbourne with touch controls.

The opening visit to Arrakis used an estimated 4.85 MB on desktop and touch before anyone spoke. This estimate counts each game file once and excludes outside requests. Times Square loads on demand. Its compressed script grew by 6,143 bytes.

## Returning to Arrakis

Four seconds after you finish a race, once the driver has lowered their arm, the game starts building one group of desert objects per frame. It keeps what it has built if you head back to Arrakis straight away. Start a rematch or watch a replay and the game drops that work. It waits until the track closes to send the desert to the graphics card.

The track exit puts you back in your lane. Quick travel takes you to the usual starting point. The map reads 298 m to High Dunes at the track exit and 131 m at the normal start. The test checks both distances.

On 23 December 2026 we ran the web builds at `8bb6891` and `d48006f` on an M5 Mac. We slowed the CPU sixfold in Chromium and used touch controls at 844 × 390 with two device pixels per CSS pixel.

| Longest gap between frames on the return to Arrakis | Before | After |
| --- | ---: | ---: |
| Exit after 8.2 seconds on results, one race per build | 1,483 ms | 300 ms |
| Exit mid-race, four runs per build | 1,533 ms | 1,067 ms |

The gap includes the fade. Regaining control of the skiff can take longer.

We ran three more races back to back, starting a rematch after the first and watching a replay after the second. Across 10,665 intervals during racing the longest gap was 16.8 ms. On results it was 50 ms. The racing sounds stopped and the game compiled no desert shaders until we left the circuit. The gap on exit was 317 ms. Taking the map with reduced motion on gave a 417 ms gap in a separate race.

Building early costs memory. At normal CPU speed, Chromium reported 28.7 MiB of external buffer memory during the race and 68.8 MiB on results. Tracked WebGL allocations held at 90.9 MiB. In the longer run, buffer use fell back to 29 MiB by the next race. These figures exclude other processes and parts of the browser.

## The laptop freeze

We still haven’t reproduced it. Two earlier builds had isolated hitches, one lasting 617 ms before desert preparation began and the other lasting 83 ms on results. Neither turned up in three consecutive races on the final build. All the phone runs used emulation on the Mac.

## Repeating the tests

The [measurements](record-shop-timings.json) include the build identifiers and separate runs for timings and memory. The browser tests also covered the Back button, muting, opening the map and scrolling the game off screen. Chromium sometimes loses its simulated touch pointer after Back. The test checks that the race stayed paused, restores the simulated device and uses the on-screen accelerator again.

We compared the new mesh calculations against Three.js across seven route starts. All 19,792,953 values that describe the direction each surface faces matched exactly. That count includes repeated builds of the desert.

Run the commands below one at a time from the game folder on a Mac. To compare builds, point the same test script at both packaged directories.

```sh
out=$(mktemp -d)
npm run web
npm test
node roam/audio.cjs
node production/web-visit.cjs dist "$out/web" --nyc
EW_STOPS='dunes nyc melbourne nyc dunes' EW_CPU=6 EW_DWELL=5400 node production/phone.cjs dist "$out/walk" --rooms --walk
EW_BROWSER=webkit EW_STOPS='dunes nyc melbourne circuit dunes' EW_DWELL=4000 node production/phone.cjs dist "$out/landscape" --rooms --landscape
node production/street.cjs "$out/window" nyc --lyrebird --memory
node production/street.cjs "$out/still" nyc --lyrebird --reduce
(
  export WIDTH=844 HEIGHT=390 DPR=2 CPU=6 TOUCH=1
  node production/circuit-endurance.cjs dist "$out/single" 1 --results
  node production/circuit-endurance.cjs dist "$out/series" 3 --results
  node production/circuit-endurance.cjs dist "$out/map" 1 --results --map --reduce
  node production/circuit-endurance.cjs dist "$out/returns" 4 --returns
  CPU=1 ALLOC=1 node production/circuit-endurance.cjs dist "$out/memory" 1 --results
)
```
