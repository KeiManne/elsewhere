"""Look Up. Both cameras follow the same 30-second edit at 30 fps."""
import argparse
from pathlib import Path
from cut import print_movie, smooth, WIDE

# Timeline frame, take, first source frame and colour grade.
SEQUENCE = [
    (0, 'sail', 18, 'sand'),
    (60, 'bellow', 16, 'sand'),
    (91, 'rollcamera', 8, 'quay'),
    (132, 'upwards', 22, 'night'),
    (176, 'skyborne', 13, 'sand'),

    (232, 'lapel', 4, 'quay'),
    (260, 'flare', 2, 'quay'),
    (279, 'waterline', 27, 'quay'),
    (307, 'clockface', 9, 'quay'),
    (326, 'lanterns', 30, 'quay'),

    (345, 'chimes', 6, 'play'),
    (382, 'open', 12, 'play'),
    (425, 'bound', 26, 'play'),

    (457, 'box', 15, 'play'),
    (485, 'skid', 23, 'play'),
    (513, 'airtime', 18, 'play'),

    (551, 'bayflight', 70, 'steel'),
    (626, 'fern', 43, 'steel'),
    (654, 'cancellation', 12, 'steel'),

    (682, 'hull', 12, 'sky'),
    (710, 'shelf', 19, 'ice'),
    (738, 'rim', 27, 'sky'),
    (771, 'find', 21, 'sky'),
    (795, 'postmarks', 0, 'type')
]
TOTAL = 900
CAPTIONS = [('lens',90,124), ('higher',127,164)]

def fade(j):
    return smooth((j+4)/6)*smooth((TOTAL-1-j)/14)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--portrait', action='store_true')
    parser.add_argument('--mix', type=Path)
    args = parser.parse_args()
    if args.mix:
        import soundfile
        info = soundfile.info(args.mix)
        if info.channels != 2 or info.frames * 30 != TOTAL * info.samplerate:
            parser.error('The private mix must be a 30-second stereo file.')
    print_movie(args.output, SEQUENCE, TOTAL, CAPTIONS, fade, args.mix or 'stems/mix.wav',
                '0dB' if args.mix else '3.7dB', 'Elsewhere | Look Up',
                {'open':'valley-block','box':'circuit-box','cancellation':'liner-sent'},
                (1080,1920) if args.portrait else WIDE)
