"""Mix one dry-dialogue, effects-led release and an optional private music audition.
Run alongside the picture files from xCut. No music is fetched or embedded in source.
"""
from pathlib import Path
import subprocess as sp, sys
import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly
import studio as s
from score import accelerating
from xCut import edits, films, ROOT, FF, FPS
R=s.rate
F=R//FPS
assert F*FPS==R
VOICES=ROOT.parents[1]/'roam'/'voices'
TAKES={'phil':'17444fd13fb5','kev':'73879e57fb54','gale':'fd56781962d7',
       'tram':'8a8f3fb6897a','noor':'229df70b8d4c','ren':'f5eca59e4c4a'}
def db(n):
    return np.power(10.,np.asarray(n)/20.)

def voice(frame,take,first=0,last=12,radio=False):
    v,r=sf.read(VOICES/(TAKES[take]+'.mp3'))
    v=resample_poly(v[round(first*r):round(last*r)],R,r)
    if radio: v=np.tanh(1.54*s.eq(v,220,5900))
    s.place(frame/FPS,s.eq(v,83,14000),-14.5,0,'speech',.16 if radio else .21,.002,.03)

def effects(*events):
    for f,sound,gain,*extra in events:
        s.cue(sound,f/FPS,gain,*extra)

def air(start,frames,gain,low,high,side=0):
    s.air(start/FPS,frames/FPS,gain,low,high,side,.31,.64)

def punctuate(f,level=-24):
    effects((f,'wood',level+.5,.04,.69),(f,'stamp',level,-.1,.83),(f+5,'rattle',level-12,.15,.78))

def open_sand(f):
    effects((f-2,'skiffBrush',-22,-.23,.85),(f,'burrow',-19,.13,.69),
            (f+4,'breakSand',-24,-.21,.73),(f+12,'squall',-22,.23,.82),
            (f+34,'gust',-27,-.34,.75),(f+39,'rattle',-32,.34))
    air(f-3,65,-29,78,378,.16)

def car(f):
    effects((f,'clutch',-26,-.3,.79),(f+13,'gear',-26,.23,.91),
            (f+25,'passing',-24,-.4,1.33),(f+36,'bodywork',-27,.21))
    accelerating(f/FPS,2.55,-23.5)

def flight(f):
    effects((f-1,'windup',-25,.32,1.28),(f+1,'ignition',-24,-.24,1.12),
            (f+7,'skiffBrush',-20,-.25,.83),(f+15,'cloud',-26,.2,.89),
            (f+26,'corona',-24,-.19,.86),(f+31,'releaseAir',-29,.23,.89))
    air(f-2,84,-29,80,460,.14)

def orbit(f):
    air(f,95,-34,51,437,-.17)
    effects((f+1,'moonBoot',-26,-.18,.75),(f+17,'moonBoot',-27,.19,.86),
            (f+32,'sleeve',-34,.23,.74),(f+42,'paper',-26,-.1,.79))

def crystal(f,level=-31,pan=.11,speed=1.):
    # An ice cube striking two sides of a tumbler. Different wall thicknesses.
    for delay,ratio,trim in [(0,1.,0),(.084,.91,-7.2),(.23,1.16,-13)]:
        t=s.time(.57)
        a=0
        for gain,hz,decay in [(1,1610,23),(.36,1703,17),(.66,3483,27),(.48,4801,33),(.65,562,69)]:
            a+=gain*np.sin(2*np.pi*t*hz*speed*ratio)*np.exp(-decay*t)
        a+=s.eq(s.rng.normal(size=len(t)),720,7400)*np.exp(-121*t)*2.9
        s.place(f/FPS+delay,a,level+trim,pan,'foley',.094,.0006,.023)

