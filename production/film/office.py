"""Cut the Fastlane office footage at 30 fps with a supplied 24-second stereo mix."""
import argparse
from pathlib import Path

import soundfile
from cut import print_movie, smooth


# The camera crosses the arch and follows the people around the table.
# Match the paper ferry's bow to the front wing on the other side of the room.
EDIT = [
    (0, 'redline', 14, 'steel'),
    (37, 'arcade', 7, 'quay'),
    (112, 'balcony', 17, 'quay'),
    (141, 'rushes', 16, 'quay'),
    (169, 'receipt', 14, 'quay'),
    (197, 'side', 21, 'quay'),
    (225, 'mug', 16, 'quay'),
    (253, 'lastrow', 33, 'quay'),
    (281, 'cue', 4, 'quay'),
    (337, 'producer', 6, 'quay'),
    (375, 'purple', 0, 'quay'),
    (431, 'regatta', 12, 'lamp'),
    (469, 'lamp', 20, 'lamp'),
    (506, 'display', 13, 'steel'),
    (544, 'overhead', 2, 'steel'),
    (600, 'beachhouse', 6, 'quay'),
    (656, 'fastlane', 3, 'quay'),
]
FRAMES = 720


def shutter(frame):
    if 425 <= frame < 431:
        return 0.
    return smooth((FRAMES-1-frame)/17)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('mix', type=Path)
    args = parser.parse_args()
    mix = soundfile.info(args.mix)
    if mix.channels != 2 or mix.frames*30 != FRAMES*mix.samplerate:
        parser.error('Supply a 24-second stereo file.')
    print_movie(args.output, EDIT, FRAMES, [], shutter, args.mix, '0dB',
                'Elsewhere | Fastlane on Ocean Drive')
