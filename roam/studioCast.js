import {atSea,boatTravel} from './deskFan.js';
import {cueCard,laptop,lunchFork,shoulderRig,wallpaper,sprintClock} from './studioCamera.js';
import {cityHero} from './cityHero.js';
import {grip} from './cityGags.js';
import {propHand} from './studioHands.js';
import {castMap} from './portFaces.js';
import {seat} from './sunroom.js';
import {deskSeats,bench} from './studioBench.js';
import faces from './surfaces/pier.webp';
import portraits from './pierHeads.json' with {type:'json'};
import {hairCut} from './studioHair.js';
import {wardrobe} from './studioWardrobe.js';

const {min,max,sin,cos,atan2,hypot,PI,abs,acos,exp}=Math;
const clamp=a=>max(0,min(1,a));
const wrap=a=>atan2(sin(a),cos(a));
export function ease(x){const u=clamp(x);return u*u*(3-2*u)}
export function moment(t,start,end,ramp=.5){return ease((t-start)/ramp)*ease((end-t)/ramp)}
const irises=[0x423027,0x40291b,0x493125,0x37201a,0x637371,0x40281f,0x4f3023,0x40271c,0x382720,0x594537];
// Front views keep the photographed eye colour. Only redirect a gaze
// if the source was looking away, or the glasses obscured the pupil.
const retouch=[.94,.82,.16,.07,.388,.41,.12,.124,.143,.032];
const clothing=[
 [0xbb8268,0x25181b,0x15141a,0x202230,'tucked','tank',.948,.902],
 [0xb7805f,0x140f13,0x17151a,0xdacbb1,'tucked','tee',1.01,.961],
 [0xbe896e,0x191418,0xf5f1ee,0x293c56,'tucked','tee',.984,.962],
 [0xcd957d,0x101016,0xeee9e3,0x241f25,'field','tee',.998,1.033],
 [0xc99577,0x141318,0xe8e8e3,0x4a413b,'tucked','tee',1.014,.997],
 [0xbe815d,0x171519,0x14161c,0x31323a,'tucked','tee',.974,.96],
 [0xb67a65,0x1f161a,0xf9f6ef,0x472d2b,'tucked','blouse',.942,.9],
 [0xc1855f,0x171514,0x1a1b20,0x675c55,'tucked','tee',.988,1.035],
 [0xb58669,0x0e0d12,0x14131c,0x272633,'tucked','tee',.965,.998],
 [0xb07356,0x2b1b17,0x17161a,0xb9ac9b,'tucked','training',1.021,1.057]
];
export const team=[
 ...deskSeats,
 {name:'Bahar',x:-3.43,z:-8.058,yaw:PI},
 {name:'Gaurav',x:.169,z:-2.507,yaw:1.036},
 {name:'Kev',x:-.795,z:-2.981,yaw:-2.24},
 {name:'Jock',...seat(.661)}
];
// Place the soles beneath the desk. The driving animation normally
// reaches for pedals, which are much further away than the chair legs.
function seated(a,t,lean,relax){
 const {height,body,pelvis,limbs}=a;
 const sway=sin(t*.96);
 const hip=(a.i===9?.624:.617)/height;
 for(const group of [pelvis,body]){
   group.position.set(0,hip,0);group.rotation.set(0,0,0)
 }
 body.rotation.set(-lean+.005*sin(t*1.96),.065*sway,.017*sin(t*.73));
 body.position.y+=.003*sin(t*2.036);
 for(const {s,hip:thigh,knee,shoe} of limbs){
   const drop=hip-.096,reach=(.438+.038*s+.166*relax)/height;
   const angle=atan2(reach,drop),k=acos(clamp(hypot(reach,drop)/.914));
   thigh.position.set(.102*s,hip,0);
   thigh.rotation.set(angle+k,-s*(.08+.162*relax),.054*s,'YXZ');
   knee.rotation.x=-2*k;shoe.rotation.x=k-angle;
   shoe.rotation.y=-s*(.068+.11*relax);shoe.rotation.z=-.054*s
 }
}
function typing(a,t,rest){
 const {hold,height,width,i}=a,z=-(Math.abs(a.x-bench.x)-.679)/height;
 for(const s of [-1,1]){
   const hand=s===-1&&i%2;
   const active=moment((t+.452*i)%8,1.1,5.212,.58)*(1-rest);
   const click=active*powTap(sin(t*15.29+i+2.29*s));
   const y=bench.height+.082+.009*click+.038*rest;
   const target=s*.103+.044+(hand?-.084*active:0)+.017*sin(t*2.82+s);
   const arm=a.limbs[s>0?1:0];
   // Roll the palm down so the four fingertips span the key row.
   hold(s,target/width,y/height,z+.091+.025*sin(t*1.82+i+s)-.013*click,1,arm.flat);
   arm.fingers.rotation.x=-.083+.062*click;
   arm.fingers.rotation.z=-s*(.297+.142*click)
 }
}
function powTap(x){return x*x*x*x}

