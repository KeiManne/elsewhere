# A swim beneath Blossom Vale

Break the sandstone on the path for the stamp. The rest is optional. Yui has a springboard for the roof of the tea house. A fox on the path has lost a bell. Dive under the red bridge to find it. Try meeting the fox first, then doing the trip in reverse on another profile.

## What changed at the bank

In the [earlier run](Blossom-Vale-before.mp4) at 0:14, a step into the river drops the camera through a blue sheet. The bed looks dry. Two orange bars pass for fish. In the [new run](Blossom-Vale-brook.mp4) the swimmer floats beside the lanterns. Hold C or Crouch to dive. Look for the bell at 0:09 in the [desktop dive](Blossom-Vale-bell.mp4) or [touch dive](Blossom-Vale-bell-touch.mp4).

Compare the [desktop frames](Blossom-Vale-compare.png) and [portrait frames](Blossom-Vale-compare-touch.png). The earlier build is on the left. Each pair uses the same controls and elapsed time. Watch the hole at 0:06. Water floods the cut, the limestone floats, then the hand collects it. Putting the block back drains the cut. The river keeps a fixed level, so you can also stop the current under the bridge by filling the space below the planks.

I studied the [cherry canopy](https://www.complementary.dev/assets/img/newScreenshots/unbound3_cherryRainbow.jpg) and [coast](https://www.complementary.dev/assets/img/newScreenshots/unbound1_coast.jpg) in Complementary Unbound. Keith’s photographs p03 and p05 guided the stepped bank and the shade under the trees. In Afterlight clip 01b, from 0:16 to 0:23, the reflected window breaks up while the light on the floor stays put. Here the ripple moves the reflection. The riverbed gets its own pattern of light. Taking a tile off the roof changes the daylight beneath it. Lanterns warm nearby blocks.

## Shots worth keeping

In the [tea house](Blossom-Vale-tea.mp4), start at 0:21. The green tile lines up with the roof opening. Stay for the landing and the first pour. In the [portrait take](Blossom-Vale-tea-touch.mp4) at 0:28 the view follows the spout. Moving the camera takes control back immediately. The cup remembers whether you drank. Yui remembers the fox and gives you one springboard.

Start the [skiff approach](Blossom-Vale-orchard.mp4) at 0:17. On the [narrow approach](Blossom-Vale-orchard-touch.mp4), the fox runs across the opening shot. The first directions now lead to Yui. The prompt to leave appears when you face the desert.

Use the [walk through the grove](Blossom-Vale-grove.mp4) to check the hand, pickup sound, crafting and departure. These local films use the ordinary game camera, controls, sound and browser clock. They’re playtest footage. Keep the bell discovery out of the launch trailer.

## How to check the route

Run these commands from the repository root. Use a new directory for each recording. The Vale and crossing tests advance time in steps. The recorder runs at normal speed.

```sh
npm run build
npm test
node production/vale.cjs /tmp/vale
node production/vale.cjs /tmp/vale-steady --steady
node production/sirocco.cjs /tmp/crossings
node production/sirocco-reel.cjs /tmp/orchard orchard-desk orchard-touch
node production/sirocco-reel.cjs /tmp/river brook-desk brook-touch bell-desk bell-touch
node production/sirocco-reel.cjs /tmp/house tea-desk tea-touch grove-desk grove-touch
```

The route starts empty. It checks a cancelled dig, mouse release, a loose block after reload, crafting, moving a hotbar slot and replacing the same roof tile. A separate old save supplies the ingredients for all six recipes. The test claims the old supplies once and checks that the offer stays gone after reload.

The crossing test passed in both directions on desktop and emulated touch. A parallel run lost a progress assertion on returning to the station. The isolated rerun passed. Repeat the station save check during [release testing](Release.md). Keep the original assertion.

## Where the frame catches

At 0:26 in the skiff film, the first frame back in the dunes takes 283 ms on desktop and 233 ms with touch emulation. The separate walk through the grove also pauses for about 250 ms when leaving by the menu. The first number to check next is how long it takes to rebuild the dunes and prepare the city preview. Repeat those trips in isolation. Other checks were running during these crossings.

The [timing log](blossom-vale-timings.json) separates the first cut from the last river fix. At 0:14 a lily pad used to cover the lower half of the desktop view. It now dips with the swimmer. I recorded the river again in both layouts and ran the map timing test on its own. The other films precede that change.

The terrain used to spend time finding normals for flat cube faces and visiting buried cells. Computing the normals from each face and skipping enclosed blocks cut the median time to build the terrain from 42 to 19 ms in four instrumented runs. The first draw still took 45 to 46 ms on three runs and 102 ms on the fourth. Profile shader compilation separately from uploads before changing the lighting.

I used offline Chromium on an Apple M5 with Metal, plugged in with Low Power Mode off. The films show 1280 by 720 desktop and a 390 by 844 emulated phone. I also checked the controls at 320 by 568 and in landscape. Audio levels come from the recordings. Check speakers, heat and sustained performance on real phones before release.

The final map entries took 92.9, 92.7 and 84.7 ms. The earlier median was 93.6 ms, so the overall change is small despite the faster terrain build. Steady play cost more in the fixed clock test. The median of the three 95th percentile frame costs grew from 2.5 to 3.4 ms. At normal speed the two final river recordings had no interval above 16.8 ms between animation callbacks. Neither measures a physical phone.
