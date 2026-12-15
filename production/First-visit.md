# What the browser downloads

The [16 December retest](Return-trips.md) measures the current route to Lucky’s. This page also keeps the earlier measurements for comparison.

A fresh start in the dunes took 4.73 MB of game files in the [Red Steps test](red-steps-web.json). The first conversation with Ama brought the total to 4.98 MB on desktop and 5.01 MB in the portrait test. Her portrait and voice load as you approach and talk to her.

The [original request log](first-visit.json) shows the change from 8.05 MB for the old page alone to 4.57 MB for the first playable view. It follows a new player from the title to the four prints, through the dunes and into Lucky’s garage. It follows them back to the sand, up to Alba and down to the ring at Integr8. The count reached 6.05 MB at Lucky’s and 6.51 MB in orbit.

In the new run, the files needed at Lucky’s came to 6.59 MB. By the time the player reached orbit they came to 7.05 MB. The desktop test requested the 201 KB orbital texture twice. The `wire` total counts both requests.

These numbers use gzip for the page and the full size of each media request. They exclude the homepage, external fonts, analytics and network headers. Chromium ran both tests on an Apple M5. The portrait test emulates a phone.

## What to check on the next release

Run `npm run web` and create an empty folder for screenshots. Replace `dist` in the commands with the staged site directory to test the page that includes the homepage links.

```sh
node production/web-visit.cjs dist /tmp/normal --orbit
node production/web-visit.cjs dist /tmp/interrupted --desktop --faults
node production/web-visit.cjs dist /tmp/red-steps --village
node production/web-visit.cjs dist /tmp/no-portraits --village --faults
```

The four prints and the two maps that draw the moons at ground level travel with the page. Check that the last two prints are legible before choosing a job. On takeoff the test waits for the larger atlas to reach the graphics card. In the gym it checks that Phil’s recording starts playing.

The second run delays each external asset by 390 ms. It sends damaged data for the band and the larger moon map, then a server error for Phil. The smaller map should stay in place and the score should keep time. Phil’s line should appear as a subtitle. Check the three failed requests for repeat attempts.

The last two runs approach Ama from the ridge. Both hold the portraits back until she starts talking. Check that the eyes and jaw move while the texture loads. The last run blocks the texture and recording and disables floating point render targets. Read the subtitles, accept the errand and check the save. Each failed request should appear once.
