# A late set at Chiefs and a rematch at Integr8

[Play the local build](../roam/index.html) and take the stairs off Ocean Drive. Put a record on, play along and order a drink from Ren. Read the back of the bill before you leave. Water the plant at Keith’s house and come back to the same table.

## The request

[Watch the walk upstairs](Chiefs.mp4) or [try the narrow view](Chiefs-touch.mp4). Listen for the musician to stop as the needle touches the record. Play 1, 3, 5, 8, 7, 5. Hold the pause after 8 a little longer. Lift the needle. The saxophonist takes your timing, leaves the rest of the bar empty and returns to the tune. Compare that pause on [desktop](Duet.mp4) and [touch](Duet-touch.mp4).

The glass used to lose its edge against the wood. In clip 04, around 25 seconds in, the lamp moves across the desk as the camera turns. Watch the same effect on the varnish and the ice as Ren slides your drink over. He has eight new readings. Interrupt the pour and he saves the first quote for when you actually get your drink. When you’ve made it back from Alba, ask for a refill.

One first visit took 250 ms to draw a single frame. The graphics driver was still preparing materials for the first draw. The game now draws the bar into a single pixel behind the fade and checks when the graphics card has finished. To test an uncached material, I changed the last decimal of three lighting constants between runs. The longest frame dropped from 233 ms to 33 ms in that experiment. The fade still takes longer on a first visit.

[Check the recording intervals](chiefs-timings.json). Run `EW_COLD=1 node production/doors.cjs` to repeat the door test. This skips Chromium’s shader disk cache. The Mac can still reuse work from a previous visit. Choosing Chiefs on the map took 239 to 257 ms including the fade. The longest frame on those four entries was 16.8 ms. In the recording of the trip back down the stairs, I saw one 50 ms interval on the return to the street. The touch recordings use phone dimensions on the same Mac.

## Last round at Integr8

On Ocean Drive, walk through the glass doors. The right edge of the turf takes you past the timekeeper to Phil’s ring. Watch the two regulars at the ropes follow you across the canvas. Phil calls ten seconds. After the bell he asks whether you’ve warmed up yet.

Try [one round](Integr8.mp4) or [the same round on touch](Integr8-touch.mp4). If you beat your best on a [return visit](Rematch.mp4), Phil buys you a latte. Look for your name on the cup at reception. You can leave and come back for it on the same save. Pick it up with the gloves on.

You can also [knock over the pads](Coach.mp4). Run for the door before Phil gets to the steps. When you’re back on the pavement, go inside again. Your score stays on the card at the ring steps.

[Compare the room views](Last-Orders.html) from the stairs at Chiefs to the steps at Integr8. The [door test](integr8-doors.json) ran twice on desktop and twice at phone width. Choosing Integr8 on the map took 237 to 245 ms including the fade. The earlier build took 207 to 237 ms. The longest frame on entry stayed at 33.4 ms or less.

In the [match recordings](integr8-timings.json), the longest interval between frames was 16.8 ms for both rounds, including the rematch on touch. I saw one 83.4 ms pause just after stepping onto Ocean Drive on the way to the pads. In [six more exits](integr8-foyer.json), the longest interval was 33.4 ms. Run `EW_FOYER=1 EW_COLD=1 node production/doors.cjs` to try the door three times each way on desktop and emulated touch.

### What to look and listen for

I used the Bentleigh photos to place spectators behind the ropes and to see how a worn shirt creases under the ceiling lights. I checked the glove stitching and shadows against the municipal pool study. I baked three bounces of light in the empty gym. The fighters pick up this light as they move. Turn back at reception to see the view of Ocean Drive through the front windows.

The old soundtrack played pad hits over an empty room. Listen for the skipping rope at the back, the chain after you first hit the bag and the different sounds on a block and a clean hit. Watch the feet settle as both fighters take the weight of a strike.

