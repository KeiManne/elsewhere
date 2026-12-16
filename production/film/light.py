"""Light in a Window, an original score for One Light. The timing sheet is in picture frames."""
import sys
import numpy as np
import soundfile as sf
import studio
from studio import time, rate, place, cue, eq, note, sample, air, rng, group, render
from score import keys, thump, strike, swell, accelerating
from one import TOTAL

def voice(frame, take, start=0, end=12, db=-16.2, radio=False):
    x, sr = sf.read('stems/'+take+'.wav')
    assert sr == rate
    x = x[round(start*sr):round(end*sr)]
    if radio:
        x = np.tanh(1.94*eq(x,257,5270))
    place(frame/30, eq(x,96,12800), db, 0, 'speech', .135 if radio else .229, .006, .074)

def effects(*events):
    for frame, sound, db, *settings in events:
        cue(sound, frame/30, db, *settings)

def tine(frame, key, db, side, tail=2.7):
    # A tiny clock for the house. The inharmonic ring comes back in the kettle.
    t = time(tail)
    f = 440*2**((key-69)/12)
    x = np.zeros_like(t)
    for multiple, life, energy in [(1.,1.,1.),(1.003,.72,.36),(2.008,.42,.19),(3.14,.31,.073),(5.053,.18,.03)]:
        x += energy*np.sin(2*np.pi*multiple*f*t)*np.exp(-5.1*t/(tail*life))
    place(frame/30,x,db,side,'music',.64,.005,.21)

def undercurrent(frame, frames, key, db):
    # The low overtones spread very slowly. Keep the fundamental in the centre.
    t = time(frames/30)
    f = 440*2**((key-69)/12)
    for k in (-1,1):
        beat = np.exp(-t*.81)
        phase = 2*np.pi*(f*t-.062*beat+.007*k*np.sin(t*1.8))
        tone = np.sin(phase)+.32*np.sin(2.006*phase+k*t*1.407)+.18*np.sin(3*phase+k*2.4*t)
        tone += (.034+.056*beat)*np.sin(6*phase+k*1.23*t)
        place(frame/30,tone,db-5.6,.33*k,'music',.125,.46,.916)

def motif(frame, step, db, shift=0):
    for i, (k, d, side) in enumerate([(64,0,-.33),(71,-.8,.19),(66,-2,.35),(67,0,-.14)]):
        onset = frame+step*[0,1.5,2.5,3][i]
        note('upright',onset/30,k+shift,4.8,db+d,pan=side,send=.59,hi=4140)
        tine(onset+1,k+12+shift,db+d-7,-side)

def book():
    voice(11,'tove')
    effects((3,'paper',-32,-.23,.74),(19,'sleeve',-40,.17),(69,'wood',-43,-.19,.68),
            (118,'windClock',-42,.25,.61),(134,'switch',-44,-.26,.7))
    air(0,5.38,-45,95,447,-.11,.14,1.69)
    tine(5,76,-40,-.18,1.54)
    keys(.37,[40,59],-40)
    motif(62,27,-34)
    note('cello',2.45,47,5.87,-31,edge=2.08,tail=1.4)
    note('violin',4.67,66,2.92,-37,edge=1.6,pan=.16)
    note('viola',5.27,67,2.26,-36,edge=1.24)
    air(4.18,3.28,-36,481,2866,.4,1.66,1.41)
    air(4.75,2.67,-31,78,472,-.22,1.63,.88)
    # The window goes small before the first drum.
    undercurrent(143,84,28,-28)

