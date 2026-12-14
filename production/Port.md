# Port Nami on foot and by car

The player can now hold Tab on the street, during the step into a car and in the driver’s seat. A number or a click selects a slot. Holding Tab and choosing a direction selects it on release. The car keeps the choice stowed until Keith steps out. I and B open the travel inventory.

## Approaching from Sirocco

Run `node production/south-cut.cjs /tmp/south-cut` after `npm run build`. This records the ordinary skiff view at the entrance and in the hollow to its west. On the previous build the sea covered 52.888% of the sampled frame at the crest. The same colour check measured 0.001% after the fix. It checks for blue water in three views where there should only be sand. It also records the frame inside the city so a missing road is easy to spot.

The pavement and sand shaders now share the same outline at South Gate. Water stays in the full street scene. The test covers 1280 by 720 and an emulated touch screen at 390 by 844. The phone test runs in desktop Chromium.

## Two passengers and a lift

Zia uses the door opposite Keith. Both passengers affect the suspension. A blocked door keeps the ticket with Zia. The sound follows the latch, the seals, the starter and the changes in engine speed. The camera stays with Zia as she steps onto the pier. It releases when the player looks around or moves.

The three tests in `roam/ferry.test.mjs` include a cancelled pickup, changing cars and a delivery from each side at 30, 60 and 120 Hz. Run `node production/street.cjs /tmp/nami city` to follow the walk from the kerb and look back from the end of the pier. Use `node roam/weaponWheel.cjs` to check key repeat, keyboard focus, touch, the drive and the first step out.
