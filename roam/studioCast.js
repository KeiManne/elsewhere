import {atSea,boatTravel} from './deskFan.js';
import {cueCard,laptop,shoulderRig,wallpaper,sprintClock} from './studioCamera.js';
import {cityHero} from './cityHero.js';
import {grip} from './cityGags.js';
import {castMap} from './portFaces.js';
import {seat} from './sunroom.js';
import {deskSeats,bench} from './studioBench.js';
import {scenery} from './boardwalk.js';
import faces from './surfaces/pier.webp';
import portraits from './pierHeads.json' with {type:'json'};

const {min,max,sin,cos,atan2,hypot,PI,abs,acos,exp}=Math;
const clamp=a=>max(0,min(1,a));
const wrap=a=>atan2(sin(a),cos(a));
export function ease(x){const u=clamp(x);return u*u*(3-2*u)}
export function moment(t,start,end,ramp=.5){return ease((t-start)/ramp)*ease((end-t)/ramp)}
const clothing=[
 [0xce8660,0x21171a,0x191b20,0x202230,'bun','tank',.935,.872],
 [0xba7650,0x17121a,0x252332,0xdacbb1,'curl','tee',.99,.982],
 [0xd6956e,0x191418,0xede6d9,0x293c56,'parted','tee',.968,.972],
 [0xd69775,0x442a22,0x5c7883,0x241f25,'brushed','shirt',1,1.012],
 [0xbe7654,0x211b19,0xfaf3e7,0x4a413b,'parted','tee',.991,.966],
 [0xbe815d,0x211b19,0x345562,0x2f2d3a,'wave','tee',.98,1.028],
 [0xcd8e6c,0x20161b,0xf2dec3,0x472d2b,'bob','shirt',.928,.9],
 [0xb5704b,0x1c171b,0x252829,0x675c55,'brushed','shirt',.985,1.01],
 [0xce916e,0x171316,0x241d2f,0x272633,'parted','tee',.969,.973],
 [0xd19472,0x442a1a,0x1c3043,0xc9b38b,'brushed','shirt',.995,1.017]
];
export const team=[
 ...deskSeats,
 {name:'Bahar',x:-3.43,z:-8.058,yaw:PI},
 {name:'Gaurav',x:.169,z:-2.507,yaw:1.036},
 {name:'Kev',x:-.795,z:-2.981,yaw:-2.24},
 {name:'Jock',...seat(.661)}
];
function accessories(T,actor,index){
 if(index===2){
   const wire=scenery(T,actor.head);
   for(const s of [-1,1]){
     for(let j=0;j<24;j++){
       const a=j*PI/12,b=(j+1)*PI/12;
       wire.rod(s*.049+.043*cos(a),.124+.03*sin(a),-.136,s*.049+.043*cos(b),.124+.03*sin(b),-.136,.0027,0x453535)
     }
     wire.rod(s*.092,.134,-.136,s*.115,.111,.024,.004,0x62483c)
   }
   wire.box(0,.133,-.137,.018,.003,.004,0x665545);wire.finish()
 }
 if(index===1||index===8){
   const type=scenery(T,actor.body);
   type.sign(.095,.433,-.148,.096,.026,'Fastlane','#241e2a','#ffa1b2',PI,true);type.finish()
 }
}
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
   hold(s,target/width,y/height,z+.025*sin(t*1.82+i+s)-.013*click);
   a.limbs[s>0?1:0].fingers.rotation.x=-.424+.139*click
 }
}
function powTap(x){return x*x*x*x}

