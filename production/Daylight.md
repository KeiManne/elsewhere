# A visit to Red Steps

Ride north-west to Ama. Ask about her flask, fill it at Saltwell and come back for tea. Watch the light on the kettle as it turns. On your next visit the flask stays with Ama.

[Compare 15 views](Daylight.html) or watch the return on [desktop](Ama.mp4) and [emulated touch](Ama-touch.mp4). The recordings start with the full flask. The gallery and videos live on Keith’s Mac.

## What changed

The cliffs cast shadows beyond the skiff. A separate bake traces the view from the tea stand. The game uses the distance to each surface to move its reflection as Ama pours.

All four crossings passed in both directions with the keyboard and with touch controls. The [frame timings](daylight-timings.json) include a 66.7 ms pause as the shuttle reaches orbit on emulated touch. The two recordings of the tea visit stayed below 34 ms.

## Repeat the trip

```sh
node production/bake.cjs 288 steps well quay
node production/sunshade.cjs 48 1536
npm run build
npm test
node production/sirocco.cjs /tmp/red-steps
node production/sirocco-reel.cjs /tmp/red-steps-film flask-desk flask-touch port-desk port-touch
```
