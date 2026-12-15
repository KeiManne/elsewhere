# Through the cloud to Vesper

Take off from home at dusk. Watch the stripe on the left wing as it crosses the cloud shadow. The skiff used to stay bright underneath the bank. Its engines went quiet 130 metres above the ice.

[Cloud Lab](https://github.com/lovisdotio/cloud-lab) gave us a way to check the light. Trace a ray from the skiff to the sun through the same drifting clouds you see from the cockpit. The same wind moves the shadow. Watch the wingtips leave two short trails that bend with the climb. Listen for the engines winding down, the feet touching the ice and the wind picking up. Read two entries at the mast and go back up through the bank.

The [weather in No Man’s Sky](https://www.nomanssky.com/worlds-part-i-update/) was the reference for distinguishing the warm climb from the ice. I looked at [how Tailfin follows clouds across frames](https://github.com/felixpy/tailfin/blob/main/src/atmosphere/clouds/cloud-history.ts). Here each frame uses the current view. The clouds render at half the width and height. The skiff and the edges of the mountains keep the full pixel count.

## What changed on this Mac

[Timings](cloud-walk-timings.json) include three runs on High with a GPU readback after each frame. The numbers below are medians in milliseconds on an Apple M5. Each run starts with a separate cold frame.

| Route | Desktop before | Desktop now | Portrait before | Portrait now |
| --- | ---: | ---: | ---: | ---: |
| Climb from Sirocco | 6.1 | 5.4 | 3.1 | 2.7 |
| Descent to Vesper | 3.1 | 2.4 | 1.7 | 1.4 |

Run `node roam/flightBench.cjs roam/index.html --bands --memory` with `EW_GRAPHICS=high`. Try `--touch`, then add `--clear` to skip the cloud draw. The extra layer brought peak portrait allocations over the ice from 129 to 131 MiB. The counts stayed steady from the second through the tenth return. Balanced and Performance use fewer samples. Browsers without floating point targets draw straight to the screen.

## The whole trip

Run `node roam/approach.cjs /tmp/ice --motion --icing`. Try `--turns` and `--retune` separately. Check the wing edges, cancel a landing and reverse during boarding. Record `crosswind` and `homebound` on desktop and touch with [the reel script](sirocco-reel.cjs).

All four new trips stayed within 33.4 ms between game frames. One portrait launch logged a 58 ms browser task. The earlier 133 ms gap on the flight home did not recur. Check both on a physical phone. Portrait used touch emulation here.

The capture clock pauses while reading the letter. It also missed occasional frames during play. For the launch film, retake the low bank over the ice, the reflection at touchdown and the view of home above Alba’s ridge.
