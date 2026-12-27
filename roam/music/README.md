# The band at Bay 02 and the late set at Chiefs

The band plays an original piece called *Odd Nuts*. Its melody and chord changes live in [scores.js](../scores.js). The game schedules individual notes, so the dancers can follow the same clock as the band.

At Chiefs, put a record on, play a few notes and lift the needle. The saxophonist plays your last phrase back, rests to the bar line and picks up the house tune. [chiefs.js](chiefs.js) uses the same timing for the recording and the player’s movement.

The instrument recordings come from Versilian Studios. Both the [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) are available under CC0. [The selection](../../production/players.json) lists the source path, pitch and SHA-256 of each sample.

To rebuild, run `node production/players.cjs` from the project root with FFmpeg on your path. The script downloads and checks the selected samples. It trims the attacks, adjusts levels and packs the notes into one-second slots, with two seconds for each tenor note. The game includes the finished recording and plays offline.

In Taqueria Sin Nombre, the people on the stools talk over one another. Four original voices were generated locally with Qwen and mixed into `supper.mp3`. The game positions the conversations behind you at the counter. The hiss on the grill and the clatter of plates move separately as you walk across the room.

For Times Square, five locally generated Qwen voices in English and Spanish were mixed into `square.mp3`. The first part loops across the square. As you walk past a cart, the vendor calls out from that side of the street. A separate pair of takes plays when the photo goes up on the screens. The street and restaurant both drop late recordings if you leave during the download.

## Music for every player

Keith’s permission covers the supplied music in his creations, including the Elsewhere public beta, portable copies, trailers and review clips. It grants no reuse rights to others.

Run `node production/soundtrack.cjs "/path/to/Music"` with FFmpeg on your path to prepare the six recordings for Elsewhere. The script matches levels and leaves the originals untouched. Git ignores the local recordings folder. Running `npm run web` uses that folder for the site and both portable copies. The site streams each song when the player arrives. The long mix plays only in flight.

Set `EW_SOUNDTRACK=off` to omit the recordings. To use a different set cleared for your game, set `EW_SOUNDTRACK` to a folder containing any of these files.

| Location | Filename |
| --- | --- |
| Arrakis | `dunes.mp3` |
| Space flight | `orbit.mp3` |
| Minecraft | `valley.mp3` |
| Mario Kart | `circuit.mp3` |
| Death Star | `liner.mp3` |
| Cantina | `cantina.mp3` |
| Chiefs | `lounge.mp3` |

You can supply any subset. Other areas keep their existing sound. A player’s own file takes priority in their browser. Removing it restores the room’s recording.

Run `node production/records.cjs --release` and `node production/records.cjs --offline` to check the six tracks in both builds. Use `--shared` to check local overrides, missing files and late responses with temporary voice clips.

After publishing, run `node production/records.cjs --live` against Keith’s site. It checks that the browser can request just part of a track and that another site cannot read or embed it. It then plays the six tracks with player reporting disabled. Anyone who can hear the music can still record it.
