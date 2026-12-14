# Two ways off the sand

[Drive through South Gate](Clearance-south-desk.mp4) from 0:20. Keep driving. Even with the wheel straight, a car coming in from the left used to clip the garage just as the camera swung back behind the driver. Another 18 cm of clearance fixed it. On the [narrow screen](Clearance-south-touch.mp4), watch the right wall of the arch. The spire that poked through it now stands outside the wall. [Compare the four views](Clearance.html).

The [orchard rider](Clearance-orchard-touch.mp4) takes the right shoulder. The skiff follows the terrace down to the path. Before this change you could pass through the hill. [Ride down the middle](Clearance-orchard-desk.mp4) and back to check where the steering gives way to walking.

## How long the cut takes

The city stays out of the desert. Once the skiff passes the arch, the graphics driver prepares the street while the game builds the cars. The first people on screen are ready at the crossing. The others arrive a frame apart. The shop stays hidden until its shelves and lighting are ready.

The [two crossings](clearance-gate.json) took 243 and 280 ms to reach the first street frame on the M5. The [previous pair](after-rain-gate.json) took 360 and 365 ms. The 250 ms target still needs work. The new car arrived at 76 km/h both times. A separate test kept the throttle down past Lucky’s, stopped at Afterglow and walked to the counter on a returning player’s save.

The [timings](clearance-intervals.json) include earlier attempts. In one drive the picture held twice as the shop loaded. The gaps were 150 and 200 ms. In the final recordings the longest gap was 33.2 ms on desktop and 33.3 ms at phone width. The phone layout ran in Chromium on the same Mac. A separate run with the CPU slowed by a factor of two took 445 ms to cross. Test a physical phone before judging that pause.

Repeat the [route checks](After-Rain.md#repeat-the-checks). The local films and gallery use the player camera. The two JSON files travel with the source.
