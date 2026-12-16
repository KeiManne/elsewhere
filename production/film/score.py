"""The forwarding address, an original cue for Elsewhere."""
from studio import time,rate,length,cue,note,place,bus,eq,sample,air,render,group,rng
import numpy as np
import soundfile as sf

def thump(at,key,db,tail=1.25):
    t=time(tail)
    f=440*2**((key-69)/12)
    theta=2*np.pi*(t*f+.82*(1-np.exp(-31*t))-.018*t*t)
    y=(np.sin(theta)+.29*np.sin(2*theta+.09)+.18*np.sin(3*theta))*np.exp(-4.5*t/tail)
    place(at,y,db,name='pulse',send=.085,attack=.01,release=.1)

def strike(at,db,rush=1):
    sample('tutti-4',at,db,rush,2.5,pan=-.08,send=.37,namebus='pulse',hi=4080)
    sample('tutti-air',at+.026,db-8,rush*.92,.65,pan=.15,send=.51,namebus='pulse',hi=7800)

def swell(at,dur,db):
    air(at,dur,db,900,5700,.22,dur*.94,.066,'pulse')
    air(at+.26*dur,dur*.84,db+6,52,392,-.27,dur*.65,.12,'pulse')

def bow(at,root,third,fifth,db,n=8,step=.25):
    pattern=[root,root+12,fifth,root,third+12,fifth,root+12,fifth]
    weight=[0,-7,-4,-1,-7,-5,-2,-5]
    for j in range(n):
        note('bow',at+step*j+rng.uniform(-.013,.013),pattern[j%8],step*1.73,db+weight[j%8],1+(j%2),
             pan=.33 if j%3 else -.14,send=.37,detune=rng.uniform(-6,6),hi=4550)

def keys(at,notes,db):
    for i,n in enumerate(notes):
        note('upright',at+i*.032,n,5.4,db-abs(i-1)*2,pan=(i-1)*.12,send=.55,hi=6400)

def coaster(at,empty=False):
    # Two hollow knocks in the wood and short, irregular free modes in the bowl.
    for i,(hz,decay,amp) in enumerate([(174,.083,1),(313,.049,.4),(572,.06,.3),(1204,.11,.21),(2240,.13,.16),(3855,.087,.095)]):
        t=time(.48)
        y=np.exp(-t/decay)*np.sin(2*np.pi*hz*t)*amp
        if i==0:glass=y
        else:glass+=y
    place(at,glass,-25 if empty else -24,-.092,'foley',.1,.0007,.034)
    air(at,.035,-23,820,7000,-.1,.002,.033)
    cue('glass',at+.015,-34 if empty else -31,-.12,1.51 if empty else 1.26,.11)
    if not empty:
        for n,off in enumerate([.018,.067,.121,.208,.359]):
            t=time(.2)
            hz=1780+360*rng.random()
            y=np.exp(-t/.028)*(np.sin(2*np.pi*hz*t)+.55*np.sin(2*np.pi*(hz*2.21)*t)+.37*np.sin(2*np.pi*hz*3.43*t))
            place(at+off,y,-31-n*2,.01*n,'foley',.19,.0005,.087)
            air(at+off,.09,-34-n,3950,9400,-.17,.002,.084)
        air(at+.08,.53,-34,377,1590,.05,.027,.4)

def accelerating(at,dur,db,kart=False):
    # Follow the two changes of ratio in sound.js. Offset the exhaust
    # harmonics on overrun so the motor doesn't sound like a keyboard.
    t=time(dur)
    v=np.interp(t,[0,.42,1.18,1.32,1.85,dur],[0,3.4,9.5,10.8,15.4,19])
    rev=(30+v*np.interp(v,[0,9.4,9.8,17.6,18.1],[12.8,12.8,7.36,7.36,5.12]))
    if kart:rev=71+v*7.25-48/(1+np.exp(-30*(t-1.34)))
    winding=2*np.pi*np.cumsum(rev*(1+.008*np.cos(t*79)+.002*np.cos(t*95)))/rate
    s=np.zeros(len(t))
    for h,gain in [(.5,.44),(1,1),(1.5,.24),(2,.64),(2.5,.14),(3,.37),(4,.17),(5,.15),(6,.079),(8,.042)]:
        s+=np.sin(winding*h+h*.34)*gain
    airbox=eq(rng.normal(0,1,len(t)),103,1240)
    s+=airbox*(.94+.57*np.cos(winding))
    s*=(.21+np.minimum(t/.72,1)*.79)*(1-.51*np.exp(-((t-(1.34 if kart else 1.21))/.065)**2))
    place(at,s,db,.15 if kart else -.08,'foley',.12,.094,.56)
    air(at+.5,dur-.4,db-6,377,1585,-.27,.64,.55)
    air(at+.65,dur-.6,db-9,1227,6527,.41,.91,.38)

