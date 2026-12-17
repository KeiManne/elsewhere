# Chiefs and Sin Nombre

In the comparison, drag the divider while Ren pours a drink. Watch where the shadows fall as the glass slides across the wood. Then switch to Sin Nombre and watch the tortilla fold between the player’s fingers.

The lighting, fabric shader and moving shadows work in both rooms. Ren’s grip took separate work. So did the stove and the way the taco filling settles. The people still give it away, especially the eyes and shoulders when someone stops talking.

## Where the time went

The original Chiefs light calculation took 28 minutes and 6 seconds on the CPU. The same 96 rays per surface sample took 2.90 seconds on the M5 graphics processor. Exporting the room and writing the texture brought a repeat build to 3.80 seconds. The two versions agreed on which pixels received light. The largest colour difference was 12 levels out of 255.

That saving applies when an artist moves a lamp and tests the result. It leaves time to try several positions while looking at the same shot. Players download a finished texture. [Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) also separates fixed lighting from moving subjects. The [Metal implementation](bounce.metal) uses [Apple’s ray queries](https://developer.apple.com/videos/play/wwdc2020/10012/). Other machines can use the CPU.

## What a player pays

The local website test estimates 4.58 MB to reach the desert, down from 4.89 MB. We split five destinations out of the opening download. On a fresh visit, going all the way to dinner now takes 9.71 MB of distinct files, up from 8.03 MB. The game keeps up to 5 MiB of compressed images to avoid downloading the street again on the walk back. The first test with the new art requested another 2.08 MB on the return. The final test requested zero extra bytes.

The [first run](counter-timings.json) caught an 83 ms hitch during dinner on desktop. It didn’t repeat. Both runs kept 99% of frame intervals at or below 16.8 ms in Chromium on the same M5, including the phone-sized window. We still need physical phone measurements. With a simulated slow connection, the hand and filling textures arrived about a fifth of a second after the door opened.

## Where to go next

1. Try the Afterglow checkout. Keep the same lighting and hand controls. Have the clerk pass a receipt across the counter. Check both sides of the pane from the pavement and play the handoff at normal speed.
2. Take the same test outdoors at Red Steps. Follow the cup from shade into sun. Check the contact between hand and cup and the change in the face as the player steps under the awning.
3. Extend each treatment only if the player can see the improvement while moving. Keep the opening below 5 MB and phone graphics allocations below 160 MiB. Investigate any repeatable gap above 50 ms before copying the change.

## Repeat the test

Run these from the game root. The first two commands write temporary lighting files. Set `EW_BAKER=cpu` to compare the same export on the CPU.

```sh
EW_BAKE=/tmp/chiefs.webp node production/chiefs-light.cjs
EW_BAKE=/tmp/dinner.webp node production/office-light.cjs --taqueria
node --test production/lightmap.test.cjs
npm test
node roam/build.cjs
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/dinner-run supper-desk supper-touch lastcall-desk lastcall-touch
```

[Surface credits](../roam/surfaces/README.md) cover the material sources and the hand model. The [art record](workshop-art.json) lists the three textures made with OpenAI’s built-in image tool.
