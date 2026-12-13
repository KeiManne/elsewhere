# The night shift at Sunport

Watch the [desktop trip](Night-Watch.mp4) or [portrait trip](Night-Watch-touch.mp4) with sound. Each recording cuts between visits made with the game controls. The [earlier desktop trip](Night-Watch-before.mp4) and [earlier portrait trip](Night-Watch-before-touch.mp4) cover the same first three visits. The last visit adds the drummer’s invitation and the duel.

## Bay 01 to the bandstand

At 0:15 the escort peels away. Watch the markings on the shuttle through the pressure lock and into Bay 01. You can inspect the cargo and walk up to the ramp for a ride back. Skipping the flight still puts you beside Dot.

At 0:30 listen for the horn through the arch. The [desktop comparison](Night-Watch.png) shows the old room above the new one. In the [touch comparison](Night-Watch-touch.png) the old room is on the left. The twins used to float over a bright chequerboard. Now each takes a step to turn, plants one foot and shifts weight onto it. Their shoulders interrupt the strip of light across the floor. Talk to the blue twin to see how the camera follows him when he steps aside.

At 0:38 watch the horn player’s scorecard. Let the brothers put themselves back together, then ask the red one about his arm. In the [extra desktop take](Night-Watch-bill.mp4) and [touch take](Night-Watch-bill-touch.mp4), wake Pip and ring the bell on the other table. The thing he leaves beside the receipt explains Roz’s line.

## Gale’s request

Pax saves the board at the start of your turn. Leave the room with five saucers left, reload and sit down again. Open the lower bunk curtain to find out why Gale can’t sleep. The note changes after the duel. Losing or withdrawing after the sentries lets you start again with Gale.

The [desktop stills](Night-Watch-crew.png) and [portrait stills](Night-Watch-crew-touch.png) follow the crew between shifts. Backing up to the nursery door used to push the camera into the courier’s hood. Compare the new view on the right in [landscape](Night-Watch-door.png) and [portrait](Night-Watch-door-touch.png).

## References and footage

I studied the [cantina doorway](https://www.starwars.com/databank/mos-eisley-cantina) for the low arches and the silhouettes around the bar. I used Keith’s formation still and the [heavy droid study](https://www.starwars.com/databank/super-battle-droid) for the proportions of the twins. They share the castings of the existing Sunport patrol. The room, regulars and receipt were built for Elsewhere.

In Keith’s dossier I used the light coming through the windows in Afterlight, clip 01 at 0:01 to 0:08. The bunks in Vesper, clip 04 at 0:21 to 0:29, gave me the idea of leaving a personal object under a reading lamp. No Vesper assets went into the game.

For the later trailer, keep the shuttle against the planet at 0:14, the upside-down scorecard and the instant the light hits Gale’s face. The mail flight past the rings deserves a separate uninterrupted take. These are local test recordings. Git ignores the films and stills.

## Repeat the checks

The [station test](night-watch.cjs) checks 102 stops on each layout. It advances time in steps and draws at the stops. The [recorder](sirocco-reel.cjs) runs at normal speed with the game audio and needs FFmpeg. Run these commands from the game root with fresh output folders.

```sh
npm run build
npm test
node roam/audio.cjs
node roam/voices.cjs
node roam/inventoryControls.cjs
node production/night-watch.cjs /tmp/watch-views
node production/sirocco-reel.cjs /tmp/watch-films port-desk port-touch ramp-desk ramp-touch band-desk band-touch duel-desk duel-touch round-desk round-touch
node production/measure.cjs roam/index.html 2
```

The full route includes a missed parcel, three catches, the rebuilt plane, both lift rides, the radio and star chart, the Aster 04 flight, the letter and the seed library. It checks the stamp, a timed-out spar, a rematch, the saved receipt, the duel checkpoint and the return to the dunes. A touch run once lost the saucer count on a fresh navigation. The test now checks storage before and after a browser reload. Both layouts passed that test. Recheck a completely closed tab on hardware.

## The docking pause

The weakest second is 0:17. The picture pauses as the flight gives way to the playable hangar. The [timings](night-watch-timings.json) show a gap of 283 ms on both layouts, up from 217 ms on desktop and 200 ms in portrait. Some tests ran alongside recording. Repeat in isolation before attributing the increase to any one change. Split construction, shader preparation and the first draw at that handover. Check a cancelled flight for retained resources before moving work into the approach.

The first map jump into the station took 266 to 279 ms in two runs. The desktop duel also had an 83 ms gap at 11.9 seconds. Check that frame when profiling the first effects in Bay 02.

Chromium ran offline on an Apple M5. The portrait view emulates touch at 390 by 844 on the same Mac. Physical phones, sustained heat and other browser engines still need the [release checks](Release.md).
