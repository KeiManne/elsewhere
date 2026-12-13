# Elsewhere playtest, 13 December 2026

[Elsewhere](https://keithjmenezes.com/elsewhere) has its own page. On the homepage, the browser waits until you press **Play the game** before downloading it. You can read an essay without loading the 3D engine.

## What still gets in the way

1. **The first trip into town can hitch.** In this run the first city frame took 303 ms. The desert no longer builds the city at the start, so this cost now falls on the approach. Split the shop interiors and sign textures into smaller jobs. Time the worst frame from 100 metres out until the player has control. Aim for less than 50 ms.
2. **A fast Mac hides phone problems.** Test a ten-minute route on a midrange Android and an iPhone. Drive into town, visit the penthouse, box Phil, finish a race and fly to Alba. Check battery heat, dropped frames and whether the browser reloads the tab. Include a sleep and resume halfway through.
3. **A returning player can lose their place.** The profile remembers story progress and possessions. It can lose the exact parked car and location when a tab closes. Restore the last safe outdoor position and vehicle, then test a forced reload in the middle of every job.
4. **The desert needs a second reason to go back.** Red Steps and Saltwell now have a flask errand. Their courtyards and entrance tunnels are open. The doors deeper inside still lead nowhere. A second visit could open the water store and reveal where the traders go after dark.
5. **We don’t know where most players stop yet.** Compare how many new profiles get their first stamp, all four, the coordinates and the answer. Watch a first-time player before changing the least visited route. Short sessions alone won’t explain why they left.

## Load time and rendering

The site delivers the game in one request after you open it. The current build is 3.33 MB, or 1.78 MB with gzip compression. The browser still has to create the terrain, compile shaders and upload textures.

### Frame times

I measured each area from its spawn point before and after this pass in Chromium with Metal. The window measured 1512 by 922 CSS pixels. The game drew 1689 by 1030 pixels. Each sample covers 47 frames after warmup. A pixel read waited for the GPU after each frame. The table shows the median and the 95th percentile, in milliseconds. These timings cover the opening views. The full journey can cost more.

| Starting view | Median before | Median now | Slow frame before | Slow frame now |
| --- | ---: | ---: | ---: | ---: |
| Sirocco | 5.6 | 2.9 | 6.3 | 3.7 |
| Port Nami | 7.9 | 6.3 | 8.4 | 9.0 |
| The Peregrine | 4.6 | 4.1 | 6.3 | 6.1 |
| Salt Circuit | 2.2 | 1.9 | 4.4 | 2.2 |
| Blossom Vale | 1.8 | 1.6 | 3.6 | 1.9 |
| Chiefs | 1.6 | 1.6 | 3.6 | 1.7 |
| Integr8 MMA | 2.2 | 1.8 | 4.2 | 2.0 |
| Keith’s house | 2.1 | 2.1 | 4.4 | 2.4 |
| Alba | 2.0 | 1.9 | 4.3 | 3.3 |

The first desert frame fell from 178 to 30 ms. The map now draws the terrain into one image and keeps it for the return journey. Distant cliffs use simpler geometry and skip the shadow pass. The starting view draws about 704,000 triangles, down from 1.73 million.

The city now uses the palm shadows already painted on the ground. The typical frame improved, but the slowest city frames got worse in this sample. The starting position also changed. Repeat the measurement on the same street before attributing the difference to any single change.

Gemini Neon reviewed the code on Extra. The next places to measure are the harbour reflection, the shelves behind the shop window and the rooms out of sight on the ship. Check the scene from inside and outside before hiding any more geometry. Keep one copy of the renderer and one approaching district. Use [the WebGL performance guide](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) when setting the pixel budget.

## How the references shaped the playtest

I used [the desert photographs from the first film](https://www.exibart.com/film-e-serie-tv/dune-film-denis-villeneuve/) and [the cinematography of Part Two](https://theasc.com/article/expanding-view-dune-part-two/) for scale and colour. A rider can now travel from the ridge to the wreck without passing a line of flags. On foot, look for the two groups of people sheltering in the rock.

| Reference | What mattered in play | What to check here |
| --- | --- | --- |
| [Vespucci on foot, 0:55](https://www.youtube.com/watch?v=W2A_PcIhUVM&t=55s) and [GTA V driving, 0:24](https://www.youtube.com/watch?v=N-xHcvug3WI&t=24s) | You can recognise the street while the camera follows a pedestrian or drops behind a car. | Walk from the wheel to Chiefs. Look for the lanterns, then turn back towards the pier. Drive up behind traffic and brake. Cars have solid bodies and the driver uses the door. |
| [GTA VI trailer, 0:41](https://www.youtube.com/watch?v=VQRLujxTm3c&t=41s) | People have something to do before the player arrives. The trailer informed the staging only. | Watch the basketball, the weightlifting video and the gull near the ice cream. At Volga Tower the table keeps playing while you deliver the cooler. |
| [LEGO Star Wars II, 0:17](https://www.youtube.com/watch?v=WjR03DmQBcI&t=17s) | The camera leaves room for several characters and loose pieces. | Open a crate at the foot of the ramp. Look for the pieces bouncing across the deck, take the lift and fly the mail run. |
| [Dune: Part Two, 0:08](https://www.youtube.com/watch?v=RT3zGuKkf7M&t=8s) | Small figures against moving dust make the landscape feel big. | Dismount near a crest. Footfalls disturb the surface, light follows the ripples and the scarf moves in the wind. |
| [Block controls](https://www.minecraft.net/en-us/article/minecraft-controls) and [gathering, 0:14](https://www.youtube.com/watch?v=jk40NXuGzhk&t=14s) | Breaking, picking up and placing are separate actions. | Start empty, release early to cancel a dig, then break a block and walk over it. Craft two limestone blocks. Place one and check the count after returning. |
| [Wii race manual, pages 9 and 10](https://www.mariomayhem.com/downloads/mario_instruction_booklets/Mario_Kart_Wii-WII.pdf#page=5) | Releasing a drift and timing a jump reward different inputs. | Try a kart and a bike. Check glancing contact, a squeeze at the rail and an airborne pass. Six racers compete at a time. |
| [Loss sequence, 0:04](https://www.youtube.com/watch?v=lU8-0lUoFIM&t=4s) | The camera gives the player time to see the mistake before the restart. | Cross the outer sand or leave the flight area. The recovery keeps your stamps. |

The playable characters use the newsletter portrait as their reference. Each version is a separately modelled interpretation. Press P and choose Player to inspect the outfit. Visitors can still choose another racer, and existing drivers keep their last selection.

## Test coverage and limits

[The smoke test](./smoke.cjs) advances the clock and suppresses most drawing so it can check long routes consistently. Its 26 checks cover movement, area changes, inventory, doors, deliveries, recovery, the race, sparring with Phil, escaping on foot and by car, two independent players and reopening the ending. Separate offline Chromium runs played through all four stamps, the trip home and the moon with desktop controls and emulated touch.

[The player directory](./players.js) keeps progress and the ending under the name entered in this browser. Older saves belong to Guest. A name doesn’t sign you in on another device. Position and parked vehicles can reset between visits.

The shop has a continuous walk-in interior. Chiefs, Integr8 MMA, the house and the penthouse use a transition to their own rooms. Many background buildings still have no rooms. Pedestrians follow authored routines and the roulette table runs in the background. There’s no betting interface. All sponsor slots are empty, and the player can’t buy space in this build.

