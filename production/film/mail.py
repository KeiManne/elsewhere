"""Four Stamps to the Moon and The Answer’s on the Moon, both at 30 fps."""
import argparse
from pathlib import Path

import soundfile
from cut import print_movie, WIDE

# Timeline frame, take, first source frame and colour grade. The camera can
# change with the screen shape, but the performances and sound stay in sync.
FOUR_STAMPS = [
    (0, 'blind', 0, 'sand'),
    (57, 'black', 0, 'type'),
    (102, 'desk', 0, 'lamp'),
    (168, 'black', 0, 'type'),
    (174, 'pullaway', 0, 'quay'),
    (228, 'black', 0, 'type'),
    (234, 'rush', 8, 'play'),
    (288, 'gift', 0, 'play'),
    (339, 'black', 0, 'type'),
    (345, 'gleam', 0, 'steel'),

    (402, 'hood', 0, 'quay'),
    (447, 'relay', 0, 'play'),
    (486, 'bayflight', 111, 'steel'),
    (531, 'freezer', 5, 'steel'),
    (567, 'counter', 12, 'quay'),
    (600, 'leap', 6, 'play'),
    (642, 'airtime', 10, 'play'),
    (681, 'fern', 47, 'steel'),
    (711, 'sent', 6, 'steel'),

    (744, 'black', 0, 'type'),
    (753, 'upwards', 22, 'night'),
    (801, 'skyborne', 10, 'sky'),
    (864, 'hull', 13, 'sky'),
    (918, 'intercept', 0, 'sky'),
    (984, 'squall', 0, 'steel'),
    (1044, 'black', 0, 'type'),
    (1068, 'bank', 0, 'sky'),
    (1116, 'stormlight', 17, 'steel'),

    (1155, 'shelf', 14, 'ice'),
    (1200, 'victory', 3, 'play'),
    (1242, 'flare', 5, 'quay'),
    (1266, 'leaves', 18, 'play'),
    (1290, 'sail', 76, 'sand'),
    (1314, 'pads', 1, 'steel'),
    (1374, 'rim', 17, 'steel'),
    (1428, 'ink', 0, 'lamp'),

    (1512, 'black', 0, 'type'),
    (1524, 'title60', 0, 'type'),
    (1614, 'ice', 5, 'lamp'),
    (1704, 'address', 0, 'type'),
]

THE_ANSWER = [
    (0, 'tumble', 3, 'sand'),
    (45, 'question', 0, 'type'),
    (81, 'upwards', 26, 'night'),
    (111, 'skyborne', 18, 'sky'),
    (147, 'black', 0, 'type'),
    (153, 'pullaway', 0, 'quay'),
    (207, 'black', 0, 'type'),
    (213, 'rush', 13, 'play'),
    (252, 'leap', 6, 'play'),

    (285, 'rider', 0, 'play'),
    (321, 'box', 28, 'play'),
    (333, 'airtime', 16, 'play'),
    (357, 'black', 0, 'type'),
    (363, 'gleam', 8, 'steel'),
    (402, 'bayflight', 114, 'steel'),
    (441, 'still', 0, 'sky'),
    (480, 'black', 0, 'type'),
    (495, 'shelf', 18, 'ice'),
    (531, 'stormlight', 20, 'steel'),
    (561, 'sent', 15, 'steel'),

    (585, 'blast', 4, 'steel'),
    (621, 'rim', 27, 'steel'),
    (654, 'ink', 18, 'lamp'),
    (720, 'black', 0, 'type'),
    (729, 'title30', 0, 'type'),
    (789, 'whisper', 0, 'lamp'),
    (825, 'address', 0, 'type'),
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('duration', type=int, choices=(30, 60))
    parser.add_argument('output', type=Path)
    parser.add_argument('mix', type=Path)
    parser.add_argument('--portrait', action='store_true')
    args = parser.parse_args()
    long = args.duration == 60
    audio = soundfile.info(args.mix)
    if audio.channels != 2 or audio.frames != args.duration * audio.samplerate:
        parser.error(f'Expected a {args.duration}-second stereo mix.')

    sequence = FOUR_STAMPS if long else THE_ANSWER
    title = 'Four Stamps to the Moon' if long else 'The Answer’s on the Moon'
    # Suppress grain even on black. Keep the address fully visible until the end.
    holds = [(row[0], after[0]) for row, after in zip(sequence, sequence[1:]) if row[1] == 'black']

    def shutter(frame):
        return 0 if any(first <= frame < stop for first, stop in holds) else 1

    actions = {'rush': 'valley-block', 'gift' if long else 'box': 'circuit-box',
               'gleam': 'liner-blade', 'sent': 'liner-sent'}
    print_movie(args.output, sequence, args.duration * 30, [], shutter, args.mix, '0dB',
                f'Elsewhere | {title} | Private cinematic cut', actions,
                (1080, 1920) if args.portrait else WIDE)


if __name__ == '__main__':
    main()
