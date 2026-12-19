# Mobile beta, 19 December 2026

All ten Melbourne stops fit in both orientations, including 320 × 568 and 568 × 320. Chromium, Firefox and WebKit passed the travel and save checks. Postcard tests used a local stand-in for delivery.

On an M5 Mac with Chromium’s CPU slowed sixfold, 95% of frames after arrival took at most 16.8 ms in Melbourne and Times Square. The gym and station each had one 50.1 ms frame. The Melbourne walk used up to 154.9 MiB of WebGL memory. Physical phones and Windows still need testing.

Run from the game folder. Set `EW_BROWSER=webkit` or `EW_BROWSER=firefox` for the first two browser checks.

```sh
npm run web
node production/quick-travel.cjs --web
node production/beta.cjs
EW_CPU=6 EW_DWELL=4700 node production/phone.cjs dist /tmp/elsewhere-rooms --rooms
EW_CPU=6 EW_DWELL=4700 node production/phone.cjs dist /tmp/elsewhere-worlds
node production/phone.cjs dist /tmp/elsewhere-rotation --rooms --rotate --memory
```
