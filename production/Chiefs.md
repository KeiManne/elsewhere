# Chiefs after hours

Walk forward from the entrance and head left to the bar. Order a drink from Ren. When he finishes speaking, look down and choose **Look at the glass**. Drag slowly to move around it. If you prefer the keyboard, press K to look down, U to look up and J or L to pan. The edge of the ice should bend the light from the shelf behind it. Step back, look up and order another. Keep an eye on the regular in the cap.

At the window, the guest in green taps on two and four. When a train rattles past, his friend checks his watch. The pair lean towards one another when the band takes a break. Put a record on to watch the sax player lower his instrument. The [earlier visit](Last-Orders.md) explains how to play him a tune.

## What changed

I started with the hardest thing to fake, a glass you can look through as it slides across the bar. It has an inner and outer wall, a fluted base and beads of water. From the centre of the glass I recorded the colour and distance of the surfaces around it. With that information the game can bend the view of the shelf as you lean to either side. Moving objects give the trick away. The polished bar reflects Ren’s hand as he moves it, but the reflection inside the glass stays fixed to the room.

I used [Philip Arneill’s photographs of Tokyo listening bars](https://www.theguardian.com/artanddesign/gallery/2023/oct/05/one-kissa-is-all-it-takes-tokyos-finest-jazz-haunts-in-pictures) to judge the view from a seat. Bottles now vary in shape, label and fill. A ledge casts a shadow over the labels below. The light catches the grain across the end of the counter and spreads as the polish wears away. The timber and leather use [three Poly Haven scans](../roam/surfaces/README.md#chiefs). I used the built-in image tool for the club photographs and the street façades. The [prompts and file hashes](chiefs-art.json) identify both images.

Following [Afterlight’s example](https://developers.openai.com/blog/building-afterlight-with-astra), I calculated how light from 34 lamps bounces off the room before the game runs. Each ray can bounce up to five times. I saved a separate lighting texture for the stairs. As Ren and the band move, the game samples the light at their new positions.

Ren still uses the [existing voice recordings](Voices.md). I used [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) to mark the sounds in all eight takes and adjusted the greeting and the pause after “Man” by ear. His mouth follows the recording even if you mute him halfway through a line.

## How to compare

Both 15-second films use the same path, lens, focus and exposure. From the window the camera passes the turntable, stops about 40 cm from the drink, moves sideways and returns to the latch. For the last two seconds you see the normal game camera on the stairs down to Ocean Drive.

For the blind test, the page shuffles the two films and plays the first three seconds of each. Ask which room looks more real and why. Nothing gets saved or sent. Before we repeat this elsewhere, I’d want at least four of five people to pick the rebuild and point to a detail they noticed in those three seconds. We haven’t run that test with people yet.

## Verification

All 209 unit tests passed, followed by the game, intro and session checks. I ordered twice, inspected the glass, cancelled the close-up and returned to the street in Chromium, Firefox and WebKit on this Mac. The standalone build made no network requests. The touch checks used a simulated phone. I haven’t measured a physical phone.

I checked Ren’s grip over 446 frames. Across 1,889 frames of music, the mouthpiece stayed within 2.7 mm of the sax player’s lips. The guest at the window tapped 16 times in 32 beats.

On this Mac’s M5 in Chromium, I ran one order in both versions and a longer visit to the rebuild with a glass inspection and a second drink. The longer visit had a median gap of 16.7 ms between frames on both layouts. No gap exceeded 16.8 ms before the exit. The worst gaps came under the fade back to Ocean Drive, 50 ms on desktop and 66.7 ms on simulated touch. The original single visit hit 50.1 and 50 ms there. I measured play with recording turned off.

I also recorded one desktop visit and three touch visits. I used the third touch visit for the video. The first missed a few frames on the street. On the second, the game paused for 83.4 ms and the recording lost 433 ms during the first order. I couldn’t reproduce that pause with recording off. All four takes are in the measurements.

Tracked graphics memory in the room rose from 107.92 to 159.46 MiB at 1600 × 900. On the simulated phone it rose from 68.07 to 119.56 MiB at 682 × 1477. Both held steady through three returns from the street. These figures exclude the browser and graphics driver.

Choosing the door triggered the download of nine new textures, 2.61 MB in total. On a simulated 20 Mbit/s connection with 60 ms latency, the last upload reached the graphics card 46 ms before entry on desktop and within the same millisecond as entry on touch. With eight failed requests and one damaged image, the room stayed playable using plain materials. The [measurements](after-hours.json) include build hashes, download estimates, graphics allocations and gaps in the recordings.

## Reproduce the study

Use Node 22 with the project dependencies and Playwright Chromium installed. Run these commands from the game repository. The first command builds the full game. The study opens directly in Chiefs, stores its save in memory and has play reporting disabled. Only the camera build exposes test controls.

```sh
npm run build
npm test
out=$(mktemp -d)
node production/chiefs-study.cjs "$out"
node production/chiefs-study.cjs "$out" --camera
node production/chiefs-walk.cjs "$out" --detail
node production/chiefs-walk.cjs "$out" --touch
node production/chiefs-walk.cjs "$out" --hands
node production/chiefs-walk.cjs "$out" --band
node production/chiefs-walk.cjs "$out" --booth
node production/chiefs-walk.cjs "$out" --inspect
node production/chiefs-walk.cjs "$out" --inspect --touch --reduce
node production/chiefs-walk.cjs "$out" --inspect --flat
node production/chiefs-walk.cjs "$out" --inspect --touch --performance
node production/chiefs-walk.cjs "$out" --memory
node production/chiefs-walk.cjs "$out" --memory --touch
```

Set `FFMPEG` to the path of an FFmpeg binary with H.264 support if it’s outside your search path. The first two commands render frames at fixed intervals. The next two time live play. Remove `EW_TIMING=1` for a recording with sound.

```sh
node production/chiefs-walk.cjs "$out" --film
node production/chiefs-walk.cjs "$out" --film --pour
EW_TIMING=1 node production/sirocco-reel.cjs "$out/single" lastcall-desk lastcall-touch
EW_GLASS=1 EW_ROUND=1 EW_TIMING=1 node production/sirocco-reel.cjs "$out/live" lastcall-desk lastcall-touch
```

To reproduce the original, put `production/chiefs-study.cjs` in a copy of revision `5a213bf` with its dependencies. Use it to make a second camera build in a different folder. From this revision, run the same `--detail` and `--film` commands on that folder. Use `node production/chiefs-comparison.cjs "$original" "$out" "$out"` for the slider and `node production/chiefs-blind.cjs "$original" "$out" "$out"` for a blind test. The downloadable blind test uses 1280 × 720 copies of the two films to keep the file small.

### Check the website download

Build the web version in a temporary folder. The test serves the assets from disk and simulates a shared connection. The second run forces image failures. The third makes the browser use its regular image decoder.

```sh
mkdir -p "$out/web"
cp roam/index.html "$out/web/elsewhere.html"
node roam/web.cjs "$out/web/elsewhere.html"
node production/web-visit.cjs "$out/web" "$out/link" --chiefs --link
node production/web-visit.cjs "$out/web" "$out/faults" --chiefs --faults --desktop
node production/web-visit.cjs "$out/web" "$out/decode" --chiefs --no-bitmap --desktop
```

### Recalculate the lighting

The game includes the finished textures. To regenerate them after moving a lamp or changing a shelf, install Sharp for Node and a C++17 compiler. Run the full room calculation before the reflection capture. The capture needs a browser that supports floating-point colour buffers.

```sh
node production/chiefs-paper.cjs
EW_RAYS=96 node production/chiefs-light.cjs
EW_RAYS=96 node production/chiefs-light.cjs --stairs
node production/bake.cjs 192 jazz
node production/chiefs-study.cjs "$out" --camera
node production/chiefs-probe.cjs "$out"
npm run build
```
