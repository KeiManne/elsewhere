# Times Square at night

The [City of New York](https://www.nyc.gov/opendata/get-started/FAQs) publishes the street data used here. I downloaded three surveys from NYC Open Data on 16 December 2026.

* [Building footprints](https://data.cityofnewyork.us/City-Government/BUILDING/5zhs-2jue) give each roof its height in feet.
* [Roadbeds](https://data.cityofnewyork.us/Transportation/NYC-Planimetric-Database-Roadbed/i36f-5ih7) trace the kerbs along Seventh Avenue and across the side streets.
* [Pedestrian plazas](https://data.cityofnewyork.us/Transportation/NYC-DOT-Pedestrian-Plazas-Polygon/k5k6-6jex) follow the diagonal line of Broadway.

I checked the boundaries against the city’s [plaza guide](https://www.nyc.gov/site/cecm/permitting/times-square.page). The survey extends from 40.7483 to 40.7675 north and from 73.9984 to 73.9732 west. The game measures metres from 40.758 north, 73.9855 west. Looking up Seventh Avenue points 28.91 degrees east of true north.

Blender and Blosm turned 607 building footprints into towers. The game shares 28 pavement outlines between the roads, walking surface and map. The survey leaves space for the 27 glass steps at the north end and the subway entrance at 42nd Street. I used the [public square design by Snøhetta](https://arquitecturaviva.com/works/remodelacionn-de-times-square-2) to check the angle of the paving, the benches and the view down Broadway.

To rebuild, save each dataset as `<dataset-id>.geojson` in one directory. Use the Socrata resource endpoint with `$limit=25000` and `$where=within_box(the_geom,40.7675,-73.9984,40.7483,-73.9732)`. Run `python production/midtown.py <directory> <blosm-folder>` with Blender 4.5, Shapely and Blosm 2.9. The importer reads local files. The game needs no map account or live tile requests. I ran the import twice and checked that both copies of `roam/midtown.js` matched byte for byte. I repeated the Melbourne import after sharing the Blender code. Its skyline data and WebP image also matched the originals.
