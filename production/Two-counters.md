# Four counters in Elsewhere

The [hand model](../roam/grasp.js) we made for Chiefs can now pinch the edge of a paper receipt.

[Load the shop](#jump-straight-to-either-visit) and step back just as the clerk slides the paper across the counter. Did Keith get a finger on it? Check his inventory.

## Chiefs and Sin Nombre

In the comparison, drag the divider while Ren pours a drink. Watch where the shadows fall as the glass slides across the wood. Then switch to Sin Nombre and watch the tortilla fold between the player’s fingers.

The lighting, fabric shader and moving shadows work in both rooms. Ren’s grip took separate work. So did the stove and the way the taco filling settles. The people still give it away, especially the eyes and shoulders when someone stops talking.

## Where the time went

The original Chiefs light calculation took 28 minutes and 6 seconds on the CPU. The same 96 rays per surface sample took 2.90 seconds on the M5 graphics processor. Exporting the room and writing the texture brought a repeat build to 3.80 seconds. The two versions agreed on which pixels received light. The largest colour difference was 12 levels out of 255.

That saving applies when an artist moves a lamp and tests the result. It leaves time to try several positions while looking at the same shot. Players download a finished texture. [Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) also separates fixed lighting from moving subjects. The [Metal implementation](bounce.metal) uses [Apple’s ray queries](https://developer.apple.com/videos/play/wwdc2020/10012/). Other machines can use the CPU.

## The original download test

Before the shop and tea changes, the local website test put the opening download at 4.58 MB to reach the desert, down from 4.89 MB. We split five destinations out of the opening download. On a fresh visit, going all the way to dinner took 9.71 MB of distinct files, up from 8.03 MB. The game keeps up to 5 MiB of compressed images to avoid downloading the street again on the walk back. The first test with the new art requested another 2.08 MB on the return. The final test requested zero extra bytes.

The [first run](counter-timings.json) caught an 83 ms hitch during dinner on desktop. It didn’t repeat. Both runs kept 99% of frame intervals at or below 16.8 ms in Chromium on the same M5, including the phone-sized window. We still need physical phone measurements. With a simulated slow connection, the hand and filling textures arrived about a fifth of a second after the door opened.

## Afterglow and Red Steps

Once you’ve dropped the cooler off with Boris, walk back into Afterglow Mart and ask the clerk for a receipt twice. He hangs on to the third copy just long enough to ask if you’re doing your taxes. Read the bit in blue ink.

Rafi borrowed Ama’s flask for ten minutes last winter. Bring it home to Red Steps, ask for strong tea and choose **Take the tea** when Ama sets the kettle down. Watch what’s under the cup.

The tea waits for you if you walk away before the first sip. The game saves the empty cup when you swallow. Players who finished this errand in an earlier build keep their usual conversation.

The clerk moves with the recording, so a slow download leaves the paper in the printer. Ama’s fingers follow the handle and the water follows the spout. The tray reflects the awning as the kettle turns. Only the checkout needed a new baked light texture.

In [four full-speed runs on the M5](service-timings.json), one frame took 33.5 ms on the street before the shop door opened in the touch test. The other intervals were 16.8 ms or less. We kept recording off during these measurements.

The local website test put the opening download at 4.66 MB against a 5 MB target. Graphics allocations peaked at 141.9 MiB in portrait at Red Steps, under the 160 MiB budget. The estimate leaves out driver copies and the display buffer. A physical phone still needs testing.

Two earlier tests of the offline file on emulated touch came back with missing progress. Ama asked for the flask again in one run. In the other, the sand song vanished on reload. Four more runs of the second route kept the song. The cause is still open.

The test now seeds Guest just once. It checks the story and the cup on either side of a browser reload, then checks what Ama says when you ride back to her. All 12 return visits passed with that change. We ran three consecutive reloads on desktop and three on emulated touch for both the standalone file and the local website build.

### Jump straight to either visit

Run these commands from the game root to make standalone copies. Each one starts near the counter with a temporary save. Reload to start over.

```sh
node production/chiefs-study.cjs /tmp/elsewhere-stops --checkout
node production/chiefs-study.cjs /tmp/elsewhere-stops --tea
```

### Check the handoffs in the full game

```sh
npm run web
node production/delivery.cjs
node production/delivery.cjs --handoff
node production/sirocco.cjs /tmp/tea-return --mounted
node production/sirocco.cjs /tmp/tea-rescue --interrupt
node production/sirocco.cjs /tmp/tea-offline --returns
node production/sirocco.cjs /tmp/tea-web --web-returns
node production/graphics-bench.cjs /tmp/service-graphics --memory
node production/web-visit.cjs dist /tmp/service-web --link
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/service-run flask-desk flask-touch reprint-desk reprint-touch
```

The comparison follows the player’s camera, so changes in framing show up too. Capture both walks on the earlier build in `/tmp/shop-old` and `/tmp/tea-old`. Then run the same walks on the current build.

```sh
node production/street.cjs /tmp/shop-new garage
node production/sirocco.cjs /tmp/tea-new --mint
node production/chiefs-comparison.cjs /tmp/shop-old /tmp/shop-new /tmp/visits --handoffs /tmp/tea-old /tmp/tea-new
```

## Repeat the original Chiefs and Sin Nombre test

Run these from the game root. The first three commands write temporary lighting files. Set `EW_BAKER=cpu` to compare the same export on the CPU.

```sh
EW_BAKE=/tmp/chiefs.webp node production/chiefs-light.cjs
EW_BAKE=/tmp/dinner.webp node production/office-light.cjs --taqueria
EW_RAYS=400 EW_BAKE=/tmp/checkout.webp node production/chiefs-light.cjs --checkout
node --test production/lightmap.test.cjs
npm test
node roam/build.cjs
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/dinner-run supper-desk supper-touch lastcall-desk lastcall-touch
```

[Surface credits](../roam/surfaces/README.md) cover the material sources and the hand model. The [art record](workshop-art.json) lists the three textures made with OpenAI’s built-in image tool.