def crossing():
    # One idea on cello, answered an octave up in the wake of the worm.
    thump(7.5,28,-22,2.31)
    sample('tutti-5',7.46,-24,.74,3.42)
    note('bass',7.43,28,4.55,-24,'H')
    note('cello',7.461,40,3.14,-25,'H',edge=.117)
    note('horn',7.68,47,3.83,-29,'L',edge=.43)
    note('trem',7.83,59,3.194,-34,edge=1.36)
    effects((222,'skiffBrush',-24,.26,.79),(230,'gust',-33,-.26,1),
            (249,'rattle',-35,.38,.86),(271,'flyby',-26,-.18,1.19),
            (289,'boards',-33,.24),(297,'grate',-36,-.32,.82),
            (319,'cup',-32,-.17,.85),(326,'tea',-35,.26,1.1),
            (340,'mint',-23.5,.19,1.04),(375,'tea',-33,.16,.8))
    for i,n in enumerate([52,59,54,55]):
        note('cello',7.47+i*.536,n,1.16,-27 if i in (0,3) else -29,
             'H',-.12,.43,edge=.073,tail=.41)
    note('viola',9.43,66,3.27,-30,edge=.66,tail=1.02)
    tine(320,76,-34,.22,2.8)
    tine(370,71,-36,-.26,1.6)
    # Low scrape enters under Ama before anything moves on the horizon.
    undercurrent(342,136,24,-26)
    effects((358,'burrow',-28,-.18,.681),(383,'sand',-30,.09,.79),
            (418,'breakSand',-23,.11,.68),(442,'burrow',-24,-.18,.937),
            (477,'gust',-26,.26,.9),(493,'rattle',-34,-.27),
            (503,'squall',-25,.22,.832),(522,'skiffBrush',-29,-.28))
    for i,n in enumerate([40,47,48,47,48,50,52]):
        note('trem',11.86+i*.441,n,1.04,-34+1.16*i,'H',send=.47,edge=.252)
    swell(12.21,1.43,-34)
    strike(409/30,-23,.7)
    thump(409/30,24,-22,2.22)
    note('bass',13.53,24,3.54,-25,'H')
    note('horn',13.57,36,3.95,-24,'H',pan=.11)
    note('horn',13.7,43,4.254,-26,'H',pan=-.21,detune=-6)
    for i,(frame,n,d) in enumerate([(406,64,1.51),(445,71,1.638),(479,66,1.68),(499,67,2.09)]):
        note('violin',frame/30,n,d,-25.6,'H',pan=-.39,send=.62,edge=.111,tail=.49)
        note('horn',(frame+.7)/30,n-12,d,-26.8,'H',pan=.14,edge=.112,tail=.54)
    thump(449/30,24,-21,2.34)
    strike(449/30,-24,.91)
    sample('tutti-roll',15.95,-26,.894,2.326,send=.37,attack=.93)
    swell(16.56,1.62,-35)

def street_rhythm(frame, notes, step, db):
    # Short down bows, three plus three plus two against the square meter.
    low,mid,top = notes
    for i, n in enumerate([low,mid,low+12,top,mid,top,low+12,mid]):
        level = db+[0,-6,-5,-1,-6,-5,-1,-6][i]
        at = (frame+i*step)/30+rng.uniform(-.009,.009)
        note('bow',at,n,step*.052,level,1+(i%2),pan=.31 if i%3 else -.27,hi=6440,
             send=.31,detune=rng.uniform(-10,4))

