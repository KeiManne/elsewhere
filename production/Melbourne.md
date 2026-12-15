# Walk from South Beach to Flinders Street Station

Follow Canal Road through Glassworks. At the far end, look for the two lamps beside the Melbourne sign. Leave the car outside and walk through the arcade. You can also choose Melbourne on the map.

On Southbank, take the steps by Hamer Hall. Keep the river on your left until you reach Princes Bridge. Look across at the tram, turn towards the setting sun, then walk north past the stop. Turn left under the green dome for the clocks. Cross the street towards St Paul’s or take the paved path east to Federation Square.

## Bring a photograph home

On the west footpath of the bridge, choose **Photograph the Yarra**. Wait for the ferry or drag to reframe. Use **Take photo** when you want the shutter to fire. Walking away puts the camera down. You can also take pictures of the station, St Paul’s and Federation Square.

Inventory holds the latest shot of each view. Open a print and choose **Download photo** to keep a JPEG. The browser stores your pictures locally in IndexedDB. Only the reference goes in the player save. When you get home, look on the cabinet under Melbourne. Choose **See Melbourne** and then **See your print**. Your four stamps and the ending work the same way.

## What came from Melbourne

The [City of Melbourne building survey](https://data.melbourne.vic.gov.au/explore/dataset/2023-building-footprints/) and [road segments](https://data.melbourne.vic.gov.au/explore/dataset/road-segment/) are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We simplified and rotated the outlines and measured the streets. Blosm imported the survey into Blender. The scene uses 2,149 building volumes from 914 buildings. The river, railway arches, old tram, station, cathedral, performance hall and faceted walls of Federation Square have their own models. The arcade connecting a fictional beach to Southbank is invented.

Compare the green dome and ochre paint with [Development Victoria’s view of the station](https://www.development.vic.gov.au/news/first-glimpse-of-historic-flinders-street-station-facade). Check the scale from [Southbank](https://www.travelvictoria.com.au/southbank/photos/) and [the bridge and station steps](https://www.travelvictoria.com.au/melbourne/photos/). At sunset, the west side of a tram should catch the same sky as the river. The reflection updates up to 24 times a second. The ripples follow the game clock.

## Rebuild the skyline

Use the [2023 building export](https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/2023-building-footprints/exports/geojson?where=in_bbox%28geo_point_2d%2C%20-37.8317%2C144.9486%2C-37.8052%2C144.9833%29). Save it as `blocks.geojson`. The script uses the middle of Princes Bridge as its origin. North along the tram tracks is negative Z. It excludes the sites of the custom landmarks, simplifies the remaining outlines and bakes afternoon shadows and sky visibility into `yarra.webp`.

Run `python3 production/skyline.py blocks.geojson /path/to/blosm_2.9.0` from the repository root with Blender’s Python module, NumPy, Shapely and Pillow installed. This command clears the authoring scene in its own process. Keep the paid add-on outside the repository. See [the surface notes](../roam/surfaces/README.md) for the sky.

## Check the walk back

Use `node production/street.cjs /tmp/return passage --park` after a build. Park the Night Cab, leave on foot and come back through the arcade. The driver has to be able to get back into the same car. Leave off `--park` to do the entire trip on foot.

Run `node production/street.cjs /tmp/album melbourne --photos --memory` to take three pictures, reload, find the last one in the house and download it. The test rotates the emulated phone both ways with the viewfinder open. Repeat with `--reduce`. Use `--square --slow-print` for the fourth view. This opens the photograph before the JPEG encoder returns and blocks IndexedDB for the entire visit.

The normal speed recordings exposed two problems. A tree on the lower bank reached through the bridge. The station sign also ran out of the picture on a narrow screen. We moved the crowns clear of the footpath and aimed the viewfinder at the station steps from wherever you stop. Drag to change the framing.

After `node roam/web.cjs`, use `node production/web-visit.cjs dist /tmp/web-melbourne --melbourne` with an empty output directory. Check that the sky and building shadows first load in Melbourne. Repeat with `--faults` to walk back out with both requests blocked.

## What the recordings show

The [frame timings](melbourne-timings.json) cover the walk from Southbank to the clocks with the game controls visible and sound on. Both final recordings use build `f33457eb35b8`. The longest gap between game frames was 16.8 ms in each. The desktop recorder missed two short stretches at 52.54 and 81.47 seconds. Its longest gap was 50 ms. Use a fresh take for the trailer.

Chromium ran on an Apple M5. The highest live WebGL allocation I counted on the photo route was 147.28 MiB on desktop and 127.49 MiB in phone emulation. This counts textures and buffers visible to WebGL. A physical phone still needs a full walk and an orientation change.

The web test counted 4,969,427 bytes for the title and the opening desert, then 6,926,955 after the garage. The river added 407,150 bytes. These figures count each game file once and use gzip for the page. They exclude analytics. The sky and roof textures stayed out of the first two scenes.

This stretch ends at Flinders Street. The trams stop and open their doors. Boarding and the walk north to Chinatown are next.
