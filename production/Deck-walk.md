# Walking back from the station garden

The warm reflection under the nursery door used to vanish in one step. Stand inside the seal, face the flight deck and look down. The white floor now reflects the same windows as you cross. Each window lights its part of the ship, even when you turn to look back. The three shadow maps together use fewer pixels than the old moving one.

The camera used to cut through the wall between the mail and the bunks. It now shortens its reach before the doorway and follows the courier through. You can hear a pair of steel bars flex under a boot at the sill.

## How to repeat the comparison

Run `node production/threshold.cjs /tmp/doorway --memory` after building. A private copy of the game places the eye five micrometres either side of 19 thresholds. It holds time and exposure still. Look both ways at eye level and again near the floor on desktop and in portrait. A second shot from the same spot checks for flicker.

In [the comparison](deck-walk-timings.json), 39 of 152 pairs used to change more than half a percent of the picture. The worst case fell from 59.29% at the nursery to 0.13% at the seal. All 1,280 walks and sprints through the crew and cantina openings cleared the jambs. The old camera crossed a wall on 528 paths.

Run [the night shift](night-watch.cjs) for the errands. Use [the recorder](sirocco-reel.cjs) with `hatches`, `ramp`, `berths` and `nursery` on desktop and touch to hear the band from the other room. The earlier recordings span two builds. The gym changed between them. All eight new walks used the same build.

The map shortcut now lets the graphics driver finish linking the hidden rooms before the game asks for their lights. Two touch entries took 463 and 476 ms including the fade. The longest frame during either entry was 33.3 ms. WebGL allocations peaked at 131.1 MiB on the emulated phone, down from 139.3 MiB. Both layouts ran on one M5 Mac. Physical phone timing and memory remain open.

The touch recording to the bunks caught a 66.8 ms gap about two seconds in. The second take topped out at 16.8 ms. With recording off, the driver linked a new shadow shader 2.28 seconds into the walk. That happened on desktop too. After preparing shadows for textured cloth at arrival, the [touch trace](deck-walk-timings.json) showed no new links on the entire walk. The trace alone cannot tell us what caused that first gap.

Watch the freight on the right at five seconds on the return walk. The repeated barcodes still give away the stack.
