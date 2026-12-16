"""Offline mix for the Elsewhere launch cut. Run from a folder holding orchestra/ and stems/."""
from pathlib import Path
from functools import lru_cache
import math
import numpy as np
from scipy.signal import butter,sosfilt,oaconvolve
import soundfile as sf

rate=48000
duration=74
length=round(duration*rate)
rng=np.random.default_rng(413)
group={}
score_only=False

def time(seconds):
    return np.arange(round(rate*seconds))/rate

def eq(x,lo,hi):
    if not lo and not hi:return x
    freq=[lo,hi] if lo and hi else lo or hi
    kind='bandpass' if lo and hi else 'highpass' if lo else 'lowpass'
    return sosfilt(butter(2,freq,kind,fs=rate,output='sos'),x,axis=0)

def fade(x,a=0,r=.012):
    k=min(len(x),round(a*rate))
    if k:x[:k]*=np.sin(np.linspace(0,1.5708,k))**1.6
    k=min(len(x),round(r*rate))
    if k:x[-k:]*=np.sin(np.linspace(1.5708,0,k))**1.6
    return x

def level(x):
    n=min(len(x),int(rate*.08))
    v=np.square(x[:len(x)//n*n].reshape(-1,n)).mean(1)
    return np.sqrt(v.max())+1.e-8

def bus(name):
    if name not in group:
        group[name]=np.zeros((length,2),dtype='f')
    return group[name]

def place(at,x,db,pan=0,name='music',send=.22,attack=.004,release=.04):
    # Filter before reverb, after the cue has consumed its random draws.
    # That keeps the orchestra performance identical when isolated.
    if score_only and name in ('foley','speech'):return
    y=fade(np.array(x,dtype='f',copy=True),attack,release)
    y*=10**(db/20)/level(y)
    i=round(rate*at)
    if i<0:y=y[-i:];i=0
    size=min(len(y),length-i)
    angle=(1+pan)*math.pi/4
    for ch,g in enumerate([math.cos(angle),math.sin(angle)]):
        track=y[:size]*g
        bus(name)[i:i+size,ch]+=track
        if send:bus('room' if name=='speech' else 'hall')[i:i+size,ch]+=track*send

@lru_cache(maxsize=26)
def recording(name):
    x,s=sf.read(Path('orchestra',name+'.wav'),dtype='float32',always_2d=True)
    y=x.mean(axis=1)
    k=max(0,int(np.argmax(np.abs(y)>.018*np.max(np.abs(y))))-round(.008*s))
    return y[k:],s

def tape(x,frames,speed=1,offset=0):
    return np.interp(offset+np.arange(frames)*speed,np.arange(len(x)),x,left=0.,right=0.)

def sample(name,at,db,speed=1,dur=9,pan=.08,send=.41,namebus='music',lo=24,hi=15000,attack=.001,release=.13):
    x,s=recording(name)
    step=s*speed/rate
    n=min(round(dur*rate),int(len(x)/step))
    y=tape(x,n,step)
    place(at,eq(y,lo,hi),db,pan,namebus,send,attack,release)

scale={
    'bass':{30:'F#0',34:'A#0',38:'D1'},
    'bow':{36:'C1',40:'E1',43:'G1',47:'B1',50:'D2',53:'F2',57:'A2'},
    'cello':{36:'C1',43:'G1',50:'D2',57:'A2',64:'E3'},
    'viola':{52:'E2',65:'F3',69:'A3'},
    'violin':{55:'G2',62:'D3',69:'A3',76:'E4',79:'G4'},
    'horn':{36:'C1',43:'G1',50:'D2',57:'A2',60:'C3'},
    'upright':{36:'C2',43:'G2',48:'C3',55:'G3',60:'C4',67:'G4',72:'C5'}
}
scale['trem']=scale['cello']
seats={'cello':.27,'viola':-.17,'violin':-.37,'horn':-.08,'trem':.2,'bass':.13,'bow':.21,'upright':-.07}
def note(inst,at,midi,dur,db,v='L',pan=None,send=.42,edge=None,tail=None,detune=0,hi=None):
    notes=scale[inst]
    base=min(notes,key=lambda k:abs(midi-k))
    pitch=2**((midi-base+detune/100)/12)
    name=inst+'-'+notes[base]+('' if inst=='upright' else str(v))
    short=inst in ('upright','bow')
    if edge==None:edge=.001 if short else min(.085,dur*.12)
    if tail==None:tail=min(.35,dur*.19)
    if not hi:hi=11800 if v=='H' or short else 7300
    sample(name,at,db,pitch,dur,seats[inst] if pan==None else pan,send,hi=hi,attack=edge,release=tail)

def cue(kind,at,db,pan=0,speed=1,send=.17,lo=32,hi=16000):
    x=np.fromfile(Path('stems',kind+'.f32'),'<f4')
    x=tape(x,int(len(x)/speed),speed)
    place(at,eq(x,lo,hi),db,pan,'foley',send,attack=.0004,release=.015)

def air(at,dur,db,lo,hi,pan=0,a=.23,r=.66,name='foley'):
    t=time(dur)
    y=rng.normal(0,1,len(t))
    y=eq(eq(y,lo,hi),lo,hi)
    y*=1+.15*np.cos(t*15)+.12*np.sin(t*8+.1)
    place(at,y,db,pan,name,.11,a,r)

def echo(x,seconds=3.2,delay=.041,hz=6050):
    t=time(seconds)
    space=np.zeros_like(x)
    for j in (0,1):
        # First wall and ceiling returns, then a wide diffuse tail.
        h=eq(rng.standard_normal(len(t)),140,hz)*np.exp(-6.5*t/seconds)
        h[:round(delay*rate)]=0
        h/=(h@h)**.5
        for off,amp in [(.54,.29),(.85,-.21),(1.4,.17),(2.06,.21)]:
            h[round(rate*(delay*off+.0031*j))]+=amp
        space[:,j]=oaconvolve(x[:,j]*.8+x[:,1-j]*.25,h)[:length]
    return space

def render():
    mix=np.zeros((length,2),dtype='f')
    for name,track in group.items():
        if name=='hall':track=echo(track,3.6)
        elif name=='room':track=echo(track,1.15,.024,4200)
        mix+=track
        sf.write('stems/'+name+'.wav',track,rate,subtype='FLOAT')
    mix=eq(mix,27,18600)
    sf.write('stems/mix.wav',mix,rate,subtype='FLOAT')
    print('mix rms %0.2f, max %0.2f dBFS'%(10*np.log10(np.mean(mix**2)),20*np.log10(np.max(np.abs(mix)))))
