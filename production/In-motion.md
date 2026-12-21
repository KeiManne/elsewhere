# Rematches on the Mac

See [Swanston to Alba](Swanston-to-Alba.md#the-long-race) for the 21 December follow-up with the new steering animations and the return to the desert.

On 20 December 2026, Brave completed 18 races in 22 minutes on an M5 Mac. The test alternated between the kart and bike, used items and watched each replay with music enabled. We left one more race with the engine running to check that the sound stopped.

| What we measured | Result |
| --- | --- |
| Longest gap between racing frames | 333.3 ms across 63,794 frames |
| Gaps over 50 ms during racing | 23 |
| Shaders linked during racing | 0 |
| Race sounds left looping between races | 0 |
| WebGL memory at the start of a race | 141.1 MiB before, 101.7 MiB after |
| Average triangles drawn per frame at 27 points on the course | 625,403 before, 462,238 after |

Brave drew 99% of racing frames within 16.8 ms of the previous one. The longest delay came in race 12, when 13 frames exceeded 50 ms. Brave logged display timing errors during that race and macOS used more swap space. We couldn’t isolate the cause.

In a separate test we left mid-race 12 times. We tried the map, mute, scrolling the game off screen and the browser’s Back button three times each. Each time the race resumed before we left for the desert. In the desert, tracked WebGL memory held at 159.21 MiB. JavaScript used 36.6 to 43.7 MiB after garbage collection. No race sounds kept looping in the desert.

Back adds a page to the test and affects the memory readings. Even on an empty page, the browser counted 27 more event listeners each time we went back. We repeated the 12 trips without Back and counted 132 listeners after the first trip and 133 after the last.

The browser released all 12 old garage screens. An early test kept each screen in memory by holding a reference to it. The revised test checks that the browser can collect each screen after the player leaves.

The first appearance of the blue ghost car stalled a cold run for 300 ms. The ghost, boost and smoke now load on the grid. The game prepares the crowd noise over several frames before you accelerate.

One earlier Brave test closed during its second race without reporting a cause. A separate run timed out in race eight when the Mac slept with the lid closed. We haven’t reproduced the reported laptop freeze.

Including the initial load and the trip to the grid, peak WebGL storage held at 174.9 MiB in both builds. The [measurements](motion-timings.json) separate the loading screen and the countdown from the race. Brave ran at 60 Hz with a 2560 × 1390 viewport. We compared graphics memory in two separate offline Chromium runs. Those figures cover tracked WebGL resources alone. The refresh rates above 60 Hz and phone inputs came from simulations.

Chromium finished two more races with touch controls on a simulated 844 × 390 screen. We slowed the CPU to one sixth of normal speed. Across 7,042 racing frames, 3 gaps exceeded 50 ms. The longest was 166.6 ms. The GPU still ran at Mac speed. Returning to the desert took 2.85 seconds between the last view of the circuit and the first view of the desert. The same transition took 0.7 seconds on the Mac at normal speed.

## Walking through the crowd

At eight locations in Melbourne and Times Square, the old build recorded 326 samples with two pedestrians closer than 36 cm. The new one recorded none. We sampled every four game ticks. Two walkers in the same encounter can count more than once.

On North Pier, watch what happens to Pia’s ice cream and read the sign at the counter. In Melbourne, head down to the lifebuoy by the Yarra and walk towards the gulls. At the red steps in Times Square, pass close to someone looking at their phone.

## Repeat the checks

Compare `169c244` with `642f47b`. Run these commands from the game folder with the soundtrack files in place. The racing tests use Chromium unless you set `BROWSER_BIN` to a local Brave executable.

```sh
npm test
npm run web
WIDTH=2560 HEIGHT=1390 DPR=1 node production/circuit-endurance.cjs dist /tmp/elsewhere-races 18
ALLOC=1 WIDTH=2560 HEIGHT=1390 DPR=1 node production/circuit-endurance.cjs roam/index.html /tmp/elsewhere-race-memory 1
ALLOC=1 WIDTH=2560 HEIGHT=1390 DPR=1 node production/circuit-endurance.cjs dist /tmp/elsewhere-return 12 --returns
TOUCH=1 CPU=6 WIDTH=844 HEIGHT=390 DPR=2 node production/circuit-endurance.cjs dist /tmp/elsewhere-touch 2
node production/phone.cjs dist /tmp/elsewhere-after-racing --landing
```

Leave memory tracking off for timing runs. Asking the graphics driver for its current state can delay a frame.
