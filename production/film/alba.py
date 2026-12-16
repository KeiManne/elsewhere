"""The 12-second camera test. Run inside a --scout take directory."""
import argparse
from pathlib import Path

import soundfile
from cut import WIDE, print_movie

# Both cameras use the same timing. The last frame of the printed map
# and the first frame in orbit share the centre and radius of Alba.
SHOTS = [
    (0, 'dodge', 2, 'sand'),
    (68, 'letter', 0, 'lamp'),
    (126, 'chart', 0, 'lamp'),
    (183, 'postflight', 0, 'sky'),
    (276, 'blast', 0, 'steel')
]
TOTAL = 360


def shutter(frame):
    return 0 if 115 <= frame < 126 or frame >= 349 else 1


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('mix', type=Path)
    parser.add_argument('--portrait', action='store_true')
    args = parser.parse_args()
    audio = soundfile.info(args.mix)
    if audio.channels != 2 or audio.frames * 30 != TOTAL * audio.samplerate:
        parser.error('The listening mix must be a 12-second stereo file.')
    title = 'Elsewhere | Alba camera test | Portrait | Private' if args.portrait else 'Elsewhere | Camera test for Alba | Private'
    print_movie(args.output, SHOTS, TOTAL, [], shutter, args.mix, '0dB', title,
                size=(1080, 1920) if args.portrait else WIDE)
