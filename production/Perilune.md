# The post run to Alba

Fly from [Keith’s house](../roam/index.html) and look up as the mail ship passes. When its shadow falls across the skiff, listen for three notes. Press V or tap **Look back** to see the other side of the hull against Sirocco.

The [desktop film](Perilune.mp4) and [portrait film](Perilune-touch.mp4) each follow four local playtests at normal speed. Both keep the controls on screen and the game audio intact. The edit skips the answer. These are local review files for the morning playtest.

## Vesper’s ice shelf

The first tests caught a jump in the size of the skiff as the clouds parted. The camera now keeps its position relative to the pilot through the change of scene. Watch the wingtips as the shelf comes into view. The ice reflects the running lights, landing feet and mast. Powder dulls the reflection. The four feet settle separately in the sound mix.

In the first portrait take, holding the stick forward slid the player along the curved base of the mast. Most of the printout disappeared off the left edge. Now you stop against the flat front of the desk. The weather report stays visible alongside the button to read another entry. The wind drives the instrument, windsock and drifting snow. Visit twice to check the next day’s forecast.

## Alba’s postmark

The paper under the stone carries the four stamps in the order you earned them. Turn it over to check. Close it and walk back to the skiff. Follow the climb over the crater rim and the return to the original launch site. The Desert button and inventory still offer a shortcut.

Compare the [two desktop runs](Perilune.png) and [two portrait runs](Perilune-touch.png). Each pair shows the earlier run on the left. The source recordings use the ordinary player camera with the controls visible.

## What informed the shots

I studied the engine light against the hull in [Vesper First Fleet](https://vesper.davis7.sh/#story), particularly the first seven seconds of the flyby and the formation from 0:03 to 0:19 in Muster. The ship and tenders here use the game’s own geometry. The [Worlds cloud study](https://www.nomanssky.com/worlds-part-i-update/) and the banking turn on Felix’s contact sheet 03 informed the cloud break over the blue shelf. The map on Alba already used [NASA’s lunar data](https://svs.gsfc.nasa.gov/4720/).

In Keith’s clip 04 from 0:21 to 0:29, the light picks out an unfinished job in the room. On the ice I wanted the last thing you did to stay there when you turned away. The printer leaves the strip hanging below the moving wind trace. Try leaving the skiff, reading the report and turning towards your footprints.

## Measurements

I ran offline Chromium 158 on an Apple M5 plugged into power with Low Power Mode off. Both desktop and touch emulation used Metal on the same Mac. The [timing log](perilune-timings.json) separates normal playback from the controlled rendering tests. The sound was captured from the game’s audio output.

In the first recording, Alba paused for 150 ms on desktop and 133.3 ms in portrait. Preparing the ground in sections brought those gaps down to 66.6 and 83.3 ms. Preparing the shaders and uploading the geometry before descent brought both down to 16.8 ms. Vesper went from 50 and 66.7 ms to about 33 ms in both views. These are the longest gaps between browser frames during each arrival.

I timed 60 draws per scene at full quality, including the wait for the graphics processor. At 1689 × 1030, 95% finished within 5.7 ms on the climb and 3.3 ms above the ice. At 682 × 1477 the figures were 2.9 and 1.9 ms. The fallback test used 28 draws per scene. The game cut the cloud sampling limit from 30 to 13 and skipped the ice reflections.

The automated flights covered 324 routes and another 162 departures from Alba. They used 81 starting points and two speeds. The nearest automatic pass stayed 69 metres outside patrol space. I also flew towards the station on purpose, waited for the fighters and turned back.

Ten consecutive returns in each of the two graphics modes left the same number of WebGL objects at the same checkpoint. That check counts allocations and explicit releases. It cannot measure total graphics memory or the cost of a long session on a phone.

## Run the checks again

Run the commands below from the repository root. Use a fresh recording directory and set FFMPEG to the path of the local encoder if it’s outside your shell’s search path.

```sh
npm run build
npm test
node roam/flightBench.cjs
node roam/flightBench.cjs --touch --low
node roam/flightBench.cjs --loops
node roam/flightBench.cjs --loops --touch --low
node roam/approach.cjs /tmp/landing
node roam/approach.cjs /tmp/shelf --ice --touch --motion
node roam/approach.cjs /tmp/turn --turns --motion
node roam/approach.cjs /tmp/turn --turns --motion --touch --low
node production/sirocco-reel.cjs /tmp/perilune porch-desk porch-touch patrol-desk patrol-touch shelf-desk shelf-touch mail-desk mail-touch abort-desk abort-touch
node production/flight-edit.cjs /tmp/perilune
```

The two films come from revision 0730f32. The final checks caught two ways to confuse the pilot on Vesper. Pressing V during the braking pass could spin the camera as the clouds parted. Cancelling a departure before the feet lifted left a useless “Pull up” prompt out on the ice. Both tests failed on the recorded build and passed after the fixes. The rear view now closes during braking and comes back if you pull up.

The porch starts with four earned stamps. The mail run also starts with coordinates. The shelf, patrol and reversal runs have neither. The smoke test earns the stamps through play. It also checks the address at the house and reopening the note after a shortcut.

## The cut back to Sirocco

Try the dusk launch from the porch, the mail ship crossing the sun, the wind cups turning above the weather recorder and the climb out of Alba with Sirocco above the rim. Keep the face of the paper out of the launch cut.

The weakest moment is still three seconds into the porch take. The screen holds as the player leaves the house. The final recordings show 250 ms on desktop and 233.3 ms in portrait.

I timed each part of that switch in a separate instrumented build. On desktop, generating the terrain took 71 ms, building Sunport took 36 ms and submitting the first frame took 121 ms. Releasing the house took 1 ms. The next thing to try is preparing the ground while the player reads the envelope.

One portrait run also paused for 100.1 ms on the way home. I couldn’t reproduce that pause in the next run.

Check that return on a physical phone. Listen for the landing on the phone speaker and measure heat and memory over a longer session, especially while Alba keeps Sirocco ready for the flight home.
