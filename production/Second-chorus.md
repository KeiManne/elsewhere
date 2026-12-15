# Do you do weddings?

Stand between the twins in the cantina and pick **Dance with the twins**. You have sixteen beats. Follow the red twin. His brother checks what he’s doing half a beat late. Stay for the scores and watch the horn player turn his card round.

You can step out at any point. Finish once and Dot remembers the routine next time you ask for directions. The dance is optional. You still have to spar to get the pin.

## The bell

[Pip’s receipt](Table-four.md) used to stamp itself. Now he hovers up to the table and holds the washer in the two brass fingers on his service arm. On the next eighth note he taps the bell, flips the washer onto the bill and leaves Roz to work out what she’s going to do with the tip.

The pickup on the ramp used to cover Keith’s legs in portrait. It fades out of the shot while the band judges you. Step away and it’s still there to collect.

## Checks on the way back

* Walk past Zip in the hold, turn and speak to her from the lift side. The prompt moves with her as she leaves the rail.
* Sprint up to the TV in the crew quarters and start *Moon Lunch* as you let go. You should be able to watch the film without walking out of range.
* At the table, click beside the invitation. The cursor should stay visible. Press the key twice on the last turn. The saucer has to land before you can start the next game.
* Walk away on the fourth beat, then come back. Finish a dance, reload, ask Dot for directions and listen. Check the stamp book before and after the spar.

Run `node production/night-watch.cjs /tmp/watch` after the build. The dance starts with a fresh player so the test can tell which activity awarded the pin. The same trip checks the full route to Bay 02 and home on desktop and emulated touch.

## Timing the cut

In the first take Roz spoke while the washer was still in the air. In the second I heard the bell ring as the brass fingers came down. The washer clicked against the tabletop. Roz started her line over the paid bill. The shot went to her face in the pause after “washer”.

The longest gap between frames was 16.8 ms on the M5 in [both takes](chorus-timings.json), with the controls, subtitles and band on. I used desktop Chromium and its 390 by 844 touch mode. A physical phone still needs a run.

I also checked Moss’s longest reply at 320, 390 and 844 pixels wide. You can decline with one tap. Holding Break or Place while you decide leaves the blocks alone.

## Watch the horn player

Ollo tells you to watch the horn player. In the first recording the drummer had the upside-down nine. Now the horn player checks his card and turns it over. You can see all three marks on a tall phone, including with camera motion off.

I checked the [dance and the bill](horn-timings.json) again on the Mac and in the touch layout. The longest interval between frames was 16.8 ms in all four new recordings.

Run `node production/night-watch.cjs /tmp/bell --section=bell` to approach from Ollo’s side. Switch to Pip before the bell rings, walk away during payment or interrupt Roz. Pip takes the long way around the cups. You can read his receipt as soon as he’s finished.
