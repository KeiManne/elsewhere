"""Cut the three X drafts. All timecodes use 30 frames/sec including 60p selects.
Run from an empty edit directory containing the four new camera takes.
Usage: python /path/to/xCut.py PATH_TO_PLAYTEST [A B C] [--check]
"""
from pathlib import Path
import json, os, subprocess as sp, sys
import cv2 as cv
import numpy as np

FPS = 30
W, H = 1600, 900
ROOT = Path(__file__).resolve().parent
FF = os.environ.get('FFMPEG', 'ffmpeg')
cv.setNumThreads(3)
films = dict(A='01-The-Website', B='02-Sorry-We-Missed-You', C='03-One-Quiet-Night')
# Each triplet gives the record in, take and source in. Ranges are half open.
edits = {
'A': [
 (0,'cover',0),(81,'blind',0),(138,'black',0),
 (149,'clockface',13),(180,'tram',14),
 (214,'Phil-Ringside',82),(255,'Phil-Ringside',993),(339,'black',0),
 (349,'Fastlane-Ocean-Drive-v2',40),(372,'Fastlane-Ocean-Drive-v2',115),
 (400,'Fastlane-Ocean-Drive-v2',537),(430,'rollcamera',7),
 (474,'upwards',19),(511,'hood',0),(552,'relay',0),
 (589,'box',12),(617,'skid',12),(645,'airtime',9),
 (678,'leap',12),(708,'open',32),(739,'fern',55),
 (769,'bayflight',113),(807,'squall',30),(833,'bank',10),
 (857,'black',0),(878,'skyborne',16),(914,'rim',33),
 (951,'realbar',0),(1071,'end',0),(1170,'out',0)],
'B': [
 (0,'porch',7),(66,'afterhours',4),(123,'black',0),
 (134,'latch',4),(181,'Elsewhere-Gameplay',369),(218,'pullaway',1),
 (267,'chimes',6),(309,'Headwaters-desk',55),(354,'open',12),
 (410,'Salt-Circuit',78),(453,'box',6),(486,'skid',13),(519,'airtime',8),
 (554,'bow',6),(613,'gleam',1),(664,'sent',6),
 (709,'black',0),(723,'notice',0),(807,'blast',11),(841,'skyborne',5),
 (902,'intercept',13),(940,'pads',11),(978,'boots',14),(1019,'ink',17),
 (1074,'black',0),(1095,'end',0),(1200,'out',0)],
'C': [
 (0,'Chiefs',21),(75,'waiting',10),(146,'shibu',0),
 (183,'leap',4),(222,'leaves',9),(252,'latch',8),
 (290,'pullaway',0),(322,'rail',12),(356,'tram',12),
 (387,'neondrive',18),(418,'hood',8),(447,'relay',1),
 (476,'Elsewhere-Gameplay',1520),(505,'kicker',0),(533,'airtime',21),
 (561,'tumble',4),(599,'blind',10),(643,'squall',1),
 (711,'black',0),(734,'skyborne',25),(774,'hull',21),
 (813,'rim',24),(856,'ink',4),(903,'black',0),
 (920,'melted',6),(1000,'end',0),(1110,'out',0)]
}
captions = {
'A':[
 (0,81,'head','I put a *game* on my website.'),
 (149,209,'deck','Then I put *Melbourne* in it.'),
 (209,248,'deck','And my boxing coach.'),
 (248,302,'sub','Beat your best and I’ll buy you a coffee.'),
 (372,430,'deck','I put our *office* in it.'),
 (430,466,'sub','That’s the shot.'),
 (468,494,'sub','Look up.'),
 (951,1071,'deck','My website’s this little *button* now.')],
'B':[
 (0,66,'short','I made a *browser game* about the mail.'),
 (66,119,'deck','I sent you the *meaning of life*.'),
 (119,180,'deck','You need *four stamps* to find it.'),
 (180,267,'deck','Steal an *Altima*.'),
 (305,394,'deck','Break a *block*.'),
 (410,486,'deck','Hit an *item box*.'),
 (554,649,'deck','Pick up the *saber*.'),
 (807,865,'deck','It’s on the *moon*.'),
 (1042,1095,'sub','What did the paper say?')],
'C':[
 (0,75,'head','I made a *relaxing* browser game.'),
 (75,146,'deck','Just popping out to get the *mail*.'),
 (344,387,'sub','Little Bourke Street.'),
 (643,711,'sub','I asked for one quiet night.'),
 (833,904,'sub','Did you find what you went up there for?'),
 (923,988,'sub','Your ice has melted.')]
}
stamps = [(133,0),(187,1),(374,2),(481,3),(633,4),(709,None)]

