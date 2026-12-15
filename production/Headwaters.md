# Over the tea house

Ask Yui for the springboard. Cross the bridge to the letterbox and turn right. Put the board on the green tile and run towards the tea house. Tap Space or Jump to drop through the skylight. Hold it as you land on the board to reach the ridge.

From the ridge, turn back towards the lanterns. Walk down the roof to the corner above the cherry tree. You can see the two bridges from there. Turn back along the same row of tiles to drop into the tea room. Pour a cup for Yui.

## Upstream

The river looked pale enough to lose the fish against the gravel. From the gap in the red rail, you could see the water stop between two cliffs. The falls now feed that end of the river. The first editable block is still in the same place.

I used Keith’s creek and maple photographs and the [cherry canopy](https://www.complementary.dev/assets/img/newScreenshots/unbound3_cherryRainbow.jpg) as references. At 16 seconds in the first Afterlight pool study, the reflection breaks apart while the sunlit floor stays put. Look for the same separation between the moving branches and the gravel here.

Break the red rail beside the middle lantern. The plank drops onto the deck. Swim through the opening towards the falls, then turn back towards the light on the water. Each stroke pushes a ring through the reflection. The splash changes sides with the stroke. The sound of the falls follows the turn.

## Checks

[Tailfin’s reflection pass](https://github.com/felixpy/tailfin/blob/main/src/world/city/city-reflections.ts) keeps the image paired with the camera that drew it. I applied that idea to the river. Standing on the bridge took 60 reflected views per second before this change. It takes 24 now. An edit, a fast turn or a change of lens refreshes the view immediately.

Run `node production/vale.cjs /tmp/river --brook` to remove and replace the rail, dig out the bank, recover the limestone and reload the repair. Run it with `--eaves` to take the higher route. Placing a stone on the ridge proves the player landed there. The earlier shot called “roof” caught the drop inside.

For normal-speed footage, run `node production/sirocco-reel.cjs /tmp/river falls-desk falls-touch eaves-desk eaves-touch brook-desk brook-touch`. The camera stays with the player.

The [timing log](headwaters-timings.json) covers all four routes on the same offline build. On the M5, the longest gap between game frames was 16.8 ms on desktop and emulated touch. The two new routes recorded without gaps above 34 ms. The separate bank recording skipped 83 ms on desktop. The crafting recording left gaps up to 717 ms while Inventory was open. Keep those clips out of the launch edit.
