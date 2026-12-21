# Surface sources

## Alba

The 1,024 pixel atlas, `lroc_1k.jpg`, is the first mip level of the [NASA Scientific Visualization Studio lunar colour map](https://svs.gsfc.nasa.gov/4720/). The web game swaps in the full atlas at launch.

## GTA 5.5

The road uses Rob Tuytel’s [Asphalt 02](https://polyhaven.com/a/asphalt_02). The pavement uses [Brushed Concrete](https://polyhaven.com/a/brushed_concrete) by Dimitrios Savva and Dario Barresi. Poly Haven publishes both scans under [CC0](https://polyhaven.com/license).

In `pavement.jpg` and `footpath.jpg`, red stores variations in brightness. Green and blue store the horizontal and vertical components of the OpenGL normal map. The smaller files ending in `R.jpg` control how sharply each surface reflects light. The road paint, seams, tyre wear and drain covers come from [coast.js](../coast.js).

GTA 5.5 and Melbourne share Rob Tuytel’s [Red Brick](https://polyhaven.com/a/red_brick) scan from Poly Haven under [CC0](https://polyhaven.com/en/license). Each repeat spans 1.4 metres. To rebuild `kiln.jpg`, put the 1K JPG files for diffuse colour, OpenGL normals, ambient occlusion and displacement in one folder. With Sharp 0.35.5 available, run `node production/kiln.cjs /path/to/folder`. Green holds the brick and mortar detail. Red and blue hold the horizontal and vertical slopes. [The shader](../kiln.js) uses those slopes to catch light at street level.

## Arrakis

The two offline light bakes use Sharp 0.35.5. To regenerate them, install it locally with `npm install --no-save sharp@0.35.5`. Run `node production/sunshade.cjs 48 1536` for `sundial.webp`. This file stores the exact values for the shadow, occlusion and bounce at each point on the dunes.

[Poly Haven](https://polyhaven.com/license) releases the four scans below under CC0. Each image stores brightness and cavity shade in red and the OpenGL normal in green and blue. The rock and plaster use [world space projection](../relief.js) so the pattern continues across adjoining pieces. The sand uses its own projection alongside the wind ripples and tracks.

* James Ray Cock, Jenelle van Heerden and Dario Barresi made [Cliff Side](https://polyhaven.com/a/cliff_side), used for the cliff faces in `bluff.jpg`.
* Dario Barresi and Rico Cilliers made [Rock Face 03](https://polyhaven.com/a/rock_face_03), used for the broken stone in `shale.jpg`.
* Rob Tuytel made [Sandstone Cracks](https://polyhaven.com/a/sandstone_cracks), used for the buildings in `lime.jpg`.
* Rohit Seervi made [Red Sand](https://polyhaven.com/a/red_sand), used for the fine grains in `quartz.jpg`.

## Station and rooms

Run `node production/plating.cjs` to rebuild the two hull textures. In `alloy.webp`, red holds the paint wear. Green and blue describe the slope across the seams. In `orbital.webp`, the three channels carry paint, panel height and window lights.

Run `node production/crew-portraits.cjs` after changing the knight or Pip. It renders their portraits from the game models so the player’s browser can skip that work on the way up.

The station plates use Rob Tuytel’s [Metal Plate 02](https://polyhaven.com/a/metal_plate_02). The cantina walls use Amal Kumar’s [Clay Plaster](https://polyhaven.com/a/clay_plaster). Both use the same channel layout as the stone. The cantina samples the plaster alongside its baked light.

Rob Tuytel’s [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood) supplies the grain for the joinery in Chiefs and Volga. Integr8 uses [Rubber Tiles](https://polyhaven.com/a/rubber_tiles) by Amal Kumar on the training floor.

## Flight

The Solar System uses [Solar System Scope maps by INOVE](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The game resizes and combines the planet, cloud and Milky Way images in `sol.webp`. As the skiff approaches Earth, `earth.webp` adds finer detail. Its red channel holds daylight brightness, green carries the clouds and blue carries the city lights.

To rebuild both files, download the 2K JPGs listed in [planet-maps.cjs](../../production/planet-maps.cjs). From the game root, run `node production/planet-maps.cjs /path/to/maps` with FFmpeg on your path.

Vesper uses Rob Tuytel’s [Snow 02](https://polyhaven.com/a/snow_02) for the crust on the lake and glacier. The recorder housing and the mail fleet use Metal Plate 02. For Alba’s dust, `fines.jpg` combines the fine grit and crevices from Dario Barresi’s [Gravelly Sand](https://polyhaven.com/a/gravelly_sand) in red. Green and blue hold the first two components of the OpenGL normal map. Rock Face 03 supplies the grain for the broken basalt.

Build `alba.webp` with `node production/sunshade.cjs 24 1280 --alba`. This traces light over the landing site using the same hills and rocks the player walks past. The map covers 384 metres. Rebuild it after changing the terrain, the seed, rock placement or the direction of the sun.

## Night mail

The postcard shows the courier passing Vesper from the crew window. After building the game, run `node production/night-watch.cjs /tmp/elsewhere-print --section=scope --desk --print`. Check the frame at the window before replacing `roam/surfaces/night-mail.webp` with the print in that folder.

## Clouds over GTA 5.5

`breakwater.jpg` keeps the top 500 rows of Keith’s 800 × 1000 photograph in `assets/photos/mid/p10.jpg`. The sky never reaches the islands. The extra rows below the clouds give the texture filter room at the horizon.

To rebuild, run `jpegtran -copy all -optimize -progressive -crop 800x500+0+0 assets/photos/mid/p10.jpg > roam/surfaces/breakwater.jpg` from the game folder. This retains the Display P3 profile and the original JPEG coefficients. I used the same lossless transform in libjpeg-turbo through Python’s turbojpeg 0.0.2.

## People in GTA 5.5

The sixteen adults in `nami.webp` are original characters. I generated a single sheet of neutral head studies with OpenAI’s image tool and packed it as WebP. Each row has four faces. Keep their order when changing a costume or matching a voice.

Run `python3 production/nami-faces.py /path/to/face_landmarker.task` from the repository root to rebuild `roam/namiHeads.json`. Use the [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/python) and its [task file](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task). The script fits 468 points per head and keeps a sample of the skin colour at each point. The game uses those colours if the sheet fails to arrive. The model runs only when rebuilding the heads.

The eyes and mouth have separate surfaces so the actors can look at a passenger, blink and speak. `portFaces.js` builds the mesh for each person. `cityPeople.js` times the gestures against the recording.

I used the same process for the second sheet, `volga.webp`. Pass `volga` after the task file to rebuild `roam/volgaHeads.json`. Both casts use the same triangle indices. The Volga sheet starts with the guests and the two performers. Boris and the Afterglow clerk use the street sheet. The web build can show both men without downloading the salon guests.

The desert cast uses `sirocco.webp`, a sheet of eight portraits in two rows. I generated the portraits using the Fremen still Keith supplied for the eyes, hair and Stilgar’s face. The first six cells belong to Ama, Stilgar, Rafi, Tali, Nim and Nila. Run the same command with `sirocco` after the task file to rebuild `roam/siroccoHeads.json`. Each person keeps their own jaw and eyes while the web image loads on the way to a settlement. The offline game includes the sheet.

## Melbourne

`yarraSky.webp` uses [Wasteland Clouds Pure Sky](https://polyhaven.com/a/wasteland_clouds_puresky) from Poly Haven under [CC0](https://polyhaven.com/en/license). Download the [4K HDR file](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/wasteland_clouds_puresky_4k.hdr). With Sharp available, run `node production/sky.cjs wasteland_clouds_puresky_4k.hdr roam/surfaces/yarraSky.webp`. The upper half stores log radiance. The sky shader puts the brightest part of the cloud bank over the river to the west.

`yarra.webp` stores the shadows and sky visibility for the buildings. See [Melbourne](../../production/Melbourne.md) for the survey, credits and bake instructions.

`shopfronts.webp` packs twelve original interiors into three columns and four rows. I generated the rooms with OpenAI ImageGen. Each shop on Swanston Street and Little Bourke Street projects one of them onto the five surfaces behind the glass.

`celestial.webp` holds the roller shutter and a torn fish market poster on Celestial Avenue. I generated both designs with OpenAI ImageGen. They share a single texture.

In Taqueria Sin Nombre, `supper.webp` holds eight original portraits I generated with OpenAI ImageGen. The face meshes in `supperHeads.json` use landmarks from those portraits. The staff and diners are fictional.

`comal.webp` stores the light that bounces off the kitchen, the counter and the dining room. Rebuild it with `EW_RAYS=128 node production/office-light.cjs --taqueria` from the project root.

## Times Square

Window 05 uses two sheets. Rebuild the light inside the ticket office with `EW_RAYS=384 node production/chiefs-light.cjs --theatre`. The baker writes `theatre.webp` from the same walls, lamps and shutters you see in the square. The steel tray and roller doors share the brushed metal in `inox.webp` with the taqueria.

Run `node production/ticket-stock.cjs` to print `tickets.webp`. The [artwork](../ticketStock.js) includes the two tickets, window numbers, calendar and signs. If the download fails, the game prints a half-size copy in the browser. The concert poster comes from `playbill.webp`.

`covers.webp` and `playbill.webp` contain twenty stills I generated with OpenAI’s image tool for fictional campaigns. The game adds the wording, light, changes of programme and the perspective of each billboard. The photographs used to study Times Square stay outside the game.

Five screens share one silent film, `broadway.mp4`. [The edit](../../production/times-reel.cjs) uses Fastlane’s [Claude for Ads](https://x.com/UseFastlane/status/2114554988374720913), [Jev for Marketing](https://x.com/UseFastlane/status/2101504381682340332) and [self-learning ads](https://x.com/UseFastlane/status/2117766670790099424) launches. The first master is `launch.mp4` in this directory. Save the other two exports as `2101504381682340332.mp4` and `2117766670790099424.mp4` in one folder. With FFmpeg available, run `node production/times-reel.cjs /path/to/folder`. The edit leaves out the founder introductions. With reduced motion on, the screens show the [Fastlane logo](../fastlaneMark.json).

## Chiefs

The counter uses [Dark Wood](https://polyhaven.com/a/dark_wood). The cabinets use [Walnut Veneer](https://polyhaven.com/a/walnut_veneer), and the seats use [Leather Red 03](https://polyhaven.com/a/leather_red_03). All three scans come from [Poly Haven under CC0](https://polyhaven.com/license). The game supplies the colours. The red channel stores changes in brightness, green and blue store the surface slope and alpha stores roughness.

Keep the original JPEG filenames together in a folder. The wood uses 2K diffuse maps, the leather uses the 1K `coll1` map and each material uses 1K `nor_gl` and `rough` maps. Run `node production/chiefs-materials.cjs /path/to/folder` with Sharp installed to make `oiled.webp`, `marquetry.webp` and `hide.webp`.

The tram uses smaller copies of the wood, leather and steel scans. The same script writes `oak.webp` at 384 pixels, `grainLeather.webp` at 224 pixels and `brushed.webp` at 160 pixels. Pass `oiled hide inox` after the source directory to rebuild all three.

I used OpenAI’s image tool for the four fictional club photographs in `session.webp` and the building fronts in `rain-street.webp`. The game draws the rain, train, street signs and reflections. Chromium draws the labels, record sleeves, coasters and notices in `press.webp` from [the print layout](../../production/chiefs-paper.cjs).

[The Chiefs lighting notes](../../production/Chiefs.md) cover `last-call.webp`, `landing.webp` and the local reflection and depth in `cut-glass.webp`.

## Two counters

The counter tiles use Rob Tuytel’s [Floor Tiles 08](https://polyhaven.com/a/floor_tiles_08). The steel over the grill uses [Metal 010](https://ambientcg.com/view?id=Metal010). [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/) publish these scans under CC0. Put the 2K diffuse map and the 1K OpenGL normal and roughness maps for the tiles alongside the three matching JPEGs from Metal010_1K-JPG. Run `node production/chiefs-materials.cjs /path/to/folder fired inox` to pack them.

I used OpenAI’s image tool for the food surfaces in `masa.webp`, the paper and ceramics in `tranvia.webp` and the cloth in `twill.webp`. The [art record](../../production/workshop-art.json) lists each prompt and file hash. The cook, the player’s fingers and the food all move in 3D. Run `node production/contact.cjs` after changing either filling. It calculates the shadows between pieces of food and stores both versions in `filling.webp`.

[Godot XR Tools](https://github.com/GodotVR/godot-xr-tools/tree/master/addons/godot-xr-tools/hands) supplies Miodrag Sejic’s [CC0 hand model](https://github.com/GodotVR/godot-xr-tools/blob/master/addons/godot-xr-tools/hands/License.md). To rebuild `grasp.json` and `palm.webp`, put `model/Hand_Nails_R.gltf` and three files from `textures` in one directory. Use `african_realistic_baseColor.png`, `hands_normal.png` and `hands_occlusionRoughnessMetallic.png`. Run `node production/hand.cjs /path/to/folder` with Sharp and Three installed.

[Two counters](../../production/Two-counters.md) explains how to capture the dining room reflection in `ice-tea.webp` and check both visits.
