# Shoot a ferry ad with Kev above South Beach

Leave Lucky’s Garage on foot, cross Ocean Drive and look for the pink Fastlane plaque under the awnings at The Palms. Choose **Go upstairs to Fastlane**. At the top of the stairs, turn past the sofa towards the long table. Kev needs help filming a ferry made from a coffee receipt.

## Two cuts for the projector

Ask Kev to set up the fan. Start it as it points towards the mug for a straight crossing. Catch a side wind and the ferry spins. With reduced motion on, choose the take directly. On a keyboard, E sends the boat straight and V gives it a spin.

Look up when the boat reaches the other end. The projector cuts from your paper ferry to [the Lyrebird](../roam/waterBus.js) crossing Port Nami. The shot joins ads for the Pacific Wheel and Surf Rental. Replay the cut from Inventory, or return to Kev and shoot another one. Walking away during a retake keeps the last completed version. Each player has their own `km.fastlane.take`. The office is optional and leaves all four stamps alone.

## Who’s at the table

Keith’s 11 December retro gave us the walk from the sofa to the engineers at 0:17 and the wallpaper joke at 0:54. Turn towards Grace’s screen while Kev raises the camera. Anish closes his laptop. Follow the fan across the table to Jackson, Ryan, Anakin and Hindie. Look at Bahar’s lighthouse, Gaurav at the window and the cue card Jock holds upside down.

The ten characters use the team’s first names. The faces are original approximations. The 23 synthetic lines belong to the game and use invented voices. No private recordings or photographs ship with it. We used [Jock’s posture](https://lyrastudio.so/assets/case-studies/fastlane/reel-04.mp4), [Gaurav’s turn](https://lyrastudio.so/assets/case-studies/fastlane/reel-06.mp4), [Anish’s hands](https://lyrastudio.so/assets/case-studies/fastlane/reel-15.mp4) and [Kev’s camera stance](https://purplekev.github.io/) as references.

## The room and the light

[The Nancy Street beach house](https://www.enclavearchitects.com.au/nancy-street-beach-house) informed the light at the windows. The brick and black steel come from studying [a Franklin Street loft](https://tenberke.com/project/franklin-street-loft/). Stand at the glass and follow a car past Lucky’s. You can see the street below from the same room where the ad plays.

[The lighting bake](office-light.cjs) traces three bounces through the furnished room. It stores the light on fixed surfaces and samples it in six directions around the moving cast. Rebuild it with `EW_RAYS=144 node production/office-light.cjs` if you move the furniture. The projector changes the light as the picture changes. Its video pauses when the tab goes into the background. Still images cover playback failures.

## What we checked

The [two recordings](studio-timings.json) follow the stairs both ways with sound and the usual controls. The first build took 83.4 ms for its slowest frame on each route. Building the room in stages on the climb and preparing the first person before the reveal brought that down to 16.8 ms on both routes. The longest gap in the recorded images was 33.3 ms.

The street signs now store one channel of lettering. This saved about 19 MiB on emulated touch. The second and tenth visits used 157.78 MiB each. Walking away brought reported WebGL allocation down to 127.88 MiB. Walking back and replaying the cut peaked at 158.98 MiB. These figures exclude the browser’s display buffers and video decoder. Both routes ran on an M5 in Chromium. A physical phone still needs testing.

* Run `node production/street.cjs /tmp/crew studio --team` to walk up and talk to everyone.
* Use `--cycles --memory` in place of `--team` for ten visits, a walk past the gym and a return. Use `--reduce` for both cuts without the timing challenge.
* After a web build, run `node production/web-visit.cjs dist /tmp/loft --studio --faults` to withhold the film, portraits and speech. Check the stills, the faces, Kev’s subtitles and the reply.
