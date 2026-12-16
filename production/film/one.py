"""One Light. All picture decisions use 30 fps source frames."""
from pathlib import Path
import sys
from cut import print_movie, smooth

# Frame of cut, shot, frame in source, grade.
SEQUENCE = [
    (0, 'foilstudy', 0, 'lamp'),
    (41, 'orbitpage', 29, 'steel'),
    (114, 'reading', 2, 'lamp'),
    (145, 'sliver', 9, 'night'),

    (225, 'scarf', 6, 'sand'),
    (289, 'carved', 25, 'lamp'),
    (321, 'teapot', 23, 'lamp'),
    (369, 'saltwind', 5, 'lamp'),
    (409, 'ridge', 0, 'sand'),
    (449, 'sail', 25, 'sand'),
    (513, 'bellow', 0, 'sand'),

    (545, 'coastline', 6, 'quay'),
    (601, 'lapel', 0, 'quay'),
    (633, 'flare', 0, 'quay'),
    (659, 'corner', 0, 'steel'),
    (689, 'sax', 18, 'lamp'),
    (721, 'channel', 9, 'quay'),
    (761, 'waterline', 28, 'quay'),
    (801, 'clockface', 8, 'quay'),
    (825, 'lanterns', 26, 'quay'),
    (857, 'stoop', 44, 'quay'),
    (889, 'masa', 84, 'lamp'),
    (921, 'rollcamera', 12, 'quay'),
    (953, 'taxi', 23, 'night'),
    (975, 'upwards', 17, 'night'),

    (1031, 'chimes', 1, 'play'),
    (1079, 'tinkle', 24, 'play'),
    (1103, 'open', 5, 'play'),
    (1151, 'brook', 48, 'play'),
    (1181, 'kite', 4, 'play'),
    (1207, 'bound', 28, 'play'),

    (1241, 'rubber', 4, 'play'),
    (1286, 'box', 13, 'play'),
    (1316, 'skid', 21, 'play'),
    (1361, 'lastlap', 0, 'play'),
    (1413, 'causeway', 19, 'play'),
    (1452, 'dive', 16, 'play'),
    (1495, 'airtime', 23, 'play'),
    (1529, 'victory', 0, 'play'),

    (1587, 'bayflight', 71, 'steel'),
    (1640, 'ringrun', 0, 'sky'),
    (1677, 'fern', 35, 'steel'),
    (1738, 'nightmail', 6, 'steel'),
    (1764, 'cancellation', 10, 'steel'),
    (1796, 'postage', 65, 'steel'),
    (1816, 'packet', 0, 'sky'),
    (1882, 'keepsake', 0, 'lamp'),

    (1974, 'morningstar', 9, 'night'),
    (2010, 'skyborne', 7, 'sand'),
    (2082, 'hull', 16, 'sky'),
    (2118, 'arc', 20, 'sky'),
    (2154, 'belljar', 3, 'ice'),
    (2190, 'shelf', 18, 'ice'),
    (2238, 'wings', 29, 'sky'),
    (2286, 'shadow', 16, 'sky'),
    (2310, 'lookdown', 48, 'sky'),
    (2334, 'runner', 51, 'sky'),
    (2346, 'mabel', 34, 'play'),
    (2358, 'podium', 35, 'play'),
    (2370, 'saltwind', 54, 'lamp'),
    (2382, 'orbitpage', 128, 'steel'),
    (2394, 'rim', 4, 'sky'),
    (2454, 'find', 16, 'sky'),
    (2490, 'light', 0, 'type'),
    (2604, 'wink', 63, 'steel'),
    (2688, 'address', 0, 'type')
]
TOTAL = 2820
CAPTIONS = [
    ('poem', 13, 72), ('window', 84, 135), ('left', 147, 195),
    ('camera', 923, 984), ('fox', 1031, 1078), ('lap', 1355, 1423),
    ('see', 1895, 1961), ('off', 2613, 2685)
]

def fade(j):
    if j<225:
        return smooth((j+1)/14)*smooth((224-j)/16)
    if 2490<=j<2604:
        return smooth((2604-j)/10)
    if j>=2688:
        return smooth((j-2692)/9)*smooth((TOTAL-1-j)/23)
    return 1.

if __name__=='__main__':
    print_movie(Path(sys.argv[1]), SEQUENCE, TOTAL, CAPTIONS, fade,
                'stems/mix.wav', '3.0dB', 'Elsewhere | One Light',
                {'open':'valley-block','box':'circuit-box','cancellation':'liner-sent'})
