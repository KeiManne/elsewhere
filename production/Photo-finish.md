# Who crossed first?

Two karts can cross the line between the same pair of frames. Which one won? The game now works out when each rider reached the paint from their position on either side of it. That matters when a bump after the line puts the runner-up ahead before the next frame.

## Listen on the second lap

Take a kart first, then a bike. Keep a clean line into the last bend and listen for the crowd. Race control has eight new recordings. You’ll hear a different call on the last lap when you return with a stamp.

Win with a rival at most 1.5 metres behind and the announcer calls the margin. Finish second within a tenth of a second and you’ll hear the other side of that exchange. When there’s clear space, beat your best time to hear the record call. The first saved time sets the mark for the next run.

Look behind the rider as they raise a glove. The coloured paper used to follow the winner down the road. It now falls where the crowd threw it.

## Try to interrupt the call

The first phone layout put the caption over the results. At 568 × 320, the touch area for the accelerator also reached across Bike in the garage. Try changing vehicles there, then tap Watch best lap while the announcer is still speaking. The next frame should show the replay with the radio quiet. Reset on the first straight and check that “Go!” clears.

The input test uses both vehicles, all six items and the same route on keyboard and emulated touch. It checks the splits against the clock, saves a ghost and leaves during a paused replay. Keep a separate test for the photo finish. Both riders have to reach the line on the same simulation step to catch the original error.

```sh
npm run build
node --test roam/salt.test.mjs
node production/salt-circuit.cjs /tmp/flag/hud --radio
node production/salt-circuit.cjs /tmp/flag/steady --radio --steady
node production/salt-circuit.cjs /tmp/flag/both
node production/sirocco-reel.cjs /tmp/flag/run finish-desk finish-touch
```

## What changed on the clock

The best race came in at 57.43 seconds on keyboard and emulated touch. The route used all six items. The finish stayed readable after rotating the phone to 568 × 320 and back. The test repeated the route with the camera steady.

In [the recordings](photo-finish-timings.json), 95% of the intervals between frames were at most 16.7 ms on the M5. One desktop interval reached 66.7 ms during the paused replay. Chromium also flagged a long frame on the way out on touch. I recorded the whole trip again using the same build. Neither pause repeated. The longest interval was 33.4 ms on both runs. Keep the replay pause in the physical phone test.

The local film `Salt-Circuit.mp4` cuts 34 seconds from the desktop run at playing speed. It follows the start, the second lap, the harbour crossing and the flag. The eight calls use a voice generated locally with Qwen3 VoiceDesign.

## Try a rematch

After your first race, turn on Pro rivals and rotate to landscape. At 844 × 390, the game used to clip the first letter and the tick. The test now measures the text inside each button and checks a tap near all four corners. The rematch choices also sit clear of the joystick in portrait.

“First place!” disappeared after 1.03 seconds in both earlier recordings. With sound and subtitles on, it now stays for 1.87 seconds on desktop and 1.85 seconds in portrait. You can read it through the salute. The engine and crowd come back up as the voice stops. Start another race, choose a replay or recover and the old caption should clear at once.
