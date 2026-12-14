# From Lucky’s Garage to the Volga and back

For the latest table, stage and handover, see [Upstairs at the Volga](Port.md#upstairs-at-the-volga).

Follow the pink cooler from Afterglow Mart to Boris’s desk, then go back to the shop. The clerk kept a copy of the receipt.

Watch the [desktop recording](Delivery.mp4) or [narrow touch recording](Delivery-touch.mp4) with sound. These local playtest files start at the shop using a save that already has the Altima. They run at normal speed through the return to the clerk. The [earlier desktop](Delivery-before.mp4) and [earlier touch](Delivery-before-touch.mp4) recordings end outside the lift. Git ignores the videos.

## What changed on the walk

Watch Keith’s hand at 0:05. He bends to pick up the cooler, catches the handle and carries it down the aisle. At 0:09 the red awning used to fill the screen for a second. Following Keith at shoulder height along the kerb keeps the car door in view even on the narrow screen. The cooler leaves his hand when he reaches the car. Stowing it inside the car remains implied.

At 0:15 Keith steps out, walks into the lift and waits for the doors to close. The lobby and penthouse still use separate sets. The lift doors cover the change. At 0:21 the cooler touches the desk before Boris pulls it across. Look for the shadow of the window frame on the rug. The player can call red at the table, read Eli’s bill and applaud the performers. The next encore has a different finish. The last spin and the bill stay in the Job section of the inventory.

After the ride down, head south on foot. Turning along the pavement used to send Keith straight back into the lift. The door now checks which way you’re trying to go. Traffic also checks for people before overtaking the parked Altima. A driver used to stop beside Mira and block the street all the way back to the shop.

For a later gameplay cut, keep the walk under the awning, the opening doors against the skyline and the exchange at the desk. Let the clerk have the last word at 0:49. The phone recording runs about two seconds longer.

## What we compared

In Keith’s game clips folder, I used the driver’s turn towards the door in clip 02 at 1:00 to 1:07 and the moving tail light reflections in 02b at 0:10 to 0:18. In Afterlight, clip 01 at 0:01 to 0:08, the bright openings stay distinct as the camera moves into shade. I compared the same walk past the shop window and the view from the lift. The Volga still has simpler faces and fabrics than the footage.

Blender and Cycles produced the cooler mesh. To rebuild the room lighting, run `node production/bake.cjs 256 mart volga` from the game repo. The offline tracer follows up to three bounces through the room geometry. It stores light at 9,216 points on each floor and 2,048 points throughout each room. Repeating the bake produced identical bytes.

## How to repeat the checks

Run `npm run build`, `npm test` and `node production/delivery.cjs`. The last check drives from Lucky’s using keyboard inputs. It stops at the first shop prompt, gets back into the same car, makes the delivery and visits Boris again. The conversation matters here. If you let Boris finish his story about his mum, he tells you what happened when she visited. The check reads the second subtitle, returns to the clerk, lets the Soda Job expire and wins on the retry. After a reload it opens the bill through the inventory wheel.

I ran that check at 1280 × 720 and 390 × 844. The narrow run disabled floating point render targets. The videos used desktop keys and emulated touch controls respectively, with the normal renderer and stereo game audio. I also ran the checks for sound, voices, inventory, saved conversations, camera settings, street lighting and reversing across the city boundary. A clean checkout reproduced the standalone file byte for byte. No physical phone or console was tested.

## Where to measure next

The [three timing runs](delivery-timings.json) used Chromium 158 with Metal and the build from 1de4e99. Run `node production/avenues.cjs` to repeat them. The median worst frame on the drive into Port Nami was 27.7 ms with motion enabled. A direct jump from the map took 238.8 ms. The median time before the first graphics resource was 116.9 ms. Shader calls took 78.3 ms and texture calls took 12.5 ms. These timings include waits in the driver.

The desktop recording had one 66.7 ms gap between animation frames at 0:16, as the lift closed. The longest gap on emulated touch was 50 ms. The 95th percentile was 16.7 ms on both recordings. Capture overhead and other checks running on the Mac can affect these numbers. Time the first call to `suite()` separately from shaders and uploads before changing when the room loads. The compressed standalone file grew by 73,504 bytes from 223088b. Check memory across ten returns on a physical phone before settling on a loading strategy.
