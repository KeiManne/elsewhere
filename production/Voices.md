# What Ren remembers

If you leave Chiefs before the glass hits the bar, Ren saves the quote for your next visit. Stay for two rounds and you’ll hear Miles Davis first, then Douglas Adams. The second time you come in, Ren greets you in Japanese.

On a slow connection that greeting used to end halfway through a word. It takes 2.95 seconds to say. The glass lands at 3.13. That left 180 ms for the browser to fetch and decode the audio. Ren still puts down the glass on time, but now he finishes the greeting before starting the quote. The room test adds a 480 ms delay and checks that you get both lines.

I made Phil’s 13 lines and Ren’s nine with [Qwen3 VoiceDesign](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit) on the Mac. Both voices came from written directions. Neither uses a recording of the real person. Ren’s seven quotes come from Keith’s Cosmos collection. The other two recordings cover his greeting and the call from Chiefs after Alba.

The game measures the speech as it plays. With the sound off, the face follows a saved reading of the same recording at 20 samples a second. On the website, that lets a muted player see Ren pause and take a breath without downloading the audio. Run `node roam/audio.cjs --bake` after replacing a recording, then `npm run build` and `node roam/audio.cjs`.

## Listening at the gym

Beat your previous score at Integr8. Listen for Phil’s offer before the bell and take your prize at reception on the way out.

[The recording log](voices-timings.json) includes the first run and the repeat after the greeting fix. The Mac ran both layouts. For the narrow one, Chromium emulated touch at 390 by 844.

In one earlier take I saw a 233 ms gap at the final bell. I couldn’t reproduce it. The longest frame interval in each new rematch was 16.8 ms. Leaving Chiefs still costs more. On the repeat, the longest gap between frames was 49.9 ms on desktop and 50 ms on touch. Chromium also flagged three long frames of 55 to 57 ms at the door. Check that transition during the [performance review](Release.md).

The volume check also caught a line in Blossom Vale. I could barely hear Moss over the river when he explained how many planks you get from a log. I went back to his original take, bringing the average from −33.9 to −20.3 dB relative to full scale. The test checks every recording and flags anything below −30 dB.

To repeat the walk, run these from the game repository with FFmpeg available.

```sh
node production/rooms.cjs /tmp/elsewhere/rooms
node production/sirocco-reel.cjs /tmp/elsewhere/night nightcap-desk nightcap-touch rematch-desk rematch-touch
```
