# Keep the receipt

Take the Altima to Afterglow Mart. Watch the till. The clerk opens it before he recognises you, then points towards the fridges. If you walk away in the middle of his sentence, the directions appear as you leave the counter.

At the Volga, watch the little cooler come out of the big one. Choose **Talk to Boris** once he’s put the lid back on. He checks the lift when he mentions his mum. Interrupt him, try again and let him finish. Next time he tells you what happened when she visited.

Call a colour. When the ball settles, the dealer offers you a cocktail napkin. Keep it. Take the lift back down and walk to Afterglow for a copy of your receipt. Ask for one more.

## What to compare

Look at the car door on the way in, as in [Shikhar’s second clip at 1:00](Elsewhere.md#the-reference-room). Inside, use the view from the dark walkway in Afterlight at 0:01. Watch the clerk against the window and Boris against the bright skyline. In the first recording, the text gave away the clerk’s line. The dealer’s first close view also showed the edge of the cabinet through her waist. In portrait, the clerk turned his face out of frame. The camera now eases back so you can follow his hand.

The clerk, Boris and the dealer have eleven new recordings made locally with Qwen3 TTS VoiceDesign. Their faces follow the sound and use the same timing when muted. The [face studies](../roam/surfaces/README.md#people-in-port-nami) also cover the other guests and performers.

## Replay the delivery

Run `npm run build`, then `node production/delivery.cjs`. Add `--reduce` to try it with reduced motion. The test starts at Lucky’s, interrupts Boris, returns to Afterglow, loses the timed job, tries again and checks the keepsakes after a reload. It disables floating point render targets on the emulated phone.

Run `node production/street.cjs /tmp/volga garage` for both sets of close views with subtitles. The [recording times](receipt-timings.json) come from `node production/sirocco-reel.cjs /tmp/receipt volga-desk volga-touch` at normal speed with sound. The recording ends on the street when the lift opens. The return conversation runs in the separate delivery test.

The [web test](web-visit.cjs) estimated 4.69 MB at the dunes and 6.55 MB at the garage, counting the compressed page and game files. It excludes third parties. The browser left the salon portraits unloaded on this first visit to the garage.

## If you walk away

At the desk, press Escape as Boris opens the lid. Try to talk again before he puts the little cooler down. On the next run, step back instead. Watch where it lands. You keep it either way, and the confirmation should appear once, after the handoff.

On a narrow screen, Keith’s shoulder used to hide the small cooler. The camera now looks across the desk as Boris opens the lid. It moves closer once he passes the gift to Keith. Watch his face when he checks the lift on the second visit. His hands and eyes still move with camera motion off.

Run `node production/delivery.cjs --handoff` with and without `--reduce`. Add `--steady` to the street recording command to turn off camera motion alone. Compare [both drives](lift-timings.json) on the same Mac. The portrait run emulates touch.