def arrive():
    # Ren's question is split once. Keep the conditions in the bar the same.
    x,s=sf.read('stems/ren.wav')
    assert s==rate
    for pos,line in [(1.17,x[:int(s*2.62)]),(66.35,x[int(s*2.72):])]:
        place(pos,eq(line,97,12300),-17.5,0,'speech',.25,.01,.13)
    air(0,3.65,-47,110,950,-.29,.14,1.22)
    cue('sleeve',.15,-38,-.23)
    coaster(.42)
    keys(.89,[45,52,57,62],-42)
    air(2.37,5.18,-32,81,885,.17,1.63,1.12)
    air(2.96,4.71,-37,925,3409,-.28,1.9,1.21)
    note('cello',2.24,38,6.62,-27,edge=1.64,tail=1.1)
    note('trem',3.08,57,5.57,-32,edge=1.51)
    note('violin',3.66,76,5.4,-34,edge=2.1)
    keys(3.89,[50,57,64],-30)
    keys(5.61,[65],-34)
    note('bass',4.91,26,4.4,-25)
    thump(5.91,26,-25,2.36)
    cue('burrow',5.34,-27,.31,.71)
    cue('skiffBrush',6.49,-26,-.24,.8)
    cue('breakSand',7.24,-25,.16,.84)
    swell(7.07,1.55,-38)
    strike(8.46,-24,.81)

def letters():
    # A different chord for each mark. The paper punch drives the rhythm.
    for i,(root,third,fifth,colour,top) in enumerate([
        (38,41,45,52,69),(34,38,41,53,72),(36,40,43,50,67),(33,37,40,52,64)]):
        at=8.5+i*4
        note('bass',at,root-12,4.47,-24+i*.32)
        note('cello',at-.091,root,4.62,-26,'H',edge=.41)
        note('viola',at+.19,third+12,4.24,-32+i,edge=.7)
        note('violin',at+.04,top,3.98,-33+i,edge=.56)
        for k in (0,2):
            bow(at+k,root,third,fifth,-31.5+1.6*i)
        if i: strike(at,-26+i*.6,.85+.13*i)
        keys(at+.43,[colour,top],-32+i)
        keys(at+1.43,[top-2],-33+i)
        mark=at+2
        cue('stamp',mark-.012,-21,(-1)**i*.12,1-i*.04,.22)
        sample('tutti-wire',mark+.021,-31,speed=.66,dur=.79,pan=.17)
        thump(mark,root-12,-23,1.55)
        note('horn',mark+.018,colour,2.11,-29+i*.32,'L',edge=.16,send=.52)
        if i>0:note('trem',at+1.48,fifth+12,2.92,-31+i,'L',edge=.56)
    cue('car-open',8.56,-26,-.19)
    cue('car-shut',10.34,-22,.06)
    cue('ignition',10.73,-24,-.22)
    accelerating(10.68,2.46,-25)
    cue('flyby',11.99,-27,.36,1.07)
    air(12.68,3.9,-36,392,2900,-.35,.9,.84)
    cue('grass',13.06,-30,.18)
    cue('grass',13.51,-30,-.12,.83)
    cue('edit',14.37,-25,.18)
    cue('wood',14.46,-25,-.13,.68)
    cue('cup',14.57,-33,.28,1.45)
    cue('gust',15.53,-32,-.06,.93)
    accelerating(16.55,3.92,-27,True)
    cue('rattle',16.39,-27,.14,.8)
    cue('clutch',16.61,-25,-.3)
    cue('flyby',17.13,-25,.18,.85)
    cue('bell',18.45,-28,.18,1.33)
    cue('corona',18.68,-28,-.12,1.35)
    cue('flyby',19.88,-25,-.32,.87)
    cue('seal',20.52,-22,.21,.78)
    cue('metal',21.7,-25,.24,.94)
    cue('metal',22.1,-25,-.26,.82)
    cue('switch',22.39,-20,.18)
    cue('windup',22.51,-24,-.16,.85)
    swell(22.78,1.73,-33)

