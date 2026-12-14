# Who gets the dishes?

Pax has eight flying saucers on the table. Take one or two. Leave the last one for him and watch where it lands.

In the first portrait recording, you heard Pax inviting you to play while you were looking straight at a cartoon on TV. You can now see Pax across the table. He reaches over the board to explain the rules. Come back after a reload and he remembers whose turn it was.

Ask Bram how he keeps score, then head over to the bookshelves. Tove’s reading a poem about home. There’s a tiny lit window on the cover. Listen for the page turn between her introduction and the poem. By the far window, Milo turns to check the size of the moon. He keeps both hands on his helmet.

## How to check a return visit

Run `npm run build` and `node production/night-watch.cjs /tmp/berths --section=staff`. The test runs on desktop and with emulated touch. It leaves a round, reloads with five saucers, wins, then loses a rematch. It also checks the messages in the bunk, the cartoon on TV and what Bram, Tove and Milo say the second time. Walking back towards the hatch cuts Milo’s line short.

I used [the local voice model](Voices.md) for all twelve lines. Milo waits for a pause in his line to look over his shoulder, even if the recording takes a while to load. With the sound off it uses the timing saved alongside the lines.

For the [recordings with sound](saucer-timings.json), run `node production/sirocco-reel.cjs /tmp/table berths-desk berths-touch saucers-desk saucers-touch`. The longest time between frames was 16.8 ms in all four takes on the Mac. The portrait recordings used Chromium with touch emulation at 390 by 844. The second take at the window runs an extra 1.2 seconds so you can see Milo turn back after his question.
