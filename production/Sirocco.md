# A skiff ride across Sirocco

Watch the [desktop ride](Sirocco.mp4) or the [portrait ride](Sirocco-touch.mp4) with sound. Both follow the player from the call at the Singing Flats to a crossing at speed, then out to the boundary and back. The [earlier desktop](Sirocco-before.mp4) and [earlier portrait](Sirocco-before-touch.mp4) runs use the same controls. All four are local playtest recordings. Git ignores the films and stills.

## Where to look

At 0:10, watch the sand on the left. Two fixed mounds used to mark the ends of the leap. A moving crest now leads the head and leaves a trough. The skiff, the grains and the rider’s feet follow that surface. Each grain leaving the hide keeps the position of its ring at release. Its fall follows elapsed game time, including the slow motion after impact.

At 0:24, watch [the portrait comparison](Sirocco-crossing.png). Each pair shows the earlier view first. The radar used to sit on Alba. On the descent you could see a dust cloud and miss the animal. The chase camera now opens up and tilts towards the rising shoulder. Dragging takes back control. In 14 runs from the ridge the smallest estimated gap between camera and body was 2.7 metres. I measured from the camera to each ring centre and subtracted 1.09 times the radius. That estimate excludes the jaws.

At 0:47 on desktop or 0:53 in portrait, the ground breaks at the boundary. The warning gives you four seconds to turn. Stay out and the skiff returns to the ridge with the bag intact. The strongest shots for the later trailer are the first grains sliding off the shoulder at 0:12 and the view through the arch at 0:25. Keep the wind under the cut.

## Walking the route

[Follow the blue flask](Sirocco-market.png) from Ama at Red Steps to the windmill at Saltwell. Run the pump, wait for the water, then take the flask. It hangs from the pack on foot and goes on the skiff when mounted. Reload while carrying it and give it back to Ama. Return for tea. Rafi has moved to the courtyard and Ama remembers how she made it.

At Sunport, try Vell’s fruit, ask for another and talk to Nila. Walking beside the ramp keeps you in the market. The centre takes you aboard. The camera now turns towards the speaker when you stop to talk. The [Blossom Vale return](Sirocco-return.png) shows the grass meeting the sand and the skiff coming back on the same side of the road. The city and valley let you reverse out. The circuit and station use the Desert button. All four let you turn straight back.

## Light and movement studies

I used the [daylight dunes](https://ourculturemag.com/2022/01/10/15-of-the-best-stills-from-dune-2021/) and [low sun](https://www.fourkents.com/blog/dune-review) in the first film for the shadow across the ridge. For Part Two I looked at [a rider against dust](https://www.denofgeek.com/movies/dune-2-unexpected-connection-to-david-lynch-movie/) and [the fading horizon](https://cdm.link/inside-the-dune-2-score-with-osmose-and-hans-zimmer/). These are stills. Keith’s dune photograph, p08, set the scale of the ripples. I used the first eight seconds of clip 01, Afterlight, in the local dossier to judge how much detail survives a move from bright light into shade.

The ground, moons and station share the direction of sunlight. The same dust softens their lower edges. From Keith’s house, watch the sun clear the horizon as you climb towards Alba. The bodies keep their orbital positions.

## Repeat the checks

Build from the game root with `npm run build`, then run `npm test`. The [route check](sirocco.cjs) takes a new capture folder as its argument. It runs at 60 simulation steps per second and skips drawing between stops. The [recording script](sirocco-reel.cjs) uses the normal game clock, records the sound output and needs a local FFmpeg. Use a fresh directory for each run.

```sh
node production/sirocco.cjs /tmp/sirocco-views
node production/sirocco-reel.cjs /tmp/sirocco-films
node production/avenues.cjs roam/index.html 2
```

The [timings](sirocco-timings.json) cover build `50bf76bc11f7` on an Apple M5 on mains power, Low Power Mode off, Chromium 158 with Metal. Desktop rendered at 1280 by 720. The 390 by 844 touch layout finished at 682 by 1477 on the same Mac. The longest interval between animation callbacks in the six recordings was 16.8 ms. That measures browser scheduling. The separate Port Nami test waits for a pixel from the graphics processor. With normal motion the crossing took 23.1 ms in both runs. The slowest frame on the approach took 28.1 ms.

The cold map jump still took 237.5 to 249.1 ms. Profile scene construction and shader compilation there before changing the driving route. The market camera can still catch an awning pole. Test that approach on an actual phone, including rotation, audio and a long ride under load. Physical phones and other browser engines remain untested in this pass.
