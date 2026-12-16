"""Fit the game's head rigs to a studio portrait sheet with four columns.

Run from the repository root with Python 3, mediapipe 1.4.0, scipy, pillow and numpy.
Pass the Face Landmarker task file followed by nami, volga, sirocco or supper.
Fastlane uses studio-faces.py. No photos, inference library
or model are needed at run time, only the atlas and the compact vertex data.
"""
import base64
import json
from pathlib import Path
import sys

import numpy as np
from scipy.spatial import Delaunay
from mediapipe import Image, ImageFormat
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import FaceLandmarker, FaceLandmarkerOptions

# Labelled samples on the perimeter, then the two eyelid pairs and lip seam.
rim = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,
       152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
openings = [
    [[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
    [[263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362]],
    [[78,191,80,81,82,13,312,311,310,415,308],[78,95,88,178,87,14,317,402,318,324,308]]
]


def measure(image, model):
    out = []
    options = FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=model))
    with FaceLandmarker.create_from_options(options) as net:
        w = image.shape[1] / 4
        rows = round(image.shape[0] / w)
        assert abs(rows * w - image.shape[0]) < 1
        for i in range(4 * rows):
            x, y = round(i % 4 * w), round(i // 4 * w)
            # Restrict detection to a single cell, even on half-pixel boundaries.
            cell = np.ascontiguousarray(image[y:round(y+w), x:round(x+w)])
            faces = net.detect(Image(image_format=ImageFormat.SRGB, data=cell)).face_landmarks
            assert len(faces) == 1, i
            points = np.array([(p.x, p.y, p.z) for p in faces[0][:468]])
            out.append(points)
    return np.stack(out)


def topology(samples):
    # Unroll the sides of the head before forming the triangles. Open the
    # eyelids and mouth into rounded holes, so a closed mouth cannot weld.
    xyz = np.median(samples, axis=0)
    p = xyz[:, :2].copy()
    p[:, 0] += (p[:, 0] - .5) * np.maximum(0, xyz[:, 2]) * 1.35
    for upper, lower in openings:
        centre = .5 * (p[upper[0]] + p[upper[-1]])
        size = .5 * abs(p[upper[-1], 0] - p[upper[0], 0])
        if len(upper)>9:
            # Separate the lower teeth from the upper teeth, including
            # nearby samples on the lip. The actual vertex positions stay put.
            u, v = (p-centre).T
            delta = np.sqrt(np.clip(1-(u/size)**2,0,1)) * size*.41
            line = np.interp(p[:,0],p[upper,0],p[upper,1])
            p[:,1] += np.sign(p[:,1]-line)*delta*np.clip(1-abs(v)*6,0,1)
        t = np.linspace(0, np.pi, len(upper))
        for row, sign in [(upper, -1), (lower, 1)]:
            width = (p[upper[0], 0] - centre[0]) * .92
            p[row] = centre + np.stack([width*np.cos(t), sign*size*(.41 if len(row)>9 else .17)*np.sin(t)], axis=1)
    indices = []
    for tri in Delaunay(p).simplices:
        if any(set(tri).issubset(up+lo) for up,lo in openings):
            continue
        if set(tri).issubset(rim):
            continue
        indices.append(tri[::-1])
    # A watertight join matters most when the head turns to profile.
    from collections import Counter
    edges=Counter(tuple(sorted((a,b))) for tri in indices for a,b in zip(tri,np.roll(tri,1)))
    boundary={edge for edge,n in edges.items() if n==1}
    need=set()
    for loop in [rim]+[up[:-1]+lo[:0:-1] for up,lo in openings]:
        need.update(tuple(sorted((a,b))) for a,b in zip(loop,np.roll(loop,1)))
    assert need == boundary, (len(indices),need-boundary,boundary-need)
    return np.array(indices,dtype='<u2')


def pack(image, samples):
    actors = []
    for i, pts in enumerate(samples):
        # 12 bits each for u and v, 8 for the measured depth. A coarser
        # RGB565 colour stays on every vertex if a web texture never arrives.
        uv = pts[:, :2]
        assert uv.min() >= 0 and uv.max() <= 1
        u, v = np.round(uv.T * 4095).astype('uint32')
        z = np.rint(pts[:, 2]*460+87).clip(0,255).astype('uint32')
        x,y = np.rint((uv+[i%4, i//4])*image.shape[1]/4).astype(int).T
        r,g,b = image[y,x,:3].astype('uint16').T
        rgb = (r>>3)<<11 | (g>>2)<<5 | (b>>3)
        raw = (u | (v<<12) | (z<<24)).astype('<u4').tobytes()+rgb.astype('<u2').tobytes()
        actors.append(base64.b64encode(raw).decode())
    return actors


if __name__ == '__main__':
    from PIL import Image as Decoder
    sheet = sys.argv[2] if len(sys.argv)>2 else 'nami'
    if sheet == 'pier':
        sys.exit('Fastlane uses the original frames. Run production/studio-faces.py instead.')
    assert sheet in ('nami','volga','sirocco','supper')
    pixels = np.asarray(Decoder.open(f'roam/surfaces/{sheet}.webp'))
    points = measure(pixels,sys.argv[1])
    # All casts use the same face topology and openings.
    data = {}
    if sheet == 'nami':
        mesh = topology(points)
        data.update(edges=rim, openings=openings, triangles=base64.b64encode(mesh.tobytes()).decode())
    data['heads'] = pack(pixels,points)
    Path(f'roam/{sheet}Heads.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
