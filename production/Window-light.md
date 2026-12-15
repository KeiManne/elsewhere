# Coming home at dusk

Open the cedar door before you have four stamps. When the latch lifts, look past the ribbon on the post. The skiff should be waiting in the sun if you rode here. Walk here instead and the porch stays empty.

The old door opened onto orange stripes. You could see a different dune through the window a few steps away. The room now shares the ridge, outcrops and sand heights with the desert. You can hear the boards underfoot while the roof still shelters you. Listen for the wind as you ride out. Turn camera motion off to go straight outside.

## The view back

With all four stamps, read the letter and step outside at dusk. Follow the light on the sand to the front window. Move sideways along the glass. You can see the desk behind the reflection and the chair beyond the desk.

Keith’s pool study gave me the test. Keep the light source out of the picture and look at the surface it lights. Watch the sand under the window as you turn towards Alba. The room seen from the dunes uses a small set of furnishings. Walking in loads the full room and the working computer. Performance mode skips the reflection.

## Repeat the walk

Run `node production/rooms.cjs /tmp/porch roam/index.html --step --portraits`. Add `--foot --afterpost` for the return at dusk. Try `--fixed` to skip the camera move. The door test checks the handle, post and swinging door from four starting positions at 30 and 60 frames per second.

Run `node production/sirocco-reel.cjs /tmp/porch-live stepsout-desk stepsout-touch afterpost-desk afterpost-touch homestead-desk homestead-touch`. The last pair walks back through the front door. The [timing log](porch-walk-timings.json) starts with the corrected approach on foot. Loading the room in one frame stalled the game for 133 ms on desktop and 117 ms on emulated touch. Across the half second on either side of entry, the longest frame fell to 16.8 ms in both runs. On the way out, emulated touch still had one 33.3 ms gap. Chromium flagged a 53 ms animation frame in that fade.

The recorder missed 67 ms on desktop and 133 ms on touch as the screen faded to black on exit. Keep these takes for comparison. Check the last footstep on phone speakers before recording the final demo.
