# Play Sunjack twice

Walk to the cabinet near Chiefs. Swap the last card in your hand for the one Mox is showing. He tells you which card he wanted to keep. A tie earns you his token. Leave, open the machine again and listen to his greeting.

The old score ran off the left edge at 390 pixels. The smaller question mark now stays beside Mox’s visible total. Each number has its own drawing. The cards trade places on the felt, and the row of lights on Mox’s face follows his voice.

Run `node production/cabinet.cjs` after building. The test deals known hands and checks all 17 lines, a second visit, the token, a tie and the eleven-card hand. [Live recordings](sunjack-timings.json) include sound. The phone views use Chromium emulation. A separate recording made during a site check had a 367 ms gap. Neither isolated run reproduced it.
