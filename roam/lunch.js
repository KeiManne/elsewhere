import {scenery} from './boardwalk.js';
import {takeaway} from './bento.js';
import {lunch,lunchKey} from './encounters.js';
import {carts} from './pushcart.js';
import {grip} from './cityGags.js';

const {PI,max,min,hypot,exp}=Math;
const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t));

function phone(T,cook){
 const phone=new T.Group(),rim=scenery(T,phone,new T.MeshStandardMaterial({roughness:.39}));
 rim.box(0,0,0,.081,.151,.011,0x33302e);
 rim.box(0,.001,-.006,.076,.145,.003,0xddd4bd);
 for(const [x,y] of [[-.023,.057],[-.023,.035],[-.003,.046]])rim.tube(x,y,-.008,x,y,-.013,.018,0x080716);
 rim.finish();phone.position.set(-.026,.018,-.017);phone.visible=false;
 cook.limbs[1].wrist.add(phone);
 return phone
}

export function lunchRun(T,scene,api,cooks){
 const {box,lid}=takeaway(T,scene),cell=phone(T,cooks[0]);
 const reach=cooks.map(cook=>grip(T,cook));
 const eye=new T.PerspectiveCamera(),aim=new T.Vector3(),tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.145);
 const state=()=>api.storage.getItem(lunchKey);
 const hook=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,PI/2,'ZXY'));
 const steady=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,-PI/2,'ZXY'));
 const names=carts.map(c=>c.name);
 const points=carts.map(({x,z},i)=>({x:x-1.75,z,name:names[i]+'’s cart',icon:'city'}));
 let near=-1,actor=-1,hold=false,blend=0,reveal=0,raise=0,open=1,pass=1,lean=0,grasp=0;
 function cancel(){hold=false;blend=0;near=actor=-1;reveal=0}
 function listener(name,p,camera){
   const i=names.indexOf(name);
   if(i<0)return;
   const {x,z}=carts[i],dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
   const axis=camera.matrixWorld.elements;
   return {x:p.x,z:p.z,range:d,outOfRange:d>4.7,pan:.71*(axis[0]*dx+axis[2]*dz)/max(1,d)}
 }
 function prompt(p){
   near=api.speaking?-1:carts.findIndex(({x,z},i)=>!cooks[i].down&&!(cooks[i].fright>0)&&x-p.x>.86&&hypot(x-p.x,z-p.z)<3.3);
   if(near<0)return '';
   const key=state();
   if(near===1&&key==='carrying')return 'Give Lou his lunch';
   if(near===0&&key==='message')return 'Tell Rita he loves her';
   return 'Talk to '+names[near]
 }
 function use(){
   if(near<0||cooks[near].down||cooks[near].fright>0||api.speaking)return false;
   actor=near;hold=true;
   if(actor===1&&state()==='carrying')pass=0;
   api.note('');
   const say=(line,action,run,delay)=>api.speak(names[actor],line,action,run,false,'',delay);
   const key=state();
   if(!actor){
     if(!key)say(lunch.offer,'Take Lou’s lunch',()=>{
       api.storage.setItem(lunchKey,'carrying');api.foley('paper',.71);api.route(points[1].name)
     },.35);
     else say(key==='saved'?lunch.saved:key==='message'?lunch.message:lunch.directions)
   }else if(!key)say(lunch.before);
   else if(key==='carrying')say(lunch.bag,'Open the box',()=>{
     api.storage.setItem(lunchKey,'opened');api.foley('paper',.63);say(lunch.open)
   },.62);
   else say(key==='opened'?lunch.open:lunch.again);
   return true
 }
 function pose(dt){
   const key=state(),line=api.spokenLine;
   const rita=api.spokenTime(names[0]),lou=api.spokenTime(names[1]);
   const a=1-exp(-dt*11);
   const filming=line===lunch.message&&rita>1.03;
   raise+=((filming?1:0)-raise)*a;
   const eating=key==='opened'||key==='message'||key==='saved';
   open=eating?(api.reduced?1:min(1,open+dt/.57)):0;
   const watch=actor===1&&line===lunch.open&&lou>=0&&lou<1.94;
   reveal+=((watch?1:0)-reveal)*a;
   const cart=key?1:0;
   const {x,z}=carts[cart];
   pass=min(1,pass+(api.reduced?1:dt*1.79));
   const arrive=smooth(pass),slide=.057*(1-arrive);
   const receiving=actor===1&&line===lunch.bag;
   box.visible=cooks[cart].root.visible&&(key!=='carrying'||receiving);
   box.position.set(x-.391-slide,.999,z-.688);
   const angle=smooth(open)*1.987;
   lid.rotation.x=angle;
   if(cooks[1].root.visible&&!cooks[1].down&&!(cooks[1].fright>0)){
     // Reach only for the real parcel. The fingers follow the moving lip
     // from its outer edge, then release before the lid settles upright.
     const cook=cooks[1];
     grasp=receiving?arrive:eating?1-smooth((open-.61)/.39):grasp*exp(-dt*12);
     if(api.reduced&&!receiving)grasp=0;
     lean+=(grasp-lean)*(api.reduced?1:1-exp(-dt*7));
     const bend=Math.max(lean,grasp);
     cook.body.rotation.z-=.223*bend;
     cook.body.rotation.x-=.442*bend;
     cook.body.position.x+=.099*bend;
     cook.body.position.z-=.062*bend;
     // He looks up for the question, then down at the box on "Please".
     const peek=api.reduced?0:max(smooth((lou-1.34)/.6),smooth(open*3));
     cook.head.rotation.x+=(.448-.714*peek)*bend;
     cook.head.rotation.y-=(.114+.444*peek)*bend;
     // Keep both wrists above the steel rail while his weight shifts.
     const rise=.116*Math.sin(PI*grasp);
     reach[1](1,.303+.38*grasp,1.148+rise+(.161*Math.sin(angle)-.053)*grasp,
       -.291-(.189+slide+.155*Math.cos(angle))*grasp,1,hook);
     reach[1](-1,-.19,1.166,-.407,bend,steady)
   }
   cell.visible=raise>.08&&cooks[0].root.visible&&!cooks[0].down;
   if(cell.visible)reach[0](1,.373,1.09+.48*raise,-.397,raise,tilt)
 }
 function frame(dt,input,camera,fov){
   if(!api.speaking||input.x||input.z||input.jump||input.lookX||input.lookY)hold=false;
   if(api.reduced||!api.motion.amount||actor<0){blend=0;return fov}
   blend+=((hold?1:0)-blend)*(1-exp(-dt*10));
   if(blend<.01)return fov;
   const {x,z}=carts[actor],portrait=camera.aspect<.94;
   const a=smooth(blend)*min(1,api.motion.amount*1.6);
   eye.position.set(x-(portrait?1.71:1.51)+reveal*.58,1.66+.214*reveal,z-.164-.463*reveal);
   eye.lookAt(aim.set(x+.19-.62*reveal,1.465-.349*reveal,z+.08-.751*reveal));
   camera.position.lerp(eye.position,a);camera.quaternion.slerp(eye.quaternion,a);
   return fov+((portrait?64:44-9*reveal)-fov)*a
 }
 function items(){
   const key=state();
   if(!key||key==='saved')return [];
   const message=key==='message';
   return [{id:'lunch',icon:message?'mail':'stash',name:message?'A message for Rita':'Lou’s lunch',
     action:'Mark '+points[message?0:1].name,
     description:message?'“Tell her I love her.” Rita’s back by the subway on 42nd Street.':'Look for the yellow and blue umbrella just before the red steps.'}]
 }
 return {points,listener,prompt,use,cancel,pose,frame,items,get facing(){return smooth(blend)},get close(){return blend>.035},
   mark:()=>api.route(points[state()==='message'?0:1].name)}
}
