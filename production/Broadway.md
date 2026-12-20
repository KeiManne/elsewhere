# Times Square at night

The [City of New York](https://www.nyc.gov/opendata/get-started/FAQs) publishes the street data used here. I downloaded three surveys from NYC Open Data on 16 December 2026.

* [Building footprints](https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue) give each roof its height in feet.
* [Roadbeds](https://data.cityofnewyork.us/Transportation/NYC-Planimetric-Database-Roadbed/i36f-5ih7) trace the kerbs along Seventh Avenue and across the side streets.
* [Pedestrian plazas](https://data.cityofnewyork.us/Transportation/NYC-DOT-Pedestrian-Plazas-Polygon/k5k6-6jex) follow the diagonal line of Broadway.

I checked the boundaries against the city’s [plaza guide](https://www.nyc.gov/site/cecm/permitting/times-square.page). The survey extends from 40.7483 to 40.7675 north and from 73.9984 to 73.9732 west. The game measures metres from 40.758 north, 73.9855 west. Looking up Seventh Avenue points 28.91 degrees east of true north.

Blender and Blosm turned 607 building footprints into towers. The game shares 28 pavement outlines between the roads, walking surface and map. The survey leaves space for the 27 glass steps at the north end and the subway entrance at 42nd Street. I used the [public square design by Snøhetta](https://arquitecturaviva.com/works/remodelacionn-de-times-square-2) to check the angle of the paving, the benches and the view down Broadway.

To rebuild, save each dataset as `<dataset-id>.geojson` in one directory. Use the Socrata resource endpoint with `$limit=25000` and `$where=within_box(the_geom,40.7675,-73.9984,40.7483,-73.9732)`. Run `python production/midtown.py <directory> <blosm-folder>` with Blender 4.5, Shapely and Blosm 2.9. The importer reads local files. The game needs no map account or live tile requests. I ran the import twice and checked that both copies of `roam/midtown.js` matched byte for byte. I repeated the Melbourne import after sharing the Blender code. Its skyline data and WebP image also matched the originals.

## Where to go

There’s a [working ticket office](Window-five.md) under the red steps. On the Times Square map, choose **List**, then **Ticket office** to mark the middle window.

Cross Princes Bridge, walk up to Flinders Street Station and face the clocks. Board the night train. You’ll come up the steps at 42nd Street. You can also choose Times Square on the map to start above ground.

Follow Seventh Avenue to the red steps. There are two clear aisles through the people sitting on the glass. Walk up either side and take a photo. Choose **Show your photo on Broadway** and look across the square. The crowd turns towards the screens. The picture stays on the billboards for 15 seconds. You can turn away, stop the show early or take another shot.

The print belongs to this player on this browser. The game stores the JPEG in IndexedDB, the browser’s local file store. If storage is blocked, open Inventory and download it before you leave. The same picture goes on the cabinet at home. The game keeps the four stamps separate from this side trip.

Walk down the steps at 42nd Street and face the train to go back. The shortcut to Melbourne works from anywhere on the street.

## What we built from the references

[The TKTS survey](https://www.manhattansurveying.com/projects/tkts-center-times-square) shows how the steps fit the site. [The plaza photographs](https://www.snohetta.com/projects/times-square) helped me line up the view down Broadway. [One Times Square](https://www.newyorkyimby.com/2026/01/one-times-square-completes-renovations-in-times-square-manhattan.html) sets the scale at the other end. The route between Flinders Street and Manhattan is fictional. I designed the subway, shopfronts and signs for Elsewhere.

I compared [wet paving in the square](https://commons.wikimedia.org/wiki/Category:Rain_in_Times_Square) with [the screens above it](https://houseleft.com/outdoor-media). A screen lights the paving, the faces in front of it and the steam rising through its light. The renderer samples the changing colours at four heights. A single reflection camera covers the wet street. The ads use two sheets of artwork I generated for the game. Players who filmed an ad for Fastlane can spot their take on Broadway.

[G Dan Mitchell’s food cart photograph](https://gdanmitchell.com/2020/01/09/manhattan-food-cart/) guided the height of the canopy, the strip lights and the vendor’s stance. On the first walk the menu flickered against the cart. I could barely see the face of the vendor near Duffy Square. I moved the panels clear of the steel and put a light under the nearest canopy.

## A walk from 42nd to 47th Street

On the first desktop recording, a man in a white coat passed through the camera 21 seconds into the walk. The crowd used each person’s facing direction to pick a side. That failed whenever someone stood sideways to the approaching player. People waiting at the crossing never moved aside at all.

Pedestrians now estimate where the two paths will meet. A person stepping out of the way turns their head, shifts weight onto one foot and steps back when the player has passed. I checked a walk, a run and a sprint against people facing in four directions. The tests include oncoming pedestrians, someone crossing at right angles and a person with a wall on one side.

To repeat the walk, run `node production/street.cjs /tmp/broadway nyc --memory`. Add `--slow-print` to delay JPEG encoding and disable IndexedDB. Both versions open the photo in Inventory and download it. The first reloads the game before opening the photo. The second tests the copy kept in memory. Use `melbourne --train --memory` for the ride out and back.

The normal speed recorder follows the moving map to decide when to stop walking. A taxi can hold up the crossing for a second. Using a timer to turn the corner sent the player into a bollard on one of the phone recordings.

I measured the distance between the player and the nearest pedestrian on the same route. On desktop the smallest gap between their centres went from 4 cm to 68 cm. On emulated touch it went from 7 mm to 68 cm. Nobody passed through the lens on the second walk.

## What the recordings show

The [four recordings](broadway-timings.json) share one build. With sound on in Chromium on the M5, both walks along Seventh Avenue lasted over 106 seconds. The slowest game frame took 16.8 ms. The desktop recorder kept every frame of that walk. The longest gap on the phone recording was 33.3 ms.

I recorded the subway separately. During the fade back to Melbourne, game frames reached 50 ms on desktop and 33.3 ms on emulated touch. The recorder had gaps of 150 ms and 117 ms respectively. Check that fade again during the full trip.

The first pass with the memory counter peaked at 118 MiB on desktop and 97 MiB on emulated touch in Manhattan. Starting in Melbourne raised the peaks to 178 and 158 MiB. These estimates count WebGL allocations. They exclude browser memory. The 390 × 844 tests used touch emulation at double resolution. Real phones still need a run.
