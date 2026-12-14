# Home before dark

[Look round the house](Letterlight.html). Stand by the couch and look at the blanket where it catches on the seat. Turn towards the window. Light from the side blinds crosses the album and the coffee. Come back after reading the letter and watch the reflection in the window as you move.

The [desktop recording](Letterlight-desk.mp4) and [portrait recording](Letterlight-touch.mp4) follow the same delivery from the house to Alba and back to Sirocco. Both include the ending. The gallery and recordings live beside this file on the test Mac.

## What changed

The rug, lamps, curtains, upholstery and leaves now have their own geometry or surface pattern. The offline lighting pass picks up the colour of the rug and the individual cushions. The sun in the window sets in the same direction as the shadows.

Reading the notice starts building the desert. The graphics driver can prepare the shaders while the letter is open. The large textures and geometry wait until the room is gone. Closing the envelope keeps the work available if you walk out or open your mail again. Choosing the Vale discards it once the driver finishes linking the shaders.

## What we measured

On the same Mac, the first flight frame after reading the letter went from 316 to 229 ms on desktop and from 332 to 232 ms in the narrow touch layout. Tapping immediately left less time to prepare. Those launches took 343 and 353 ms. The longest frame during the six launches took 44 ms. Closing the letter and walking out took 860 and 864 ms from the door prompt, including the step over the threshold. The skiff stayed on the ground.

The [timings](letterlight-timings.json) include the previous build, the two trips on film and the final six tests. The last change moved texture uploads ahead of a wait on the graphics driver. The earlier rapid desktop launch had a 57 ms frame. Both layouts ran in Chromium on an Apple M5. A physical phone still needs a memory check.

The weakest cut comes when the orbital view gives way to the last stretch above the rocks. Watch how far the camera appears to jump relative to the hull.

## How to check it

Run `npm run build` and `node production/porch.cjs --full`. This starts with the four stamps. It rotates the emulated viewport, closes the letter after the first new shader submission and switches to the Vale. It comes back to try different reading times, walks through the door, then flies from the mailbook. Each run checks the uploads, controls and WebGL errors.

Run `FFMPEG=/path/to/ffmpeg node production/sirocco-reel.cjs /tmp/home-run homebound-desk homebound-touch` for the trip with sound. Use an empty output folder. The trip ends with a reload and a check for the paper in the saved mailbook. Rebuild the house lighting after moving the furniture with `node production/bake.cjs 384 house`.
