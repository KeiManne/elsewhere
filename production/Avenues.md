# The drive into Port Nami

Players used to hit a long pause before they reached the city. On the same drive, the worst frame fell from 311 ms to 30 ms. Opening Port Nami directly from the map still takes about a quarter of a second.

[Watch the local comparison with sound](Avenues.mp4) or [play the offline build](../roam/index.html). The 36-second recording pairs the same timed inputs at normal speed. Look below the old recording on desktop and to its right on narrow screens. You’ll hear the new build throughout. This is a playtest recording.

## What to watch

At 0:01 the old car hits a parked coupé without the player steering. Three seconds in, the new car passes Chiefs and the brakes light up two broken strips of tarmac. The Altima only lights one. At 0:07 the same trip starts on a 390 × 844 touch layout. The entrance now leaves enough space to get back into the car after visiting Integr8.

Keith walks past the pier at 0:15. His stride and landing move the camera slightly. Steady mode removes that motion. A passing car makes a short tyre sound on the side it passes. People close to a hard impact flinch. At 0:27 the driver reaches for the Altima outside Lucky’s.

Watch the stop at 0:04. As the driver catches traffic and brakes, the bonnet hides the final gap to the next bumper. Check that gap on a phone before changing the chase camera. For a later film, use the sun through the wheel as the car passes Chiefs and the reflection moving down the Altima as Keith gets in.

## How to repeat the checks

Run `npm run build` and `npm test` from the game repository. The command `node production/avenue-return.cjs` interrupts five approaches, rotates the viewport, tests the shortcuts and reverses across the boundary. Run `node production/avenues.cjs` for the timed drives and `node production/measure.cjs roam/index.html 3` for the full map circuit.

[The measurements](avenue-timings.json) compare df50b12 with 6130578 on an Apple M5 running Chromium 158 with Metal. Each figure below is the median of three runs. The profiler waits for a pixel to come back from the graphics card. It measures elapsed time inside the browser, including driver waits.

| What we timed | Earlier | Updated |
| --- | ---: | ---: |
| Worst frame approaching and crossing with full motion | 310.5 ms | 30.1 ms |
| Crossing frame alone with full motion | 32.4 ms | 23.3 ms |
| Worst frame approaching and crossing with reduced motion | 315.7 ms | 30.9 ms |
| First map jump in a fresh browser process | 318.4 ms | 235.8 ms |
| Map return after visiting the other areas | 229.6 ms | 187.2 ms |

All twelve drives crossed on simulation frame 971. After 18 more frames the speed still matched within each motion setting. During the approach the game builds the district in stages and prepares materials offscreen. A direct jump still builds the street immediately. One first visit in the full circuit took 455 ms. Three separate browser launches then took 235 to 237 ms. Keep that first spike in the next performance investigation.

On an instrumented map jump the work before the first graphics resource call took 116 ms. It includes leaving the desert, building the city and updating it. Shader calls took 80 ms. Texture uploads took 12 ms and buffer uploads took 1 ms. The next useful experiment is to time the street geometry and surface generation separately.

After the timing runs, I fixed two signs at the gate. A seated driver now gets directions to the beach and sees South Gate as the district. A final drive on 0d3ffe5 peaked at 32.2 ms with full motion.

## What changed during testing

An extra oncoming lane trapped Zia’s car and blocked the delivery to the Volga. Ocean Drive now carries the seafront traffic in one direction. The lights and drivers use the same clock. A two-minute test checks both loops for progress and overlap. I also ran it from seven different points in the signal cycle.

Desktop and emulated touch checks covered the ferry, the garage, the delivery, the return from Chiefs, save recovery and the moon ending. The lighting check ran with and without floating-point render targets. Physical phones, Safari and battery use still need testing.

The street reference was Keith’s sunset boulevard image. In the local game clips dossier I used clip 02 at 1:00 for stride and weight, 02b at 0:14 for braking and reflections, and 01 at 0:02 for the warm light crossing a shaded surface.
