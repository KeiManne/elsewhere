# The band at Bay 02

The band plays an original piece called *Odd Nuts*. Its melody and chord changes live in [scores.js](../scores.js). The game schedules individual notes, so the dancers can follow the same clock as the band.

The instrument recordings come from Versilian Studios. Both the [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) are available under CC0. [The selection](../../production/players.json) lists the source path, pitch and SHA-256 of each sample.

To rebuild, run `node production/players.cjs` from the project root with FFmpeg on your path. The script downloads and checks the selected samples. It trims the attacks, adjusts levels and packs the notes into one-second slots. The game includes the finished recording and plays offline.