I made Phil’s 13 lines with [Kyutai Pocket TTS](https://huggingface.co/kyutai/pocket-tts-without-voice-cloning), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). I used the British Stuart Bell preset from [Voice Zero](https://huggingface.co/kyutai/tts-voices#voice-zero), chose the takes by ear and adjusted the pitch, timing and room sound. The recording uses a fictional voice. On my first replay, Phil cut himself off halfway through a line as he ran across the gym. He now finishes it on the way to the door.

## Earlier visit

We recorded build \`c2979ab\` and compared it with \`ebc0587\`. The [desktop recording](Last-Orders.mp4) and [portrait recording](Last-Orders-touch.mp4) cut between six playtests at normal speed. Both keep the game sound and controls on screen. These local files are for checking the game before we make the launch film.

## What changed on the walk

Compare the [desktop views](Last-Orders.png) and [touch views](Last-Orders-touch.png). The earlier build is on the left of each pair. The recorder matched each view to the same cue in the game.

| Stop | What went wrong | What to look for now |
| --- | --- | --- |
| Chiefs | The stairs led to a close view of an empty record deck. A guest in the first revision then filled the portrait view on the walk to Ren. | A saxophonist plays against a folded curtain. Two listeners share the window bench. Listen for the horn to change sides as you turn. |
| Turntable | The last two keys dropped onto a second row on a narrow screen. | All eight keys sit above the stick. The musician rests as the needle comes down. The last chord carries through the door. |
| Integr8 | Walking down the right edge of the turf could miss the ring entrance. | Phil invites you in from across the width of the strip. Keith walks round the post. A member skips behind the ring and another sits on the bench. Your best score stays up for the next round. |
| Ocean Drive | A parked car hid the exchange with Phil. | The camera looks over the roof. Watch the red pad, then go back inside to see what Phil has put away. You keep your progress. |
| Keith’s computer | Closing an essay lost the page. Chromium also prevented the local game from reading the scroll position inside a separate file. | Open *On Advice* at Chiefs. Close it halfway through and walk up to the monitor at home. The screen shows the title. The article opens where you left it. |
| Kitchen window | The paper slipped below the portrait frame. A leaf covered the revision. | The watering can tips, the flower opens and the tag reads “Building a beautiful garden.” Move or drag to take the camera back. A visit to the Vale leaves a print on the sill. |

## What we compared

In Keith’s Studio Ballade reference *Jazz bar.jpeg*, you can pick out the saxophonist by the light on the curtain behind him. The first eight seconds of the Afterlight study in clip 01 show how little reflected light it takes to read the dark side of a rail. We used the shape of each room to calculate where the light lands after three bounces. The game reads those results from 9,216 points on the floor and 2,048 probes throughout each room.

We used the Integr8 Bentleigh adult boxing photograph to match the colour of the ropes and the cool light on the training partners. Clip 04 from 21 to 29 seconds shows a desk lit by a lamp and a window. The photograph next to the flower comes from the actual [Blossom Vale walk](Blossom-Vale-brook.mp4) at 2.16 seconds.

## How to repeat the checks

Run these from the game repository. Set `FFMPEG` to the encoder path if needed. Use fresh recording folders. The optional second argument to the editing script points to the same six takes from the earlier build.

```sh
npm run build
npm test
node roam/continuity.cjs /tmp/return
node roam/voices.cjs
node roam/audio.cjs
node production/rooms.cjs /tmp/rooms
cp roam/index.html /tmp/rooms-offline.html
node production/rooms.cjs /tmp/portable /tmp/rooms-offline.html
node production/sirocco-reel.cjs /tmp/takes lastcall-desk lastcall-touch latepress-desk latepress-touch bluecorner-desk bluecorner-touch roundtrip-desk roundtrip-touch rematch-desk rematch-touch latte-desk latte-touch gardentag-desk gardentag-touch desk-desk desk-touch
node production/room-edit.cjs /tmp/takes
```

The film starts each take with the room shortcuts available. Only the garden take starts with four stamps. The separate story check starts with three, confirms the envelope stays locked, then adds the fourth and reads the address. The player still has to fly to Alba and collect the answer.

All 55 unit tests passed. At Integr8 we hit the bags, entered the ring from both sides and went back in after Phil caught us outside. We interrupted Ren halfway through a pour to check that the first quote was still there. After his call to Alba, we went back for fresh ice. The reading checks covered contents links, footnotes, photographs and a second player. After closing the essay and reloading, the scroll position matched at 2,278 pixels on desktop and 2,763 pixels in the narrow layout.

Writing uses the bundled essays when opened from disk. The other tabs can open the linked local site where it exists. A detached copy uses the bundled pages. We tested both layouts, then exported the committed game into a clean directory and built it again without the personal site. The same reading and return checks passed there. The hosted site was untouched.

## Delays in the earlier build

The [recording intervals](last-orders-timings.json) come from Chromium on the Mac. The recordings used a 1280 × 720 window and a 390 × 844 emulated touch viewport. The separate interaction checks used 1366 × 810 and 375 × 740. No physical phone was tested.

Returning to the street from Chiefs took 400 ms between animation callbacks on desktop and 317 ms in the touch layout. Other tests were running during the capture. Measure the city rebuild in isolation before choosing what to retain between visits. The recording tells us how long the player waited. To separate graphics time from the work of building the street, repeat this route with only the game open and measure each step as the player goes downstairs.

For the [release pass](Release.md), keep the camera on Ren as the glass slides across the bar. Then try the same walk on a phone with headphones. The second shot worth keeping is the flower opening with both moons behind the paper. Record both again on the final build.