export function* studioCast(T,root,api,light){
 const cast=castMap(T,faces,portraits.heads);
 const company=new T.Group();company.visible=false;root.add(company);
 const members=[];
 for(const [i,p] of team.entries()){
   const [skin,hair,top,jean,style,fit,height,width]=clothing[i];
   const actor=cityHero(T,api.reduced,{cast,local:18+i,face:i,skin,hair,top,jean,style,fit,trim:top,slim:width<.92,hands:true});
   const node=actor.root;node.name=p.name;
   node.scale.set(width,height,height);node.position.set(p.x,0,p.z);node.rotation.y=p.yaw;
   company.add(node);
   accessories(T,actor,i);
   members.push({...p,...actor,i,height,width,hold:grip(T,actor),yawLook:0,tilt:0,mouth:0,listen:0});
   yield
 }
 const kev=members[8],rig=shoulderRig(T,kev),card=cueCard(T,members[9]);
 let rightSide=0;
 const screen=laptop(T,root,light),clockFace=sprintClock(T,root);
 const wallpaperAt=wallpaper(T,root,members[0],cast);
 light.cast(company);
 function perform(dt,time,x,z,beat,filming,travel,saved){
   clockFace(time);wallpaperAt(saved);
   const clock=api.reduced?0:time%26;
   const rehearsal=moment(clock,2.8,10.41,1.03)*(1-filming);
   const prank=moment(clock,12,20.7,.93)*(1-filming);
   const shut=moment(clock,16.164,19.8,.37)*(1-filming);
   screen(prank,shut);
   // The aisle is free at the end of the desk. Kev steps around the
   // lamp to pick up the shot rather than filming through a monitor.
   const step=filming,oldX=kev.x,oldZ=kev.z;
   kev.x=-.795-1.714*step;kev.z=-2.981+.923*step;
   const turn=step*2.79+(1-step)*prank*3.57;
   kev.root.position.set(kev.x,0,kev.z);
   kev.root.rotation.y=kev.yaw+turn;
   for(const a of members){
     const {root,body,head,i,name}=a,t=api.reduced?0:time+.83*i;
     const talk=api.speaker===name,look=atan2(a.x-x,a.z-z);
     const near=hypot(x-a.x,z-a.z)<1.43&&abs(wrap(look-a.yaw))<1.954;
     const watch=ease((beat-.113*((i*7)%10))/.75)*ease((7.5-beat)/1.1);
     const concern=talk||near&&!watch;
     const f=1-exp(-dt*7.1);
     a.listen+=(Number(concern)-a.listen)*f;
     a.mouth+=(api.mouth(name)-a.mouth)*(1-exp(-dt*25));
     a.update(dt,t,i===8&&dt?hypot(kev.x-oldX,kev.z-oldZ)/dt:0);
     let angle=i===8?root.rotation.y:a.yaw;
     let tilt=i<6?-.231:i===6?-.483:-.047;
     if(a.side){
       seated(a,t,.097+.045*sin(.907*t)-.142*watch,.2);
       typing(a,t,max(watch,a.listen));
       if(i===1){
         const y=.984-.114*shut;
         a.hold(-1,-.115+.043*shut,y,-.592+.078*shut,max(prank,a.listen));
         tilt-=prank*.231
       }else if(i===0){
         tilt+=prank*.141;
         a.hold(1,.185,1.105,-.48,prank*.88)
       }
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
     const turn=a.yawLook*(.377+.135*a.listen);
     body.rotation.y+=turn;
     head.rotation.y=a.yawLook-turn+.026*sin(t*1.374);
     if(a.side&&a.listen>.01){
       // Lean on the chair arm for the turn, with one hand still on the desk.
       const s=a.yawLook<0?1:-1;
       a.hold(s,s*.299/a.width,.788/a.height,-.049-.041*a.mouth,a.listen);
       a.hold(-s,-s*.236/a.width,.841/a.height,-.498,a.listen)
     }
     head.rotation.x=a.tilt-body.rotation.x+.041*a.mouth+.018*sin(1.703*t);
     head.rotation.z=.026*sin(t*.674);
     head.talk(a.mouth,.296*a.mouth+.122*a.listen,(diff-a.yawLook)*.57);
     if(i===8)rig(t,max(filming,rehearsal,prank)*(1-.39*a.listen),-.069,-.315*filming,filming>.37||rehearsal>.72||prank>.23);
     if(i===9){
       const reading=api.spokenTime(name);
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