def stream(f,frames):
    # The stream starts broken, flows, then sputters to a stop.
    t=s.time(frames/FPS)
    flow=s.eq(s.rng.normal(size=len(t)),1180,7690)*.16
    flow+=s.eq(s.rng.normal(size=len(t)),300,1600)*.62
    for k in s.rng.integers(0,len(t)-2800,455):
        v=t[:2800]
        freq=s.rng.lognormal(7.25,.57)
        if freq>8900: continue
        flow[k:k+2800]+=np.sin(2*np.pi*v*freq*(1+1.54*v))*np.exp(-v*freq*.138)*s.rng.uniform(.14,.54)
    flow*=.7+.19*np.sin(39*t)+.11*np.sin(t*27+1)
    s.place(f/FPS,flow,-31,-.06,'foley',.125,.183,.32)

def weight(frame,level,tail=1.35):
    # Short, unpitched low end underneath the page cut or a change of scale.
    t=s.time(tail)
    x=s.eq(s.rng.normal(size=len(t)),47,122)
    x+=s.eq(s.rng.normal(size=len(t)),95,440)*.16
    y=x*np.exp(-t*4/tail)
    s.place(frame/FPS,y,level,0,'foley',.31,.014,.08)

def rise(at,frames,level,pan=.12):
    t=s.time(frames/FPS)
    x=s.eq(s.rng.normal(size=len(t)),67,255)
    y=s.eq(s.rng.normal(size=len(t)),210,1960)
    u=(t/t[-1])**2.37
    s.place(at/FPS,(x+.14*y*u)*u,level,pan,'foley',.1,.015,.06)

def punctuation(name):
    for hit in {'A':[81,149,291,349,400,474,552,645,769,808,878,1071],
                'B':[66,134,187,267,374,410,481,554,633,681,807,940,1095],
                'C':[146,222,290,387,447,533,561,599,734,774,1000]}[name]:
        weight(hit,-23.6 if hit in (81,291,561,678,681,807,878) else -26)
    for f,n in {'A':[(49,32),(99,39),(310,39),(435,39),(521,31),(607,38),(714,55),(826,31)],
                'B':[(87,36),(145,42),(342,32),(435,46),(588,45),(647,34),(782,25),(893,47)],
                'C':[(155,28),(246,44),(350,37),(428,19),(510,51),(584,15),(660,51),(738,36)]}[name]:
        rise(f,n,-27 if n>31 else -30)

def glass(f):
    crystal(f+3,-31)
    effects((f,'tea',-34,-.08,.85))
    air(f,91,-40,66,444,.1)

def website():
    air(0,79,-35,140,774,.09)
    effects((1,'switch',-37,.12),(27,'sand',-36,-.24,.94),(76,'switch',-19,0,1.13),
            (80,'latch',-25,-.07,1.42))
    open_sand(81)
    effects((144,'bell',-26,-.21,.93),(153,'bell',-27,-.16,1.02),(154,'ferry',-28,.14),
            (176,'passing',-23,.31,.78),(184,'grate',-28,-.35,.64),
            (195,'releaseAir',-28,-.2,1.17),(214,'glove',-26,.19),(227,'sleeve',-28,-.2),
            (241,'glove',-23,-.08,1.2),(266,'swing',-28,.24,1.26),
            (275,'glove',-25,-.08,1.08),(283,'swing',-29,-.27),(291,'glove',-16,0,.71),
            (292,'bodywork',-22,0,.56),(294,'pressure',-24,.04,.94))
    air(208,87,-35,126,940)
    voice(247,'phil')
    effects((349,'shopBell',-26,.26,.88),(365,'keys',-31,.08,1.4),
            (377,'keys',-33,-.16,1.3),(396,'passing',-29,.31,1.11),
            (398,'ignition',-28,-.21,.88),(420,'shutter',-23,-.14,.98),
            (430,'switch',-34,.16,1.08),(473,'flyby',-27,.37,.94),
            (485,'windup',-31,-.07,.89),(498,'releaseAir',-29,.09,1.15))
    air(348,97,-36,87,424)
    voice(430,'kev')
    car(509)
    accelerating(552/FPS,3.81,-24.7,True)
    effects((554,'gear',-26,.17,1.16),(578,'passing',-25,.41,1.42),
            (588,'clutch',-26,-.19,1.08),(611,'swing',-21,.21),
            (612,'bell',-29,-.27,1.42),(618,'scrape',-26,.21,.84),
            (625,'flyby',-24,-.37,1.28),(645,'passing',-26,.34,.97),
            (653,'releaseAir',-28,-.2,1.03),(677,'boards',-24,-.19,.74),
            (681,'windup',-29,.32,1.76),(686,'gust',-27,.18,.9),(703,'grass',-32,-.23),
            (724,'wood',-23,-.1,.87),(726,'breakSand',-28,.12,1.25),
            (728,'swim',-30,.18,1.28),(734,'grass',-34,-.27),
            (741,'plating',-28,-.17,.78),(754,'stone',-28,.27,.92),
            (764,'ignition',-26,-.2,1.2),(783,'flyby',-23,.3,.81),
            (796,'corona',-23,-.16,1.16),(803,'squall',-21,-.06,1.37),
            (814,'pressure',-25,-.28,.93),(832,'flyby',-22,.35,.81))
    air(644,64,-32,170,1800,-.13)
    air(735,118,-30,80,440,.12)
    flight(878)
    effects((917,'moonBoot',-28,.2,.75),(930,'sleeve',-30,-.2,.7))
    glass(949)
    effects((981,'sleeve',-39,.27,.92),(1043,'switch',-30,-.12,1.28))
    punctuate(1071)
    air(1071,90,-34,75,448)

