# Auto graphics on a phone

Auto now reduces resolution when a phone struggles to keep up. You can still choose High, Balanced or Performance. A steady 30 Hz keeps the current setting.

We [measured each change](mobile-timings.json) with touch emulation on an Apple M5. Chromium, WebKit and Firefox passed all 26 gameplay checks, including touch flight and movement in the gym. The rotation tests covered screens from 320 to 820 pixels wide.

Heat and battery drain remain untested. We need a physical iPhone and Android phone to measure those and check whether the browser keeps the game open during extended play.

| Test | Before | After |
| --- | ---: | ---: |
| First reduction in resolution at a simulated 20 frames per second | 5.1 s | 2 s |
| Port Nami frame interval at the 95th percentile, 60 Hz and sixfold CPU slowdown | 33.3 ms | 16.8 ms |
| Longest interval in three landings by Salt Circuit | 83.3 ms | 16.8 ms |
| Peak graphics allocation on a return to Afterglow | 177.7 MiB | 118.7 MiB |
| Peak graphics allocation approaching Alba | 162.6 MiB | 149.3 MiB |

The old setting could change without reducing the work. On a 430 by 932 screen with a pixel ratio of three, the browser still drew 752 by 1631 pixels after the first adjustment. Auto now applies the screen limit first and starts at 696 by 1508. In a sustained 20 fps simulation it reaches Balanced after two seconds and Performance after four. An isolated pause counts for at most 100 ms.

## Transfer size and district changes

The public site served 4.68 MB across 11 files before the player could steer. That uses gzip and excludes analytics. The local estimate grew by 2,715 bytes, about 0.7 KB above the [increase we aimed for](Afterlight.md).

We also tested a shared 20 Mbit/s connection with 60 ms latency and no CPU slowdown. From tapping the garage shortcut on the map, it took 0.94 seconds to start opening the car door. The first stamp appeared at 3.23 seconds. That trip added an estimated 1.43 MB.

We measured six stops in Chromium, starting 850 ms after each arrival. With the CPU slowed sixfold, the first run had two pauses in Port Nami. The longer took 83.3 ms. On a repeat the longest interval across all stops was 16.8 ms. Map jumps took more time. The slowest took 2.65 seconds from Port Nami to the station.

## Graphics memory at Afterglow and Alba

Keith could be at the Afterglow till and the game would already be preparing Boris’s penthouse. It now waits until he approaches the lift unless he’s carrying the cooler. A full delivery peaked at 154.4 MiB of tracked graphics allocations. The [meter](allocations.cjs) excludes browser buffers and driver overhead.

Alba’s landing scene now shares the two moon maps with the ship. That brought the six-minute trip below our 160 MiB target, with a peak of 154.3 MiB. In a separate test, graphics resource counts stayed flat from the third flight home through the tenth.

We also kept the first mobile build open for 23 minutes and 46 seconds. Over six returns, the median stayed at 111.5 MiB in Port Nami and 50.6 MiB in Blossom Vale. Salt Circuit ranged from 89.4 to 89.6 MiB. Reloading into the second mobile build preserved the letter and all four stamps. A new player started with an empty book.

## Why landing beside Salt Circuit caused a pause

On the second mobile build, six of 82,860 intervals exceeded 50 ms. Two came mid-race at 166.6 ms and 116.8 ms. The other four came at touchdown beside Salt Circuit.

Landing in open desert was smooth. Near the race gate the game was rebuilding the track just as steering returned. It now builds the harbour in stages and paints the asphalt in bands. It reuses the angle of the road for each arch.

In the final build, the longest interval on a round trip to Vesper from the race gate was 33.4 ms. We repeated the three short landings in the table with the CPU slowed threefold. The maximum held at 16.8 ms. The [race test](salt-circuit.cjs) also reproduced the same lap times, finishes and items on the kart and bike.

## Six returns on the release build

The offline game ran for 23 minutes and 14 seconds in one tab at 390 by 844 with a pixel ratio of three. We kept sound on and left graphics on Auto. After six trips the letter and all four stamps survived a reload. A second player saw an empty book.

Of 83,541 intervals between animation callbacks, 99% took 16.8 ms or less. Ten exceeded 50 ms. Seven fell within 300 ms of a district change. The longest gap was 83.3 ms in the station. Across the six returns from Vesper the longest gap around touchdown was 50 ms.

Chromium also reported 41 long animation frames. That measure counts time spent processing a frame. The intervals above use the difference between consecutive timestamps in the first column of `trace` in `morning-touch.json`.

## Replay commands

Use a fresh output directory for each run. Measure allocations separately because counting them can slow a frame.

```sh
npm run build
for engine in chromium webkit firefox; do EW_BROWSER=$engine node roam/smoke.cjs; done
site=../../mockups
EW_CPU=6 EW_DWELL=6500 node production/phone.cjs "$site" /tmp/phone-time
EW_DWELL=2300 node production/phone.cjs "$site" /tmp/phone-draws --draws
node production/phone.cjs "$site" /tmp/phone-wide --memory --landscape --rooms
EW_BROWSER=webkit EW_WIDTH=390 EW_HEIGHT=844 node production/phone.cjs "$site" /tmp/phone-rotate --rotate --memory
EW_DWELL=1200 node production/phone.cjs "$site" /tmp/phone-landing --landing
node production/salt-circuit.cjs /tmp/phone-race --radio
node production/graphics-bench.cjs /tmp/phone-modes --memory
node production/web-visit.cjs "$site" /tmp/phone-boot --slow-start --link
EW_TIMING=1 EW_DPR=3 EW_CPU=3 node production/sirocco-reel.cjs /tmp/phone-walk reprint-touch lobby-touch flask-touch
EW_TIMING=1 EW_DPR=3 EW_MEMORY=1 node production/sirocco-reel.cjs /tmp/phone-shop reprint-touch lobby-touch checkout-touch
EW_TIMING=1 EW_DPR=3 EW_MEMORY=1 EW_MINUTES=20 node production/sirocco-reel.cjs /tmp/phone-memory morning-touch
EW_TIMING=1 EW_DPR=3 EW_MINUTES=20 node production/sirocco-reel.cjs /tmp/phone-trip morning-touch
```
