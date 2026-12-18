# The band at Bay 02 and the late set at Chiefs

The band plays an original piece called *Odd Nuts*. Its melody and chord changes live in [scores.js](../scores.js). The game schedules individual notes, so the dancers can follow the same clock as the band.

At Chiefs, put a record on, play a few notes and lift the needle. The saxophonist plays your last phrase back, rests to the bar line and picks up the house tune. [chiefs.js](chiefs.js) uses the same timing for the recording and the player’s movement.

The instrument recordings come from Versilian Studios. Both the [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) are available under CC0. [The selection](../../production/players.json) lists the source path, pitch and SHA-256 of each sample.

To rebuild, run `node production/players.cjs` from the project root with FFmpeg on your path. The script downloads and checks the selected samples. It trims the attacks, adjusts levels and packs the notes into one-second slots, with two seconds for each tenor note. The game includes the finished recording and plays offline.

In Taqueria Sin Nombre, the people on the stools talk over one another. I mixed four original voices generated locally with Qwen into `supper.mp3`. The game positions the conversations behind you at the counter. The hiss on the grill and the clatter of plates move separately as you walk across the room.

For Times Square, I mixed five locally generated Qwen voices in English and Spanish into `square.mp3`. The first part loops across the square. As you walk past a cart, the vendor calls out from that side of the street. A separate pair of takes plays when the photo goes up on the screens. The street and restaurant both drop late recordings if you leave during the download.

## Music for every player

Set `EW_SOUNDTRACK` to a folder of MP3s cleared for the game when running `npm run web`. The web game loads each recording on arrival. Both offline builds include the files.

| Location | Filename |
| --- | --- |
| Minecraft | `valley.mp3` |
| Mario Kart | `circuit.mp3` |
| Death Star | `liner.mp3` |
| Cantina | `cantina.mp3` |
| Chiefs | `lounge.mp3` |

You can supply any subset. Other areas keep their existing sound. A player’s own file takes priority in their browser. Removing it restores the room’s recording.

Run `node production/records.cjs --shared` after building to test all five locations. The test uses voice clips in a temporary copy.