def post():
    air(0,75,-34,100,540)
    effects((8,'postRun',-31,.31,.91),(28,'wood',-21,0,.86),
            (49,'latch',-27,-.19,.72),(64,'paper',-25,.16,.76),
            (85,'receipt',-29,-.27,1.16),(120,'stamp',-24,.2,.78),
            (136,'stone',-29,.16),(144,'stone',-29,-.15,.93),
            (148,'car-open',-24,-.19,1.03),(171,'car-shut',-23,.19),
            (181,'ignition',-26,.15),(214,'passing',-23,.31,1.33),
            (232,'flyby',-23,-.37,.91),(247,'gear',-26,.12))
    car(191)
    effects((268,'swim',-34,-.1,1.19),(285,'grass',-30,.13),(300,'grass',-32,-.24),
            (314,'boards',-24,.21,.73),(321,'windup',-29,.23,1.8),
            (331,'gust',-27,-.27,.79),(351,'stone',-27,.05,1.03),
            (362,'stone',-27,-.1,1.12),(371,'breakSand',-26,.12,1.27),
            (377,'swim',-31,.17,1.19),(389,'grass',-34,-.23))
    air(260,149,-34,197,1600)
    accelerating(408/FPS,4.21,-23.8,True)
    effects((412,'switch',-27,-.2),(427,'clutch',-25,.15,1.19),
            (441,'gear',-25,-.14,.84),(456,'passing',-26,.3,1.32),
            (480,'swing',-24,-.24),(482,'bell',-29,.28,1.46),
            (486,'scrape',-27,.21,.71),(499,'flyby',-26,-.41,1.4),
            (516,'clutch',-26,-.1,1.23),(535,'releaseAir',-28,.2,1.09),
            (547,'pressure',-25,-.35,1.09),(554,'liftSlide',-27,.21,.69),
            (578,'postRun',-32,.15),(604,'rattle',-33,.2,.81),
            (614,'plating',-25,-.14,.89),(623,'windup',-28,.32,1.36),
            (631,'swing',-23,-.14,.96),(638,'corona',-29,.17,.98),
            (656,'card',-26,-.07,.72),(672,'grate',-25,.19,.81),
            (681,'stamp',-18,.02,.89),(684,'switch',-28,-.19,.88),
            (694,'gear',-28,.19,1.13),(703,'card',-25,.15,1.09))
    for at in [187,374,481,633]: punctuate(at,-23)
    air(554,137,-31,91,500)
    effects((722,'paper',-22,.09,.93),(754,'sleeve',-36,-.14,.83),
            (806,'skiffBrush',-21,-.26,.84),(811,'pressure',-24,.23,.77))
    flight(841)
    effects((900,'flyby',-22,.18,.73),(927,'postRun',-32,-.18,.71),
            (940,'releaseAir',-27,.25,1.19),(960,'skiffLand',-22,-.19,.72))
    orbit(978)
    voice(1041,'noor',2.85)
    punctuate(1095,-22.7)
    air(1095,91,-35,81,476)

