# Zia has a spare ticket

Walk up to Zia on Ocean Drive. She looks towards the pier when she mentions the ferry, then shows you the two tickets. If you want to keep walking, choose **Not now**. You can still find her by the car later.

Give her a lift. Park where she has room to open the door. Wait for her to lean back through the open window, pass you a ticket and follow the boardwalk to the ferry. If you drive away early, the ticket stays in your pocket. Go down the pier on foot and ask her what happened to the express. If you’ve been to Chiefs, she asks about Ren instead.

## Listening on the street

The thirteen people on this walk have 52 new recordings. I made the voices locally with Qwen3 TTS VoiceDesign. Each character’s lines shared one recording session. Listen for Vic calling across the water, then go to the garage and ask Eli about the dent. Let each of them finish. Try walking away halfway through.

The [new faces](../roam/surfaces/README.md#people-in-port-nami) follow the recording, including the pauses. The muted performance uses the same timings. While Zia waits for an answer, turn a phone sideways. Both replies should still fit without covering her eyes.

## Repeat the trip

After `npm run build`, run `node production/street.cjs /tmp/pier city` for the lift, both ferry rides and the return to land. Repeat with `locals` to decline, interrupt and visit Eli. Use `avenue` to see Idris and Mira. Try `landing` to arrive without a ticket. The `witness` route checks that leaving in the middle of an incident keeps the ticket with Zia. All five routes passed on desktop and emulated touch.

The [web check](web-visit.cjs) held the town’s face texture until the city opened. Through the first dunes visit it counted 4.65 MB. The trip to the garage took the running total to 6.51 MB. These are local estimates for a compressed document and its media. The test excludes third parties. Both views also completed the trip with the face texture and voice files unavailable.

The South Gate pause is still too long. Two desktop runs before the final small-screen layout change took 320 and 337 ms to enter the city. The street appeared only after crossing. We still need to reach 250 ms and repeat the trip on a phone.

## What the recording shows

In the [two final recordings](kerb-timings.json), the longest gap between game frames was 16.8 ms. The ride took 23 seconds with sound on. One earlier take stalled as the doors opened. Neither the repeat nor the final pair reproduced it. The recording starts in town and excludes the crossing from the dunes.

Run `node production/sirocco-reel.cjs /tmp/zia ferry-desk ferry-touch` with FFmpeg available to record the same drive.