def night():
    for i,(root,third,fifth,chord,lead) in enumerate([
        (38,41,45,53,69),(38,41,45,52,72),(34,38,41,50,74),(36,40,43,55,76),
        (31,34,38,53,74),(33,37,40,52,73),(34,38,41,53,74)]):
        at=24.5+2*i
        note('cello',at-.07,root+12,2.33,-25.5,'H',edge=.19)
        note('viola',at-.12,chord,2.49,-28,'H',edge=.34)
        note('bass',at-.12,root-12 if root>32 else root,2.38,-25,'H')
        note('violin',at-.063,lead,2.26,-28+i*.44,'H',edge=.34)
        note('horn',at+.13,fifth+12,1.95,-30+i*.69,'H',pan=.22,send=.54)
        bow(at,root,third,fifth,-26+i*.59)
        thump(at,root-12 if root>32 else root,-23)
        thump(at+1.48,root,-29,.53)
        strike(at,-24+i*.67,.87+.081*(i%4))
        if i>=2:
            sample('tutti-wire',at+.746,-30+i*.55,.9,.76,pan=-.26)
            sample('tutti-2',at+1.49,-29+i*.61,1.22,1.6,pan=.21)
            note('trem',at+.078,lead-12,2.19,-32+i*.58,'H',edge=.31)
        if i in [1,3,5,6]:swell(at+1.18,.82,-35)
    cue('liftSlide',24.36,-25,.3)
    cue('liftRide',24.8,-30,.12)
    cue('shopBell',25.67,-32,-.28,.79)
    cue('shutter',26.42,-21,-.2)
    cue('skiffBrush',27.37,-28,.34,.74)
    cue('metal',28.37,-23,.14)
    cue('bell',28.56,-28,-.24,.7)
    cue('squall',29.29,-24,-.23)
    cue('paper',30.26,-25,.16)
    cue('cup',30.79,-28,.09,.9)
    cue('shopBell',31.29,-31,.11,1.2)
    cue('shutter',32.39,-20,.18)
    cue('seal',33.23,-28,-.17,.74)
    cue('flyby',34.28,-23,.14,.7)
    cue('skiffLand',35.39,-25,-.21,.87)
    cue('lid',36.47,-22,-.24)
    cue('boards',37.48,-21,.21)
    cue('boards',37.88,-23,-.27,.91)
    # House, the note, the cloud cut.
    keys(38.41,[45,52,57,64],-29)
    cue('paper',38.61,-22,-.12,.79)
    cue('receipt',39.13,-29,.18,1.14)
    note('cello',38.38,45,3.63,-25,edge=.22)
    note('trem',38.74,52,3.16,-25,'H',edge=1.25)
    note('violin',39.11,76,2.93,-25,'H',edge=2.08,tail=.11)
    cue('windup',40.55,-24,.1,.81)
    swell(40.27,1.76,-32)
    thump(41.88,26,-24,.48)

def away():
    air(42.19,6.56,-42,40,124,.1,.86,1.3)
    cue('releaseAir',42.42,-37,.16,.61,.22)
    # A single close intake of air with the rest of the room pulled away.
    air(43.5,1.38,-37,460,1675,-.04,.79,.57)
    air(43.74,1.02,-46,3700,6675,.11,.55,.41)
    air(44.88,1.42,-40,263,1145,.05,.18,1.21)
    cue('vane',46.16,-38,.18,.7,.41)
    keys(46.3,[57,62],-36)
    swell(46.58,1.42,-38)
    for i,(root,third,fifth,lead) in enumerate([
        (38,41,45,69),(36,40,43,72),(34,38,41,74),(31,34,38,79),
        (34,38,41,77),(36,40,43,76),(33,37,40,73)]):
        at=48+i*2
        note('bass',at-.12,root-12 if root>31 else root,2.58,-22,'H')
        note('cello',at-.15,root+12,2.52,-23,'H',pan=.31)
        note('viola',at-.17,third+12,2.52,-25,'H')
        note('violin',at-.14,lead,2.49,-23.7,'H',edge=.21)
        note('violin',at+.13,lead-12,2.16,-28,'L',pan=.33,detune=-5)
        note('horn',at-.08,lead-12,2.21,-23.5,'H',pan=-.13,send=.57)
        note('horn',at+.06,fifth+12,1.83,-26,'L',pan=.2,send=.61,detune=4)
        bow(at,root,third,fifth,-24)
        thump(at,root-12 if root>31 else root,-20,2.11)
        strike(at,-21.7,.91+(i%3)*.1)
        sample('tutti-2',at+.736,-26,1.37,1.1,pan=.21)
        if i<6:sample('tutti-5',at+1.49,-24,.88,1.51,pan=-.31)
        if i in [0,2,4]:sample('tutti-roll',at-.061,-31,1,2.73)
    cue('flyby',47.87,-22,-.34,.79)
    cue('squall',49.41,-22,.26,.86)
    cue('flyby',50.9,-25,.4,.94)
    cue('skiffBrush',52.15,-23,-.18,.8)
    cue('corona',53.4,-24,.18,.92)
    cue('gust',54.93,-29,-.28,.79)
    cue('skiffLand',56.38,-20,.12,.72)
    cue('seal',57.41,-26,-.1,1.13)
    for i in range(3):cue('stone',58.46+.58*i,-25,.13*(-1)**i,.73)
    cue('sleeve',60.54,-26,.13,.7)
    cue('paper',61.28,-21,-.05,.89)
    swell(60.23,1.74,-34)
    # At the title, leave the third unresolved until Ren returns.
    thump(62,26,-21,2.85)
    sample('tutti-5',62,-23,.65,3.2)
    keys(62,[38,50,57,64],-26)
    note('violin',61.92,74,4.24,-29,'L',tail=2.06)
    air(65.48,5.92,-42,132,660,-.12,.42,1.05)
    coaster(68.45,True)
    keys(69.12,[50,57,62,65],-31)
    cue('paper',70.08,-31,.17,.87)
    for name,x in group.items():
        if name=='speech':continue
        # Stop the swell on the first clean view out of the cloud.
        n=round(rate*42.085)
        x[n-3360:n]*=np.linspace(1,0,3360)[:,None]
        x[n:round(rate*42.18)]=0
        fade=round(rate*1.14)
        x[-fade:]*=np.linspace(1,0,fade)[:,None]

if __name__ == '__main__':
    arrive()
    letters()
    night()
    away()
    render()
