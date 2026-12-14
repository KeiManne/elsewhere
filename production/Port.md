# Port Nami on foot and by car

The player can now hold Tab on the street, during the step into a car and in the driver’s seat. A number or a click selects a slot. Holding Tab and choosing a direction selects it on release. The car keeps the choice stowed until Keith steps out. I and B open the travel inventory.

## Approaching from Sirocco

Run `node production/south-cut.cjs /tmp/south-cut` after `npm run build`. This records the ordinary skiff view at the entrance and in the hollow to its west. On the previous build the sea covered 52.888% of the sampled frame at the crest. The same colour check measured 0.001% after the fix. It checks for blue water in three views where there should only be sand. It also records the frame inside the city so a missing road is easy to spot.

The pavement and sand shaders now share the same outline at South Gate. Water stays in the full street scene. The test covers 1280 by 720 and an emulated touch screen at 390 by 844. The phone test runs in desktop Chromium.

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
