# Walking back from the station garden

The warm reflection under the nursery door used to vanish in one step. Stand inside the seal, face the flight deck and look down. The white floor now reflects the same windows as you cross. Each window lights its part of the ship, even when you turn to look back. The three shadow maps together use fewer pixels than the old moving one.

The camera used to cut through the wall between the mail and the bunks. It now shortens its reach before the doorway and follows the courier through. You can hear a pair of steel bars flex under a boot at the sill.

## How to repeat the comparison

Run `node production/threshold.cjs /tmp/doorway --memory` after building. A private copy of the game places the eye five micrometres either side of 19 thresholds. It holds time and exposure still. Look both ways at eye level and again near the floor on desktop and in portrait. A second shot from the same spot checks for flicker.

In [the comparison](deck-walk-timings.json), 39 of 152 pairs used to change more than half a percent of the picture. The worst case fell from 59.29% at the nursery to 0.13% at the seal. All 1,280 walks and sprints through the crew and cantina openings cleared the jambs. The old camera crossed a wall on 528 paths.

Run [the night shift](night-watch.cjs) for the errands. Use [the recorder](sirocco-reel.cjs) with `hatches`, `ramp`, `berths` and `nursery` on desktop and touch to hear the band from the other room. The earlier recordings span two builds. The gym changed between them. All eight new walks used the same build.

The map shortcut now lets the graphics driver finish linking the hidden rooms before the game asks for their lights. Two touch entries took 463 and 476 ms including the fade. The longest frame during either entry was 33.3 ms. WebGL allocations peaked at 131.1 MiB on the emulated phone, down from 139.3 MiB. Both layouts ran on one M5 Mac. Physical phone timing and memory remain open.

The touch recording to the bunks caught a 66.8 ms gap about two seconds in. The second take topped out at 16.8 ms. With recording off, the driver linked a new shadow shader 2.28 seconds into the walk. That happened on desktop too. After preparing shadows for textured cloth at arrival, the [touch trace](deck-walk-timings.json) showed no new links on the entire walk. The trace alone cannot tell us what caused that first gap.

A later test of the cloth fix recorded a 50.1 ms frame on the return to the desert. The full trip back took 399 ms on that run. The figures above cover the earlier doorway test.

## Counting the fruit

Look for the cold boxes along the right of the hold on the way back. Their straps, vents and destination labels now show which way up the cases travel. Open the one by shuttle 03. Wait for the lid to clear the fruit, then follow the corridor to the bar. The missing mandarin sits beside the coffee. Turn to watch the band or stay with the bill. After you stand up, the case remembers where you found number twelve.

Closing the case before the lid lifts leaves the count unknown. Turning in the seat keeps the horizon level. On a touchscreen, hold the stick with one thumb and sit with the other. Release the stick and push again to stand. Try finding the fruit in the opposite order on a new profile.

Use `--section=held`, `--section=bar` and `--section=bar-first` with [the station tests](night-watch.cjs). Record the continuous walk with `mandarin-desk` and `mandarin-touch`. All ten [walks with sound](manifest-timings.json) stayed at or below 16.8 ms per frame. After fitting the new cases and counter, I repeated all 152 lighting comparisons and 1,280 camera paths. The largest change was 0.133% of the picture. Every path cleared the door. The emulated phone used up to 135.8 MiB in WebGL.

Entering from the map is slower than walking between rooms. One earlier touch run took 591 ms including the fade and had a 50.1 ms frame. On the latest build, three touch entries took 463, 453 and 470 ms. The longest frame on the way in or back out was 33.4 ms.

I also traced the walk to the bunks twice with recording off. One trace caught two long frames during Tove’s poem while I was building another local copy. The repeat ran alone and peaked at 16.8 ms. The driver linked no new shaders on either walk.

### Overlapping touches

Two sequences still lost the case on the first frame. Tap Inspect before resting the other thumb on the stick, or start turning the camera and tap Inspect while still dragging. The game now acts on the finger that leaves the button, ends that pan and waits for the next drag. Both sequences also keep the player seated at the bar.

Run `node production/night-watch.cjs /tmp/hands --section=held --touch` once per sequence. The default releases the button first. Use `--stick-first` to release the stick first, `--tap-first` to touch the button first, and `--pan-first` to start with the camera. All four passed in Chromium touch emulation.
