# The last turn into Alba

[Watch the flight from the house](Alba-desk.mp4) or [take the same trip in portrait](Alba-touch.mp4). At about 26 seconds, watch the far ridge come into focus under the left wing. Listen for the fans winding down as the landing gear takes the weight. Both recordings show the ending.

[Compare the views](Alba.html) from the earlier and current builds. These three files stay on the development Mac. I recorded the [frame timings](alba-timings.json) in Chromium on an Apple M5, from the walk across the living room to the flight back through the clouds. The phone is emulated. Across the two 66-second recordings the longest gap between frames was 33.3 ms on desktop and 16.8 ms in portrait.

## What changed

The old landing started over the same hill from every point in orbit. The skiff now turns from its current position towards the coordinates on the letter. Pull up during the turn to stay in orbit. You can try again or fly home.

In the first recording, the ground changed in a single cut. The orbital map now moves with the camera while the ridges come into view. You can still see some of the smaller craters change shape. The landing site has its own terrain, which meets the map of the whole moon during the last few seconds of the flight.

Look at the shadow under the boulder in [NASA’s Apollo 17 photograph](https://science.nasa.gov/resource/harrison-jack-schmitt-busy-on-the-moon-apollo-17/). The split rock beyond the letter casts a similar shadow. The [lighting bake](../roam/surfaces/README.md#flight) follows the sun over the entire basin. The skiff casts its own shadow as it lands.

## Repeat the trip

Run `npm run build`, then `npm test`. The flight test covers 324 outward journeys. A second set flies to Alba from 81 pads at two speeds, cancels 54 approaches and checks all 162 returns. An extra test puts the skiff in full eclipse behind Alba. It checks that the cockpit comes back into sunlight before the landing. At 60 simulation steps per second, the largest camera turn was 2.94 degrees and the skiff travelled at most 10.75 metres in a step.

Run `node production/sirocco-reel.cjs /tmp/alba homebound-desk homebound-touch` to record both flights. The test starts with four stamps. It checks the answer again after landing back in the dunes and reloading. Add `--retune` to the approach test to change the camera settings in orbit and land from the rear view. Use `node roam/approach.cjs /tmp/crater --touch --motion --low` to try the route without floating point render targets. The physical phone test is still open.
