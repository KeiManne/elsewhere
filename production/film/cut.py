"""Print a 30 fps Elsewhere edit. Run in the work directory containing master, type, stems."""
import ctypes as c
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from four import SEQUENCE, TOTAL, CAPTIONS

FF = [os.environ.get('FFMPEG', 'ffmpeg'), '-nostdin', '-hide_banner', '-loglevel', 'error']
WIDE = (1920, 816)
# Saturation, midtone lift, warm bias. Preserve different times of day.
STOCK = {
    'type': (0, 0, 0), 'lamp': (.922, .052, .008),
    'night': (.93, .108, .011), 'sand': (.96, -.054, .014),
    'play': (.861, .008, -.009), 'quay': (.87, .024, .008),
    'steel': (.913, .057, -.011), 'sky': (.934, .075, -.017),
    'ice': (.94, -.016, -.013)
}

def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def action(sequence, i, event):
    """Locate the first saved tick on the 30 fps timeline."""
    start, name, first, _ = sequence[i]
    changes = json.loads(Path('master',name+'.json').read_text())['end']['changes']
    if event in changes[0][1]:
        raise ValueError('Already earned '+event)
    # An odd tick becomes visible at the start of the next exposure.
    earned = next((t for t,save,_ in changes if event in save),None)
    if earned is None:
        raise ValueError('Missing '+event+' in '+name)
    frame = start+(earned+1)//2-first
    if not start<=frame<sequence[i+1][0]:
        raise ValueError('Action outside cut in '+name)
    return dict(event=event, shot=name, tick=earned, frame=frame)


def check_marks(sequence):
    """Require each new stamp inside its shot and before the matching ink."""
    marks = []
    for i, event in enumerate(('altima', 'valley-block', 'circuit-box', 'liner-blade')):
        plate = next(j for j,x in enumerate(sequence) if x[1]=='seal'+str(i+1))
        marks.append(dict(action(sequence,plate-1,event),postmark=sequence[plate][0]))
    return marks


def check(sequence, total, size=WIDE):
    assert sequence[0][0] == 0
    sources = {}
    build = None
    for i, (start, name, offset, stock) in enumerate(sequence):
        stop = sequence[i+1][0] if i+1<len(sequence) else total
        assert start < stop and offset >= 0 and stock in STOCK
        tail = offset+stop-start
        if stock == 'type':
            assert Path(f'type/{name}-{tail-1:03}.jpg').is_file(), name
        else:
            data = json.loads(Path('master',name+'.json').read_text())
            if build is None:
                build = data['hash']
            assert data['hash']==build and (data['width'],data['height'])==size, name
            assert data['frames']>=tail and data['samples'] in (4,16,24), (name, tail)
            assert not data['end']['errors'] and not data['end']['images'], name
            assert sha(Path('master',name+'.mp4')) == data['movie'], name
            sources[name]=data['movie']
    return {'build':build, 'takes':sources, 'edit':sequence, 'frames':total}

def decode(name, first, length, plate):
    source=(['-framerate','30','-i',f'type/{name}-%03d.jpg'] if plate else
            ['-i',f'master/{name}.mp4'])
    colour='pc:in_color_matrix=bt601' if plate else 'tv:in_color_matrix=bt709'
    filt=(f'trim=start_frame={first}:end_frame={first+length},setpts=PTS-STARTPTS,'
          f'scale=in_range={colour}:out_range=pc:flags=bicubic+accurate_rnd,format=rgb24')
    return FF+['-threads','3','-filter_threads','2']+source+['-vf',filt,'-vsync','0','-f','rawvideo','pipe:1']

def encode(movie, pcm, captions, gain, title, size):
    inputs=['-y','-f','rawvideo','-s',f'{size[0]}x{size[1]}','-pix_fmt','rgb24','-framerate','30',
            '-i','pipe:0','-i',pcm]
    graph=['[0:v]scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd,format=yuv420p[v0]']
    for i,(name,first,last) in enumerate(captions):
        inputs+=['-i',f'type/{name}.png']
        graph.append(f"[v{i}][{i+2}:v]overlay=enable='between(n,{first},{last})'[v{i+1}]")
    return FF+inputs+['-filter_complex_threads','3','-filter_complex',';'.join(graph),
        '-map',f'[v{len(captions)}]','-map','1:a','-af','volume='+gain,
        '-c:v','libx264','-threads','6','-preset','medium','-crf','15','-pix_fmt','yuv420p',
        '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv',
        '-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart',
        '-metadata','title='+title,'-metadata','artist=Keith Menezes',movie]

def smooth(f):
    x=max(0,min(1,f))
    return x*x*(3-2*x)

def fade(j):
    return smooth((j+1)/11)*smooth((TOTAL-1-j)/26)

def print_movie(output, sequence, total, captions, envelope, pcm, gain, title, actions=None, size=WIDE):
    width,height=size
    assert width%8==height%8==0
    report=check(sequence,total,size)
    if sequence == SEQUENCE:
        report['marks'] = check_marks(sequence)
    if actions:
        indices = {cut[1]:i for i,cut in enumerate(sequence)}
        report['actions'] = [action(sequence,indices[name],event) for name,event in actions.items()]
    report.update(captions=captions, score=sha(Path(pcm)), gain=gain)
    partial=output.with_suffix('.partial.mp4')
    with tempfile.TemporaryDirectory() as tmp:
        lib=Path(tmp,'finish.so')
        source=Path(__file__).with_name('finish.c')
        subprocess.run(['cc','-O3','-ffast-math','-std=c99','-fPIC','-shared',
                        f'-DW={width}',f'-DH={height}',source,'-o',lib,'-lm'],check=True)
        finish=c.CDLL(str(lib)).finish
        finish.argtypes=[c.c_void_p,c.c_uint32]+[c.c_float]*4
        finish.restype=None
        rgb=bytearray(width*height*3)
        ptr=c.addressof(c.c_char.from_buffer(rgb))
        j=0
        with subprocess.Popen(encode(partial,pcm,captions,gain,title,size),stdin=subprocess.PIPE) as encoder:
            for index,(start,name,first,stock) in enumerate(sequence):
                assert j==start
                stop=sequence[index+1][0] if index+1<len(sequence) else total
                command=decode(name,first,stop-start,stock=='type')
                print(start,name,first,stop-start,flush=True)
                with subprocess.Popen(command,stdout=subprocess.PIPE) as source:
                    while j<stop:
                        if source.stdout.readinto(rgb)!=len(rgb):
                            raise ValueError(f'Short take at {name} frame {j}')
                        finish(ptr,j,envelope(j),*STOCK[stock])
                        encoder.stdin.write(rgb)
                        j+=1
                    assert not source.stdout.read(1)
                assert source.returncode==0, name
        assert encoder.returncode==0
    data=partial.read_bytes()
    offset=data.index(b'stsz')+12
    assert int.from_bytes(data[offset:offset+4],'big')==total
    assert data.index(b'moov')<data.index(b'mdat')
    subprocess.run(FF+['-xerror','-i',partial,'-f','null','-'],check=True)
    report.update(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
    partial.replace(output)
    output.with_suffix('.json').write_text(json.dumps(report,indent=2)+'\n')
    print(output,report['bytes'],report['sha256'])

if __name__=='__main__':
    print_movie(Path(sys.argv[1]), SEQUENCE, TOTAL, CAPTIONS, fade,
                'stems/mix.wav', '2.1dB', 'Elsewhere | Four Postmarks')
