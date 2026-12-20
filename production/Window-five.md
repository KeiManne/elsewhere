# Window 05

Vera has the last two tickets for Chiefs. Her window is under the red steps in Times Square. On the local map, choose **List** and mark **Ticket office**. Approach the middle window from 47th Street. Ask Vera for seats together and check the dates before you put the tickets away.

## When the sale counts

Walk off while Vera is printing and you can try again. Once your fingers close on the pair, the sign changes to SOLD OUT and the game saves G12 for this player. Ask Vera what to do about the second night. You can read the tickets again from Inventory anywhere in the square.

Firing a gun near the windows sends Vera under the counter. Wait for the shutter to lift. She remembers the sale. The ticket office leaves the photograph at the top of the steps and all four stamps alone.

## How the scene works

[The office](../roam/boxOffice.js) supplies the same walls and counter to the game and the lighting tool. I used 18 lamps to calculate how much light reaches each surface. The game adds the passing headlights, shadows from hands and paper, and the people reflected in the window as you approach. See the [surface notes](../roam/surfaces/README.md#times-square) to rebuild the lighting and signs.

Vera has four original lines. I generated her voice on the Mac with Qwen3 VoiceDesign and cut one take into four clips. Each printer stroke follows the recording. Muting the game leaves room to read the captions. The [two paper slips](../roam/ticketPair.js) bend as they come off the roll. When Vera stops pushing, they slide the rest of the way to the lip of the tray.

## What the walk cost

I compared the same walk from the kerb on build `2ff43ec` and the new build on an M5 Mac. Chromium drew the desktop at 1280 × 720. For the phone layout it used a 390 × 844 touch viewport and drew 682 × 1477 pixels. The [timings](window-five-timings.json) start after the street loaded. I advanced the game one tick per frame on both walks.

| Measurement on the approach | Desktop before | Desktop after | Touch before | Touch after |
| --- | ---: | ---: | ---: | ---: |
| Median triangles drawn per frame | 3,287,476 | 2,225,560 | 1,821,218 | 786,916 |
| Median draw calls per frame | 201 | 290 | 104 | 150 |
| 95th percentile time between frames | 16.7 ms | 16.7 ms | 16.7 ms | 16.8 ms |
| 95th percentile time submitting a frame | 4.0 ms | 5.0 ms | 4.0 ms | 5.8 ms |

The [visibility check](../roam/streetSight.js) selects people separately for the player’s view, the wet pavement and the windows. That reduced the number of triangles the GPU had to draw. The office added draw calls and used more memory. During the full transaction, tracked WebGL allocations peaked at 145.8 MiB on desktop and 123.7 MiB on emulated touch. A physical phone could behave differently.

Both recordings follow the same scripted walk for 25.2 seconds. The desktop recorder captured 1,512 frames. The phone view repeats one frame because its recorder captured 1,511. The longest gap between recorded frames was 33.3 ms.

## How far ahead a pedestrian looks

Slowing Chromium’s CPU sixfold exposed a problem at 42nd Street. A walker deciding which way to pass someone checked people at the other end of the square. The median gap between frames rose to 33.4 ms.

Now each walker within 32 metres of you checks a smaller group. The group includes everyone within four metres of the walker’s path and leaves space for both people to sidestep. People farther away who are still finishing a sidestep keep checking the full crowd. I replayed 70 seconds of movement through the square. All 535 pedestrians followed the same paths as before the change. The median gap at the entrance fell to 16.7 ms in the same test.

The new signs and lighting load when the player chooses New York. Vera’s recordings load a line at a time. The opening trip still needs about 4.85 MB, counting the game’s compressed scripts, HTML and media.

The train ride from Flinders Street peaked at 145.5 MiB of WebGL allocations on the emulated phone. That includes marking the ticket office on arrival. The return trip peaked at 114.7 MiB. In a separate test I rotated the phone layout and travelled between cities. All three arrivals in Times Square settled at 117.3 MiB.

## Repeat the checks

From the game directory, run the following commands with the soundtrack files in place. The street test starts at 42nd Street and walks to the ticket office. The last test deliberately breaks both office sheets and checks that the browser can still print the pair.

```sh
npm run web
npm test
node production/quick-travel.cjs /tmp/duffy-train --web --memory
EW_CPU=6 EW_DWELL=7000 EW_STOPS="dunes nyc" node production/phone.cjs dist /tmp/duffy-entry --rooms
node production/street.cjs /tmp/duffy nyc --tickets --memory
EW_BROWSER=webkit node production/street.cjs /tmp/duffy-webkit nyc --tickets --desk
EW_BROWSER=firefox node production/street.cjs /tmp/duffy-firefox nyc --tickets --desk
node production/street.cjs /tmp/duffy-still nyc --tickets --reduce
node production/street.cjs /tmp/duffy-camera-off nyc --tickets --steady
node production/web-visit.cjs dist /tmp/duffy-web --nyc
node production/web-visit.cjs dist /tmp/duffy-missing --nyc --faults
```