def quiet():
    air(0,140,-37,95,640,.15)
    crystal(4,-31,-.18,.84)
    stream(18,45)
    crystal(41,-32,.11,.78)
    effects((68,'wood',-34,.09,.82))
    glass(76)
    effects((100,'sleeve',-31,-.24,.87),(129,'latch',-27,.17),
            (140,'shopBell',-26,-.2,.88),(147,'grass',-30,.26),
            (156,'grass',-31,.1,1.12),(180,'boards',-23,-.15,.86),
            (190,'windup',-28,.28,1.41),(195,'gust',-26,.25),
            (223,'swing',-27,.12,.73),(243,'rattle',-32,-.12),
            (252,'stone',-28,.13),(265,'car-open',-23,-.08,1.16),
            (283,'car-shut',-22,.08,1.03),(291,'passing',-24,.27,.83),
            (308,'gear',-28,-.15,.94),(321,'bell',-23,-.27,.87),
            (332,'bell',-27,-.23,.87),(355,'grate',-30,.1,.89),
            (366,'passing',-29,.26,1.04),(382,'releaseAir',-28,-.08,1.12),
            (396,'liftSlide',-26,-.21,.89))
    air(134,115,-33,232,1779,.24)
    accelerating(278/FPS,2.15,-26)
    voice(342,'tram',0,1.09,True)
    car(412)
    accelerating(447/FPS,3.83,-23.75,True)
    effects((458,'clutch',-25,.11,.97),(476,'scrape',-25,.29,.84),
            (500,'passing',-23,-.31,1.11),(511,'flyby',-25,.23,1.35),
            (528,'releaseAir',-26,.33,1.2),(538,'skiffBrush',-26,-.18,1.23),
            (555,'pressure',-23,-.34,.79),(569,'gust',-27,.21,.81))
    open_sand(592)
    effects((634,'squall',-25,-.2,1.49),(661,'corona',-30,.17,.87),
            (688,'metal',-33,-.18,1.16))
    voice(642,'gale')
    flight(734)
    effects((773,'pressure',-23,-.23,1.07),(787,'flyby',-24,.18,.74))
    orbit(813)
    voice(833,'ren',0,2.37,True)
    voice(922,'ren',2.79,4.36)
    effects((921,'sleeve',-36,-.04),(982,'tea',-37,.19,.88))
    air(920,82,-39,70,540)
    punctuate(1000)
    air(1000,100,-33,83,398)

def score(name,source):
    track=np.zeros((s.length,2),'f')
    def clip(wav,offset,points,ring=0):
        x,h=sf.read(source/(wav+'.wav'),dtype='float32')
        assert h==R and x.ndim==2 and x.shape[1]==2
        start=points[0][0]*F
        count=(points[-1][0]-points[0][0])*F
        xx=round(offset*R)
        y=x[xx:xx+count]
        if len(y)<count: raise ValueError((wav,offset,count/R,len(y)/R))
        volume=db(np.interp(np.arange(count)/F+points[0][0],*zip(*points)))
        track[start:start+count]+=s.eq(y,31,0)*volume[:,None]
        if ring:
            tail=np.zeros_like(track)
            end=start+count
            tail[end-R:end]=track[end-R:end]*np.linspace(0,1,R)[:,None]
            track[:]+=s.echo(tail,ring,.038,5210)*.36
    if name=='A':
        clip('wide',117.698,[(81,-19),(82,-1),(100,-2),(129,-2),(137,-12),(138,-82)])
        clip('corn',2.80,[(148,-45),(157,2),(208,3),(238,1),(248,-4),(288,-3),(293,-78)])
        clip('corn',.115,[(349,-16),(354,2),(400,4),(420,2),(431,-6),(477,-6),(499,4),
                          (615,3),(709,3),(815,2),(852,3),(857,-69)])
        clip('corn',21.66,[(878,-8),(881,4),(939,3),(948,1),(951,-68)],1.84)
    elif name=='B':
        clip('wide',117.698,[(1,-25),(4,-4),(21,-3),(64,-1),(100,-2),(122,-18),(123,-64)])
        clip('corn',.115,[(134,-15),(140,3),(295,4),(455,3),(609,4),(683,2),(705,-1),(709,-67)])
        clip('corn',19.04,[(805,-24),(809,4),(903,3),(994,3),(1038,-2),(1044,-8),
                           (1085,-6),(1096,1),(1115,0),(1127,-64)],2.44)
    elif name=='C':
        clip('corn',.115,[(123,-41),(148,3),(265,4),(329,3),(342,-6),(375,-5),(395,3),
                          (568,4),(624,4),(642,-7),(708,-7),(711,-64)])
        clip('corn',21.66,[(734,-5),(739,4),(811,3),(835,-7),(892,-8),(902,-65)])
    return track

