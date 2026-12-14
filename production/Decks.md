# Aster comes home

From outside the station, you can see straight through to the deck you left. Watch the bridge lift slip past the wing as the courier banks into the bay.

[Ride the shuttle](Night-Arrival.mp4) or [compare 20 views](Decks.html) from the previous build and this one. Tap a photo to switch. Keith’s Mac holds the films and gallery.

## Things to try

* Take the record from Bay 01 to Chiefs. Listen for the tune from [the cantina](The-Odd-Nuts.mp4) when Ren puts the record on. The drummer’s daughter listens from the bridge. Talk to her on either side of switching on the radio.
* Find the wide window in the crew quarters. Wait for the mail run. Use the [postcard press](Return-Post.mp4) on your way back and look for the card at home.
* Open the nursery at the end of the hold. Watch the water come down, take a seed packet, then return after a reload.
* Challenge [Gale](Gale.mp4) after talking to the drummer. Try losing once. You can restart the duel without repeating the first round.
* Take [Aster 04](Aster.mp4) through the rings. Watch the [portrait view](Aster-touch.mp4), then try it at full bank. End the flight early and fly again. Only a complete circuit counts.

## What the camera showed

Aster flew through the freighter. On the return, the lift posts cut across the camera and the hangar wall filled the frame. The new approach leaves room for both wings. A test checks the sightline through the lift and clearance around the gates at three throttle settings and three bank angles in each layout.

The [Mos Eisley photos](https://www.starwars.com/databank/mos-eisley-cantina) informed the light around the arch. In the fixed camera test the floor stays out of shot. Changing its colour alone left the image identical. Recalculating three bounces of light raised the average red channel on the shaded wall from 106.25 to 109.84 on an eight-bit scale. The [test results](decks-timings.json) include the exposure change at 30 and 60 steps per second.

## Performance

On the M5, the longest animation callback at the first fleet reveal fell from 54.5 ms to 2 ms on desktop. At landing it fell from 40.1 to 20.1 ms. Preparing the deck costs time earlier in the flight. The peak in the opening quarter second rose from 28.8 to 31.9 ms. Each measurement includes time the game spent waiting for the graphics driver.

The full route passed at 167 stops on each layout, including the return to Sunport. The longest frame interval across 16 recordings was 83.3 ms on the walk to Nessa. I repeated that trip on the same build. The largest interval on the repeat was 16.8 ms, so the cause is still open. All touch tests here used phone emulation on the Mac.

## Repeat the checks

Run these from the game directory. The station test uses normal controls and advances the clock between stills. The recorder runs in real time with sound.

```sh
npm run build
npm test
node production/night-watch.cjs /tmp/bay
node production/cantina-light.cjs /tmp/cantina
node production/sirocco-reel.cjs /tmp/bay-film port-desk port-touch aster-desk aster-touch
```
