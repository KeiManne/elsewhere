import {scenery} from './boardwalk.js';
import {lunch,lunchKey} from './encounters.js';
import {carts} from './pushcart.js';
import {grip} from './cityGags.js';

const {PI,max,min,hypot,exp}=Math;
const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t));

// One takeout box, folded from a single piece of red and white card.
// The back crease stays put when the tab comes up.
function takeaway(T,scene){
 const box=new T.Group(),lid=new T.Group(),card=new T.MeshStandardMaterial({roughness:.78});
 const tray=scenery(T,box,card),flap=scenery(T,lid,card);
 tray.box(0,.005,0,.242,.01,.162,0x291b1a);
 for(const s of [-1,1]){
   tray.box(s*.12,.036,0,.007,.067,.164,0x972c1a);
   tray.box(0,.036,s*.08,.242,.067,.006,0xc1432b);
   flap.box(s*.12,-.009,-.082,.006,.022,.164,0xf3dfad)
 }
 for(const z of [-.034,.034])for(let x=-.081;x<.1;x+=.054){
   const roll=(r,y,h,c)=>tray.tube(x,y,z,x,y+h,z,r,c);
   roll(.051,.012,.046,0x192b1a);roll(.047,.058,.003,0xfff5e8);
   roll(.032,.061,.002,x>0?0xf18241:0xb52931);
   tray.oval(x+.009,.063,z-.007,.006,.003,.011,0x86a84a);
   tray.oval(x-.005,.063,z+.011,.009,.002,.003,0xfaca87);
   for(let i=0;i<10;i++){
     const a=i*.628+3*x+4*z;
     tray.oval(x+.019*Math.cos(a),.0615,z+.019*Math.sin(a),.0026,.0017,.004,i%2?0xf1dcc0:0xfffcf0,0,a)
   }
 }
 flap.box(0,0,-.082,.244,.006,.171,0xfdf1d4);
 flap.box(0,.004,-.083,.178,.004,.05,0xd3311b);
 flap.box(0,.008,-.083,.171,.004,.042,0xffc636);
 for(let i=0;i<6;i++)flap.box(-.064+i*.026,.011,-.083,.015,.002,.021,0xb52118);
 lid.position.set(0,.072,.081);box.add(lid);scene.add(box);
 tray.finish();flap.finish();box.rotation.y=PI/2;box.visible=false;
 return {box,lid}
}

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
 const names=carts.map(c=>c.name);
 const points=carts.map(({x,z},i)=>({x:x-1.75,z,name:names[i]+'’s cart',icon:'city'}));
 let near=-1,actor=-1,hold=false,blend=0,reveal=0,raise=0,open=0,pass=1;
 function cancel(){hold=false;blend=0;near=actor=-1;reveal=0}
 function listener(name,p,camera){
   const i=names.indexOf(name);
   if(i<0)return;
   const {x,z}=carts[i],dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
   const axis=camera.matrixWorld.elements;
   return {x:p.x,z:p.z,outOfRange:d>4.7,pan:.71*(axis[0]*dx+axis[2]*dz)/max(1,d)}
 }
 function prompt(p){
   near=api.speaking?-1:carts.findIndex(({x,z})=>x-p.x>.86&&hypot(x-p.x,z-p.z)<3.3);
   if(near<0)return '';
   const key=state();
   if(near===1&&key==='carrying')return 'Give Lou his lunch';
   if(near===0&&key==='message')return 'Tell Rita he loves her';
   return 'Talk to '+names[near]
 }
 function use(){
   if(near<0||api.speaking)return false;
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
   open+=((eating?1:0)-open)*(api.reduced?1:1-exp(-dt*6.5));
   const watch=actor===1&&line===lunch.open&&lou>=0&&lou<1.53;
   reveal+=((watch?1:0)-reveal)*a;
   const cart=key?1:0;
   const {x,z}=carts[cart];
   pass=min(1,pass+(api.reduced?1:dt*2.42));
   box.visible=cooks[cart].root.visible&&(key!=='carrying'||actor===1&&api.speaking);
   box.position.set(x-.446-.079*(1-smooth(pass)),.999,z-.688);
   lid.rotation.x=open*1.89;
   if(cooks[1].root.visible){
     const take=line===lunch.bag?smooth(lou*2.3):reveal;
     cooks[1].head.rotation.x-=.45*take;
     cooks[1].head.rotation.y+=.28*take;
     if(take>.001)reach[1](1,.57,1.139+.12*open,-.467,take)
   }
   cell.visible=raise>.08&&cooks[0].root.visible;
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
   eye.lookAt(aim.set(x+.19-.62*reveal,1.465-.39*reveal,z+.08-.751*reveal));
   camera.position.lerp(eye.position,a);camera.quaternion.slerp(eye.quaternion,a);
   return fov+(portrait?64-fov:44-fov)*a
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
