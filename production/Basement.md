# Below Afterglow

The clerk gives you directions to the shutter behind the fridges. Follow the packing sign down 21 steps. You can turn back at any point. At the bottom, listen for the compressor under the sound of the crew moving the parcels. The shop music fades as the stairs turn under the till.

The first version of the shop let you take Boris’s cooler straight off the rack. Now the workers leave the benches when the guards move in. You can run past both guards, but the cooler stays locked until both are down. Watch the second guard’s hands. He blocks the first strike and comes back at you. Guard with Space and strike with X. On touch, use your other thumb while you move.

We used the high windows and beams in [this Melbourne warehouse, page 12](https://cva.melbourne/includes/property-resources/20749/20749_20241128_155754832.pdf#page=12) to place the light. In Keith’s first Afterlight clip, the bright patch on the floor holds its shape as you turn away from the window. Here, walk between the lamp and the cooler and look back at the shadows across the worn floor.

## Return trip

[The basement test](basement.cjs) turns back on the stairs, tries the locked pickup and lets you lose. After **Wasted**, retry at the shutter. Reload after clearing the room and again with the cooler. [The delivery test](delivery.cjs) follows the car to the Volga, finds Boris and takes the lift back down. Both cover desktop and emulated touch with normal and reduced motion.

The game saves `daydream-clear` per player. Earlier saves with `parcel` or `boss` already count. Only the original four stamps open the house.

## The first trip from Lucky’s to Boris

In the [first recording and the repeat](basement-timings.json), the player takes the same route at normal speed with sound and the controls visible. On this Mac, the longest gap between frames on emulated touch fell from 116.6 to 16.8 ms. Desktop held at 16.8 ms. The final touch video missed four images, with two gaps above 35 ms. The game kept drawing through both.

The early build compiled the crew’s materials as the player stepped downstairs. It also started loading the Volga during the pickup. The crew now gets ready while you walk through the shop. The Volga waits until you’re back upstairs. Test the same trip on a physical phone before drawing conclusions about mobile performance.
