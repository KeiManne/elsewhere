# Moss at the bridge

Look left of the sandstone block on your way into Blossom Vale. [Moss spreads four boards across his workbench](Joiner.html). Ask how he made them. Then break the log, walk over the loose wood and choose Cedar planks in Inventory. Once you’ve made a set, go back to him.

## What changed in play

The fox used to get the first word even when you were looking straight at the log. Now the pickup hint stays on screen. The light on Moss and the animals follows edits to the blocks around them. The nearest bridge lamps sit farther apart so they clear his head in portrait.

Moss remembers which players have tried the recipe, even after they close the game and come back. If the player already dug out the ground, he explains the recipe without asking them to break a missing block. Talking to him leaves your inventory and stamps alone. Yui still has the springboard.

I auditioned six original voices locally with [Qwen3 VoiceDesign](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit). The four lines come from one take. Listen for the pause after “half a bridge” in the [desktop recording](Joiner-desk.mp4) or the [portrait recording](Joiner-touch.mp4).

## Repeat the visit

After `npm run build`, use `node production/vale.cjs /tmp/vale-joiner --joiner` to check both control schemes, a reload and an older save. Omit `--joiner` to check the other paths through the Vale.

To capture a fresh pair of films at normal speed, use `node production/sirocco-reel.cjs /tmp/vale-films joiner-desk joiner-touch`. The [frame timings](joiner-timings.json) cover Chromium on this Mac. Portrait uses touch emulation. The films and comparison page are local files.
