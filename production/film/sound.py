"""Gather the fixed orchestral library and render the game's own sound effects."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LIBRARY = json.loads((HERE / 'library.json').read_text())
URL = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/' + LIBRARY['revision'] + '/'
VOICES = {'ren': 'f5eca59e4c4a', 'tove': '80b7bcc0b62d', 'return': 'a490d0f50abc',
          'radio': '067643d10ce0', 'kev': '73879e57fb54', 'bellfox': 'b8a617663be3'}


def prepare(work, effects_only=False):
    samples, stems = work/'orchestra', work/'stems'
    stems.mkdir(exist_ok=True, parents=True)

    def fetch(entry):
        name, meta = entry
        wav = samples/(name+'.wav')
        expected = meta['sha256']
        if wav.exists() and hashlib.sha256(wav.read_bytes()).hexdigest() == expected:
            return
        sound = subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                         '--retry', '3', '--max-time', '90', URL+quote(meta['path'])])
        if hashlib.sha256(sound).hexdigest() != expected:
            raise ValueError('Unexpected recording for '+name)
        wav.write_bytes(sound)

    if not effects_only:
        samples.mkdir(exist_ok=True, parents=True)
        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(fetch, LIBRARY['library'].items()))
        print(len(LIBRARY['library']), 'orchestral recordings verified', flush=True)

    subprocess.run(['node', HERE/'foley.cjs', stems], cwd=ROOT, check=True)
    for name, voice in VOICES.items():
        subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-loglevel', 'error', '-y',
                        '-i', ROOT/'roam/voices'/(voice+'.mp3'), '-ac', '1', '-ar', '48000',
                        '-c:a', 'pcm_f32le', stems/(name+'.wav')], check=True)


if __name__ == '__main__':
    prepare(Path(sys.argv[1]).resolve(), '--effects' in sys.argv)
