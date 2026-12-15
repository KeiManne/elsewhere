# Salt spray at the harbour

Take the bike and follow the pack through the first bend. Watch the wheels of the rider ahead. Halfway along the waterfront the right tyre hits a wet patch while the left stays dry. You can see the track it leaves and hear the tyres hiss. The marks fade as the water runs back.

The first version threw yellow diamonds off the kart. The rear tyre on the bike could sink 56 mm through the road in a wheelie. I used [Nintendo’s comparison of one course in different weather](https://www.nintendo.com/en-gb/News/2025/May/Ask-the-Developer-Vol-18-Mario-Kart-World-Chapter-2-2832717.html) for visibility in a pack. The shallow pool at 0:16 to 0:20 in Keith’s first Afterlight study helped me judge how often sunlight should break up on the road.

## What to check at speed

The tyre, the sound and the road now use the same map of wet asphalt. Spray from the six vehicles shares one draw call. Watch the shadow move away from the front tyre as the bike lifts. The back wheel stays planted. Over 496 combinations of lean and pitch the largest gap was 2.6 mm.

On a narrow screen an unclaimed box used to cover the rider’s right side at 16.60 seconds. The glass and lettering now fade as the camera passes through them. The pickup distance stays the same.

Both layouts finished a two-lap race in 57.43 seconds on the same inputs. The [circuit test](salt-circuit.cjs) covers all six items, the bike and kart, contact, recovery and replay. Run it again with `--spray` and `--spray --bike` for the harbour views.

I [recorded each vehicle](brine-timings.json) on an M5 Mac with sound and the usual controls. With both desktop and simulated phone input, 95% of frames arrived within 16.8 ms. The longest gap was 33.3 ms on the bike in portrait. The recorder missed images for up to 150 ms in that run. The two short comparison clips avoid those gaps. A physical phone still needs a separate test.

## Free ride

Pick your driver and vehicle on the grid. Press E or tap **Free ride**. You have the course to yourself. Keep left at the marina for the gold ramp or stop at the last arrow before it. Drag to look out across the bay. On a keyboard, J and L turn the camera. The mail boat keeps sailing while you watch.

Choose **Back to grid** to race. If you kept your thumb on Go, lift it and press again when you’re ready. Hit an item box in the race for the stamp.

I took both vehicles past the finish twice on a fresh profile. Free ride left the stamp count, fastest lap and replay untouched. I tried the route back from Inventory and the button on the road. The next race still awarded the stamp. I also tried going back with a thumb on Go. The grid waited for me to release it.

A driving hint covered Free ride in portrait. I moved the button between the steering pad and Go. Run `node production/salt-circuit.cjs /tmp/coast --cruise` for the four touch layouts and desktop. Record `freeride-desk freeride-touch` with [the normal-speed recorder](sirocco-reel.cjs).

The first parked camera cut the bike off on a phone. I checked the new framing through a full turn beside the rail and under the tunnel roof. In both [recorded drives](free-ride-timings.json) the longest game frame took 16.8 ms on the M5. The recorder missed two frames near the start of the emulated phone drive. The desktop recording kept every frame.
