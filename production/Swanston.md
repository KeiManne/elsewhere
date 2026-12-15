# Take the tram to dinner

Start in [Melbourne](Melbourne.md). At Flinders Street Station, board the northbound tram. Ring the bell to get off at Town Hall or stay on for Chinatown. If you get off early, you can catch the next one. The tram on the opposite track takes you back.

Look for the red gate on Little Bourke Street. Follow the lanterns east, then turn into Celestial Avenue at the queue. Walk past the people waiting and you can explore the side passage. Choose **Join the queue** to go inside.

Marisol keeps one stool free. Take it and order al pastor or mushrooms. Try the lime or the red salsa. If you get up before eating, she remembers your last finished meal. Finish a taco and Sin Nombre appears on your map. Leaving takes you back to the lane. The meal and the street photographs are optional. The four stamps still work the same way.

## How the place took shape

I used the [council survey and Blosm export](Melbourne.md) to place the buildings and leave the alley open. The [Town Hall register](https://vhdstaging.heritagecouncil.vic.gov.au/places/813) and [Melbourne street photographs](https://www.travelvictoria.com.au/melbourne/photos/) helped with the clock tower, shop windows and the view through the gate. The tram borrows its proportions from [Melbourne’s W class](https://hawthorntramdepot.org.au/papers/wclassbuild.htm). The stops and timetable belong to the game.

From the [entrance](references/sin-nombre/entrance.png) you see the backs of seven people at the counter. The first version had white streaks in their hair. Pairs of triangles faced opposite ways and cancelled the light on each strand. Fixing their direction brought the highlights back under the pendants. Turn right to see six people around three low red crates. I estimated the room dimensions from Keith’s photos of [the counter](references/sin-nombre/counter.png) and [the corner](references/sin-nombre/corner.png).

I compared the [approach to Supper Inn](https://www.timeout.com/melbourne/shopping/celestial-avenue) with street photos and studied [The City Lane’s pictures of the kitchen and plates](https://thecitylane.com/taqueria-sin-nombre-melbourne-cbd/). Light from the steel bench and tiles bounces three times in the offline calculation. As people move, the game samples that light at their new positions. The cook now reaches under the plate and pauses between calling the order and serving it. I used synthetic voices for the fictional staff and guests.

## Repeat the trip

Build with `npm run build`. Then run the following from the project root.

```sh
node production/street.cjs /tmp/town-hall melbourne --tram --memory --stop
node production/street.cjs /tmp/celestial melbourne --tram --memory --lane --side --supper
node production/street.cjs /tmp/still melbourne --tram --memory --lane --supper --reduce
node roam/web.cjs
node production/web-visit.cjs dist /tmp/meal --supper
node production/web-visit.cjs dist /tmp/failed --supper --faults
```

The full walk checks the turn off Little Bourke, the side lane, a cancelled order, two meals, the walk out and the map shortcut. I tested the two choices in portrait and at 568 × 320. I repeated the trip with reduced motion.

[The recordings](swanston-timings.json) separate game frames from the frames saved by the recorder. I recorded the first trip from Flinders Street to the queue while I was still building the kitchen. The second pair of videos starts inside on a return visit. On an M5, the longest game frame was 16.8 ms on the tram route and 33.4 ms at dinner. Both recordings held one picture for 133 ms in the fade back to the lane. Chromium also logged a 52 ms frame there on emulated touch. The phone viewport peaked at 157.74 MiB of tracked WebGL allocations in Chinatown and 55.29 MiB at the counter. A physical phone still needs a test.

The web test measured 4,952,222 bytes through the opening desert on a quiet visit. It counts local game requests and estimates gzip for the page. It excludes analytics. Dinner added 551,508 bytes of distinct files. Counting every request again with the browser cache disabled brought the whole round trip to 14,394,512 bytes. I tested missing textures and failed audio separately.
