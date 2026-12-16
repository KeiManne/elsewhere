# Elsewhere release checks and films

[Look Up, Four Postmarks, One Light and both gameplay recordings](film/README.md) use the build tested on the [return trips](Return-trips.md) with the glass at Chiefs updated for Ren’s last line. Use the checks below when changing a route or recording again. The morning playtest reel is for spotting problems during development.

## Check the same journey on every device

Use [the route list](Elsewhere.md#routes-to-check). Give the first player a new name. Pick a destination from the four previews, earn its stamp and get back to the dunes without using the map. Take a wrong turn on the next trip. Return to someone you’ve met. Collect the last stamp, read the envelope at Keith’s house and land on Alba. Close the game and come back with the same name. Then switch names and check that the new player starts with an empty book.

Repeat the trip in the standalone game and through the personal site’s local preview. Check that the homepage stays light until someone chooses to play. Leave the game for an article and come back. Try starting offline, losing the connection, muting the game during a conversation and putting the device to sleep mid-flight.

| Where to play | What to test there |
| --- | --- |
| Mac with Safari, Chrome and Firefox | Keyboard focus, trackpad, pointer lock, audio after tab changes and a high refresh display. |
| Windows with Edge, Chrome and Firefox | Try integrated and dedicated graphics. Check scaling at 125%, mouse capture and a driver restart. |
| Linux with Firefox and Chromium | Check the graphics fallback, local file access and a clean profile with no downloaded fonts. |
| iPhone and iPad with Safari | Rotate during the opening, change tabs during takeoff, resume sound, steer with two fingers and reopen a save. Check the home indicator and split view. |
| Android phone and tablet with Chrome | Start on a midrange phone. Repeat after 20 minutes. Check heat, memory, scrolling, the back button and touch steering while braking. |

Record the build hash, browser, hardware, power mode and actual render size with each result. Keep emulated layouts separate from physical devices. Mark missing devices as untested. If WebGL 2 is unavailable, the player still needs a working way back to the site.

## Optimise the parts players feel

Use the [existing timing targets](Elsewhere.md#what-we-measured). Measure from the input until the first frame the player can control. Keep cold arrivals, repeat crossings and steady play separate. Count how many frames take over 50 milliseconds. Check the slowest one against a recording. A six-millisecond drive can still start with a very visible pause.

1. Profile the busiest street, the start of a race, a block edit beside water, the station approach and both landings. Record time spent building geometry, compiling shaders, uploading textures and drawing. Repeat with sound on, motion enabled and a warm device.
2. Cross each boundary in both directions ten times. Track live textures, geometry, frame buffers and audio nodes before and after. Check that turning back cancels preparation and that the previous scene lets go of its resources. Force a graphics context loss in a test profile and check recovery.
3. Change one cost at a time. Repeat the same inputs on the same hardware. Compare the stamps, landing position, handling and the pictures at playing height. Reduce visual effects first when a phone needs help. Keep collisions, people, timing and controls consistent.
4. Review complex code with the passing route in hand. Start where a transition, input or save has more than one owner. Write a failing test for any bug before fixing it. Separate structural changes from gameplay changes. Remove unused branches and assets only after checking the standalone build, the embedded game and older saves.

Use [the quality comparison](Afterlight.md#first-experiment-after-red-steps) to separate a slow phone from a screen running at 30 Hz. Record the graphics setting on each change and save the cost of the first frame at the new size.

Neon’s first code review flagged places to measure. Log how often the resolution changes near the frame rate threshold. Check that the cheaper city renderer actually takes effect. Try a device without floating point render targets. Compare the number of live audio nodes before and after repeated visits. Watch the first cloud upload and the rebuild after a block edit. These are questions for a hardware test. A code review alone cannot establish the cost or prove a leak.

Astra checks each change in the game. Keep the last passing revision available for comparison. When a change affects several worlds, repeat the trip through each one. Check existing saves, memory use after leaving and any unexpected pause before release.

## Film one mystery and one playthrough

Use [Tailfin’s per-frame checks](https://github.com/felixpy/tailfin/blob/main/docs/recording.md) for the trailer. Reject a take if a required texture is missing, a shader is still compiling or the canvas is too small. Preserve real pauses in the gameplay demo. Report frames lost during recording separately. Verify picture and sound before replacing a good export.

The [TUPACABRA cut Keith picked](https://x.com/tupacabra/status/2121357879341166683) uses a recurring voice to hold very different scenes together. Around 53 seconds the voice falls away and we hear a breath. The title lands around 74 seconds. The counting comes back afterwards. Use that rhythm with our own recordings and the sounds of Sirocco Post.

### Launch trailer

The [30-second edit](film/README.md#record-look-up) has a separate portrait cut. Use the game sound exports for sharing until the music in the private previews is cleared. Check the handoff from Kev’s line to the flight and the position of the four stamps when the title appears.

The timing below follows *Four Postmarks*.

Open on the smallest sound in the game. A glass touches the bar at Chiefs. Ren asks, “Did you find what you went up there for?” The next shot is a tiny skiff under two enormous moons. Leave the question hanging.

| Approximate time | Picture and sound |
| --- | --- |
| 0 to 8 seconds | Hold on the glass and the first wide shot. Let the hum of the bar carry across the cut into the desert wind. |
| 8 to 26 seconds | Strike a stamp once for each world. Cut on the Altima door catching, a block giving way under a cherry tree, a kart hitting an item box and the blue light coming on at the ramp. Let each sound begin just before the picture changes. |
| 26 to 42 seconds | Build a pulse from the garage shutter, tyres, a train of passing ships and the shuttle lift. Follow Keith through the front door at home. Give the envelope a full beat. |
| 42 to 48 seconds | Lose the music as the ship clears the cloud. Hold on the skiff from the chase camera. Let the audience hear one breath and the cabin settling. |
| 48 to 62 seconds | Cut between the fleet, the turn towards Alba and the landing gear taking the weight. Hold on Keith reaching for the paper. Cut before it turns over. |
| 62 to 70 seconds | Show Elsewhere. Go back to Chiefs for the end of Ren’s line, “Your ice has melted.” Leave a beat for the glass. End on a verified play link. |

Try this timing in the first edit. Keep Ren’s two phrases in the same voice and room. Use the existing performance if it cuts cleanly. Make a fresh score and capture the sound effects separately. Leave the reference footage, narration and music out of the export.

### Gameplay demo

Start with a blank stamp book and keep the controls visible. Show a full trip from selecting Port Nami to opening the car door, earning the first stamp and driving out. Give each of the other three worlds enough uninterrupted time to show an input and its consequence. Keep a missed corner or a course correction. Show the visit home and the approach to Alba. Let the player discover the answer.

Aim for two minutes at normal speed. Make time jumps obvious with a cut to the updated stamp book. Keep the original camera, sound and frame pacing. Record a separate phone take with the touch controls visible. Label any cinematic camera work in the launch cut if it uses views a player cannot reach.

Before sharing, watch both exports once with headphones, once on a phone speaker and once muted with captions. Check the first frame, readable titles, tight cuts around the dialogue, mobile crops, credits and the play link. Save the capture inputs, sound stems and edit timings with the build hash so a late fix only requires another take of the affected shot.
