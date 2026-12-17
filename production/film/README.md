# Elsewhere on film

## Second launch on X

Open [the shooting scripts](Launch-two.md) for the dialogue, timecodes and post copy. All three films run at 30 frames per second in a 1600 × 900 frame.

### Recording the browser and the bar

The website bridge gives the editor the position of each button. At Chiefs the same camera move runs twice, first with a fresh drink and then with a save that includes Ren’s call. The captures use disposable browser profiles.

Run these commands from the game root after building the local game. Install the [recording tools](#record-again) and OpenCV for Python. The playtest archive supplies the following material.

| Folder | Required footage or sound |
| --- | --- |
| Playtest root | Elsewhere-Gameplay, Phil-Ringside, Fastlane-Ocean-Drive-v2, Headwaters-desk and Salt-Circuit |
| Two-Counters | Chiefs |
| Film/Direction/Reprint | Wide masters and Mix effects |
| Film/Four-Postmarks | Masters |
| Film/Look-Up/wide | Masters and effects |
| Film/One-Light | Effects |

```sh
archive="$HOME/Downloads/Elsewhere-Playtest"
film="$PWD/production/film"
edit="$(mktemp -d)"
export FFMPEG="$(command -v ffmpeg)"
node production/chiefs-study.cjs "$edit/bar" --camera
node "$film/siteButton.cjs" "$edit/bar" "$edit"
node "$film/lastOrders.cjs" "$edit/bar" "$edit"
cd "$edit"
python3 "$film/xCut.py" "$archive" --check
python3 "$film/xCut.py" "$archive"
python3 "$film/xSound.py" "$archive" "$edit/output"
```

The last command produces the three dialogue and effects cuts. To compare both mixes locally, set `music` to the private folder with the approved 48 kHz stereo `wide.wav` and `corn.wav` excerpts. The review page needs both mixes.

```sh
python3 "$film/xSound.py" "$archive" "$edit/output" "$music"
python3 "$film/xReview.py" "$edit/output"
```

Open `output/Watch.html` next to both movie folders. Switch mixes mid-line, play from a script cue and test copying each post. Confirm that the delivery slip stays readable, that the letter is still closed at the cut and that Back to site is visible in the final zoom. The commercial music and rendered movies stay outside the repository.

## Four Stamps to the Moon and The Answer’s on the Moon

Start with [the two shooting scripts](Scripts.md). Ren asks a question over black in the 60-second film. The shorter cut turns the camera upside down over the dunes and leaves Noor with the last line.

These are private cinematic trailers. Both open with the vocal from the second *Dune Part Two* trailer and move into *Cornfield Chase*. Keep the films and mixes off the site until the music is cleared or replaced.

| Film | Length at 30 fps | Main cut to black | Stereo loudness |
| --- | --- | --- | --- |
| Four Stamps to the Moon | 1,800 frames | 34.8 to 35.6 seconds | −15.0 LUFS |
| The Answer’s on the Moon | 900 frames | 16 to 16.5 seconds | −14.9 LUFS |

Both cuts go silent six frames before the picture disappears. The [edit](mail.py) holds the black for 24 frames in the long cut and 15 in the short one. The door, the passing ship and the paper each have their own sound cue.

The [cameras](mailShots.cjs) follow the same actions at 1920 × 816 and 1080 × 1920. The [film set](mail/stage.js) adds three mail ships, sparks from the lightning strike, a clear patch for the postmark and a glove that lifts one corner of the letter. Only the recorder loads the set. The game and its ending stay intact.

### Print both cuts

Run from the game root with the [recording tools](#record-again). Set `mixes` to the absolute path of the private `Film/Direction/Reprint` folder. It holds the finished stereo WAVs and both sets of takes. To reuse those takes, set `work="$mixes"` and skip the two Node commands. Pick a separate output folder so you can compare the new files with the originals.

```sh
set -e
root="$PWD"
: "${mixes:?Set mixes to the Reprint folder}"
work="$(mktemp -d)"
output="$(mktemp -d)"
for view in Wide Phone
do
  flag=
  if [ "$view" = Phone ]; then flag=--portrait; fi
  node production/film/capture.cjs "$work/$view" --mail --take $flag
  node production/film/mailCards.cjs "$work/$view/type" $flag
  (
    cd "$work/$view" || exit 1
    for duration in 60 30
    do
      python3 -B "$root/production/film/mail.py" "$duration" \
        "$output/$view-$duration.mp4" "$mixes/Private-${duration}s.wav" $flag
    done
  )
done
```

Omit `--take` for five stills per scene. Append a shot name such as `sent` to check just the press. Each export writes a JSON file with the exact edit and the game events that fall inside the cuts.

We decoded all 5,400 frames and checked every cut to black. The [recording log](playback.json) lists the file hashes and the exact frame numbers for each action. Both versions of each film have identical audio. The loudest peak in each export measured −2.3 dBTP. On the Mac, Apple’s AVFoundation decoder confirmed every frame timestamp and returned exactly 48,000 audio samples per second. The portrait renders came from Chromium on the same Mac. We haven’t tested playback on a physical phone.

## Earlier films

All three trailers and both gameplay recordings use the same offline build of [d5484db](https://github.com/KeiManne/elsewhere/commit/d5484db04b53955089bef2d110febda39dcfb571).

| File | Duration | Picture | Stereo loudness |
| --- | --- | --- | --- |
| Elsewhere-30s.mp4 (private) | 30 s | 1920 × 816 at 30 fps | −15.4 LUFS |
| Elsewhere-30s-Vertical.mp4 (private) | 30 s | 1080 × 1920 at 30 fps | −15.4 LUFS |
| Elsewhere-Team-30s.mp4 | 30 s | 1280 × 544 at 30 fps | −18.1 LUFS |
| Game-sound.mp4 | 30 s | 1920 × 816 at 30 fps | −23.7 LUFS |
| Game-sound-Vertical.mp4 | 30 s | 1080 × 1920 at 30 fps | −23.7 LUFS |
| Elsewhere-Launch.mp4 | 74 s | 1920 × 816 at 30 fps | −16.6 LUFS |
| Elsewhere-One-Light.mp4 | 94 s | 1920 × 816 at 30 fps | −16.8 LUFS |
| Elsewhere-Gameplay.mp4 | 117.73 s | 1280 × 720 at 60 fps | −27.9 LUFS |
| Elsewhere-Gameplay-Touch.mp4 | 119.48 s | 780 × 1688 at 60 fps | −27.8 LUFS |

The [recording log](playback.json) includes file hashes, peaks, scene changes and frame intervals. The videos and sound stems stay outside the website and repository.

## How the films differ

*Look Up* opens on the worm. When Kev says “Look up,” the camera rises from a wet crossing in Times Square. Flight gives way to the drive through Port Nami. The riverbank breaks in Blossom Vale at frame 401. The rider hits an item box on Salt Circuit at 476. The bike jump cuts to a ship leaving the hangar. Its flight ring frames the doorway into the station garden. The press hits at 663 and lifts to reveal the red ink. The four marks on the letter line up with the title at 795.

The [short edit](lookup.py) uses the same 23 takes in both formats. The [phone cameras](lookup.cjs) show more sky over the worm and follow the bike through its spin. Each version runs for 900 frames. The recorder drew the portrait version at 1080 × 1920 on the Mac. It still needs a physical phone check.

The private preview uses the vocal from the [second Dune Part Two trailer](https://www.youtube.com/watch?v=_YUzQa_1RCE&t=116s). Hans Zimmer’s [Cornfield Chase](https://www.youtube.com/watch?v=JuSsvM8B4Jc) comes in under Kev at 4.5 seconds. Keep those two exports private until the music is cleared. The versions with [game sounds](looksound.py) and dialogue alone use the same picture.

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

For a camera test, omit `--take` and give the shot names after the work directory. The script saves five frames per shot. Each frame combines four exposures. *One Light* samples 16 or 24 lens positions for close work. The longer edits list frame offsets and subtitles for [Ren](four.py) and [Tove](one.py). The exporter checks the build, save events and every take’s checksum before encoding. It decodes the output to catch errors. A second export from the archived takes and mix matched the first file byte for byte.

The original score uses [Versilian’s CC0 orchestra](https://versilian-studios.com/vsco-community/). The [sample list](library.json) pins each recording by revision and checksum. [The sound script](sound.py) downloads missing samples, renders cues from the game and decodes the dialogue. The mix keeps speech, effects, orchestra and percussion on separate tracks.

## Record Look Up

Start in the game root. The two formats need separate folders because their shot names match. The default export has dialogue and game sounds.

```sh
root="$PWD"
short="$(mktemp -d)"
python3 -B production/film/sound.py "$short" --effects
(cd "$short" && python3 -B "$root/production/film/looksound.py")
for view in wide portrait
do
  flag=--short
  if [ "$view" = portrait ]; then flag=--portrait; fi
  take="$short/$view"
  node production/film/capture.cjs "$take" "$flag" --take
  node production/film/print.cjs "$take/type" "$flag"
  ln -s "$short/stems" "$take/stems"
  (
    cd "$take"
    if [ "$view" = portrait ]; then
      python3 -B "$root/production/film/lookup.py" Game-sound-Vertical.mp4 --portrait
    else
      python3 -B "$root/production/film/lookup.py" Game-sound.mp4
    fi
  )
done
```

The 15 MB team preview uses the widescreen edit with Kev’s voice and game sounds. It has 6 dB more gain and a limiter to keep the peaks below full scale.

For a private listening copy, pass `--mix` and the path to a finished 30-second stereo file. This replaces the entire soundtrack, including speech. The default export needs no music files.

For the original 94-second score on its own, run `light.py --score-only` in the *One Light* work directory with the same Python environment. It writes `stems/Light.wav`. The music and percussion keep their original timing. The effects are silent before they reach the reverb. To match the film’s gain, add 3 dB when encoding the audio.

## Reproduce the Alba camera test

The 12-second test opens under the worm. Noor asks “What did the paper say?” over the envelope. Both picture and sound cut out for 11 frames. The map comes up at frame 126. At frame 183 the moon on the paper cuts to Alba in orbit. The skiff flies over the camera, then lands.

Use the same game build and tools as the films above. The [camera moves](scouts.cjs) use separate lenses for portrait and widescreen. The [edit](alba.py) expects a 12-second stereo WAV. For the private cut, pass the absolute path to `Film/Direction/Alba-private-mix.wav` in `MIX`. The music stays outside the repository.

```sh
root="$PWD"
work="$(mktemp -d)"
for view in wide portrait
do
  flag=""
  if [ "$view" = portrait ]; then flag=--portrait; fi
  node production/film/capture.cjs "$work/$view" --scout $flag --take dodge letter chart postflight blast
  (cd "$work/$view" && python3 -B "$root/production/film/alba.py" Alba.mp4 "$MIX" $flag)
done
```

For all ten widescreen tests, run `node production/film/capture.cjs "$work/views-wide" --scout`. This saves five stills per take. Add `--take` to record full takes.
