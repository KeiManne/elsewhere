# Turn around at Integr8

Walk up to the sliding doors from Ocean Drive. The ring used to disappear behind a blue wall marked “Since 1986”. Look through the doors now and you can see Phil waiting at the ropes. The turf runs along the right. The red bags hang on the left.

I used the black ceiling and bright wall behind the group in [Integr8’s gym photos](https://www.integr8martialarts.com.au/) to check the view from the pavement. In Keith’s first Afterlight clip, the sunlit arches remain visible from the darker walkway between 0:01 and 0:08. I used the parked car and the line of palms across Ocean Drive for the same test on the way out.

## Which parts move

The two rooms share a door frame, handles and rollers. The view through the glass comes from the game. From the street the camera projects a still of the gym onto the floor, walls, ceiling and ring. The people inside start moving when you enter.

Look back from the mat. If you walked in from the street with normal motion, you’ll see the car you left outside. The game takes one picture of the street before releasing the city. Traffic in that picture stays still. A map visit or a reduced motion cut uses the same view with the default car.

## Coming back onto Ocean Drive

The first cut rebuilt the supermarket while you were still looking at the exit. The street now loads the nearest people first. The shop shelves and distant pedestrians follow over the next few frames. On two consecutive walks out, the time from leaving the gym to drawing the street fell from 315 to 278 ms and from 298 to 224 ms on emulated touch. Changing when the graphics driver checked its shaders didn’t improve both crossings.

I recorded two trips on a Mac with an M5 chip, once at desktop size and once with touch emulation. The first goes out, turns round, heads back to the mat and leaves again. In the second, Phil gives chase. The biggest gap between game frames fell from 133.3 to 33.4 ms across the four recordings. The screen recorder still missed some frames, with up to 83.3 ms between pictures. See [the runs and the four loading experiments](integr8-door-timings.json).

With the recorder off, the longest gap fell from 116.6 to 50 ms. Both chase runs still hit 50 ms under the fade. I haven’t tested a physical phone.

## Repeat the walk

Run `npm run build` and `node production/rooms.cjs /tmp/foyer --foyer`. Try the exit prompt and walk straight out on the second visit. Turn both ways beside the parked car. Check the opposite door frame when using the thumb stick.

Use `node production/sirocco-reel.cjs /tmp/mat foyer-desk foyer-touch bluecorner-desk bluecorner-touch` with FFMPEG set. The second pair follows Phil onto the street. To refresh the two stills, run `node production/gym-window.cjs /tmp/gym-views`, compare the ring and the harbour, then copy the two WebP files to `roam/surfaces`.
