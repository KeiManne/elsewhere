# Elsewhere on film

The two trailers and both gameplay recordings use the same offline build of [d5484db](https://github.com/KeiManne/elsewhere/commit/d5484db04b53955089bef2d110febda39dcfb571).

| File | Duration | Picture | Stereo loudness |
| --- | --- | --- | --- |
| Elsewhere-Launch.mp4 | 74 s | 1920 × 816 at 30 fps | −16.6 LUFS |
| Elsewhere-One-Light.mp4 | 94 s | 1920 × 816 at 30 fps | −16.8 LUFS |
| Elsewhere-Gameplay.mp4 | 117.73 s | 1280 × 720 at 60 fps | −27.9 LUFS |
| Elsewhere-Gameplay-Touch.mp4 | 119.48 s | 780 × 1688 at 60 fps | −27.8 LUFS |

The [recording log](playback.json) includes file hashes, peaks, scene changes and frame intervals. The videos and sound stems stay outside the website and repository.

## How the films differ

*Four Postmarks* starts with a question from Ren at Chiefs. It uses 37 takes with cinematic cameras. The game stages each scene through its controls and can start a take with earlier progress saved. Each of the four qualifying actions happens on camera. The Altima door catches at frame 313. The riverbank breaks at 428. The kart hits the item box at 553. The ramp lights up at 673. Each cut to the matching ink comes after the save changes. The film ends before the paper turns over.

*One Light* opens on the gold window on Tove’s book. The same window glows in the dunes after dark. A paper boat slides past a row of desks at Fastlane. The cut to the ferry on the Yarra takes us into Melbourne for dinner in Chinatown. Kev’s direction to look up carries us to Times Square.

In the Vale, the player breaks the bank at frame 1129. A kart hits an item box at 1307. One rider carries the jump through to the finish. Aster 04 leaves the hangar and clears a ring. The mail press lands at 1775. The next time we see the ship crossing Vesper, it fits inside the postcard on the shelf at home. Tove gets the last word after the title.

Both demos start with an empty book. A script drives the ordinary controls in real time and checks the count at each stop. It steers past traffic on the way to Afterglow, breaks and replaces a block, races to the box and visits the ramp. It opens the letter at home and flies to Alba. The camera, menus and sound are the ones a player gets. The touch run uses a 390 × 844 emulated viewport on the same Mac.

Chromium took at most 16.8 ms between browser frames for 99% of each demo. Screen capture occasionally missed an update. The longest hold outside a menu was 183 ms on desktop and 217 ms in portrait during the first transition. The encoder holds the last picture to keep real time. The first desktop attempt also had a 317 ms pause at the house that didn’t recur. Physical phone playback and headphone checks remain open.

## Record again

Run from the game root on a Mac with Chromium installed through Playwright. The capture uses Metal. Install NumPy, SciPy and SoundFile in a Python 3 environment. Put FFmpeg with libx264 and a C compiler on the path. Set `EW_GAME` to an archived offline file to use an earlier build.

```sh
npm run build
npm test
root="$PWD"
work="$(mktemp -d)"
EW_DEMO=1 node production/sirocco-reel.cjs "$work/desktop" morning-desk
EW_DEMO=1 node production/sirocco-reel.cjs "$work/phone" morning-touch
node production/film/capture.cjs "$work" --take
node production/film/print.cjs "$work/type"
python3 -B production/film/sound.py "$work"
(
  cd "$work"
  python3 -B "$root/production/film/score.py"
  python3 -B "$root/production/film/cut.py" Elsewhere-Launch.mp4
)
```

For *One Light*, use a separate work directory so its score and titles stay with its own takes. The sample library can be shared.

```sh
second="$(mktemp -d)"
ln -s "$work/orchestra" "$second/orchestra"
node production/film/capture.cjs "$second" --window --take
node production/film/print.cjs "$second/type" --window
python3 -B production/film/sound.py "$second"
(
  cd "$second"
  python3 -B "$root/production/film/light.py"
  python3 -B "$root/production/film/one.py" Elsewhere-One-Light.mp4
)
```

For a camera test, omit `--take` and give the shot names after the work directory. The script saves five frames per shot. Each frame combines four exposures. *One Light* samples 16 or 24 lens positions for close work. The two edits list frame offsets and subtitles for [Ren](four.py) and [Tove](one.py). The exporter checks the build, save events and every take’s checksum before encoding. It decodes the output to catch errors. A second export from the archived takes and mix matched the first file byte for byte.

The original score uses [Versilian’s CC0 orchestra](https://versilian-studios.com/vsco-community/). The [sample list](library.json) pins each recording by revision and checksum. [The sound script](sound.py) downloads missing samples, renders cues from the game and decodes the dialogue. The mix keeps speech, effects, orchestra and percussion on separate tracks.
