# What the browser downloads

The first playable frame in the dunes now takes 4.57 MB of game files. The previous page alone took 8.05 MB. A player who heads straight for the pier will also need the street materials and the band recording.

The [request log](first-visit.json) follows a new player from the title to the four prints, through the dunes and into Lucky’s garage. It follows them back to the sand, up to Alba and down to the ring at Integr8. The count reached 6.05 MB at Lucky’s and 6.51 MB in orbit.

These numbers use gzip for the page and the full size of each media request. They exclude the homepage, external fonts and network headers. Chromium ran both tests on an Apple M5. The portrait test emulates a phone.

## What to check on the next release

Run `npm run web` and create an empty folder for screenshots. Replace `dist` in the commands with the staged site directory to test the page that includes the homepage links.

```sh
node production/web-visit.cjs dist /tmp/normal --orbit
node production/web-visit.cjs dist /tmp/interrupted --desktop --faults
```

The four prints and the two maps that draw the moons at ground level travel with the page. Check that the last two prints are legible before choosing a job. On takeoff the test waits for the larger atlas to reach the graphics card. In the gym it checks that Phil’s recording starts playing.

The second run delays each external asset by 390 ms. It sends damaged data for the band and the larger moon map, then a server error for Phil. The smaller map should stay in place and the score should keep time. Phil’s line should appear as a subtitle. Check the three failed requests for repeat attempts.
