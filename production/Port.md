# Port Nami on foot and by car

The player can now hold Tab on the street, during the step into a car and in the driver’s seat. A number or a click selects a slot. Holding Tab and choosing a direction selects it on release. The car keeps the choice stowed until Keith steps out. I and B open the travel inventory.

## Approaching from Sirocco

The drive through Sirocco now ends at two stone signal posts. The game starts building Port Nami when the player crosses the boundary. The last frame on the sand fades to black. The first frame on the other side puts a driver in a car and keeps a walker on foot. The rocks around the palms can stop a skiff.

Watch [the crossing](South-Gate.mp4) or [the same drive with touch controls](South-Gate-touch.mp4). The [comparison](South-Gate.html) follows both sides of the gate and looks west across the hollow. The narrow view is Chromium emulation on the same Mac.

The [timings](south-gate-timings.json) separate the approach from the cut. With normal motion and a GPU readback, 95% of the approach steps took at most 4.0 ms in both new runs. The old runs came in at 14.3 and 16.8 ms. The tradeoff is a longer cut. Starting the city after crossing took about 0.42 seconds in this test, up from 0.044 seconds. The new skiff also brushes the rocks, so it takes a slightly different line. In the normal-speed replay, the longest interval between browser frames fell from 50 to 33.3 ms on desktop and from 66.7 to 33.4 ms on emulated touch. The browser kept calling the game during the fade.

After `npm run build`, run `node production/south-cut.cjs /tmp/south-cut`. The test catches both the waterfront shader and the city dashboard on the old approach, even when the player turns away. Both must first appear after the crossing. Use `node production/avenue-return.cjs` for the reverse trip and shortcuts. Use `node production/avenues.cjs roam/index.html 2` for the separate timing check.

## Two passengers and a lift

Zia uses the door opposite Keith. Both passengers affect the suspension. A blocked door keeps the ticket with Zia. The sound follows the latch, the seals, the starter and the changes in engine speed. The camera stays with Zia as she steps onto the pier. It releases when the player looks around or moves.

The three tests in `roam/ferry.test.mjs` include a cancelled pickup, changing cars and a delivery from each side at 30, 60 and 120 Hz. Run `node production/street.cjs /tmp/nami city` to follow the walk from the kerb and look back from the end of the pier. Use `node roam/weaponWheel.cjs` to check key repeat, keyboard focus, touch, the drive and the first step out.

## The crowd on Ocean Drive

A loud interruption can reach the next corner. People duck, turn and run at different times. Drivers brake, then wait for a gap. The first person to call out has the floor. If there’s a pause, Vic or Nell can answer from the pier. Some residents mention what happened the next time you speak.

A minor fall gives the person time to get back on their feet. A fatal fall leaves the body and a bloodstain on the pavement until the player leaves the district. The next visit restores that person and any unfinished conversation can start again. The incident never awards or removes a stamp.

Run `node production/street.cjs /tmp/nami-crowd witness` to see the contact, walk closer, wait for the crowd to clear, visit the house and return to Zia. The recording uses `witness-desk` and `witness-touch` in `production/sirocco-reel.cjs`. Both ten-second recordings peaked at 16.8 ms between frames in Chromium on the Mac. The second view emulates a touch screen. We have no measurement from a handset yet.

## Zia’s return ticket

Give Zia a lift, follow her along North Pier and walk to the gangway. Your ticket works both ways on the Lyrebird. Press V or tap View for the observation deck. You can look around from either camera. If the ferry is at the other end, call it over. Visit the pier before meeting Zia and the ticket gate will point you to her.

