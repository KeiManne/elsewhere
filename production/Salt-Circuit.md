# Race the ferry

The [ten-second comparison](Salt-Circuit-crossing.mp4) lines up both jumps with the kart audio. For the full races, watch the [kart on desktop](Salt-Circuit.mp4) from 0:49 or the [bike on touch](Salt-Circuit-touch.mp4) from 0:48. The ferry sounds its horn and pulls away. Take the gold ramp on the left. Tap Space or Drift in the air and the landing gives you a boost under the Cape Alto sign. The blue ramp stays open. You can still collect the stamp at the first item box and leave.

These are local playtest recordings with the game clock running normally and sound on. The video files and images stay on this Mac.

## Racing on a phone

Tap **Start** to accelerate automatically. Steer with your left thumb and hold **Drift** with your right. Turn in to tighten the arc or steer the other way to go wider. Release when the sparks turn blue, orange or pink. Pink gives the longest boost.

Tap **Drift** on 1 for a fast start or in the air for a landing boost. Tap the item to use it. Hold **Brake / Reverse** to slow down and back up. **Free ride** keeps the **Go** pedal so you can stop to look around.

The [old touch run](Salt-Circuit-baseline-touch.mp4) and [second recording](Salt-Circuit-films-touch.mp4) show the earlier controls. At 0:06, watch how the second recording handles an item tap while the rider holds Go.

Compare the [old kart](Salt-Circuit-baseline.mp4) with the [new kart](Salt-Circuit-films.mp4). Look at the rail around 0:07. The kart used to lose much of its speed even when the tyres only brushed the rail. Now the angle decides how much speed you lose. The bike takes a harder knock. The pack can slip behind another racer for speed, pass on a clear side or brake when both sides are blocked.

In the [desktop frames](Salt-Circuit-compare.png) and [touch frames](Salt-Circuit-compare-touch.png), the earlier build is on the left. The inputs match. Items and positions diverge as the race unfolds.

I used [Nintendo’s drift and jump stills](https://www.nintendo.com/us/gaming-systems/switch-2/featured-games/mario-kart-world/items-and-techniques/) to study the front wheels and the rider’s pose. Keith’s kart image guided the gloss on the body and the softer highlights on the tyres. In his driving study 02b, watch 0:14.75 to 0:17.25 for the reflections on the road and the delay between the hit and the camera catching up. The circuit now throws spray behind the tyres and leaves the road glinting under the pack.

## The blue ghost

Pick **Race again** to change rides or try **Pro rivals**. The blue ghost shows the fastest lap saved on this profile. **Watch best lap** follows that driver alone. Pause, resume or return to the grid without changing your record. Older laps keep their line and time. New laps also remember drifts, spins, boosts and shields.

The fixed clock gave the same results with keyboard and emulated touch, with motion on and reduced.

| Ride | To the line | Lap one | Lap two | Race |
| --- | ---: | ---: | ---: | ---: |
| Kart | 0.54 s | 31.64 s | 29.60 s | 1:01.78 |
| Bike against Pro rivals | 0.52 s | 28.73 s | 28.18 s | 0:57.43 |

The films use the browser clock and a different input sequence. The test uses all six items and both ramps. It also takes a knock against the rail, calls for rescue and watches a replay to the finish. Leave through Desert during a paused replay. On return, the grid should show your last ride, settings and record. The test checks the results and playback controls at 320 by 568, 390 by 844 and 844 by 390.

## The tunnel exit

At 0:12 in the desktop race, Keith leaves the dark tunnel beside another racer and the road jumps straight to daylight. The columns need a softer band of reflected light at the mouth. The best shot for a later edit is the bike crossing below the skiff at 0:51. Keep the horn and the landing sound.

## The cost of changing scenes

The [timing log](salt-circuit-timings.json) covers six final runs on an Apple M5 using Chromium and Metal. The Mac was on mains power with Low Power Mode off. The 95th percentile interval between animation frames was 16.7 ms in both full races. Returning to the desert took one frame of 283 ms on desktop and 317 ms with touch emulation. Check the cost of rebuilding the desert before changing the racing camera. A real phone still needs a run, including a speaker check. Both recordings have game audio and peak below full scale.

The median map entry from the valley increased from 113.3 to 129.5 ms across three runs per build. Once the grid appeared, the median frame took 3.1 ms including a pixel readback. One earlier entry took 1,056 ms. Six later entries stayed below 141 ms. I couldn’t reproduce that spike.

A separate test went directly from the desert to the grid. The browser linked 24 shader programs, up from 20. The median time in shader calls rose from 37 to 51 ms, including driver waits. About 70 ms passed before the first graphics resource call. Profile scene teardown and construction separately, then check which materials need their own program. Keep the ferry visible as you test.

## Repeat the checks

Run these from the repository root. Set FFMPEG to the local executable if it is outside the shell path. Use a fresh recording folder each time. Run the timing checks on their own.

```sh
npm run build
npm test
node roam/audio.cjs
node roam/inventoryControls.cjs
node production/salt-circuit.cjs /tmp/elsewhere/salt
node production/salt-circuit.cjs /tmp/elsewhere/salt-steady --steady
node production/sirocco-reel.cjs /tmp/elsewhere/race-films kart-desk bike-touch finish-desk finish-touch bike-desk kart-touch
node production/measure.cjs roam/index.html 3
node production/avenues.cjs roam/index.html 3 circuit
```
