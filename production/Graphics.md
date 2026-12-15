# Keep the light on the clerk’s face

Open the map at Afterglow and expand **Camera and graphics**. Switch from High to Performance. The labels on the bottles soften, but the light on the clerk’s cheek should stay put. The number below the selector shows how many pixels the game draws. Your choice follows your player profile.

The first attempt dropped the final lighting pass. It changed the colour of the clerk’s face and took 200 ms to switch on desktop. All three settings now keep the same high dynamic range (HDR) lighting when the browser supports it. A browser without floating point colour buffers still draws directly to the screen.

## What changes as you move

High draws up to 1.74 million pixels and takes 30 samples through the clouds. Balanced uses up to 1.05 million pixels and 16 samples. Performance uses up to 650,000 pixels, takes 13 samples and skips the live reflection on the ice.

Changing the number of samples used to smooth edges during a visit forced the browser to rebuild part of the renderer. Resolution changes immediately now. Each district chooses its edge smoothing when it first opens. A phone at 390 by 844 starts without multisampling in either orientation.

| First desktop switch from High to Balanced | Earlier trial | Current build |
| --- | ---: | ---: |
| WebKit | 263 ms | 5 ms |
| Firefox | 376 ms | 6 ms |

These times include waiting for a pixel back from the graphics card. In Chromium the same switch took 4.4 ms on the current build. Resizing across the old 840 pixel threshold took at most 14 ms across the three browsers.

## The flight through cloud

Vesper now prepares the ice shelf during the braking turn. With reduced motion, the skiff skips that turn, so the game starts work on the inbound flight. Try steering away just before landing. The shelf should let go of its textures and shaders. Taking off should leave them free until the next approach.

The earlier timed touch run had a 267 ms gap. On the new flight from the house to the weather log and back to orbit, the longest gap was 33.4 ms with the recorder running. Ten round trips, 30 aborted landings and three reduced-motion turnarounds passed. The controls, the skiff and the landing follow the same route at every setting.

## What the browser allocated

The pier signs and the cracks in the ice now store one channel each. Two channels carry the coastal shadows. On Alba the game frees the unused view buffers and shadows from orbit.

| High, emulated touch | Earlier trial | Current build |
| --- | ---: | ---: |
| At the counter, portrait | 179 MiB | 142 MiB |
| Peak on the flight through Alba | 192 MiB | 144 MiB |

The counter measured 143 MiB in landscape. These [estimates](allocations.cjs) include mipmaps. They exclude driver overhead and the browser’s own buffers. All readings come from an Apple M5, including the touch layouts.

## What still needs a phone

The [six timed trips](graphics-timings.json) all held a 95th percentile of 16.8 ms or better. One touch run paused for 133 ms as the player left the cold room. The recorded repeat peaked at 16.8 ms. Keep that exit in the next street test and watch the return from Chiefs, which reached 50 ms. The separate return from Integr8 reached 50.1 ms. Two normal drives across South Gate took 307 and 292 ms from the cut to control. Both missed the 250 ms target.

Auto keeps its existing controller. Replaying these timings through the proposed one never changed the setting. It passed the simulated slowdowns, but this Mac can’t tell us whether a phone under load gets the [15% improvement](Afterlight.md) we want. Check an actual phone in Low Power Mode before making the trial the default.

## Replay

Use an empty output folder for each run. Repeat the counter with `EW_BROWSER=webkit` and `EW_BROWSER=firefox` for timing. Run the trial last and restore the normal build afterwards.

```sh
npm run build
node production/graphics-bench.cjs /tmp/counter --memory
node production/avenues.cjs roam/index.html 2
node production/doors.cjs roam/index.html
EW_GRAPHICS=high node roam/flightBench.cjs --touch --memory
node roam/flightBench.cjs --touch --pullup
node roam/flightBench.cjs --touch --veer
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/trips checkout-desk checkout-touch lastcall-desk lastcall-touch crosswind-desk crosswind-touch
node production/graphics-replay.mjs /tmp/trips/*.json
npm run build -- --trial-graphics
node production/graphics-bench.cjs /tmp/pilot --pilot
npm run build
```