The boat moves sideways off its berth before it turns. The two hulls leave separate wakes. The engine sound follows the boat when you call it. The metal footsteps stop at the timber deck. The [Geelong Flyer](https://incat.com.au/vessel/hull-095/) helped me judge how low the cabin should sit between the floats.

I checked the [round trip](Lyrebird.mp4) and [touch controls](Lyrebird-touch.mp4) from the game camera. The first recording showed a blank corridor behind Keith as he walked out. The second shows the handrails and saloon doors all the way to the ramp. The longest [gap between frames](lyrebird-timings.json) on either recording was 16.8 ms.

Run `node production/street.cjs /tmp/north-pier city` to repeat the ride, skip the return, call the ferry and change districts halfway across. The map takes you back to Ocean Drive. Your ticket stays in Inventory under Ferry. Run the same command with `landing` in place of `city` to try the walk without a ticket.

## Through the doors

Walking into Chiefs used to draw every record sleeve, bottle label and window in one go. The game now draws them in groups during the fade. Integr8 draws its soft pools of light separately from the fibres and distance marks on the turf. The markings keep their original resolution.

I took the same map route twice per layout in both builds. The longest frame entering Chiefs fell from 83 to 17 ms on desktop and from 100 to 17 ms on the touch layout. Integr8 went from 83 to 33 ms on both. The longest frame on the way back to the street stayed around 33 ms. These figures measure pauses during the fade on one Mac. They say little about how fast a phone can draw either room.

Run `node production/doors.cjs roam/index.html previous.html` to repeat the [timing check](doorway-timings.json). Run `node production/rooms.cjs /tmp/rooms` to try the bar, sparring, a second visit and the house reader.

## Getting through Afterglow

I tried eight stops at the same shop window. I varied the wait between seeing the prompt and choosing to go in. Keith got stuck four times. With a raised kerb along the two loading bays, he reached the till eight times. A customer steps away from the entrance as he crosses the pavement. If the passenger door has no clearance, he can walk round the car from the driver's side.

On the return walk from the Volga, a second test caught Keith between his own rear bumper and a palm. The two palms now grow a little closer to the building. Both final recordings run for about 73 seconds. On the M5, the longest gap between frames was 16.8 ms on desktop and 16.8 ms with touch emulation. One earlier desktop run paused for 83.4 ms on the way back to the lift. I kept that run in the log. We still need to test on a phone.

Run `node production/delivery.cjs` to try the later stop, deliver the cooler and walk back. The checkout has a new line if you keep asking for receipts. The test waits for the clerk to finish speaking before it asks again.

I used [photos of a Los Angeles shop](https://cityclerk.lacity.org/onlinedocs/2021/21-0967_misc_2_08-26-21.pdf#page=32) to judge the shelf heights, space between packets and depth of the coolers. In the first Afterlight clip at six seconds, sunlight bounces off the floor onto the wall beside the window. The new lighting calculation for Afterglow includes the window frames, shelves and the cold room. Walk back to the door to see the reflections move across the tiles.

## Keeping the lift ride smooth

Opening the Volga once took 100 ms on desktop. The biggest pause came when the game first drew the room. I counted 16 new graphics programs in that frame. The game now prepares the room as you leave Afterglow. It asks the graphics driver to finish those programs over several frames, then sends the furniture and people in small groups.

Watch the [drive from Lucky’s to Boris](Afterglow.mp4) or the [touch recording](Afterglow-touch.mp4). The [timing file](checkout-timings.json) lists the first recordings and their repeats in that order. The longest interval fell from 100 to 16.8 ms on desktop and from 66.7 to 16.8 ms in the narrow layout. Both recordings used Chromium on the same M5 with game sound on. A physical phone still needs a run.

To repeat it, build the game, then run `node production/sirocco-reel.cjs /tmp/checkout checkout-desk checkout-touch` with FFmpeg on your path. Use a fresh output folder. The route opens Lucky’s from the map and uses the controls all the way to the handover.

## Upstairs at the Volga

Watch the [desk, wheel and stage](Volga.mp4) or [the same visit with touch controls](Volga-touch.mp4). The walk from Lucky’s takes about 35 seconds. On the first ride up, Boris opens the cooler, reaches in and hands Keith a smaller one. The inventory message appears as Keith takes the handle. Talk to Boris again to hear what his mum thinks he does for a living. Step away from the desk while he’s talking to get the camera back.

At the table, move along the padded rail to choose a colour. The end near Boris calls red. The end near the receipt calls black. The chip follows you until you call. Zero pays neither colour. You can keep the napkin even if you lose. Open Inventory after a reload to check what the croupier wrote. Older saves only allowed red and still show it.

I studied how the stage lights fall on faces and how the towers change colour with distance in Rockstar’s [Vice City photographs](https://www.rockstargames.com/VI/only-in-leonida/vice-city). The view through the glass uses Keith’s own sunset photograph. I put several rows of buildings between the window and the horizon so their edges move past one another as you walk.

In the second Afterlight clip, you can follow the sunlight across the floor as the camera moves from the changing room to the pool. At the Volga, the shadow map now covers the window bars, the desk and everyone in the room. It also tells the renderer where to draw light in the air. That calculation stops at the window. I baked the indirect light again after moving the chandelier out of the view of the wheel.

In the first version, the dancers’ shoes sank about 8.5 cm into the stage. They now take turns leading a 16-bar number. The muted trumpet and reed parts alternate every four bars. A test checks the lowest point on both soles through 18 beats, including the turn and bow.

Run `node production/delivery.cjs` to check both calls, the side job, the second visit and the saved receipt. Run `node production/sirocco-reel.cjs /tmp/volga volga-desk volga-touch` for a new [recording with frame times](volga-timings.json).
