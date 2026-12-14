# Elsewhere on 14 December 2026

[Play the public build](https://keithjmenezes.com/elsewhere) or [watch 53 seconds of play](Cinema.mp4). The recording keeps the game sound, controls and original speed. It cuts away before the ending.

I used saved positions to line up 39 pairs of shots in the [offline gallery](Cinema.html). Click a picture to see the earlier version. Press P for the emulated phone and use the arrow keys to move between views. The two animal encounters have no earlier version. The films and gallery live on Keith’s Mac.

## A fresh game from Start to the return flight

Both runs of [build 067ec5d](Elsewhere-offline.html) started with fresh profiles and sound on. I tested touch first, then keyboard. The script starts with an empty book and uses the Worlds menu between districts. It takes the car, breaks sandstone, drives through an item box and collects the saber. Only then does the link to the house appear.

[Watch the short portrait cut](Cinema-touch.mp4) to see the controls without seeing the ending. The full [desktop](Cinema-desktop-full.mp4) and [portrait](Cinema-touch-full.mp4) recordings show the delivery and flight home. After each recording, the script reloaded the game, checked the saved answer and opened a second player’s empty book.

The [earlier recordings](morning-timings.json) caught seven gaps above 50 ms on each trip. The latest ones caught none. The longest gap was 33.4 ms on desktop and 50 ms on emulated touch. The script uses a fixed random seed. The timings describe one recorded trip per layout. They don’t measure how long the player waits for a transition to finish.

To repeat the test, run `npm run build`, then `npm test`. With FFmpeg on the path, use a fresh output folder for each recording.

```sh
node production/sirocco-reel.cjs "$(mktemp -d)" morning-touch morning-desk
```

## Where to look

* **Sirocco.** At the ridge, look past the skiff to see how the rock strata disappear into haze. Walk up to the recessed door at Red Steps. Watch the skiff meet the moving shoulder on [desktop](brush-desk.mp4) or [touch](brush-touch.mp4). You can glance off the worm or pass under it as it rises. Up close, a few rock edges still look too straight. See `61cdebf` and `f17249f`.
* **The station.** Walk [down the ramp](Ramp-desktop.mp4) past the docking rails. Follow the mail into the hold and look back from the bunks. At the chart table you can now see a planet through the windows behind the projection. The [two dancers](Dance-touch.mp4) keep time with the band. When you look along the corridor at an angle, you can still pick out the repeated wall sections. See `6713345` and `067ec5d`.
* **Port Nami.** Follow the light from the shop floor into the cold room. Look for the condensation near the seal. Leave Volga Tower and walk straight back to Afterglow. The old exit put a palm in the way. Moving the exit kept the trunk solid and cleared the path. Inside Chiefs the street fades. The faces still look stylised across the bar. Phil’s new voice at Integr8 still sounds synthetic. See `6b583a7`.
* **Salt Circuit.** Watch the line of light move across the fairing as the [bike leaves the jump](Circuit-bike.mp4). The waterfront has more depth than the run past the repeated balconies. Both vehicles completed the race, including recovery and ghost checks. See `0d7f951`.
* **Blossom Vale.** Watch the calves and sheep find their footing after you change the riverbank. Return to the same animal with the same player name. It remembers the visit. The checks cover digging, picking up a block, crafting, placing, changing the watercourse and loading an earlier save. See `a4dee58`.
* **Home and flight.** Read an article on the computer, back out and reopen it. At a width of 375 pixels the reader returned to the same scroll position. Follow [Vesper’s ice shelf](Vesper-desktop.mp4) to the weather station, then compare it with [the landing on Alba](Alba-touch.mp4). The last delivery rests on a broken shelf of basalt. See `4ca4805`.

I used [the desert photography in Dune](https://www.motionpictures.org/2022/03/oscar-nominated-dune-dp-greig-fraser-on-taming-an-epic-sci-fi-beast/) and [frames from Part Two](https://www.looper.com/1534124/dune-movies-look-like-without-special-effects/) to judge distance and light. The [material credits](../roam/surfaces/README.md) identify the scans used for stone, sand, plaster, steel, wood, rubber and ice.

In the cantina I changed the floor colour and baked the light again with the view and exposure fixed. With the floor outside the frame, the shaded wall picked up a small amount of red. The average red channel rose from 121.4 to 126.0. The [comparison](Bounce.png) tests reflected light in that room. Other interiors still rely mainly on direct lights and contact shadows.

## How the route performed

The [timing log](cinema-timings.json) lists the build for each recording. Each number below is the longest gap between animation frames on one run of the same route in Chromium on an Apple M5. For a door, the measurement covers half a second either side of the scene change. The touch layout emulates a 390 by 844 screen on the Mac.

| Route | Earlier | After |
| --- | ---: | ---: |
| Walk from Chiefs to the street on desktop | 233 ms | 33 ms |
| Walk from the street into Chiefs on desktop | 183 ms | 133 ms |
| Leave Integr8 twice on touch | 250 and 233 ms | 33 and 50 ms |
| Fly to Vesper on desktop | 150 ms | 50 ms |
| Fly to Alba and return on touch | 117 ms | 33 ms |

The sky now uses the same shader through takeoff, orbit and landing. A separate test forced a first draw and waited for the graphics processor to finish. That still took 158 ms on desktop and 199 ms with the low power settings. Across ten return flights the graphics resource counts held steady from the second return onwards.

Profile the first draw and the doors into Chiefs and Integr8 during the next [route review](Route-order.md). Run the [device checks](Release.md) on physical phones before drawing conclusions about heat, battery use or sustained frame rate. Keep the launch trailer and final gameplay film for the build that clears those checks.
