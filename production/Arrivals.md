# Getting into the four worlds

The longest pause on the way into Port Nami fell from 313 to 47 milliseconds on the test Mac. For the hangar it fell from 280 to 46. The game used to wait for the screen to fade before it built the destination. Now it starts building when you choose a world.

[Play the offline build](Arrivals-offline.html) or watch the local recordings on [desktop](Arrivals.mp4) and [emulated touch](Arrivals-touch.mp4). The short cuts stop before the ending. The [full desktop trip](Arrivals-full.mp4) and [full portrait trip](Arrivals-touch-full.mp4) include the return to the Vale.

## Where the time went

In one instrumented desktop run, the browser spent 84 ms on shader calls and 47 ms on texture uploads as the city opened. In the hangar those calls took 74 ms and 8 ms. These timings include time waiting for the graphics driver. They don’t isolate the time the GPU spent drawing.

The station also used to rebuild the bevels on every panel it copied. Copying the finished geometry took 4.8 ms instead of 8.9 ms in the assembly test. All 145 geometry buffers matched byte for byte.

## Five paired runs per route

Each cell shows the median before and after in milliseconds. The pause is the longest gap between animation callbacks from the click until the destination appears. The last column includes the fade. The first frame can be part of a skippable introduction.

| Destination | Desktop pause | Touch pause | Desktop time to first frame |
| --- | ---: | ---: | ---: |
| Port Nami | 313 → 47 | 299 → 42 | 475 → 291 |
| Blossom Vale | 112 → 30 | 104 → 33 | 274 → 191 |
| Salt Circuit | 167 → 40 | 154 → 42 | 329 → 180 |
| Hangar | 280 → 46 | 262 → 41 | 442 → 243 |
| Keith’s house | 132 → 28 | 119 → 38 | 296 → 185 |
| Launch for Alba | 235 → 36 | 210 → 35 | 398 → 215 |

I ran five pairs per route in Chromium on an M5 Mac on battery. I ran the earlier build first on odd pairs and reversed the order on even pairs. The game ran offline with sound and normal motion. Each pair started with a fresh browser for each build. The Mac emulated a 390 × 844 touch screen.

The [individual readings](arrival-timings.json) compare `d7c815e` with `9a1bcc8` for the world choices and `43dbbc9` for the last two trips. The first set used fresh saves. The second started with four stamps. One of the 60 new entries exceeded 50 ms. It took 55 ms.

## The whole trip

An automated player started as Gus, earned the four stamps, read the envelope at home and flew to Alba. The recorder ran at normal speed with sound and the controls visible. After the return trip, I checked Gus’s progress on reload and started as Lena with an empty book.

| Longest interval in the recording | [Morning build](Morning.md) | After the safety fixes in `8b5f0b0` |
| --- | ---: | ---: |
| Desktop | 366.7 ms | 50.0 ms |
| Emulated touch | 266.6 ms | 33.4 ms |

Seven frame gaps exceeded 50 ms in each morning recording. None exceeded that threshold in the new takes. The hangar still hit 50 ms on desktop. Some earlier tests ran together. Use the paired figures above to judge the individual changes.

## What a cancelled trip leaves behind

Driving past the circuit used to select a driver. You could also tap the launch button under the fade on the way to town. Both checks failed before the fix. The controls now wait for the new scene and a preview can only read a save.

I forced a canvas allocation to fail once on the road into town, during the shuttle flight and while skipping it. The game recovered in each case. In a separate run without floating point render targets, I forced WebGL to lose its context. The player’s name and first stamp survived the reload.

The desktop and touch runs each visited the four worlds ten times through the menu. The browser reported the same graphics object counts at each destination on visits two through ten. After muting and collecting garbage at the hangar, the audio graph held at four nodes across those nine visits. This test measures object counts. It can’t tell us peak memory use on a phone.

## Repeating the checks

Run these commands from the game repository after installing its locked dependencies. Use a new output folder for the recording. The video script needs FFmpeg.

```sh
npm run build
npm test
node production/arrivals.cjs roam/index.html 5
EW_MAIL=1 node production/arrivals.cjs roam/index.html 5
node production/arrivals.cjs roam/index.html 1 10
EW_FALLBACK=1 node production/arrivals.cjs
node production/arrival-safety.cjs
node production/avenue-return.cjs
node production/sirocco-reel.cjs /tmp/elsewhere-ride morning-desk morning-touch
```

Chromium and Firefox passed the opening checks. WebKit passed with keyboard and simulated touch. Desktop WebKit missed clicks even on an isolated button, so repeat the mouse test in Safari. Physical phones, Windows and Linux still need the [device checks](Release.md).
