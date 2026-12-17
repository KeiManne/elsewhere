# Going back through Elsewhere

The player can leave home without the game keeping another copy of the timber in memory. The first trip to Port Nami now adds 1.43 MB to the download. Both changes passed on an Apple M5 running Chromium 158 on mains power with Low Power Mode off.

[The measurements](return-trips.json) list the build hashes and render sizes. The phone views use the same Mac with touch emulation. The tests below answer different questions. Counting graphics objects or recording a movie can change the time a frame takes.

## The house and the graphics card

The shadow pass was asking for a colour texture after the house had released it. Each visit left another 524,296 bytes on the graphics card. Opaque surfaces now cast a shadow without binding that texture. Cutouts still use their masks.

The [return test](arrivals.cjs) takes the map into each district and uses the exit to come back. It includes the trip from Port Nami to Melbourne, the train to New York, dinner in Chinatown and a return to Port Nami. Ten circuits of twenty changes on each layout made 400 scene changes in all.

| Back in the dunes | Textures after the first circuit | After ten | Peak graphics allocation anywhere on the trip |
| --- | ---: | ---: | ---: |
| Desktop, 1689 × 1030 | 26 | 26 | 202.4 MiB |
| Touch, 682 × 1477 | 25 | 25 | 149.6 MiB |

The peak came on the return to Port Nami. Estimates include WebGL buffers, textures and renderbuffers. They exclude the canvas and driver overhead. After muting and asking the browser to collect garbage, each run had 18 audio nodes on the first return and 14 on every subsequent return.

## From Lucky’s Garage to Flinders Street

On [the local copy of the website](web-visit.cjs), the title and first view of Sirocco took 4.83 MB. Lucky’s added 1.43 MB, down from 1.96 MB. The sky uses the part of the photograph visible from the street. The band loads as you approach Chiefs or take the cooler towards the lift.

Melbourne added 1.16 MB from Lucky’s. Taking the direct shortcut to Times Square instead added 1.34 MB. The trip through Times Square and back to Flinders Street used 2.48 MB less than the same trip before the streets shared images. Each district still releases its own decoded images. This test used a 3 MiB cache for compressed files. The [dinner test](Two-counters.md) follows the walk back from Sin Nombre with a 5 MiB limit.

The test uses gzip for the page and counts the full size of each media request. It excludes analytics, external fonts and network headers. A returning browser can also reuse files from its own cache.

With 60 ms of latency per request and a shared 20 Mbit/s connection in the test, the car door responded 389 ms after selecting Lucky’s on desktop and 457 ms on touch. Keith shut the door and earned the first stamp at 2.69 and 2.76 seconds respectively. Both runs waited for the actual prompt and used the vehicle button.

## Picture and sound

At the shop counter the [graphics test](graphics-bench.cjs) turned a 390 × 844 view on its side and back twice. The first redraw after each resize took 8.9 to 13.9 ms including a pixel readback. Neither orientation allocated extra samples for antialiasing. Those times exclude the operating system’s rotation animation.

In Times Square, listen at the carts and again when your photograph appears above the crowd. The voices are original synthetic performances. They share the café and pavement audio code so that leaving while a recording loads cancels it. The [sound check](../roam/audio.cjs) also scrolls the game out of view. Sound now stops when the picture does, and the mute setting survives the return.

The two real-time walks in Times Square reached 16.8 ms at the slowest animation frame. The recorder had a 33.3 ms gap on touch. Each recording includes the HUD and game audio.

## Gus and Lena share a computer

Gus started with an empty stamp book, finished the delivery and flew home from Alba. Over six more trips in the same tab he changed the riverbank, raced, watched the replay and visited the weather station on Vesper. His edits, four stamps and sound setting survived. After a reload Gus could still read the answer. Lena started with an empty book.

The session ran for 22 minutes and 47 seconds. Across 81,932 animation intervals, 99% took 16.8 ms or less. The longest took 50.1 ms at the start of a race. Chromium separately reported 32 long animation frames, up to 72 ms long with at most 8 ms of blocking time. The two measurements use different clocks. No video encoder ran during this test.

## First arrivals and other browsers

The largest pause came on the first desktop visit to the station with floating point targets disabled. The first frame took 1.37 seconds and one of the next twelve took 325 ms. Repeats in the same graphics environment took about 430 ms with intervals under 18 ms afterwards. The first twelve intervals stayed under 19 ms with HDR enabled on both layouts. A fresh driver cache can still delay a first visit. The return tests say little about that cost.

The local web trips through Times Square and Sin Nombre also passed in Playwright’s Firefox 159 and WebKit 27.2 on Mac. WebKit sent some desktop clicks outside the viewport even on an empty test page. I used keyboard activation on desktop and emulated taps in portrait. Physical phones, installed Safari, Windows and Linux still need separate checks.

## Starting at the station on 16 December

The station now links each room’s shaders while the next room takes shape. [Three fresh Chromium starts per layout](station-starts.json) on the M5 put median arrival at 405 ms on desktop and 406 ms on emulated touch. With floating point targets disabled, the longest gap during the fade fell from 71 to 46 ms on desktop and 66 to 46 ms on touch. One HDR touch fade took a 50 ms frame. All twelve runs stayed below 20 ms per frame after arrival.

We couldn’t reproduce the previous 325 ms pause on either build. The driver cache stayed intact.

## Playing the 16 December release

Gus could still read his letter after earning all four stamps, flying home from Alba, taking six more trips and reloading the game. Lena’s book started empty.

When you leave the house, the game waits until you see the station or take off to load the detailed exterior. That saves 5.3 MiB on the ground. In [400 scene changes](returns-16.json), every return to the dunes showed the same texture count. Desktop held 26 and emulated touch held 24.

Across the 22-minute session, 99% of 81,597 frame intervals took at most 16.8 ms. Nineteen exceeded 50 ms. Fourteen clustered in one race. Two came while leaving the track, including the longest gap of 83.3 ms, and three came in the dunes. The cause is still unclear. When we repeated the race and exit on their own, the longest interval was 33.4 ms on both layouts.

## Repeat the tests

Run these from the game repository. Use separate runs for timing and allocation counts. The morning route starts with an empty book, then spends at least twenty more minutes travelling on the same save. It finishes the current race and flight before reloading.

```sh
npm run web
node production/arrivals.cjs
EW_ROUND=1 node production/arrivals.cjs roam/index.html 1 10
EW_FALLBACK=1 node production/arrivals.cjs
node production/graphics-bench.cjs /tmp/graphics --memory
node roam/audio.cjs
mkdir -p /tmp/first-car /tmp/new-york /tmp/supper
node production/web-visit.cjs dist /tmp/first-car --link
node production/web-visit.cjs dist /tmp/new-york --nyc
node production/web-visit.cjs dist /tmp/supper --supper
EW_KEYBOARD=1 EW_BROWSER=webkit node production/web-visit.cjs dist /tmp/new-york --nyc
EW_BROWSER=firefox node production/web-visit.cjs dist /tmp/supper --supper
EW_TIMING=1 EW_MINUTES=20 node production/sirocco-reel.cjs /tmp/session morning-desk
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/finish finish-desk finish-touch
```
