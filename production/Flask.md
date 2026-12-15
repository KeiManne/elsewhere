# A cup of tea at Red Steps

Ask Ama where her flask went, then find it at the Saltwell pump. Pull the handle and let the stream fill the flask. Read the message on the lid before bringing it back. You can say no to tea and come back for it.

Watch the handle when Ama pours. Her hand follows it as the spout tilts. Only your cup fills. When you ride back into the courtyard, ask Rafi what Ama gave him. Try interrupting his answer. He’ll finish the story if you ask again.

At Sunport, let Taro show you the Singing Flats on his map. In the first desktop shot, the subtitles hid the route. You can now follow the dots to the red ring. Rook used to look at the wall while talking about the crate. Now he looks towards the slats. Knock twice and watch what answers. Try asking about the socks again.

## What to replay

```sh
npm run build
node production/sirocco.cjs /tmp/flask
node production/sirocco.cjs /tmp/skiff --mounted
node production/sirocco.cjs /tmp/traders --market
node production/sirocco.cjs /tmp/desert-cast --people
node production/sirocco.cjs /tmp/singing --flats
node production/sirocco.cjs /tmp/interrupt --interrupt
node production/sirocco.cjs /tmp/still --mounted --reduce
```

The first route reloads after the pickup. The second keeps going on the same save without reloading. The cast test sets a few discoveries directly to check the stories in a different order. The Singing Flats test earns the sand song in play. Leave the Flats before the worm surfaces, then return and wait for it to break through. Listen again in Inventory. Reload and ask Stilgar who else has heard it.

Let the three traders finish their lines and decline each offer. Vell should still offer you a piece of fruit. Taro should remember marking your map only after you accept. For Rook, wait until the last second of the recording before you knock. His voice and subtitles should give way to the sound from the crate.

Try taking off while the crate rattles, the pump runs or Ama pours. Land immediately. You should be back on foot where you started, free to talk again. If you leave before the flask fills, you’ll need to pump again. A delivery you’ve already made still counts. With reduced motion on, listen for the kettle and watch the cup fill while the camera stays still.

The [portrait notes](../roam/surfaces/README.md#people-in-port-nami) cover how the characters were made. I used Keith’s Fremen still to study the blue eyes and faces in shade. I used the contrast between the dark walkway and the sunlit pool in [Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) to judge how much detail the face should keep against the dunes. The new voices are locally generated with Qwen3 TTS VoiceDesign.

## What the recordings show

The [timings](water-timings.json) cover four short trips at normal speed with sound. The tea recording starts with the flask already in the player’s bag. Each trip uses the ordinary controls and camera. The 390 by 844 run emulates touch on the same Apple M5 as the desktop run.

On the first recording, three desktop frames took between 66.7 and 100 ms. I repeated all eight takes after the market and framing changes in `d0b3673`. The 95th percentile interval between animation callbacks was 16.7 to 16.8 ms. The longest interval was 50 ms on the way to Ama in portrait. The old tea recording topped out at 16.8 ms. Investigate the approach before adding more detail.

I also repeated the three desktop approaches without recording the picture. The longest callback interval was 33.3 ms. Chromium still reported two long animation frames of 59 and 64 ms near the Singing Flats. Those measurements include browser work between callbacks. Check the first visible frame of the characters and the upload of their shared texture on a phone.

On `8e32f6e` I recorded Rook twice on each screen. The first time I interrupted his last word. The second time I waited for the whole line. The subtitles cleared before the knock in both takes. On the same build, the longest interval during the tea trip was 33.4 ms. Chromium still reported a long frame about 6.7 seconds into both approaches to Red Steps, 54 ms on desktop and 56 ms in portrait.

```sh
node production/sirocco-reel.cjs /tmp/sirocco-sound redsteps-desk redsteps-touch passenger-desk passenger-touch flask-desk flask-touch summon-desk summon-touch
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/sirocco-gaps passenger-desk redsteps-desk summon-desk
```