def sources(base):
    paths={}
    for sub in ['Four-Postmarks','Look-Up/wide','Direction/Reprint/Wide']:
        paths.update((p.stem,p) for p in (base/'Film'/sub/'master').glob('*.mp4'))
    paths.update((p.stem,p) for p in base.glob('*.mp4'))
    paths.update((p.stem,p) for p in (base/'Two-Counters').glob('*.mp4'))
    for take in ['cover','realbar','waiting','melted']:
        paths[take]=Path(take+'.mp4')
    paths['notice']=paths['Elsewhere-Gameplay']
    return paths

def typeplates():
    lines=[(name+str(a),kind,s) for name in captions for a,b,kind,s in captions[name]]
    Path('copy.json').write_text(json.dumps(lines,ensure_ascii=False))
    sp.run(['node',ROOT/'x-type.cjs',Path.cwd()],check=True)
    names=[v[0] for v in lines]+['chrome','cursor','end']+['stamps'+str(i) for i in range(5)]
    return {k:cv.imread(k+'.png',cv.IMREAD_UNCHANGED) for k in names}

def ease(f):
    f = max(0,min(1,f))
    return f*f*(3-2*f)

def mix(dst,src,x=0,y=0,opacity=1.):
    h,w=src.shape[:2]
    patch=dst[y:y+h,x:x+w]
    alpha=src[:,:,3:4].astype('float32')*(opacity/255)
    patch[:]=patch+(src[:,:,:3].astype('float32')-patch)*alpha

def frame(pic,scale=1.,cx=.5,cy=.5,width=W,height=H):
    h,w=pic.shape[:2]
    k=min(w/width,h/height)/scale
    dx,dy=round(width*k),round(height*k)
    l=int(max(0,min(w-dx,w*cx-dx/2)))
    t=int(max(0,min(h-dy,h*cy-dy/2)))
    return cv.resize(pic[t:t+dy,l:l+dx],(width,height),interpolation=cv.INTER_AREA if k>=1 else cv.INTER_CUBIC)

def tab(plates,im,n,name,aim):
    canvas=np.full((H,W,3),(11,12,14),np.uint8)
    mix(canvas,plates['chrome'],192,141)
    canvas[209:893,192:1408]=frame(im,width=1216,height=684)
    if name=='A':
        u=ease((n-10)/61)
        x0,y0=aim
        x=round(1190+(192+.76*x0-1190)*u)
        y=round(435+(209+.76*y0-435)*u+70*np.sin(np.pi*u))
        mix(canvas,plates['cursor'],x-7,y-7)
    return canvas

def back(im,n,plates,aim):
    p=ease((n-15)/64)
    z=1+6.6*ease((n-31)/59)
    endx,endy=aim
    cx=960+(endx-960)*p+78*np.sin(np.pi*p)
    cy=427+(endy-427)*p
    pic=frame(im,z,1,0)
    mx,my=int(W-(W-cx)*z),int(cy*z+z*2.4)
    mix(pic,plates['cursor'],mx-7,my-7)
    return pic