def streets():
    for i,(root,inner,voice1,voice2) in enumerate([
            (40,47,54,67),(36,43,55,64),(33,40,59,67),
            (38,45,54,69),(43,50,59,71),(36,43,52,67)]):
        here = 545+64*i
        at = here/30
        note('bass',at-.058,root if root<35 else root-12,2.47,-25,'H',tail=.388)
        note('cello',at-.055,root,2.364,-27.5,edge=.167)
        note('viola',at+.039,voice1,2.178,-31,edge=.116,tail=.371)
        if i in (0,1,2,3):
            note('violin',at-.121,voice2,2.396,-28,edge=.232,tail=.31,send=.55)
        street_rhythm(here,[root,inner,voice1],8,-29 if i in (2,3) else -27.7)
        thump(at,root-12 if root>35 else root,-24.6,1.37)
        sample('tutti-brushed',at+.544,-38,.88+.07*i,1.39,pan=-.23)
        if i in (0,2,4):
            strike(at,-25,.867)
        if i>1:
            for j in (24,48):
                sample('tutti-wire',at+j/30,-34,.86 if j==24 else 1.1,.6,.19)
    # The city rhythm keeps the downbeat on the wheel and the glove touch.
    effects((546,'squall',-35,.32,.91),(553,'ferry',-32,-.15,1.01),
            (587,'clutch',-29,.16,.858),(610,'gear',-26,-.2,1.1),
            (639,'flyby',-27,.34,1.62),(650,'clutch',-32,-.14,1.23),
            (657,'bell',-28,-.22,.924),(667,'sleeve',-32,.29),(684,'glove',-20,-.06),
            (691,'glass',-28,.23,1.07),(703,'cup',-29,.17,.89),
            (717,'fan',-32,-.27,1.34),(728,'paper',-36,.28,1.14),
            (750,'keys',-38,.19),(762,'ferry',-29,.07,.861),
            (778,'mooring',-34,.34),(798,'bell',-29,-.23,.79),
            (817,'gust',-37,.39,1.3),(845,'shopBell',-31,.18,1.092),
            (858,'stone',-37,.23),(868,'stone',-39,-.25,.94),
            (897,'grate',-38,-.02,.68),(906,'cup',-26,.13,.812),(915,'wood',-31,.09))
    accelerating(19.63,2.51,-23.6)
    thump(684/30,33,-25,.827)
    keys(689/30,[55,59,64],-32)
    motif(721,16,-29)
    air(24.68,2.736,-34,817,2730,.27,.71,.91)
    note('horn',26.658,59,2.25,-28,'H',edge=.186,tail=.854)
    for i,k in enumerate([76,71,67,64]):
        note('violin',27.122+i*.603,k,1.063,-30,'H',edge=.19,tail=.34)
    voice(922,'kev',db=-16.7)
    effects((926,'switch',-36,.12),(953,'postRun',-37,-.34,.744),
            (968,'flyby',-27,.14,.844),(985,'ferry',-33,-.22,1.32),(1004,'releaseAir',-32))
    air(31.27,3.294,-35,470,2757,-.28,.961,.488)
    air(31.9,2.46,-38,1956,9010,.25,.479,.466)
    note('trem',30.489,47,3.932,-32,'H',edge=1.29,tail=.13)
    thump(975/30,28,-21,2.46)
    strike(975/30,-25,.631)
    for i, pitch in enumerate([40,47,59,66]):
        note('horn',(974+i*2.68)/30,pitch,1.85-i*.09,-24.3-i*1.23,'H',pan=.15-i*.128,edge=.173,tail=.112)
    swell(32.94,1.295,-34)

def valley():
    voice(1030,'bellfox',end=1.643,db=-17)
    air(34.29,5.336,-40,161,1237,.163,.29,1.07)
    air(34.37,4.231,-42,1798,5787,-.298,.57,1.83)
    # Use the tuning of the bell on the fox's collar in grove.js.
    for at, weight in [(35.68,-32),(36.196,-41)]:
        t = time(.47)
        for f,d,off in [(1468,0,0),(3789,9,0),(1847,5,.085)]:
            place(at+off,np.sin(2*np.pi*f*t)*np.exp(-18.88*t),weight-d,-.205,'foley',.37,.005,.06)
    effects((1061,'grass',-38,.09),(1074,'grass',-38,.12,.93),
            (1110,'stone',-34,-.21,.92),(1120,'stone',-30,.11,1.2),
            (1129,'wood',-26,.09,.831),(1132,'breakSand',-31,.12,1.28),
            (1135,'swim',-27,.19,1.034),(1148,'drip',-35,.11,1.06),
            (1151,'mint',-31,.16,.825),(1174,'grass',-29,.16),
            (1194,'boards',-24,-.12,.867),(1198,'windup',-34,.36,1.74),
            (1205,'gust',-32,-.27),(1226,'wood',-26,.19,1.12))
    keys(36.194,[48,59,64],-30)
    tine(1087,83,-37,.23)
    note('violin',36.6,71,2.87,-32,edge=.832,send=.64)
    note('viola',37.495,60,3.83,-30,edge=.653,send=.417)
    note('trem',37.95,43,3.51,-28,'H',edge=2.73)
    note('cello',37.45,36,2.894,-28,'H',edge=.412)
    thump(1132/30,36,-24,1.67)
    for i,k in enumerate([67,69,71,74]):
        note('violin',39.1+i*.446,k,.963,-27,edge=.141,tail=.46,send=.51)
    sample('tutti-roll',39.53,-28,.931,1.886,attack=.94)
    swell(39.71,1.662,-34)

