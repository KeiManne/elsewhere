# The last drink at Chiefs

Walk across Ocean Drive, go upstairs and order from Ren. When you come back from the bar, the brass lever under the Downstairs sign should be within reach. On the old route the camera could get so close that you saw a brown rectangle, then a few blue stripes.

Push through the oak door. Watch the lamp move across the handle as the door swings. The band recedes behind the wall. Listen for the latch, the alternating footfalls and the passing tyres. Through the two red doors at the foot of the stairs you can see where you left the car.

## What the player can see

The landing, treads, railings, sconces, glass doors and pavement are geometry. The two views of the entrance use the same door parts. Outside, the doors stay closed for people walking past. A visitor steps clear of the swing before the doors open. On the way out the camera follows between them before they close. Step to either side at once. The view should stay over the shoulder.

The street beyond the doors is a still we take as the player enters. Traffic in that image stays put until Ocean Drive takes over. This lets us release the city while Ren serves the drink. A visit from the map uses the existing panorama and can show a different parked car. Players with camera motion off skip the descent.

## How to repeat it

Build the game and run `node production/rooms.cjs /tmp/chiefs roam/index.html --stairs --street`. Add `--fixed` to check the camera setting. Drop `--street` to check the map visit. The route checks both ways past the entrance and saves the first seven frames after a sidestep. The door test checks the hardware and the swing at 91 angles on each side.

[Two visits with the HUD and sound](stairs-timings.json) cover the first order, the return greeting, both quotes and both walks out. Chromium on the M5 ran 95% of frames within 16.8 ms on desktop and 16.7 ms at 390 by 844. Both first trips back to the street had one longer interval under the fade, 50.1 and 50.0 ms respectively. Both second trips peaked at 33.4 ms on return. The recorder left gaps of up to 133.3 ms. Judge timing from the game intervals. We emulated touch on the Mac.

Before testing the network fallback, we also timed a first visit without recording video. Uploading the 1254 by 1254 portrait sheet used to block for 17.9 to 19.1 ms each way. After switching to bitmap decoding we saw no upload above the profiler’s 1.3 ms threshold for that sheet. A separate upload still took 5.4 ms on the way out. The phone layout recorded a 56 ms animation frame during the scene change, before that upload. Check the cost of rebuilding the city again in the final performance pass.

The web test follows the actual portrait file through decoding and into WebGL. On desktop and touch a 503 response left the underlying colours visible without requesting the file twice. When we blocked fetch itself at Red Steps, the browser loaded Ama through a regular image instead. With bitmap support off, the city and gym also loaded their portraits.

The parked car comes into full view as the red doors clear the bonnet. Keep the sound of the last two steps for the cut back to Ocean Drive.
