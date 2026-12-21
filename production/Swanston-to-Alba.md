# Swanston to Alba

The stop cord is the easiest way to check this build. Choose **Tram stop** on the Melbourne map and board the northbound tram. Pull the cord for Town Hall. Your fingers should close around it, the cord should bow and the red sign should light up. Listen for two strikes of the bell. As the tram slows, watch the standing passenger’s wrist stay with the strap.

Version C took the detail in the third tram study into each world. We started where an object meets a hand, a surface or another moving part. At Town Hall the open tram doors frame the name of the stop. The smaller display beside it tells you where the tram goes next.

## What to try

* Walk up the steps under the clocks at Flinders Street. Check where the soles of passing shoes meet each step. Turn around to see the light catch the bronze.
* In South Beach, climb the stairs to Fastlane. At Pier 8, stand beside the gangway long enough to see the end follow the ferry deck. Put a record on at Chiefs and follow the needle across the groove.
* Try to pick up a coffee in boxing gloves at Integr8. Pick up the cooler in the basement. At the Volga table, follow the ball all the way to the number the dealer calls.
* In Times Square, cross from the rain into the pool of light under the theatre. Stop for a taco in Melbourne and watch the ice shift as the glass moves.
* Look at the pressure gauge at Saltwell, knock on Rook’s crate and watch the vent. Take the cart down the valley mine. At the race start, steer hard enough to see both hands follow the wheel.
* Pull a drink at the station, open the seed drawer and send a postcard. The ink stays on the card as the rollers carry it away.
* Fly to Mercury and extend the sunshade. Try the valve on Venus and check the rover on Mars. Read the weather report on Vesper. Land on Alba, look for your name on the letter and head home to wind the planetary clock.

## What we measured on 21 December 2026

We ran these tests on a Mac. For the phone runs we emulated touch input, screen size and pixel density in the browser. The Mac’s graphics chip still did the drawing, even when we slowed the browser’s main thread.

The first release passed 27 checks, including beta tests in Chromium, Firefox and WebKit. We ran seven more checks after changing the platform signs. Those covered all 422 unit tests, the Melbourne download, quick travel and four tram trips across the site and offline build.

How long between frames? In Chromium, the longest interval across 15 visits and 3,046 samples at normal speed was 16.8 ms. We timed the settled views separately from travel.

With the CPU slowed sixfold, Times Square was the busiest stop. On battery power, one trip through the city recorded 40 frame gaps over 50 ms in the square. The 95th percentile was 66.7 ms. We repeated the trip straight from the desert on the previous build and on Version C. Both measured 33.4 ms at the 95th percentile. The longer route still needs testing on a physical phone.

The full tram ride and the shortcut to Town Hall both peaked at 159.3 MiB, just under our 160 MiB target. Fastlane reached 157.76 MiB with the projector running. These figures cover the graphics buffers, textures and render targets we tracked. A phone also needs memory for the browser, video decoding and the operating system.

The download check counted 4,850,063 compressed bytes through the opening desert view, 7,719,103 through Southbank and 8,027,893 on the tram platform. These are cumulative estimates for one scripted route through the game’s web package. The test counts each same-site game file once. Music, later conversations and visits to other districts increase the total.

## The long race

Brave completed six races at 2560 × 1390 with music and replays. Chromium completed two more at 844 × 390 with touch controls, a pixel ratio of two and sixfold CPU slowdown. The 21,237 Brave racing intervals and 7,045 Chromium racing intervals each stayed within 16.8 ms. We also interrupted four races for the map, mute, scrolling away and the browser’s Back button. The race audio stopped after each exit.

The transition back to the desert held the last 3D frame under the fade for 467 ms in Brave and 1.77 s in the slower test. We haven’t reproduced the whole laptop freezing. See [the longer race test](In-motion.md) for the earlier display and memory observations.

## Run it again

From the game repository, build the web package and the standalone file with the same soundtrack. Use a fresh output directory for each run. Keep screen recording and video encoding off during timing tests.

```sh
out="$(mktemp -d)"
npm run web
npm test
node roam/audio.cjs
node production/street.cjs "$out/boarding" melbourne --boarding --memory
node production/street.cjs "$out/ride" melbourne --tram --stop --memory
node production/street.cjs "$out/skip" melbourne --tram --stop --skip --memory
node production/street.cjs "$out/office" studio --memory --cycles --pit
EW_SITE="$PWD/dist" node production/quick-travel.cjs "$out/map" --web --memory
EW_SITE="$PWD/dist" node production/solar-tour.cjs "$out/flight" --fields --web
node production/solar-tour.cjs "$out/reduced" --fields --reduce
node production/web-visit.cjs dist "$out/download" --melbourne
EW_DWELL=3400 node production/phone.cjs dist "$out/play" --draws
EW_DWELL=3400 node production/phone.cjs dist "$out/rooms" --rooms --draws
EW_CPU=6 EW_DWELL=4600 node production/phone.cjs dist "$out/slow" --rooms
EW_CPU=6 EW_DWELL=9100 EW_STOPS="dunes nyc" node production/phone.cjs dist "$out/square" --rooms
TOUCH=1 CPU=6 DPR=2 WIDTH=844 HEIGHT=390 node production/circuit-endurance.cjs dist "$out/races" 2
```
