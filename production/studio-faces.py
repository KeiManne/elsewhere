"""Fit the ten Fastlane references in camera space, then bake the game resources.

python3 production/studio-faces.py face_landmarker.task /private/portraits.json /tmp/fit
The manifest maps each teammate’s first name to a path relative to the manifest.
"""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image as Reader
from mediapipe import Image, ImageFormat
from mediapipe.tasks.python import BaseOptions
from mediapipe.tasks.python.vision import FaceLandmarker, FaceLandmarkerOptions


# Pixel coordinates in studio-hair.cjs and the glasses corrections belong to
# these particular frames. A changed crop needs new landmarks and hair marks.
frames = [
    ('Grace', 768, 768), ('Anish', 1060, 1040), ('Ryan', 1819, 1819),
    ('Jackson', 1778, 1738), ('Anakin', 198, 230), ('Hindie', 312, 354),
    ('Bahar', 1778, 1738), ('Gaurav', 328, 328), ('Kev', 720, 756), ('Jock', 410, 480)
]


def measure(net, path, name, width, height):
    with Reader.open(path) as frame:
        if frame.size != (width, height):
            raise ValueError(f'{name} needs the calibrated {width} by {height} crop')
        rgb = np.asarray(frame.convert('RGB'))
    result = net.detect(Image(image_format=ImageFormat.SRGB, data=rgb))
    if len(result.face_landmarks) != 1:
        raise ValueError(f'No usable landmarks for {name}')
    rotation = result.facial_transformation_matrixes[0][:3, :3]
    points = np.array([(p.x*width, p.y*height, p.z*width) for p in result.face_landmarks[0][:468]])
    # Neutralise camera rotation around the nose. Preserve source image
    # coordinates separately for looking up colour on the original frame.
    axes = [1, -1, -1]
    neutral = ((points - points[1]) * axes) @ rotation * axes
    return dict(source=str(path), uv=points[:, :2].tolist(), points=neutral.tolist())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model', type=Path)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    paths = json.loads(args.manifest.read_text())
    names = [name for name, _, _ in frames]
    if not isinstance(paths, dict) or set(paths) != set(names):
        parser.error('Expected one photo for each of ' + ', '.join(names))
    if not all(isinstance(file, str) and file for file in paths.values()) or len(set(paths.values())) != len(frames):
        parser.error('Each teammate needs a separate photo')
    settings = FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(args.model)),
        output_facial_transformation_matrixes=True,
        min_face_detection_confidence=.1, min_face_presence_confidence=.146)
    with FaceLandmarker.create_from_options(settings) as detector:
        fitted = [measure(detector, args.manifest.parent / paths[name], name, width, height)
                  for name, width, height in frames]
    # The private paths and raw measurements only travel through the pipe.
    subprocess.run(['node', Path(__file__).with_suffix('.cjs'), args.output],
                   input=json.dumps(fitted), text=True, check=True)
