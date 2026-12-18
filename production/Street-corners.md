# Street corners

Start at Celestial Avenue in Melbourne. Walk past the queue until you see the warning. Turn back within four seconds to cancel it. Stay and you’ll lose your runners. You wake up at a nearby stop with your gear and stamps intact.

In Times Square, take Lou’s lunch from Rita by the subway on 42nd Street. Look for the umbrella near the red steps. Come back to Rita once Lou opens the box.

Quick travel has a Music page. Each profile can pick local audio files. Links open separately. We ship no new songs.

## Replay the checks

```sh
npm run web
npm test
node roam/audio.cjs
node production/wrong-turn.cjs /tmp/turn
node production/street.cjs /tmp/lunch nyc --lunch --memory
node production/street.cjs /tmp/dinner melbourne --memory --tram --lane --supper --side --touch
node production/quick-travel.cjs /tmp/atlas --web
node production/quick-travel.cjs /tmp/atlas-mem --web --memory
EW_BROWSER=webkit EW_KEYBOARD=1 node production/quick-travel.cjs /tmp/atlas-wk --web
EW_BROWSER=firefox node production/quick-travel.cjs /tmp/atlas-ff --web
node production/web-visit.cjs dist /tmp/square --nyc
node production/web-visit.cjs dist /tmp/poster --nyc --reduced
node production/web-visit.cjs dist /tmp/offline --nyc --faults
for engine in chromium webkit firefox
do
  EW_BROWSER="$engine" node production/records.cjs "/tmp/records-$engine"
done
node production/records.cjs /tmp/records-private --private
EW_STOPS='dunes nyc melbourne city dunes' EW_DWELL=7800 node production/phone.cjs dist /tmp/street --rooms
```

See the [surface and film sources](../roam/surfaces/README.md) and [test results](street-corners.json). Touch tests ran on a Mac. We still need physical phones to check memory pressure and heat.
