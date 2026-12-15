# The mint behind Ama’s tea stand

Take the blue flask from Saltwell to Red Steps. After tea, walk under the canopy and look through the brass shutter behind Ama. Water the mint. Walk back to the windmill or reload your save, then look between the leaves for the pale flowers. This is optional. The four stamps and the ending are unchanged.

## What changed on foot

Turning at the shutter used to put the camera through the panel. The screen went black. The camera now draws in under the sloping brace and stops at the same uprights that stop your boots. Look back out past Ama. On your return, Rafi is there too.

I used the [Dune desert work at DNEG](https://www.dneg.com/news/return-to-arrakis-for-a-closer-look-at-our-work-on-dune-part-two) for the change in scale from the ridge to the canopy. In Keith’s pool reference, light crossing the floor makes the edge of a shadow legible. Here the strip of sky between the buildings catches the chipped lips of the paving. The light over the plants reaches the inside of the frame. Both courtyards have new baked lighting. The [flower and leaf study](https://plants.ces.ncsu.edu/plants/mentha-spicata/common-name/garden-mint/) was spearmint.

On the first visit, look at Ama when she mentions Rafi. The head covering used to swing in one piece. Now the lower hem rests on her shoulders and the collar gathers as she turns. Watch the reflection in her eyes, then her hand on the kettle.

Stopping after a short walk used to register a new footfall every frame as the skiff pilot slowed down. The same one-second walk now gives six alternating contacts at 30, 60 and 120 updates per second. The boots follow the sand bank across the bronze rail. Listen for the change under the arch.

## The ride in

At 6.67 seconds on the desktop drive, the first faces cost 38.2 ms of work in one frame. The game had waited until the villagers came into view to upload their portraits and link three shaders. Now it starts the two main shaders at 92 metres and uploads the decoded sheet separately. The first frame with the villagers visible still links one shader. That frame took 8.1 ms on desktop and 8.3 ms on the touch run towards the shutter. The [frame intervals](mint-timings.json) measure the whole ride.

On build `143bea51a0ad` the longest interval between game frames was 16.8 ms on each of eight repeat drives. In the four initial runs the longest intervals ranged from 33.3 to 50 ms. The game also peaked at 16.8 ms while recording. The desktop recorder saved 2,081 images during 2,113 game frames, with a 200 ms gap in the film. The portrait recorder kept up throughout the 36.4 second walk. I discarded an earlier portrait take because the Mac slept for 53 seconds.

The timing runs used the offline file in Chromium on a Mac with an M5. Portrait runs emulated touch at 390 by 844. We still need physical phones. Start these runs separately so recording one trip doesn’t slow down another.

```sh
npm run build
node production/sirocco.cjs /tmp/mint --mint
node production/sirocco.cjs /tmp/still-mint --mint --reduce
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/ride redsteps-desk redsteps-touch shutter-desk shutter-touch
FFMPEG=/path/to/ffmpeg node production/sirocco-reel.cjs /tmp/tea mint-desk mint-touch
```
