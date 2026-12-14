# Race the ferry at Salt Circuit

Keith catches the camera coming down the straight and takes one hand off the wheel. [Watch the start](Harbour.mp4), or [open the game](Elsewhere-offline.html) and find Salt Circuit on the map. Try the bike. The [portrait run](Harbour-touch.mp4) shows how much of the road stays visible past the handlebars.

## What to watch at speed

In the [comparison](Harbour.html), hold the same frame at the first turn. You used to see a different colour on each floating box. The prize was still a surprise. A question mark now faces you even as the case spins. Take one, then watch the front wheels turn into the bend as the kart slips sideways. Look back at the water from the ferry jump on lap two.

Keith’s close shot of the red kart guided the curve of the bonnet, the narrow cuts in the tyres and the way the white glove catches the light. [Nintendo’s drift and jump footage](https://www.nintendo.com/us/gaming-systems/switch-2/featured-games/mario-kart-world/items-and-techniques/) helped me check how much time the driver has to read a turn. The rear wheel on the bike follows the road as the rider leans. Underneath the tank you can see daylight between the fork and the engine.

Watch the ceiling as you enter the tunnel. A stripe of sunlight on the road lights up the underside of the arch, like the pool with the broken roof in Keith’s reference. The lighting calculation follows three bounces. Reflections in the paint blend the two nearest views from 64 points around the circuit. A passing rival won’t appear in the paint because those views were recorded with the track empty.

Listen to the engine as you take the inside line. The echo from the nearest wall reaches that ear first. The band keeps playing in the open air. The [kart](Regatta.mp4) and [bike](Regatta-touch.mp4) runs include the results, fastest lap replay and trip back to the desert.

## Back to the desert

The [return tests](harbour-exits.json) cover six trips on desktop and six in a 390 by 844 touch window on the same Mac. The shader disk cache was off. The longest gap between frames on the way out fell from 500 to 50.1 milliseconds on desktop and from 416.6 to 50 on touch. Getting control back still took 426 to 509 milliseconds, including the fade. A physical phone remains untested.

The two settlements now load in stages during the fade. Sunport builds a street at a time, then the markets and the ship. On each return I switched between the skiff and walking. All 12 trips put me within five metres of the right gate.

The [recorded runs](harbour-timings.json) still show a 100 ms pause leaving the kart rematch on desktop. I repeated the touch start with recording off. The longest gap was 66.7 ms at 24.5 seconds, with 49.9 ms at the exit. Check those turns again on a phone during the final performance pass.

## How to repeat the checks

The fixed clock tests start on the grid with a clean race record. Between the two vehicles each input scheme used all six items. The best time was 57.43 seconds on both. I also skipped the opening with Keith’s glove still up and checked that he took the wheel before the lights changed.

Run `node production/cloudbank.cjs` to rebuild the light in the clouds. Use `EW_RAYS=320 node production/salt-sky.cjs` after changing the track or the grandstand. The second command needs a C++17 compiler. Both tools run offline.

```sh
npm run build
npm test
node production/salt-circuit.cjs /tmp/regatta
node production/salt-circuit.cjs /tmp/regatta-intro --intro
node production/salt-circuit.cjs /tmp/regatta-coast --coast
node production/salt-circuit.cjs /tmp/regatta-steady --steady
EW_COLD=1 EW_EXITS=circuit,valley,city,house,liner,circuit node production/doors.cjs
node production/sirocco-reel.cjs /tmp/regatta-film regatta-desk regatta-touch finish-desk finish-touch
EW_TIMING=1 node production/sirocco-reel.cjs /tmp/regatta-clock regatta-touch
```
