# What Afterlight and Tailfin change for Elsewhere

Keep the light on a face when the browser starts struggling. That’s the first change to test after the Red Steps release. When [the renderer](../roam/main.js) drops below 85% resolution scale, it also switches off parts of [the lighting](../roam/cityLight.js). Record the same person at the counter on either side of the switch to see how much the lighting changes.

Astra and Neon reviewed [Thomas Ricouard’s account of building Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) and [Felix Yang’s Tailfin source](https://github.com/felixpy/tailfin). These are proposed tests in Elsewhere. We haven’t timed either reference game.

## First experiment after Red Steps

Record the street from Lucky’s to Afterglow and Chiefs, then the flight from the house through cloud to Vesper. Replay the same inputs on the same build. Keep the controls, characters, simulation and sun fixed. Save the actual render dimensions with each frame time. A 390 by 844 window on a Mac tells us about framing. An iPhone in Low Power Mode tells us what the phone can sustain.

Start by measuring what [Tailfin’s approach to quality](https://github.com/felixpy/tailfin/blob/main/src/engine/core/flight-quality.ts) would have selected on those runs. Measure the 75th percentile of each group of 90 valid frame times. Require more evidence to raise quality than to lower it. Wait after a resize and wait longer after a failed upgrade. Check a steady 30 Hz display, a real slowdown, a single upload stall and a return from a background tab. The current average can raise detail at 30 frames per second even when the device has no capacity to spare.

Then change one cost at a time. These numbers are starting points for the tests.

| Setting | Maximum pixels per frame | What to compare |
| --- | ---: | --- |
| High | 1.74 million | Keep the current full light and 30 cloud samples. Use multisampling where supported. |
| Balanced | 1.05 million | Keep the final colour pass, contact shadows and light bouncing onto people. Measure the cost of multisampling first, then try 16 cloud samples and fewer reflection updates. |
| Performance | 650,000 | Keep the simpler direct path for constrained hardware. Compare the current 13 cloud samples with 12 before changing it. |

Offer Auto and the three settings with a live resolution readout. Keep the simpler renderer available when the device lacks the right colour buffers. Preserve the single offline file. Keep Port Nami unloaded until the player crosses South Gate.

**Decide from the worst stretch.** On a struggling phone, look for a 15% improvement in the slowest 5% of frames. On displays already keeping pace, check for regressions. Aim for a 95th percentile under 20 ms at 60 Hz and 36 ms at 30 Hz. Reject repeated switching or a change that introduces a frame over 50 ms. Investigate any resize over 33 ms. Keep the same lighting on the face and the same steering response. Compare graphics allocations against the old path and the 160 MiB phone estimate. Aim for under 2 KB of extra compressed code and under 5 MB from Start to first control in the desert.

Use [the street replay](avenues.cjs), [the doorway timings](doors.cjs) and [the flight checks](../roam/flightBench.cjs). Separate scene changes from steady movement. Repeat after 20 minutes on a phone. Keep the previous automatic settings available until the hardware results support changing the default.

## Where to look next

Follow the [existing order](Route-order.md#current-order). Each walk should answer a question the player can see or hear.

**6. Conversations.** Finish Yui and Moss in the Vale and the race-day cast. Revisit Phil and Ren at arm’s length. Watch the eyes and hands with the sound off. Listen without the picture on a return visit. Hold exposure during a close-up and let it settle as the player walks away. Check that a car passing the door can’t brighten a face halfway through a line.

**7. Doors and moving light.** Start on the station. [Afterlight’s doorway test](https://developers.openai.com/blog/building-afterlight-with-astra) compares two views just ten micrometres apart. Freeze the clock, exposure and grain. Put the camera five micrometres either side of an internal threshold. Look both ways, then check the reflected view near the floor. Inspect the pixels that changed for a missing wall, a shift in haze or a reflection disappearing. Walk and turn through the same opening at normal speed with sound. At a cut between scenes, time the handoff and check the player’s heading instead.

Use [the cantina experiment](cantina-light.cjs) as the control. Change only the floor colour. Look at a shaded wall with the floor outside the frame. Recompute the bounce and check the wall again at fixed exposure. In Afterglow, open the cooler and track the pool of light on the floor, the fingers and the door shadow. Try one local light driven by the hinge angle. At Chiefs and home, walk from daylight into shade and back to test whether the station’s exposure adjustment would help. Listen for the room to change at the door. Press against the wall and check that footfalls follow actual movement.

**Surfaces up close.** Look for sand in the seams at Red Steps, wear where hands catch the steel rail and differences in shine across the shop tiles. Compare the same places on the walk back. Try a baked reflection at the hangar or shop only where turning the camera shows a clear improvement. Keep small debris close to the player and out of the shadow pass. Check the change on a narrow screen.

**Return trips before the city grows.** Keep rivals and items readable through a Salt Circuit bend. Watch the river’s edge while turning on the Vale bridge and after digging a channel. Try [a wider reflection view with fewer updates](https://github.com/felixpy/tailfin/blob/main/src/world/city/city-reflections.ts). Check the bank for seams, lag and missing trees. Restore full refresh if movement gives the trick away.

For flight, measure cloud cost independently of the skiff. Try half-resolution clouds with scene depth stopping them at solid objects. Check the light on the hull as the skiff enters shadow. Only reuse the last frame if it improves the moving picture. [Tailfin tracks camera movement and wind](https://github.com/felixpy/tailfin/blob/main/src/atmosphere/clouds/cloud-history.ts). Here, discard old cloud frames on a rear view, a cancelled landing, touchdown or resize. Fly the same route in both directions and check for ghost edges around the wings.

**8. Melbourne and Times Square.** Follow the [Afterglow job](Route-order.md#daydream-below-afterglow) downstairs. Check that the strip of light under the rising shutter moves up the stairwell wall. Listen for the packing tables to fall quiet as the guards react. Watch the landing from both ends of the stairs before and after a retry.

Next, take the stairs to [Fastlane](Fastlane-office.md) above South Beach. Hold the exposure on Purple Kev as he turns from the windows to the projector. Check that a cut between ads changes the light on the wall and on his face. Step outside during an ad, then come back. Check for a second soundtrack or a video that kept decoding while the room was empty.

Keep the pier and the walk to Chinatown. Use permitted street dimensions in Blosm and Blender. Export the distant skyline in batches. Trial [shadows aligned to the ground](https://github.com/felixpy/tailfin/blob/main/src/world/city/city-shadows.ts) that update when the view moves far enough or the sun changes. Test the Yarra at 24 reflection updates a second. Give the close view its own detail, from the queue in Celestial Avenue to the lit kitchen and the red crates at Taqueria Sin Nombre. Check Times Square at street level and give it a clear way back. Record attribution before using any data. [Tailfin’s code licence](https://github.com/felixpy/tailfin/blob/main/LICENSE) and [its media and data sources](https://github.com/felixpy/tailfin/blob/main/docs/third-party.md) have separate terms.

**9. Release and recording.** Keep the [full device and cleanup pass](Release.md) after the art and mechanics settle. Check ten return trips for growing allocations. [Tailfin checks every recorded frame](https://github.com/felixpy/tailfin/blob/main/docs/recording.md). For the trailer, reject a take if a required surface is missing, a shader is still compiling or the canvas drops below the intended size. For the real-time demo, preserve delays and count recorder drops separately from game stalls. Keep the last good file until the next encode passes picture and sound checks.
