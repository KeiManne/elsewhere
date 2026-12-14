# Back through the orchard

Watch the [ride in](After-Rain-orchard.mp4) from 0:17 and stay for the turn back. The [old ride](After-Rain-before.mp4) paused for a quarter of a second on the way out. The longest gap around that return is now 16.8 ms in both recordings. The [touch rider](After-Rain-orchard-touch.mp4) takes a wider line. I cut steps into the hill so there’s room to get off the skiff on the shoulder.

The [22 paired views](After-Rain.html) include the shade under the cherries, the riverbank and the same gate facing back into the desert. I used the [Complementary Unbound studies](https://www.complementary.dev/shaders/) for the distance between the trees and the far ridge. [Vibrant Visuals](https://www.minecraft.net/en-us/vibrant-visuals-update) and the pool study informed the light under the canopy.

## What the player can change

Replace jade with vermilion under a wall in shade. The floor stays outside the shot and the exposure stays fixed. Red rose by 14 levels and green fell by 18 on desktop. At phone width those changes were 16 and 21. The old wall stayed the same colour. A nearby sunlit block now reflects its colour onto surrounding faces. Cutting a roof or planting a block updates the affected cells. The test checks incremental edits against a fresh calculation.

On the [walk to the pasture](After-Rain-pasture-touch.mp4), watch the hand reach the calf’s ear. The wrist and fingers follow the moving head. The animals leave a lane along the bank and check the ground under all four feet. In the [trip for tea](After-Rain-tea.mp4), listen to Yui at 0:05. Take the springboard as she finishes telling you about the roof. You get it straight away and can still hear the last word.

## South Gate

A rock on the approach used to push the skiff across the road. The first view on the other side caught the back of the arch. On the [new drive](After-Rain-south.mp4), Lucky’s appears on the left. The same road is visible in [portrait](After-Rain-south-touch.mp4). The tests found no city shader or city dashboard before the gate.

The [two timed drives](after-rain-gate.json) took 360 and 365 ms from crossing the gate to the first street frame with normal motion. Keep the 250 ms target open. Preparing the shaders earlier took 439 and 482 ms in separate trials. I dropped that change. A chain of high priority browser tasks also delayed the fade. Giving each slice of work its own turn brought the longest interval in the recorded crossing down from 100 to 50 ms on desktop and from 183 to 50 ms at phone width.

The [recording log](after-rain-timings.json) includes the failed trials and a 100 ms pause on the inventory shortcut in one earlier run. All timings come from Chromium on one M5 Mac. The phone layout uses touch emulation. A real handset still needs a run.

## Repeat the checks

```sh
npm run build
npm test
node roam/continuity.cjs
node roam/audio.cjs
node production/avenue-return.cjs
node production/south-cut.cjs /tmp/south-gate
node production/avenues.cjs roam/index.html 2
node production/vale.cjs /tmp/orchard
node production/vale.cjs /tmp/orchard-steady --steady
node production/vale.cjs /tmp/orchard-sun --light
node production/vale.cjs /tmp/orchard-floor --bounce
node production/sirocco-reel.cjs /tmp/ride orchard-desk orchard-touch pasture-desk pasture-touch tea-desk tea-touch south-desk south-touch
```

The route test visits Chiefs from the street, orders from Ren and reloads before asking Zia about the ferry. It then checks the four postmarks and the call on Alba. The recorder runs with live sound at normal speed. The paired views use a fixed clock. The films and gallery stay local.