def circuit():
    # Kick on the straight, pull forward six frames on each banked turn.
    for i,(frame,root,third,fifth,lead) in enumerate([
            (1241,40,43,47,71),(1286,36,40,43,76),(1331,43,47,50,74),
            (1376,38,42,45,69),(1421,33,36,40,72),(1466,36,40,43,76),
            (1511,38,42,45,78),(1556,40,43,47,79)]):
        at = frame/30
        weak = i in (2,3)
        dip = 5 if weak else 0
        street_rhythm(frame,[root,fifth,third+12],5.625,-27.3-dip)
        thump(at,root if root<36 else root-12,-23.3-dip*.51,1.05)
        note('bass',at-.033,root if root<36 else root-12,1.73,-25-dip*.61,'H')
        note('cello',at-.049,root,1.641,-25.6-dip,'H',tail=.29)
        note('viola',at,fifth+12,1.56,-28-dip,'H',edge=.141)
        if not weak:
            strike(at,-25.8,.971+i*.036)
            note('violin',at-.076,lead,1.9,-28,'H',edge=.162,tail=.412)
            note('horn',at,lead-24,1.69,-27,'H',edge=.137)
        for beat in (1.5,3):
            pos=at+beat*.375
            sample('tutti-2',pos,-29-dip,.968+.17*(beat<2),.738,pan=.24,send=.46,namebus='pulse')
            if i>=4:
                sample('tutti-air',pos+.022,-32,.84,.473,pan=-.246,send=.51,namebus='pulse')
    accelerating(40.951,3.105,-24.8,True)
    effects((1243,'passing',-31,-.35,.92),(1261,'flyby',-29,.2,1.14),
            (1284,'scrape',-36,-.44,.75),(1295,'passing',-31,.34,1.51),
            (1307,'swing',-24.3,.24),(1311,'switch',-35,-.21,1.27),
            (1322,'scrape',-29,.18,.783),(1329,'flyby',-25,.24,1.33),
            (1360,'bell',-33,-.27,1.04),(1398,'flyby',-31,.31,1.22))
    for i,k in enumerate([71,78,83]):
        tine(1307+2*i,k,-31.5+i,.29-i*.187,.51)
    voice(1353,'radio',db=-17.6,radio=True)
    air(44.15,5.18,-34,227,1644,.18,.63,1.07)
    accelerating(46.743,2.774,-25.6,True)
    effects((1418,'clutch',-31,-.26,1.42),(1430,'passing',-25,.46,1.13),
            (1452,'flyby',-28,-.38,1.113),(1474,'bodywork',-34,.21),
            (1476,'gust',-29,-.27,1.31),(1495,'swing',-23,.36,.841),
            (1524,'bodywork',-24,.067,.864),(1517,'flyby',-27,-.394,1.13),
            (1529,'clap',-28,.15,.934),(1543,'passing',-32,-.457,.832))
    # Scatter the applause across both banks. The last two claps come back
    # through the throat of the next corridor.
    for i in range(98):
        j = rng.uniform(-.1,1.9)
        n = -43-4*j
        cue('clap',51+j,n,rng.uniform(-.85,.85),rng.uniform(.67,1.42),.69)
    sample('tutti-roll',51.29,-29,1.19,1.71,pan=.17,attack=1.04)
    swell(51.995,.968,-37)

    # Match the chrome on the bike to the two engines in Bay 04.
    # Let the high line turn over the ring as the drums fall away.
    for frame,root,fifth,top in [(1587,36,43,79),(1632,38,45,78)]:
        at = frame/30
        street_rhythm(frame,[root,fifth,fifth+12],5.625,-28.4)
        note('cello',at-.077,root,1.89,-25.1,'H',edge=.09,tail=.357)
        note('bass',at-.057,root-12,1.91,-25,'H',edge=.12)
        note('horn',at-.091,top-24,1.93,-25.3,'H',edge=.159,pan=-.214,send=.53)
        note('violin',at-.081,top,1.925,-26.5,'H',edge=.151,tail=.383)
        thump(at,root-12,-23.1,1.46)
        strike(at,-26,.851)
    effects((1586,'windup',-26,.126,.808),(1591,'ignition',-26.4,-.19,1.19),
            (1599,'skiffBrush',-24,.28,.984),(1606,'releaseAir',-29,-.14,1.067),
            (1638,'flyby',-27,-.28,.816),(1658,'corona',-24,.13,1.219))
    air(52.859,2.952,-34,187,1331,.214,.362,.781)
    tine(1660,83,-28,.21,1.6)
    swell(54.575,1.269,-33)

