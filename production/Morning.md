# Four stamps and the flight home

[Play the offline game](Elsewhere-offline.html) or watch the 49-second playtest on [desktop](Morning.mp4) or [an emulated phone](Morning-touch.mp4). Both cuts run at normal speed with the game sound and stop before the paper opens. These are local review files. The website hasn’t changed.

Want to see the ending? The [uncut desktop recording](Morning-full.mp4) and [portrait recording](Morning-touch-full.mp4) include both sides of the letter.

Gus starts with an empty book. We sent keyboard and touch inputs to the ordinary game controls, including the shortcuts anyone can use from Missions. The recorder fixed the random seed. The game handled the clock, movement and stamps.

## The route from Lucky’s

1. Start as Gus. Take the Altima at Lucky’s and drive away. Open Missions, then Worlds.
2. Break the sandstone on the garden path and walk over the loose block. Drive through the first item box at Salt Circuit. Pick up the blue saber on the hangar ramp.
3. Check that the button for Keith’s house only appears after the fourth stamp. Read the envelope on the table. During the flight, look back at Sirocco, then turn round to land on Alba.
4. Walk to the rock. Turn the paper over and check that the four marks follow the order of the trip. Walk back to the skiff. Fly home, revisit the Vale and check the hotbar.
5. Reload as Gus and read the letter again. Switch to Lena and check that her book is empty.

The recorder stops before step five. The automated checks continue through both names. The [recording times](morning-timings.json) include the first frame of each change of scene.

## The hangar preview

The first preview of the station showed a ship approaching from orbit. The player’s first job was inside, on a ramp they couldn’t see in the picture. The new preview shows the pilot, the blue light on the right and the steps down to the ships. All four pictures now come from the current build.

For Port Nami I compared the street crossing in Keith’s clip 02 at 0:13 to 0:18 with the window light in Afterlight clip 01 at 0:01 to 0:07. The low sun now catches the crossing between the wheel and Chiefs in the opening picture. The [gallery](Journeys.html) compares the start of the night at `df50b12` with `44714f4`. Press P to switch framing, then click a photo to compare the same view. The gallery uses staged saves. We corrected a turn in the narrow walk to Ren so the camera catches him pouring the drink.

## Time to leave the house

Five [paired launches](morning-launch.json) on the M5 Mac took a median **258.5 ms before and 207.6 ms after**. We measured from pressing Fly to Alba until the graphics processor returned a pixel. We alternated builds without recording video. For each trial we opened a fresh offline Chromium process with four stamps already in the book and turned on reduced motion.

The game keeps 7.86 MiB of fixed terrain data between visits. It creates fresh graphics buffers and clears the moving sand and footprints. We checked the grid byte for byte. Building the floor on a repeat visit took a median 0.71 ms across twelve calls in Node, down from 64.29 ms. The first visit still builds the whole grid. Shader calls during launch took a median 87.7 ms including driver waits.

In the separate recordings, seven frame intervals exceeded 50 ms on each route. The longest was 367 ms from the circuit to the hangar on desktop and 267 ms entering Port Nami in portrait. Other tests ran during parts of the recordings. Time those two switches in isolation before changing the loader.

## Browser coverage

The clean export installed from the lockfile offline. Its 56 unit tests, story, opening, saved profiles, return visits and 150 voice clips passed. We ran the full trip again from the portable desktop file. Its SHA-256 begins with `986903c3105e`. The recorded workspace build begins with `f2467bceade1`. After accounting for the flag that tells Keith’s computer whether it has a neighbouring website folder to read from, both builds matched byte for byte. We checked both reading desks, the saved page, Ren’s second order and Phil’s rematch in both layouts.

Chromium and Firefox passed the opening with a mouse and emulated touch. WebKit passed with keyboard and emulated touch. Its headless desktop mouse sent a click at (397, 811) to (−755, 1986), even on a blank page containing one button. That left desktop mouse input unverified in WebKit. The joystick test at the gym ran in Chromium only.

No physical phone, tablet or Windows machine was tested in this pass. Follow [the release checks](Release.md) before cutting the launch film. Keep the warm reflection across the bonnet, the four marks on the back of the letter and the moment the skiff clears the rim on the flight home. Save the paper itself for the full playthrough.

## Reproduction commands

Use a fresh output folder and set FFMPEG to the encoder path if needed. Run the launch measurement on its own.

```sh
npm ci --offline
npm run build
npm test
node roam/audio.cjs
node roam/voices.cjs
node roam/continuity.cjs /tmp/elsewhere-return
node production/rooms.cjs /tmp/elsewhere-rooms
node production/avenue-return.cjs
EW_BROWSER=webkit EW_KEYBOARD=1 node roam/intro.cjs
node production/avenues.cjs roam/index.html 5 house
node production/sirocco-reel.cjs /tmp/elsewhere-morning morning-touch morning-desk
node production/morning-edit.cjs /tmp/elsewhere-morning
```

The [gallery instructions](../README.md#compare-two-builds) cover the earlier build and the phone views.
