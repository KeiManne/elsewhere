# Elsewhere sound effects

Every surface has four footstep recordings. Each combines a shoe impact with a second sound, such as grit moving under the toe. The source sounds came from OpenAI Sound.

Keep each MP3 mono at 24 kHz. [The player](../samples.js) reads alternating start times and durations in milliseconds from [sprites.json](./sprites.json). Leave 55 ms of silence after the last clip as well as between clips so it can detect the extra frame WebKit adds at the start.

Check the timing, levels and frequency balance from the game root.

```sh
node roam/sfx.cjs
EW_BROWSER=webkit node roam/sfx.cjs
```