def mail():
    effects((1678,'plating',-29,-.26,.74),(1688,'stone',-28,.29,.78),
            (1695,'stone',-33,-.18,.924),(1702,'stone',-30,.16,.861),
            (1708,'stone',-33,-.23,.791),(1715,'stone',-30,.14,.872),
            (1722,'stone',-35,-.22,.819),(1734,'liftSlide',-32,.16,.89),
            (1751,'card',-26,.14,.763),(1767,'grate',-30,.25,.703),
            (1775,'stamp',-20,.11,.912),(1779,'switch',-31,.06,.843),
            (1790,'gear',-27,.19,1.129),(1798,'paper',-24,.07,.767),
            (1804,'liftSlide',-27,-.38,1.21),(1819,'releaseAir',-32,-.2,.641),
            (1840,'flyby',-28,-.247,.831),(1853,'pressure',-28,.184,1.277))
    air(55.47,4.32,-38,186,1308,-.21,.437,1.07)
    note('bass',55.855,28,3.439,-25,'H')
    note('horn',55.852,40,3.332,-25.8,'H',edge=.171)
    note('viola',55.723,55,3.614,-26,'H',edge=.31)
    note('violin',55.772,71,3.782,-30,'H',edge=.303)
    motif(1677,21,-27)
    sample('tutti-wire',58.451,-31,.792,1.116,pan=-.17,send=.28)
    note('trem',58.181,47,2.583,-28,'H',edge=.84)
    thump(1775/30,31,-21.8,1.42)
    strike(1775/30,-24,.654)
    for i,n in enumerate([36,43,52,59,71]):
        note('violin' if i>3 else 'horn',60.23+i*.079,n,2.611-i*.057,-25.1-i*.837,
             'H',pan=-.27+i*.16,edge=.52,tail=.109,send=.5)
    undercurrent(1805,99,24,-21)
    swell(60.65,2.073,-31.8)
    # Cut the engine and the orchestra together. The small room survives.
    for name, bus in group.items():
        if name in ('room','speech'):continue
        stop = 1882*rate//30
        bus[stop-3610:stop] *= np.linspace(1,0,3610)[:,None]
        bus[stop:] = 0.
    effects((1883,'paper',-34,.03,1.12),(1957,'windClock',-43,-.41,.743))
    voice(1894,'return',end=2.219)
    air(62.735,3.73,-46,153,967,.12,.18,.863)
    tine(1919,88,-44,.13,2.53)

