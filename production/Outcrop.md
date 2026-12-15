# On the east side of Red Steps

Ride towards Ama at sunset. At the tea stand, turn right and follow the windows to the loose stone. Look down before you turn towards the dunes. The prints used to glow against the shaded sand. Now they catch only the light that reaches the ground. A boot landing on a broken slab makes a short, hard step and leaves the sand alone.

I compared the approach with [the dune and outcrop at Wadi Rum](https://commons.wikimedia.org/wiki/File:Red_sand_of_the_Wadi_Rum_desert.jpg) and the close view with [the worn shoulders of the rock](https://commons.wikimedia.org/wiki/File:Felsenwand_in_Wadu_Rum_Jordanien.jpg). I used Keith’s sunlit pool as a check on what happens to the same material when it falls into shade. The two villages share a stone profile. The scatter of broken slabs follows the slope at each site.

## What the tests measure

I sampled the mesh outside the shopfronts at both villages. On the previous build, 114 of 2,144 points between 34 cm and 2.47 m above the sand fell outside the collision boundary. The new meshes passed at all 2,990 points. Each cliff now has twelve planes fitted to its lower ledges. The [settlement test](../roam/settlements.test.mjs) checks the clearance against each exposed vertex in that height range. It also checks how far walkable stone rises above the support for a boot. The largest gap on the new meshes was 6.7 cm. These samples cover vertices, so the walk around each corner still matters.

The first walk past Tali moved the camera 4.67 metres in one frame on desktop and 5.82 metres in portrait. The camera treated her like a wall. Now the lens clears her shoulder and the low counters. The biggest step on the same path was 10 cm in both views. At Sunport the biggest step past Nila fell from 65 cm to 7.8 cm on desktop.

The [four cliff recordings](outcrop-timings.json) peaked at 16.8 ms between game frames on the Mac. The longest gap between recorded images was 33.3 ms. I also recorded the tea and mint again on build `9339df44a09`. Both recordings stayed within 16.7 ms between images. The portrait runs emulate a phone in Chromium.

On touch, keep one thumb moving across the courtyard while you tap Water the mint with the other. The tap now opens the close view. Lift the first thumb and drag again to leave the shot. The station tests also check which finger lifted first, with the other still on the screen.

If a browser rejects both decodes of a portrait, the face keeps its painted vertex colours. The [loader tests](../roam/streetPlate.test.mjs) cover both the desert and city casts and a decode that finishes after the player leaves.

## Repeat the comparison

```sh
node production/sunshade.cjs 48 1536
node production/bake.cjs 192 steps well
npm run build
node --test roam/settlements.test.mjs
node production/sirocco.cjs /tmp/stone --quarry
node production/sirocco.cjs /tmp/market --shoulder
node production/sirocco.cjs /tmp/garden --mint
node production/sirocco-reel.cjs /tmp/stone-film quarry-desk quarry-touch mint-desk mint-touch
```

## Back up to the wall, then walk through the market

Try walking sideways between the patrol and the fruit stall at Sunport. The old camera could see a clear patch of ground behind the patrol and place a helmet between you and the lens. It now checks the line of sight every half metre. In the first trial, the camera rose 43 cm in one frame on desktop and 52 cm in portrait. Rounding the clearance over each helmet brought those steps down to 18 cm and 22 cm. At the cliff the lens now stops as close as necessary, even with less than a hand’s width behind you. Run the settlement test above to repeat the wall sweep.

The dust now samples the same shadow as the sand. To compare the fallback renderer, repeat the quarry run with `--quarry --direct`. Walk past Nila with `--shoulder` and cross the patrol with `--sentries`.

The [recordings](sightline-timings.json) share build `6c44f919def9` for the new quarry and patrol runs. All four peaked at 16.8 ms between game frames. The desktop patrol recording has two gaps over 35 ms between captured images. The larger gap measured 66.7 ms. Use the portrait take to judge the motion. Both ran in Chromium on the Mac with touch emulated.
