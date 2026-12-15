# A round with Phil

Take the steps into the ring at Integr8. Phil looks to his right with his arms over the rope. As he turns to you, watch the cord spring back under his gloves. He touches gloves before the bell. Come back after your first round and he offers you a coffee if you can beat your best.

Keith supplied the ringside photograph. Phil has a shaved head, a close beard and a lean frame. He wears dark gloves over white wraps and black trunks with white hems. The waistband carries the gym name. I estimated the front view of his face from the angle in the photograph. The source photo stays out of the game. His [voice](Voices.md) still comes from a written direction.

The first attempt left a visible seam at the elbow every time Phil raised a glove. Each bare limb now bends as one continuous surface. The [pose tests](../roam/gymFighters.test.mjs) check the feet, elbows and knees. They also check the gap between the leather and the cord while he breathes.

## Across the road

Watch Ren’s fingers around the glass at Chiefs. Follow the ice as he slides your drink along the bar. You can look back up before he starts quoting Miles Davis. Order again on the next visit and listen for the change in the greeting and the quote.

The glass reflects the light on the wood. I used the moving highlight in clip 04 from the [earlier study](Last-Orders.md) to judge the pour. The close view also caught a sleeve large enough to cover most of a shelf. It now measures 33 cm.

## Repeat the visit

Run `npm run build` first. Use a fresh directory for each set of captures.

```sh
node production/rooms.cjs /tmp/ropes roam/index.html --portraits
node production/rooms.cjs /tmp/steady roam/index.html --portraits --fixed
node production/rooms.cjs /tmp/evening roam/index.html
node production/sirocco-reel.cjs /tmp/ringside rematch-desk rematch-touch nightcap-desk nightcap-touch bluecorner-desk bluecorner-touch
```

The close views cover desktop, portrait and landscape. Repeat with Camera Motion off to check that the people keep moving when the camera holds still. The full visit also checks the bags, Phil’s run outside, the drink, the desk and the way back.

## What held up

Both faces used to catch the same orange light outside and indoors. Watch the lit cheek on the side of Ren’s paper lamp. His other cheek falls into shadow, while the overheads at Integr8 catch the top of Phil’s head. Their faces and clothes now share the light in each room.

[Check the timings](ringside-timings.json) from Chromium on the M5. Halfway back to reception, the first recording paused for 700 ms on desktop and 117 ms in the touch layout. Neither pause repeated with the recorder off. I recorded both rematches again with the room lighting change. From the opening walk to the coffee at reception, the longest gap was 16.8 ms in each run. The original cause remains uncertain.

Leaving Chiefs still costs a frame. The longest gap as the street returned was 167 ms on desktop and 67 ms in the narrow recording. With the recorder off, it reached 67 ms on both. Repeat this test when the landing replaces the flat stripes behind the exit.

Both phone layouts emulate touch on the Mac. A physical phone still needs a separate run.

## Watch Phil turn

Neon spotted a pale line under the beard and a straight right arm. I checked the same frame against the ringside photo. Phil now rests his forearms on the rope and turns from his corner to meet your eye. The back of his head curves down behind the ear. The test caught both problems on the previous build. It also checks the jaw when Phil opens his mouth.

Both rematches reached the coffee counter. In the two recordings marked `elbows`, the longest gaps were 33.3 ms on desktop and 16.8 ms with touch emulation.