def pause(x,a,b):
    # Declick both sides of the abrupt stops.
    x[a*F-396:a*F]*=np.linspace(1,0,396)[:,None]
    x[a*F:b*F]=0
    x[b*F:b*F+180]*=np.linspace(0,1,180)[:,None]

def master(x):
    y=s.eq(x,32,17800)
    y[-R:]*=np.sin(np.linspace(np.pi/2,0,R))[:,None]**1.4
    # A modest lookahead on the impacts leaves the quiet shots intact.
    for _ in range(2):
        rms=np.sqrt(np.mean(y*y))
        y*=db(-18.0)/rms
        peak=maximum_filter1d(np.abs(y).max(axis=1),size=1379)
        g=uniform_filter1d(np.minimum(1.,db(-1.9)/np.maximum(peak,1.e-6)),size=727)
        y*=g[:,None]
    assert np.isfinite(y).all() and np.max(np.abs(y))<.88
    return y.astype('float32')

def mix(name,output,music):
    s.length=edits[name][-1][0]*F
    s.group.clear()
    s.rng=np.random.default_rng(940+ord(name))
    {'A':website,'B':post,'C':quiet}[name]()
    punctuation(name)
    fx=s.bus('foley')+s.echo(s.bus('hall'),2.43,.034,5660)
    talk=s.bus('speech')+s.echo(s.bus('room'),.85,.019,4930)
    for a,b in dict(A=[(138,144),(302,349),(857,877)],B=[(709,722)],
                    C=[(710,734),(903,920)])[name]:
        pause(fx,a,b)
    for private in ([False,True] if music else [False]):
        folder=output/('Private score' if private else 'Sound design')
        folder.mkdir(exist_ok=True,parents=True)
        x=talk+fx*(.79 if private else 1.)
        if private:x+=score(name,music)
        out=folder/(films[name]+(' - private' if private else '')+'.mp4')
        cmd=[FF,'-v','error','-y','-i',name+'.picture.mp4','-f','f32le','-ar','48000','-ac','2','-i','-',
             '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k',
             '-movflags','+faststart','-metadata','title='+out.stem,str(out)]
        sp.run(cmd,input=master(x).tobytes(),check=True)
        print(out,flush=True)

if __name__=='__main__':
    base=Path(sys.argv[1]).resolve()
    output=Path(sys.argv[2]).resolve()
    music=Path(sys.argv[3]) if len(sys.argv)>3 and sys.argv[3]!='-' else None
    stem=Path('stems')
    stem.mkdir(exist_ok=True)
    for sub in ['Direction/Reprint/Mix','One-Light','Look-Up/wide']:
        for take in (base/'Film'/sub/'stems').glob('*.f32'):
            target=stem/take.name
            if not target.exists(): target.symlink_to(take)
    for name in sys.argv[4:] or films:
        mix(name,output,music)