export function* studioCast(T,root,api,light){
 const cast=castMap(T,faces,portraits.heads,portraits.columns,portraits.rows);
 const company=new T.Group();company.visible=false;root.add(company);
 const members=[],eye=new T.Vector3();
 for(const [i,p] of team.entries()){
   const [skin,hair,top,jean,style,fit,height,width]=clothing[i];
   const actor=cityHero(T,api.reduced,{cast,local:18+i,face:i,crown:hairCut(i),crop:[0,4,5,8,9].includes(i)?i===0?.38:1:0,portrait:true,width:i===9?1.087:i===8?1.025:1,iris:irises[i],retouch:retouch[i],skin,hair,top,jean,style,fit,trim:top,slim:width<.92,hands:true,
     palm:(wrist,s)=>propHand(T,i,s,skin,wrist),tailor:parts=>wardrobe(T,parts,i,hair,top,skin)});
   const node=actor.root;node.name=p.name;
   if(p.side)for(const arm of actor.limbs){
     arm.flat=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,arm.s*1.524,'ZXY'))
   }
   actor.head.rotation.order='YXZ';
   node.scale.set(width,height,height);node.position.set(p.x,0,p.z);node.rotation.y=p.yaw;
   company.add(node);
   members.push({...p,...actor,i,height,width,hold:grip(T,actor),yawLook:0,tilt:0,mouth:0,listen:0,check:0});
   yield
 }
 const kev=members[8],rig=shoulderRig(T,kev),card=cueCard(T,members[9]),fork=lunchFork(T,members[0]);
 let rightSide=0,prank=0;
 light.cast(company);
 // Keep the crew's props with them during shader preparation on the stairs.
 const lid=laptop(T,company,light),clockFace=sprintClock(T,company);
 const wallpaperAt=wallpaper(T,company,members[0],cast,lid);
 function perform(dt,time,x,z,beat,filming,travel,saved,call){
   clockFace(time);
   const clock=api.reduced?0:time%26;
   const rehearsal=moment(clock,2.8,10.41,1.03)*(1-filming);
   wallpaperAt(saved,call);
   const sharing=call.phase==='share',back=call.phase==='back',cue=call.time;
   const filmGrace=call.phase==='fork'?ease((cue-.71)/.94):sharing?1-ease(cue/1.48):0;
   prank=api.reduced?0:prank+(filmGrace-prank)*(1-exp(-dt*8));
   const shut=api.reduced?0:sharing?ease((cue-2.082)/.238):back?1-ease(cue/.66)*.91:0;
   const reach=api.reduced?0:sharing?ease((cue-1.548)/.49):back?1-ease((cue-.744)/.39):0;
   lid.rotation.x=-.262+shut*1.833;
   // The aisle is free at the end of the desk. Kev steps around the
   // lamp to pick up the shot rather than filming through a monitor.
   const step=filming,oldX=kev.x,oldZ=kev.z;
   kev.x=-.795-1.714*step;kev.z=-2.981+.923*step;
   const turn=step*2.79+(1-step)*prank*3.57;
   kev.root.position.set(kev.x,0,kev.z);
   kev.root.rotation.y=kev.yaw+turn;
   for(const a of members){
     const {root,body,head,i,name}=a,t=api.reduced?0:time+.83*i;
     const talk=api.speaker===name,reading=talk?api.spokenTime(name):-1;
     const showing=i===0&&call.phase==='fork'&&!api.reduced&&api.motion.amount;
     const look=showing?-2.13+ease((cue-.922)/.423)*.559:atan2(a.x-x,a.z-z);
     const near=hypot(x-a.x,z-a.z)<1.43&&abs(wrap(look-a.yaw))<1.954;
     const watch=ease((beat-.113*((i*7)%10))/.75)*ease((7.5-beat)/1.1);
     const presenting=i===1&&(sharing||back);
     // Jackson hears the lid from one desk over. He watches Anish come
     // back on the call, then goes back to work before Anish looks over.
     const turnBack=i===3&&!api.reduced?(sharing?ease((cue-2.37)/.45):back?1-ease((cue-1.64)/.44):0):0;
     const concern=!presenting&&(showing?cue<1.26:talk||near&&!watch);
     const f=1-exp(-dt*7.1);
     a.listen+=(Number(concern)-a.listen)*f;
     a.mouth+=(api.mouth(name)-a.mouth)*(1-exp(-dt*25));
     a.update(dt,t,i===8&&dt?hypot(kev.x-oldX,kev.z-oldZ)/dt:0);
     if(i!==8)root.rotation.y=a.yaw;
     let angle=root.rotation.y;
     let tilt=i<6?-.231:i===6?-.483:-.047;
     if(a.side){
       const lean=presenting?.284*reach+(back?.117*moment(cue,.778,4.22,.7):0):0;
       seated(a,t,.097+.045*sin(.907*t)-.142*watch+lean,.2);
       if(showing){
         // She shrugs with the fork, then drops that shoulder as she
         // turns her chair and points at what happened to the display.
         body.rotation.z+=.071*moment(cue,.091,.811,.301)-.048*moment(cue,.86,1.72,.34)
       }
       typing(a,t,presenting?1:max(watch,a.listen,turnBack));
       if(i===1){
         // Track the outer edge of the lid through its actual hinge arc.
         const hinge=lid.rotation.x;
         if(presenting){
           // The near hand clears the keyboard before the lid comes down.
           a.hold(-1,-.239,.857,-.389,1,a.limbs[0].flat);
           a.limbs[0].fingers.rotation.z=.284;
           const height=.853+.234*cos(hinge)*reach+.283*reach*(1-reach);
           const along=-.387+(-.248+.234*sin(hinge))*reach;
           a.hold(1,.124,height/a.height,along/a.height,1,a.limbs[1].flat);
           a.limbs[1].fingers.rotation.z=-.374
         }
         tilt-=prank*.231;
         if(presenting){
           tilt=-.452-.197*shut+(sharing?.368*moment(cue,.56,1.883,.297):.151);
           angle+=sharing?.41*moment(cue,.679,1.951,.379):.057*sin(cue*3)
         }
       }
       if(turnBack){angle+=1.49*turnBack;tilt+=.394*turnBack}
       if(i===2||i===4)angle+=.453*filming;
     }else if(i===9){
       seated(a,t,-.111,1);
       tilt-=.322*(1-rehearsal);
     }
     if(i===6){
       const show=max(moment(clock,7.31,11.35,1.13)*(1-filming),moment(travel,.35,3.47,.832));
       body.rotation.x-=.714*show;
       a.hold(-1,-.042,1.017,-.742,show);
       a.hold(1,.379,.888,-.486,show);
       tilt-=.386*show
     }
     if(i===7){
       const lift=moment(clock,4.38,8.67,.7);
       a.hold(1,.292+.082*sin(3.04*t),1.492+.131*sin(3.3*t),-.384,lift)
     }
     if(i===8)tilt-=.344*filming;
     if(a.side&&travel>0){
       const zBoat=atSea(boatTravel(travel));
       const follow=moment(travel,.13,3.461,.426);
       angle+=wrap(atan2(a.x-bench.x,a.z-zBoat)-angle)*follow*.71;
       tilt-=.128*follow
     }
     if(watch){
       const screen=atan2(a.x-6.22,a.z+3.9);
       angle+=wrap(screen-angle)*watch;tilt+=(.163-tilt)*watch
     }
     angle+=wrap(look-angle)*a.listen;
     tilt+=((i<6||i===9?.172:-.059)-tilt)*a.listen;
     const limit=1.54+(i===8||i===9?.19:1.132)*a.listen;
     const diff=max(-limit,min(limit,wrap(angle-root.rotation.y)));
     const change=1-exp(-dt*9.6);
     a.yawLook+=(diff-a.yawLook)*change;
     a.tilt+=(tilt-a.tilt)*change;
     // Let the office chairs swivel. For the people on their feet,
     // spread a look back over feet, spine and neck.
     const turn=a.yawLook*(.397+(i===6?.312:.181)*a.listen);
     const pivot=turn*(a.side?.41:i===6||i===7?.58:0);
     root.rotation.y+=pivot;
     body.rotation.y+=turn-pivot;
     head.rotation.y=a.yawLook-turn+.026*sin(t*1.374);
     if(a.side&&a.listen>.01){
       // Lean on the chair arm for the turn, with one hand still on the desk.
       const s=a.yawLook<0?1:-1;
       a.hold(s,s*.299/a.width,.788/a.height,-.049-.041*a.mouth,a.listen);
       a.hold(-s,-s*.236/a.width,.841/a.height,-.498,a.listen)
     }
     head.rotation.x=a.tilt-body.rotation.x+.041*a.mouth+.018*sin(1.703*t);
     head.rotation.z=.026*sin(t*.674);
     if(a.listen>.01){
       // Match the player's actual eye height, even from the low couch.
       // Solve in torso space so the head stays level as the shoulders turn.
       if(showing)eye.set(-4.35,1.332-.214*ease((cue-.922)/.423),-2.583-.958*ease((cue-.922)/.423));
       else eye.set(x,1.596,z);
       body.worldToLocal(company.localToWorld(eye)).sub(head.position);
       const pitch=atan2(eye.y-.107,hypot(eye.x,eye.z));
       const gaze=atan2(-eye.x,-eye.z),r=head.rotation;
       r.x+=(max(-.36,min(.483,pitch))-r.x+.029*a.mouth)*a.listen;
       r.y+=max(-.48,min(.48,wrap(gaze-r.y)))*a.listen;
       r.y=max(-1.19,min(1.19,r.y))
     }
     if(i===0)fork(call.phase==='fork'&&!api.reduced?moment(cue,0,2.046,.242):0,cue);
     // Jock notices the cue card is upside down. Kev checks the fan.
     // Ease back to the player even when the line ends early.
     let glance=api.reduced?0:.163*sin(.84*t)+.128*sin(t*2.43);
     const check=api.reduced?0:i===9?moment(reading,1.15,2.66,.42):i===8&&!saved?moment(reading,1.26,2.62,.39):0;
     a.check+=(check-a.check)*change;
     if(i===8||i===9){
       const turn=i===9?.036:-.216;
       head.rotation.y+=turn*a.listen+(i===9?-.062:-.432)*a.check;
       head.rotation.x-=(i===9?.526:.231)*a.check;
       head.rotation.z+=(i===9?-.094:.042)*a.check;
       glance=glance*.56+a.listen*(i===9?-.108:.265)+(i===9?.11:-.32)*a.check
     }else if(a.listen)glance*=1-.82*a.listen;
     // The vowels move the jaw. The glance at the monitor leads the turn,
     // and the brow drops when Anish realises everyone can see the slide.
     let expression=.056*a.listen+.51*turnBack+(i===9?.264*moment(reading,2.7,4.1,.52):0);
     let gaze=(diff-a.yawLook)*.57+glance,blink;
     if(showing){
       const point=ease((cue-.787)/.116);
       gaze=.048-.863*point;
       expression=-.87+.31*moment(cue,.21,.839,.24);
       head.rotation.z-=.059*moment(cue,.18,1.33,.46);
       blink=.135+.865*moment(cue,.892,1.036,.069)
     }else if(presenting&&!api.reduced){
       expression=sharing?.64*moment(cue,.541,1.684,.24)-.31*reach:-.31+.38*ease(cue/1.262);
       gaze=sharing?.81*moment(cue,.607,1.631,.135)-.162:.187*moment(cue,2.133,3.486,.207);
       blink=moment(cue,sharing?1.684:.53,sharing?1.846:.68,.07)
     }
     head.express(dt,api.spokenLine,reading,(showing?.83:1)*a.mouth,expression,gaze,i===9?.58*moment(reading,2.69,4.21,.61):0,blink);
     if(i===8){
       // Cradle the camera between takes and turn it with his chest.
       // He checks the viewfinder, then lowers it enough for eye contact.
       const rolling=max(filming,rehearsal,prank);
       const lift=rolling*(1-a.listen)+(.554+.112*a.check)*a.listen;
       rig(t,lift,-.069,-.315*filming,filming>.37||rehearsal>.72||prank>.23,turn)
     }
     if(i===9){
       const flip=reading<0?moment(clock,8.24,11.11,.654):ease((reading-2.71)/.681);
       rightSide+=(flip-rightSide)*change;
       card(t,max(rehearsal,a.listen),1-rightSide)
     }
   }
 }
 function clear(x,z){
   for(const a of members)if(!a.side&&a.i!==9&&hypot(x-a.x,z-a.z)<.479)return false;
   return true
 }
 return {members,perform,clear,company}
}
