# A walk with Mae

Start at Chiefs. Walk north on the shop side of Ocean Drive, close enough to see the soles of Mae’s trainers as she steps aside. Turn back towards the low sun at Afterglow. Walk through the sliding doors and look back from the till.

On the first walk Mae backed off the pavement into traffic. The camera could also land inside a passing car. Mae now makes room along the kerb. The camera looks over the roof. A tyre, a shoe and the concrete all follow the same curve where the pavement dips at the entrance.

## What the windows show

I used the shaded footpaths in [Rockstar’s Vice City study](https://www.rockstargames.com/VI/only-in-leonida/vice-city) for the walk and Thomas Ricouard’s swimming pool example for the test of indirect light. Keep the sun out of frame and check the coloured light that reaches the floor from the storefront.

The sliding doors and shop windows share the street’s existing reflection camera. It shows moving people and traffic from the pavement. Inside, the shop lights catch in the glass and you can see across to the pier. Performance mode skips the moving reflections.

## What Mae remembers

Read the name on her coffee. Lend her a pen and listen for the marker between her words. Come back after she finishes thanking you. She has a new cup and a different explanation. Declining or interrupting the reply leaves the first encounter available. The scripted walk also checks silent play, a second visit and the view from inside.


## Checks

The [final two recorded walks](coffee-timings.json) took 42.5 seconds on desktop and 45.5 seconds with emulated touch on the same Mac. On the final build the longest interval between game frames was 16.8 ms on both. The recording itself missed some frames. The longest gap between recorded pictures was 33.3 ms on desktop and 50 ms in portrait.

The graphics test counted 142.8 MiB of WebGL allocations in portrait and 143.7 MiB in landscape. Physical phone testing remains open.

After a build, run `node production/street.cjs /tmp/mae takeaway` and repeat with `--reduce`. For a normal speed walk with audio, run `node production/sirocco-reel.cjs /tmp/mae-film takeaway-desk takeaway-touch` with FFMPEG set to the local executable.