def flight():
    effects((1974,'windup',-29,-.17,.88),(1984,'ignition',-28,.061,.873),
            (2002,'skiffBrush',-21.6,-.2,.763),(2015,'windup',-27,.25,.71),
            (2030,'cloud',-26,-.22,1.172),(2052,'corona',-28,.154,.864),
            (2080,'releaseAir',-30,.17,.62),(2101,'pressure',-29,-.41,.894),
            (2112,'flyby',-25,.19,.77),(2136,'gear',-32,-.32,.644),
            (2150,'cloud',-29,-.18,1.214),(2158,'squall',-26,.35,1.17),
            (2189,'gear',-31,.11),(2204,'skiffLand',-25,.08),
            (2221,'iceStep',-30,-.26,.91),(2234,'gust',-25,.33,1.31),
            (2256,'releaseAir',-32,-.25),(2289,'moonBoot',-24,.13,1.07),
            (2297,'moonBoot',-26,-.142),(2305,'moonBoot',-27,.152,1.105),
            (2314,'moonBoot',-29,-.137),(2336,'sleeve',-27,.16),
            (2348,'grass',-31,.19),(2359,'flyby',-30,-.263,1.411),
            (2370,'rattle',-31,.17,.86),(2381,'paper',-31,-.16,.8))
    # A bell at the house. Let the attack breathe, then move to four
    # twelve-frame beats per bar as the skiff pushes through cloud.
    keys(65.706,[40,59,66],-26)
    note('trem',65.115,40,2.36,-29,'H',edge=1.12)
    note('horn',65.797,47,1.68,-25.6,'H',edge=.366)
    note('violin',65.594,83,2.34,-29,edge=.661,send=.67)
    swell(65.747,1.24,-32)
    undercurrent(1971,117,28,-25)
    for i,(root,fifth,mid,top) in enumerate([
            (40,47,55,76),(36,43,52,83),(38,45,54,78),(33,40,48,79),
            (36,43,52,76),(43,50,59,83),(38,45,54,81),(35,42,51,78)]):
        frame = 2010+i*48
        at = frame/30
        low = root if root<36 else root-12
        street_rhythm(frame,[root,fifth,mid],6,-27.9+min(i*.41,2.21))
        note('cello',at-.043,root,1.91,-25.9,'H',edge=.107,tail=.35)
        note('bass',at-.083,low,1.963,-25.8,'H',edge=.14)
        note('horn',at-.094,top-24,1.947,-25.7,'H',edge=.137,pan=-.219,send=.49)
        note('viola',at-.058,mid,1.818,-27.2,'H',edge=.173)
        note('violin',at-.082,top,1.884,-27.7+i*.28,'H',edge=.162,pan=-.38,send=.5)
        note('violin',at-.053,top,1.796,-32.4+i*.29,'L',pan=.36,detune=7.8,edge=.23,send=.51)
        thump(at,low,-23.8,1.76)
        strike(at,-24.8,.711+i*.046)
        for k in (3,6):
            j = at+k*.2-.01
            sample('tutti-5',j,-28.4,.723+.094*k,.612,pan=.191,send=.26,namebus='pulse')
            sample('tutti-wire',j+.023,-34,.79,.5,pan=-.26,namebus='pulse')
        if i in (1,3,5):
            swell(at+.617,.954,-37)
        if i>=4:
            note('trem',at-.141,fifth,1.97,-29,'H',edge=.328,send=.45)
            sample('tutti-roll',at-.13,-31,.981,1.63,pan=-.254,send=.41,attack=.897)
    for frame,k in zip(range(2334,2394,12),[40,43,47,51,54]):
        note('horn',frame/30-.027,k,.639,-26,'H',edge=.06,tail=.25)
        sample('tutti-4',frame/30,-27.9,.786,.951,send=.55,namebus='pulse')
    # Hold the high note after the last reaction. No percussion under
    # the paper. The piano plays the same four notes as the opening.
    thump(79.8,28,-20.83,3.21)
    strike(79.8,-22,.61)
    undercurrent(2386,124,28,-25)
    for i, (inst,key,level,pan) in enumerate([
            ('bass',28,-25,.1),('cello',40,-23,.21),('horn',47,-23,-.24),
            ('horn',55,-24,.25),('viola',59,-27,-.15),('violin',76,-25,-.35)]):
        note(inst,79.713+i*.015,key,3.439,level,'H',pan,.581,edge=.126,tail=1.184)
    for i,k in enumerate([83,78,79]):
        note('violin',80.482+i*.614,k,1.431,-26,'H',pan=.25,send=.633,edge=.103,tail=.67)
    effects((2413,'sleeve',-32,.142),(2431,'stone',-31,.162),
            (2454,'moonBoot',-24,-.168,.915),(2473,'paper',-30,.28,.724))
    swell(81.932,1.032,-34)
    sample('tutti-5',82.992,-24,.53,3.621,send=.644)
    thump(83,24,-21.2,3.4)
    keys(83,[36,43,64,71],-26)
    note('cello',82.986,43,3.892,-26,'H',edge=.131,tail=1.772)
    note('viola',82.974,52,3.431,-29,edge=.223,tail=1.554,send=.6)
    motif(2490,18,-28)
    note('violin',83.033,71,3.28,-28,edge=.376,tail=1.525,send=.63)
    tine(2535,79,-34,.08)

def switch_off():
    air(86.617,3.105,-43,96,934,-.18,.14,.286)
    voice(2605,'return',2.164,db=-16.4)
    effects((2607,'sleeve',-34,-.123,1.06),(2688,'switch',-24,.184,.92),
            (2689,'wood',-24.82,-.15,.694),(2690,'rattle',-35,.21,1.42))
    keys(89.914,[40,59,67],-29)
    tine(2698,88,-34,.19,2.72)
    for track in group.values():
        track[-rate:] *= np.linspace(1.,0.,rate)[:,None]

if __name__ == '__main__':
    studio.length = TOTAL*rate//30
    studio.score_only = '--score-only' in sys.argv
    book()
    crossing()
    streets()
    valley()
    circuit()
    mail()
    flight()
    switch_off()
    if studio.score_only:
        music = group['music'] + group['pulse'] + studio.echo(group['hall'],3.6)
        sf.write('stems/Light.wav',eq(music,27,18600),rate,subtype='FLOAT')
    else:
        render()
