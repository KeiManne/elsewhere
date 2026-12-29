import {horn,tempo} from './music/chiefs.js';
import {armPose,fabric,crewCut,waves,waistcoat} from './houseShift.js';
import {cityHero} from './cityHero.js';
import {brassSection,microphone,tailoring,nightBag,regular} from './bandstand.js';

const {min,max}=Math,clamp=t=>min(1,max(0,t));

// Looking past the bar you see a profile against a pool of amber light.
// Model the drape folds so they overlap and catch the light at grazing angles.
function drape(T,root){
 const geo=new T.PlaneGeometry(2.83,2.31,196,32),pos=geo.attributes.position;
 const colours=new Float32Array(pos.count*3),amber=new T.Color(0xff930e),wine=new T.Color(0x6d0c07);
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),angle=31*x+.44*Math.sin(7*x+y)+.15*Math.sin(19*x-3*y);
   const fold=Math.sin(angle)+.32*Math.sin(2*angle);
   const slack=1-(y+1.155)/2.31;
   const drape=slack**4*(.019*Math.sin(17*x)+.014*Math.sin(39*x+.5));
   pos.setY(i,y+slack**7*(.014+.011*Math.sin(31*x+.2)));
   pos.setZ(i,.066*fold+drape);
   const beam=Math.exp(-1.29*(x+.105+.12*y)**2-1.137*(y-.038)**2);
   const edge=.44+.56*(.5+.5*Math.cos(angle-.73));
   const glow=beam**4;
   const l=(.49+1.73*beam)*edge+.126;
   colours[3*i]=wine.r*l+beam*amber.r*l+2.22*glow;
   colours[3*i+1]=wine.g*l+beam*amber.g*l+.869*glow;
   colours[3*i+2]=wine.b*l+beam*amber.b*l+.103*glow
 }
 geo.setAttribute('color',new T.BufferAttribute(colours,3));
 // The nap catches a line of warm light on each fold. Attenuate the
 // fine warp by its projected width so that it does not crawl in motion.
 const cloth=new T.Mesh(geo,new T.ShaderMaterial({
   vertexColors:true,
   vertexShader:`
     varying vec2 st;varying vec3 light;
     void main(){
       st=uv;light=color;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 st;varying vec3 light;
     float weave(float a){return sin(a)*(1.-smoothstep(.7,3.,fwidth(a)));}
     void main(){
       float crease=st.x*87.73+.44*sin(st.x*19.81+st.y*2.31-11.06)+.15*sin(st.x*53.77-6.93*st.y-23.42);
       float folds=.37+.63*smoothstep(-1.,.61,cos(crease-1.72));
       float thread=.112*weave(st.x*3231.)+.056*weave(st.y*2210.);
       float seam=1.-.49*exp(-abs(st.y-.026)*472.);
       float foot=smoothstep(.0,.157,st.y)*smoothstep(0.,.096,1.-st.y);
       vec3 cloth=light*mix(vec3(.541,.29,.263),vec3(.969,1.,1.03),folds);
       cloth*=seam*(.21+.79*foot)*(.95+thread+.044*sin(923.*st.x+sin(9.*st.y)));
       gl_FragColor=vec4(cloth,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 cloth.position.set(-2.03,2.082,-3.224);root.add(cloth)
}

// A low stacked heel under the laced uppers. Both are joined to the
// player's ankle batch so the sole follows the foot without another draw.
function oxfords(shoe,{cut,cord}){
 const hide=0x3b2620,sole=0x1d1312,edge=0x815436;
 cut(shoe,hide,[[.097,.061,.067],[.046,.063,.083],[.029,.066,.095,-.009],
   [.01,.065,.116,-.028],[-.009,.069,.149,-.058],[-.023,.072,.158,-.067],
   [-.047,.075,.16,-.069],[-.056,.073,.157,-.069],[-.057,.076,.161,-.069,0,edge],
   [-.061,.076,.161,-.069,0,edge],[-.064,.076,.162,-.069,0,sole],
   [-.073,.075,.161,-.069,0,sole],[-.074,.002,.003,-.069,0,sole]],0,24);
 cut(shoe,sole,[[-.068,.063,.068,.024],[-.088,.062,.066,.022],[-.09,.058,.065,.022],[-.091,.001,.002,.022]],0,18);
 cut(shoe,sole,[[-.069,.074,.104,-.125],[-.088,.071,.1,-.125],[-.091,.061,.088,-.124],[-.092,.001,.002,-.124]],0,22);
 for(let i=0;i<4;i++){
   const z=-.094-i*.017,y=.045-.009*i;
   cord(shoe,0x211618,.0026,[[-.033,y-.013,z],[0,y-.002,z-.007],[.033,y-.017,z-.014]])
 }
}

export function* lateSet(T,scene,still,cast){
 drape(T,scene);
 const key=new T.PointLight(0xffd7a6,.485,2.48),back=new T.PointLight(0xffb261,2.55,2.33);
 const rain=new T.PointLight(0x7ab5ed,2.58,3.71);
 key.position.set(2.742,1.16,-.947);back.position.set(-1.72,2.84,-3.081);
 rain.position.set(3.607,1.867,-2.78);scene.add(key,back,rain);
 const feet=new T.Group();
 feet.position.set(-2.21,.947,-2.79);feet.rotation.y=-.16;scene.add(feet);
 // Use the same joints and fitted head as the people listening. Leave the
 // front of the jacket dark, with light along the side facing the curtain.
 const soloist=cityHero(T,still,{
   local:2,face:2,cast,skin:0x805644,hair:0x211815,style:'crop',fit:'suit',shades:true,
   hands:true,articulated:true,shoes:oxfords,top:0x302333,trim:0x7f3837,jean:0x28222e,
   tailor(fitting){
     tailoring(fitting,0x302333,true);
     const {head,cut,oval,cord,batches}=fitting;
     const felt=0x241e27,{p}=batches.get(head),first=p.length;
     cut(head,felt,[[.322,.006,.006],[.318,.07,.092],[.308,.113,.134],
       [.286,.118,.142],[.211,.126,.148],[.179,.128,.153],[.177,.182,.193],
       [.172,.182,.194],[.169,.178,.19],[.175,.121,.141],[.185,.086,.097]],0,52);
     cut(head,0x171116,[[.224,.126,.151],[.22,.129,.153],[.183,.13,.156],[.18,.127,.155]],0,44);
     for(let k=first;k<p.length;k+=3){
       const x=p[k],y=p[k+1],z=p[k+2];
       p[k+1]+=.132*z+.035*x+(y<.193?x*x*.68:0)-Math.exp(-x*x*694-z*z*145)*clamp((y-.282)*38)*.027
     }
     oval(head,0xbc8d4b,.129,.211,-.036,.004,.008,.009);
     cord(head,0xb48f65,.002,[[.091,.132,-.116],[.108,.134,-.067],[.115,.132,.008]])
   }
 });
 yield;
 const {root,body,head,limbs}=soloist;
 fabric(T,soloist);
 root.rotation.y=-Math.PI*.5;root.scale.setScalar(.948);feet.add(root);
 head.scale.set(.843,.855,.87);
 const hornBody=new T.Group(),elbows=new T.Group();
 body.add(elbows);elbows.add(hornBody);
 hornBody.position.set(-.136,-.622,0);
 const buckle=new T.Vector3(),collar=new T.Vector3(.069,.554,-.114);
 const up=new T.Vector3(0,1,0),reach=armPose(T);
 const sling=new T.Mesh(new T.CylinderGeometry(.005,.005,1,6),new T.MeshStandardMaterial({color:0x3a2922}));
 body.add(sling);
 const target=new T.Vector3(),tip=new T.Vector3(.103,.6245,0);
 const grip=new T.Quaternion(),turn=new T.Quaternion(),angle=new T.Euler();
 // Joint targets follow the key stacks, including when the horn comes
 // away from his mouth to make room for the record.
 function play(t,beat,note,rest){
   const sway=still?0:.041*Math.sin(beat*Math.PI*.5)+.023*Math.sin(beat*Math.PI);
   soloist.update(0,t,0);
   root.position.y=.004;
   body.rotation.set(-.08+sway+.75*note-.161*rest,.104+.7*sway-.331*rest,.47*sway);
   head.rotation.set(-.13+.33*note-.218*rest,0,.083+.04*rest);
   head.talk(.048,.022,0);
   elbows.rotation.set(.51*rest,.5*Math.PI,-.162+sway+.28*note-.7*rest,'YZX');
   // The reed rolls with the horn. Pivot it at the seam between his lips,
   // then lower it towards the strap when the turntable takes over.
   target.copy(tip).add(hornBody.position).applyQuaternion(elbows.quaternion);
   elbows.position.set(-.002,.051,-.116).multiply(head.scale).applyQuaternion(head.quaternion).add(head.position).sub(target);
   elbows.position.y-=.144*rest;
   elbows.position.z-=.076*rest;
   for(const limb of limbs){
     const {s,fingers,thumb,hip,knee,shoe}=limb;
     hip.position.y=.98+.004*s;
     hip.rotation.set(.095-.15*s,0,.128*s);
     knee.rotation.set(-.14,0,0);
     shoe.rotation.set(.045+.15*s,-s*.24,-.128*s);
     target.set(.124,s===1?.196:.387,s===1?.085:-.102).add(hornBody.position).applyQuaternion(elbows.quaternion).add(elbows.position);
     grip.setFromEuler(angle.set(Math.PI*.5,s*.27,.05,'YXZ'));
     reach(limb,target,grip);
     thumb.rotation.set(0,s*.741,-s*.989,'ZXY');
     fingers.rotation.z=-s*(.446+.072*Math.sin(beat*8.4+s)*min(1,note*7))
   }
   buckle.set(.275,.302,.01).add(hornBody.position).applyQuaternion(elbows.quaternion).add(elbows.position);
   sling.position.copy(collar).lerp(buckle,.5);buckle.sub(collar);
   sling.scale.y=buckle.length();sling.quaternion.setFromUnitVectors(up,buckle.normalize())
 }
 // The neck, keys and the flare of the bell are fixed to his hands.
 brassSection(T,hornBody);
 microphone(T,feet);
 const bag=nightBag(T,scene);
 // Seated listeners use the same collision footprint as the stools.
 yield;
 const listeners=[],seats=[
   [-3.72,.21,-.34,0x72382d,0x885032,'crop'],
   [3.455,-1.316,1.914,0x222837,0xd09978,'crop'],
   [3.455,-.439,1.241,0x32524c,0xb17c65,'brushed']
 ];
 for(const [i,[x,z,yaw,top,skin,style]] of seats.entries()){
   const face=[5,6,9][i];
   const guest=cityHero(T,still,{hands:true,articulated:true,shoes:oxfords,local:face,cast,face,skin,
     crown:[null,crewCut,waves][i],hair:[0x4a3b35,0x7b5c41,0x564e45][i],style,
     fit:i===1?'suit':'shirt',top,trim:0xaa7230,jean:0x221929,
     waistcoat:i===1?(t,body,batch,kit)=>waistcoat(t,body,batch,kit,true):null,
     tailor:i===1?f=>{tailoring(f,top,false);wristwatch(f)}:i===0?regular:null});
   fabric(T,guest);
   guest.head.scale.set(i===1?.823:.838,i===1?.893:.87,.858);
   if(i===1)guest.head.position.y+=.014;
   guest.root.position.set(x,i?.163:.457,z);guest.root.rotation.y=yaw;scene.add(guest.root);
   if(!i)guest.limbs[1].arm.scale.setScalar(1);
   listeners.push(guest);
   yield
 }
 let rest=0,gap=0,look=0,answer=0,nodBack=0,warmth=0,groove=0;
 const pluck=new T.Vector3(),curl=new T.Quaternion();
 const dial=new T.Quaternion().setFromEuler(new T.Euler(1.43,1.276,2.133,'YZX'));
 return (dt,t,onBreak,solo,ren,jam)=>{
   const beat=t*tempo/60;
   rest+=(Number(onBreak)-rest)*(still?1:1-Math.exp(-dt*(onBreak?5.5:13)));
   const jamPulse=still||!jam?0:jam.pulse;
   const jamAns=still||!jam?0:jam.answering*(.55+.45*(jam.quality||0));
   const jamEnergy=still||!jam?0:jam.energy;
   const targetWarm=Math.min(1,jamPulse*.65+jamEnergy*.48+jamAns*.88);
   warmth+=(targetWarm-warmth)*(still?1:1-Math.exp(-dt*7.5));
   groove+=(Math.max(jamEnergy*.75,jamAns)-groove)*(still?1:1-Math.exp(-dt*4.5));
   // Warm the bandstand and bar lamps when a clean phrase or horn reply carries the room.
   const glowBeat=still?0:(.5+.5*Math.sin(beat*Math.PI*2))*jamAns*.38;
   back.intensity=2.55+warmth*1.85+glowBeat*1.1;
   key.intensity=.485+warmth*.78+jamPulse*.45;
   rain.intensity=2.58-warmth*.38;
   const note=(still?.35:solo??horn(beat))+jamAns*.18;
   play(t,beat,note*(1-rest),rest);
   if(jamAns>.05&&!onBreak&&!still){
     // Lean gently towards the bar and give an appreciative nod as he answers your phrase.
     const replyNod=jamAns<.28?Math.sin((1-jamAns/.28)*Math.PI)*.14:0;
     body.rotation.y+=.14*jamAns;
     head.rotation.x+=replyNod
   }
   // During a long rest the man in the suit leans over. His friend
   // turns a beat later and nods. A short breath never starts the exchange.
   gap=!still&&!onBreak&&note<.015?gap+dt:0;
   look+=(Number(gap>.51&&gap<3.51)-look)*(1-Math.exp(-dt*(gap>.51?4.2:2.9)));
   answer+=(Number(gap>1.21&&gap<3.22)-answer)*(1-Math.exp(-dt*(gap>1.21?4.3:2.58)));
   nodBack+=(answer*Math.exp(-(((gap-2.27)*5.9)**2))-nodBack)*(1-Math.exp(-dt*16));
   const age=ren.second;
   const beatAt=(a,b)=>T.MathUtils.smoothstep(age,a,b);
   const steal=beatAt(.045,.54)*(1-beatAt(1.589,2.13));
   scene.userData.rightHand.value=1-Math.min(1,steal*5);
   const across=beatAt(0,.475)*(1-beatAt(.716,1.22));
   const down=beatAt(1.106,1.53)*(1-beatAt(1.66,2.13));
   const hit=age-1.94;
   bag.rotation.x=still||hit<0||hit>1?0:-.069*Math.exp(-hit*5.5)*Math.sin(hit*20);
   // A carriage rattles past. Only one of the pair has a train to catch.
   const front=still?-250:scene.userData.localTrain.value;
   const trainAt=(a,b)=>T.MathUtils.smoothstep(front,a,b);
   const check=trainAt(8,16)*(1-trainAt(28,37));
   const glanceDown=trainAt(11,18)*(1-trainAt(26,33));
   listeners.forEach((guest,i)=>{
     const nod=still?0:Math.sin(beat*6.283-.61+i*2.1)*(1+groove*.95);
     const lean=still?0:Math.sin(t*(1.597-i*.077)+i*2.1);
     // The pair on the window bench exchange a glance when the record starts.
     const glance=i===1?.44:i===2?-.47:0;
     guest.update(dt,t+i,0);guest.seat(1);
     const turnTo=i===1?look*(1-check):i===2?-answer:0;
     const agree=i===2?nodBack:0;
     const jamTurn=groove*(i===0?-.22:i===1?-.18:.24)*(1-check);
     guest.body.rotation.x=(i===1?-.052:i===2?-.287:-.235)+.027*lean-.146*Math.max(0,turnTo)-.042*groove;
     guest.body.rotation.z=.046*lean-.081*turnTo;
     guest.body.rotation.y+=.173*turnTo+jamTurn*.45;
     const listen=i===1?rest*(1-check):rest;
     guest.head.talk(0,Math.max(i?.41*answer:0,groove*.52),.58*turnTo+glance*listen+jamTurn);
     guest.head.rotation.set((i===1?-.076:i===2?.09:-.025)+(i===1?.019:.053)*nod+.174*listen-.191*agree,
       (i===2?-.102:0)+.113*lean+(.15+glance)*listen+.784*turnTo+jamTurn,.052-.119*turnTo);
     if(i===1){
       guest.body.rotation.x-=.074*check;
       // Rotate about the base of the skull above the chin. Pulling
       // the chin in keeps the nape continuous when he looks down.
       guest.head.position.set(0,.67+.01*glanceDown,-.035+.046*glanceDown);
       guest.head.rotation.y+=.46*trainAt(4,9)*(1-trainAt(10,16));
       guest.head.rotation.z-=.097*glanceDown
     }
     if(!i){
       guest.body.rotation.x-=.261*across;
       guest.body.rotation.y+=.285*across;
       guest.body.rotation.z-=.273*across+.383*down;
       guest.head.rotation.y-=.59*steal;
       guest.head.rotation.x-=.181*steal
     }
     for(const limb of guest.limbs){
       const {s,fingers,thumb,hip,knee,shoe}=limb;
       hip.rotation.x=i?1.32+.006*s-.005:1.115+.004*s;knee.rotation.x=i?-1.585:-2.005-.004*s;shoe.rotation.x=i?.28:.886;
       // The near hand rests on the table, the other on a knee. The
       // bar seat has both hands on the timber, either side of the matches.
       const kneeRest=i>0&&s===(i===1?1:-1);
       const takes=!i&&s>0?steal:0;
       const raise=i===1&&kneeRest?check:0;
       if(kneeRest)target.set(s*.193-.169*raise,.512+.418*raise,-.178-.274*raise-.077*Math.sin(Math.PI*raise));
       else{
         if(i===1)target.set(3.073,.7828,-1.021);
         else if(i===2)target.set(3.061,.7745,-.642);
         else target.set(s===1?-3.433:-3.819,s===1?1.115:1.111,-.283);
         if(!i&&s<0)target.y+=.003+.002*across+.003*down;
         if(takes>0){
           const arc=Math.sin(Math.PI*takes);
           pluck.set(.095,.091,.069).applyAxisAngle(up,-1.64).add(ren.last.position);
           pluck.y=Math.max(pluck.y,.962);
           target.lerp(pluck,takes);
           target.y+=arc*(age<1?.063:.173);
           target.z+=arc*.113;
           if(age>1)target.z+=.082*arc
         }
         target.sub(guest.root.position).applyQuaternion(turn.copy(guest.root.quaternion).invert())
       }
       turn.copy(guest.body.quaternion).invert();
       target.sub(guest.body.position).applyQuaternion(turn).divide(guest.body.scale);
       grip.setFromEuler(angle.set(Math.PI*.5,kneeRest?.27*s:0,s*Math.PI*.5,'YZX'));
       if(raise)grip.slerp(dial,raise);
       if(takes>0)grip.slerp(curl.setFromEuler(angle.set(Math.PI*.5,-1.64-guest.root.rotation.y,0,'YZX')),takes);
       reach(limb,target,turn.multiply(grip),-.74*raise);
       const closed=T.MathUtils.smoothstep(takes,.825,1);
       thumb.rotation.set(0,s*(.115+.604*takes),-1.52*takes,'ZXY');
       // He marks the backbeat with his fingertips, keeping his wrist
       // at rest. Lift on the offbeat, land on two and four.
       const off=(beat+1)%2;
       const tap=i===2&&!still?Math.max(1-rest,groove)*T.MathUtils.smoothstep(off,1.47,1.82)*(1-T.MathUtils.smoothstep(off,1.82,2)):0;
       const curlAtRest=(i===2?.033+(.195+.07*groove)*tap:!i&&s<0?-.064:-.078)+.006*nod;
       fingers.rotation.z=s*(kneeRest?-.339-.233*raise:curlAtRest)*(1-closed)-.449*closed
     }
     if(i===1&&glanceDown){
       // Aim from the eyes, not the neck. The sleeve, breathing and the
       // turn of the torso all change the angle of the dial each time.
       const {head,body}=guest,rot=head.rotation;
       const mark=guest.limbs[1].wrist.localToWorld(target.set(.042,0,0));
       body.worldToLocal(mark).sub(head.position);
       const pitch=Math.asin(mark.y/mark.length())-Math.asin(head.scale.y*.117/mark.length());
       rot.set(rot.x+glanceDown*(pitch-rot.x),rot.y-glanceDown*(Math.atan2(mark.x,-mark.z)+rot.y),rot.z,'YXZ')
     }
   })
 }
}

function wristwatch({limbs,batches,cut,oval,box}){
 const {wrist,elbow}=limbs[1],brass=0xc18a43,enamel=0x11212b,cream=0xf6e5c6;
 // Pull back the left sleeve enough to leave the whole dial visible.
 const {p}=batches.get(elbow);
 for(let i=1;i<p.length;i+=3)if(p[i]<-.111)p[i]+=.034*Math.min(1,(-p[i]-.111)/.115);
 cut(elbow,0xb97f5c,[[-.206,.036,.039],[-.23,.035,.036],[-.257,.031,.033],[-.277,.028,.034]],0,24);
 cut(wrist,0x462722,[[.012,.03,.036],[.011,.032,.037],[-.008,.032,.037],[-.009,.029,.035]],0,24);
 oval(wrist,brass,.033,0,0,.008,.024,.024);
 oval(wrist,enamel,.038,0,0,.004,.021,.021);
 for(let h=0;h<12;h++){
   const a=h*Math.PI/6;
   box(wrist,cream,.041,.017*Math.cos(a),.017*Math.sin(a),.001,h%3?.002:.004,.001,0,a)
 }
 box(wrist,brass,.042,.004,-.003,.001,.011,.002,0,-.62);
 box(wrist,cream,.043,.005,.005,.001,.016,.001,0,.76);
 oval(wrist,brass,.043,0,0,.0015,.002,.002)
}