def reel(name,paths,plates):
    aim={k:json.loads(Path(k+'.json').read_text())['aim'] for k in ('cover','realbar')}
    for (a,take,offset),(b,*_) in zip(edits[name],edits[name][1:]):
        c=None
        if take not in ('black','end'):
            c=cv.VideoCapture(str(paths[take]))
            if not c.isOpened(): raise FileNotFoundError(paths[take])
            speed=c.get(cv.CAP_PROP_FPS)/FPS
            # The notice is static and only open for a second in the walkthrough.
            start=round((79*FPS if take=='notice' else offset)*speed)
            c.set(cv.CAP_PROP_POS_FRAMES,start)
        try:
            for i in range(b-a):
                n=a+i
                if c is None:
                    shot=np.zeros((H,W,3),np.uint8)
                    if take=='end':
                        shot[:]=(11,12,14)
                        mix(shot,plates['end'],opacity=ease((i+1)/6)*ease((b-n)/10))
                else:
                    if not i or take!='notice':
                        if i:
                            for _ in range(round(i*speed)-round((i-1)*speed)-1):
                                c.grab()
                        ok,im=c.read()
                        if not ok: raise ValueError((name,take,n,i,start,speed))
                    if a==0:
                        shot=tab(plates,im,i,name,aim['cover'])
                    elif take=='realbar':
                        shot=back(im,i,plates,aim['realbar'])
                    elif take=='notice':
                        shot=frame(im,3.21+.08*ease(i/84),.5,.402)
                    elif take=='Elsewhere-Gameplay' and name=='B':
                        shot=frame(im,1.63,.533,.46)
                    else:
                        shot=frame(im)
                for first,last,kind,_ in captions[name]:
                    if first<=n<last:
                        y={'deck':632,'sub':720}.get(kind,0)
                        mix(shot,plates[name+str(first)],0,y)
                if name=='B':
                    for (at,count),(stop,_) in zip(stamps,stamps[1:]):
                        if at<=n<stop:
                            drop=round(15*max(0,1-(n-at)/6)**2) if count else 0
                            mix(shot,plates['stamps'+str(count)],52,34+drop)
                yield shot
        finally:
            if c is not None: c.release()

def render(name,paths,plates,check):
    total=edits[name][-1][0]
    if check:
        select=sorted(set([0]+[(a+b)//2 for (a,*_),(b,*_) in zip(edits[name],edits[name][1:])]+
                          [(a+b)//2 for a,b,*_ in captions[name]]+[total-24]))
        sheet=np.zeros((((len(select)+3)//4)*152,4*240,3),np.uint8)
        for n,shot in enumerate(reel(name,paths,plates)):
            if n not in select: continue
            idx=select.index(n)
            y,x=152*(idx//4),240*(idx%4)
            sheet[y:y+135,x:x+240]=cv.resize(shot,(240,135),interpolation=cv.INTER_AREA)
            cv.putText(sheet,str(n),(x+5,y+149),0,.41,(215,215,233),1,cv.LINE_AA)
        cv.imwrite('draft'+name+'.jpg',sheet)
        assert n+1==total
        return
    cmd=[FF,'-v','error','-y','-f','rawvideo','-s','1600x900','-pix_fmt','bgr24',
         '-framerate','30','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
         '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
         '-c:v','libx264','-threads','5','-preset','fast','-crf','16','-g','60',
         '-an',name+'.picture.mp4']
    with sp.Popen(cmd,stdin=sp.PIPE) as pipe:
        for n,shot in enumerate(reel(name,paths,plates)):
            pipe.stdin.write(memoryview(shot))
        pipe.stdin.close()
        if pipe.wait(): raise RuntimeError(cmd)
    assert n+1==total

if __name__=='__main__':
    paths=sources(Path(sys.argv[1]).resolve())
    plates=typeplates()
    for name in [k for k in sys.argv[2:] if k in films] or films:
        render(name,paths,plates,'--check' in sys.argv)
        print(name,edits[name][-1][0],'frames',flush=True)
