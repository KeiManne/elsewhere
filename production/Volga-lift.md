# The lift at the Volga

Park outside the Volga with the pink cooler. Watch the two halves of the brass sun meet as the doors close. The motor picks up the load. You hear the band through the doors before you see the singer. From the street to the penthouse, the same two panels travel with you.

I used [Manchester Unity’s lobby](https://manchesterunitybuilding.com.au/gallery/) to study bronze against pale stone. At Boris’s desk I used [the doorway lighting test](Afterlight.md#where-to-look-next). Watch the shadow follow the lid as he opens the cooler. The green leather picks up a little red under the small one as he lifts it. You can move the camera during the handover or turn off camera motion altogether.

## Why the return looked wrong

For one frame, the camera showed the street before the doors opened. Now it waits behind the closed doors. In the portrait view the car roof could also cover the player’s chest. The camera lifts just enough to see over parked cars. Walk south along the kerb and brush the bumper. You can slide past an angled car, but you still stop if you walk straight into it.

The [measurements](volga-lift-timings.json) compare the last frame in one room with the first in the next. The test samples the red, green and blue values of every 83rd pixel in the game canvas. On the way down, the average change fell from 26.89% to 0.34% on desktop and from 32.63% to 0.32% in portrait. The heads-up display is separate.

## What still needs checking

On the first two desktop recordings the game paused after the cooler pickup for 317 ms and 250 ms. Chromium reported no long script at that point. In a separate trace Chromium submitted 21 shader programs for the room while the player was still in the shop.

In the next test the Mac was on battery power. Chromium ran at 30 Hz. With the recorder off, both trips from Lucky’s through Afterglow to Volga and back to the street ran with a maximum gap of 33.5 ms between frames. The shorter recordings start with the cooler at the lift, so they skip the shop. Chromium ran those at 60 Hz with a maximum gap of 16.8 ms on both layouts. The touch runs use phone emulation on the same Mac.

On mains power I repeated the desktop pickup and the full drive at 60 Hz, first without recording and then with it. The widest gap between game frames was 16.8 ms across all four runs. The recorder did miss frames. Its longest gap was 183 ms during the short test and 50 ms on the full trip. I couldn’t reproduce the pause in play or pin down its cause.

## Play it again

Build with `npm run build`. Run `node production/street.cjs /tmp/volga lift --seam` for the frame samples. Run `node production/delivery.cjs` for both visits and add `--handoff` to interrupt the gift. Repeat with `--reduce`.

Set FFMPEG to the local executable. Run `node production/sirocco-reel.cjs /tmp/volga-film lobby-desk lobby-touch` for the lift and the gift on a saved delivery. Use `volga-desk volga-touch` for the full drive. Add `EW_TIMING=1` to keep the game audio and skip video capture.
