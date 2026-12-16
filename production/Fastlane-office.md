# Shoot a ferry ad with Kev above South Beach

Leave Lucky’s Garage on foot, cross Ocean Drive and look for the white Fastlane sign above the glass doors. Choose **Go upstairs to Fastlane**. At the top of the stairs, turn past the sofa towards the long table. Kev needs help filming a ferry made from a coffee receipt.

## No. 31

Turn back at the landing and walk down the aisle beside the stairs. The office extends another 3.52 metres towards Alto, adding 44 square metres of floor space. Walk around the nose of Fastlane No. 31 and face the cockpit from either side. Choose **Sit in No. 31** and drag to look around. Use **Step out** or start walking to leave. The car stays on display upstairs.

Face the screen above the car from the near side of the rail. Choose **Watch the ads** to start [Fastlane’s Claude for Ads film](https://x.com/UseFastlane/status/2114554988374720913). Choose **Next ad** for [the restaurant film](https://x.com/gauravsbuilding/status/2113170669877997889). The TV and projector share one video player. The sound follows the game volume while you watch. Walking away mutes the film. With reduced motion on, the screens show stills until you choose to watch.

## Two cuts for the projector

Ask Kev to set up the fan. Start it as it points towards the mug for a straight crossing. Catch a side wind and the ferry spins. With reduced motion on, choose the take directly. On a keyboard, E sends the boat straight and V gives it a spin.

Look up when the boat reaches the other end. The projector cuts from your paper ferry to [the Lyrebird](../roam/waterBus.js) crossing Port Nami. Your shot becomes the third ad on both screens. Replay the cut from Inventory, or return to Kev and shoot another one. Walking away during a retake keeps the last completed version. Each player has their own `km.fastlane.take`. The office is optional and leaves all four stamps alone.

## Out to Lunch

Talk to Grace at the end of the long table. She went to get a fork. Look at her wallpaper to see what Anish did while she was gone. Choose **Get Anish back** and watch his laptop. On your next visit, ask them each how the call went.

Keith’s 11 December retro shows the walk from the sofa to the engineers at 0:17 and the wallpaper at 0:54. We invented the video call and Anish’s excuse.

Walking away before he finishes his apology lets you try again. [The conversation](../roam/officeCall.js) saves `km.fastlane.call` for the current player. It leaves Kev’s ferry take and the four stamps alone.

## The ten performances

Each teammate has a separate 3D face. We measured 468 points on each person’s face so we could keep their features in place as they blink, smile and talk. The [face texture](../roam/surfaces/pier.webp) also supplies the hair colour at the temples and crown. If the texture fails to load, the [head models](../roam/pierHeads.json) carry enough colour to keep each person distinct.

Jock’s face comes from [the launch](https://x.com/jock_ferguson/status/2056659775665099097). Keith confirmed Kev in the office footage and supplied references for his glasses, Jackson and Bahar. Kev’s far cheek is an estimate from the visible side. [Hindie’s source](https://lyrastudio.so/assets/case-studies/fastlane/reel-07.mp4) has the least detail. The game includes the fitted textures. The original screenshots and private footage stay out of the build.

The 26 spoken lines use synthetic voices. We used [Gaurav’s turn](https://lyrastudio.so/assets/case-studies/fastlane/reel-06.mp4), [Anish’s hands](https://lyrastudio.so/assets/case-studies/fastlane/reel-15.mp4) and [Kev’s camera stance](https://purplekev.github.io/) as references for the performances.

Ryan wears his speckled cap and wire frames. Bahar wears a pendant and has longer waves that turn with her shoulders. [Hindie’s glasses](https://lyrastudio.so/assets/case-studies/fastlane/reel-07.mp4), Grace’s tied hair and Anish’s curls help distinguish them from the other end of the table. The names and recordings in existing saves still work.

## Refitting a portrait

Use the original photos to rebuild the heads. The office has ten faces in two rows of five, with a separate strip of hair below. Other districts use four columns.

Keep the photos and `portraits.json` together outside the game. The file maps each name in [the seating plan](studio-faces.py) to its own filename. For Kev use the frame by the window. His profile photo hides part of his jaw. If a crop changes, check the hairline in [studio-hair.cjs](studio-hair.cjs) and the fit of the glasses in [studio-faces.cjs](studio-faces.cjs).

We used MediaPipe 1.4.0 with Face Landmarker, NumPy 2.5.5, Pillow 13.0.0 and Sharp 0.35.6. From the game folder, run the commands below with `model` set to the task file and `photos` set to the private folder. For an unchanged set of photos both comparisons should be silent.

```sh
fit=$(mktemp -d)
python3 -B production/studio-faces.py "$model" "$photos/portraits.json" "$fit"
cmp "$fit/pierHeads.json" roam/pierHeads.json
cmp "$fit/pier.webp" roam/surfaces/pier.webp
```

## The room and the light

[The Nancy Street beach house](https://www.enclavearchitects.com.au/nancy-street-beach-house) informed the light at the windows. The brick and black steel come from studying [a Franklin Street loft](https://tenberke.com/project/franklin-street-loft/). Stand at the glass and follow a car past Lucky’s. You can see the street below from the same room where the ad plays.

[The lighting bake](office-light.cjs) traces three bounces through the furnished room. It stores the light on fixed surfaces and samples it in six directions around the moving cast. Rebuild it with `EW_RAYS=144 node production/office-light.cjs` if you move the furniture. The projector changes the light as the picture changes. Its video pauses when the tab goes into the background. Still images cover playback failures.

## Testing repeat visits

Watch the stairs first. The [first office recordings](studio-timings.json) predate the car. Preparing the room in stages on the climb brought the longest frame from 83.4 to 16.8 ms. The larger room now starts loading when you choose the door. Turn back on the first flight, then take the steps again. By the time you clear the rail, you should be able to see Kev filming Gaurav near the window.

The [recorded visits](studio-bay.json) took 65 seconds on desktop and 70 seconds with touch emulation. The game ran at 60 frames per second on both routes. The videos play at 30. One earlier desktop run paused for 267 ms as Kev projected the ferry. The pause did not repeat on the same build.

On 16 December we [walked from Lucky’s to Jock, Gaurav and Kev](studio-cast.json) with sound on. The longest frame was 16.8 ms on both desktop and emulated touch. One earlier climb paused for 250 ms while a second browser ran. The recorder also missed 400 ms of a separate portrait take while the game kept drawing. We repeated the recording. It peaked at 50 ms.

The website fetched 4.83 MB by the time we reached the dunes and 6.26 MB by Lucky’s. Going upstairs brought that to 13.48 MB, including Claude for Ads. The restaurant film loads when the first film ends or you choose **Next ad**.

On the Mac we walked upstairs in Brave, Chromium, Firefox and WebKit, watched the first film start, asked Kev about the fan and checked that leaving the room stopped playback. We also blocked both films and the portraits in Chromium. The screens showed stills. Kev’s conversation still worked.

With the new faces and launch films, the second and tenth visits each used 177.28 MiB of WebGL memory on desktop and 156.62 MiB on emulated touch. On touch, walking past the gym brought that down to 126.40 MiB. Returning to the projector peaked at 157.83 MiB. These figures exclude the browser’s display buffers and video decoder. We still need a physical phone test.

* Run `node production/street.cjs /tmp/street studio --front` to walk across from Lucky’s Garage. Check the sign from the opposite pavement, then look through the open door at the stairs on desktop and in portrait.
* Run `EW_TRACE=1 node production/street.cjs /tmp/crew studio --pit --team --rotate` to check sound at the TV, sit in the car and talk to everyone. The test rotates the screen while Jock and Kev speak. Check Jock’s hands and card, then try both replies to Kev at each size.
* Run `EW_TRACE=1 node production/street.cjs /tmp/lunch studio --prank --rotate --saved-take --memory` to decline Grace’s offer, interrupt Anish twice and hear both sides of the story on return. Repeat with `--prank --reduce` for reduced motion and `--prank --steady` for a fixed camera.
* Run `EW_CALL=1 node production/sirocco-reel.cjs /tmp/call studio-desk studio-touch` to record the exchange with sound. The lid should hit the keyboard just before Anish goes quiet. Look over his shoulder to see Jackson stop typing.
* Use `--pit --cycles --memory` to check ten visits and both ferry takes. Use `--pit --reduce` to check the stills and the untimed ferry controls.
* Run `node production/web-visit.cjs dist /tmp/loft --studio` after a web build. Check that the street skips the video and playback advances upstairs. Add `--faults` to withhold the film, portraits and speech. Check the stills, the faces, Kev’s subtitles and the reply.
* Set `EW_CHROMIUM_PATH` to the Brave executable to repeat the web test in a fresh Brave profile. Run one browser at a time when measuring frame intervals.
* For a normal-speed recording with game audio, run `EW_PIT=1 node production/sirocco-reel.cjs /tmp/ride studio-desk`. Use `EW_CAST=1` in place of `EW_PIT=1` to walk from Lucky’s to Jock, Gaurav and Kev. Run again with `studio-touch` for the full portrait view. Compare the game clock in `trace` with the recorded timestamps in `frames` before attributing a pause to the game.

## The 24-second film

The camera clears the window rail on the way in. Jock turns the cue card over at nine seconds. Three seconds later we move to Kev’s side, close enough to see his eyes over the camera as he follows the ferry. The film ends on No. 31 as the red car in Claude for Ads races past on the TV.

Run `node production/film/capture.cjs /tmp/palms --office --take` from the game directory. In `/tmp/palms`, run `python3 -B "$game/production/film/office.py" Fastlane-Office.mp4 "$mix"` with `game` set to the game directory and `mix` pointing to a 24-second stereo track. The [film guide](film/README.md) covers the dependencies. Keep the private music mix out of the game and the website.

Run `node production/film/studio-reel.cjs claude-for-ads.mp4 roam/surfaces/restaurant.mp4 /tmp/films` with the 1080p download from Fastlane’s post. [The editor](film/studio-reel.cjs) keeps the full 105 seconds at 30 frames per second, matches the sound to the restaurant film and takes the still from the red car at 5.2 seconds. Check `launch.mp4` and `stills.jpg` before copying them to `roam/surfaces`.
