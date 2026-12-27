import {clerk,windowFive} from './windowFive.js';
import {ticketPair} from './ticketPair.js';
import {lens} from './graphics.js';

const {sin,cos,min,max,hypot,exp}=Math;
const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
export const ticketKey='km.duffy.tickets';
export const vera={
 offer:'Last two for Chiefs. You want ’em?',
 print:'G twelve. And... G twelve.',
 dates:'Thursday, Friday. That’s as close as I could get ’em.',
 later:'You can leave your jacket on the seat. I know the cleaner.'
};

// Both printer strokes follow the recorded line. The push starts slowly
// under her fingers. The stubs coast the last few inches across the tray.
const first=.097,second=1.39;
export function slideAt(t){
 const start=smooth((t-1.887)/.633);
 const out=max(0,1-(t-2.415)/.397);
 return start*(1-.479*min(1,out*out))
}

export function lastTwo(T,scene,api,office,cast){
 const teller=windowFive(T,office,cast,api),pair=ticketPair(T,scene,office);
 const {x,z}=office.root.position;
 const point={x,z:z-1.41,name:'Ticket office',icon:'ticket'};
 const eye=new T.PerspectiveCamera(),aim=new T.Vector3();
 let stage='',age=0,spoken,offered=false,blend=0,focus=0,feed=0,print=0;
 const owned=()=>api.storage.getItem(ticketKey)==='G12';
 let quiet=0,drop=0;
 function alarm(p){
   if(stage||p.z>z+.2||p.y>3||hypot(x-p.x,z-p.z)>16)return;
   if(!quiet)api.foley('metal',.48);
   quiet=3.76
 }
 office.issued.value=+owned();
 const say=(line,button,run)=>api.speak(clerk,line,button,run,false,'',.47);
 function begin(next){
   stage=next;age=0;offered=false;
   api.hud.classList.toggle('tickets',!!next)
 }
 function cancel(){
   if(!stage)return false;
   if(Object.values(vera).includes(api.spokenLine))api.stopVoice();
   begin('');print=0;pair.hide();return true
 }
 function listener(name,p,camera){
   if(name!==clerk)return;
   const a=camera.matrixWorld.elements,dx=x-p.x,dz=z-p.z;
   return {x:p.x,z:p.z,range:hypot(dx,dz),outOfRange:dz<0||p.y>.37||hypot(dx,dz)>3.78,pan:.68*(a[0]*dx+a[2]*dz)/max(1,hypot(dx,dz))}
 }
 function ask(){
   if(stage!=='offer')return;
   begin('print');feed=print=0;
   spoken=say(vera.print)
 }
 function prompt(p,yaw){
   offered=false;
   if(stage==='read')return 'Pocket the tickets';
   if(stage==='ready')return 'Take both tickets';
   if(stage||api.speaking||quiet||drop||p.y>.32||p.y<-.17)return '';
   const dx=p.x-x,dz=p.z-z,d=hypot(dx,dz);
   if(dz>-.58||d>2.38||Math.abs(dx)>1.254||dx*sin(yaw)+dz*cos(yaw)<.62*d)return '';
   offered=true;
   return office.issued.value?'Talk to Vera':'Ask for the last two'
 }
 function use(){
   if(stage==='ready'){
     begin('take');api.foley('paper',.47)
   }else if(stage==='read'){
     if(api.speaker===clerk)api.stopVoice();
     begin('put');api.foley('paper',.65)
   }else if(!stage&&offered&&!api.speaking){
     api.clear();api.note('');
     if(office.issued.value){begin('later');say(vera.later)}
     else{begin('offer');say(vera.offer,'Close together, please',ask)}
   }else return !!stage;
   return true
 }
 function update(dt,input){
   if(!stage&&blend===0)return;
   age+=dt;
   if(stage&&(input.x||input.z||input.lookX||input.lookY||input.jump))cancel();
   if(stage==='offer'&&api.spokenLine!==vera.offer||stage==='later'&&api.spokenLine!==vera.later)cancel();
   if(stage==='read'&&spoken&&api.spokenLine!==vera.dates&&!spoken())cancel();
   if(stage==='print'){
     if(api.spokenLine===vera.print)print=max(print,api.spokenTime(clerk));
     else if(!spoken?.())cancel();
     else print+=dt;
     if(print>=first&&!feed){api.foley('stubs',.84,.274);feed++}
     if(print>=second&&feed===1){api.foley('stubs',.84,.274);feed++}
     if(print>2.32&&feed===2){api.foley('paper',.62);feed++}
     if(print>=2.813&&spoken?.())begin('ready')
   }
   const still=api.reduced||!api.motion.amount;
   if(stage==='take'){
     if(!office.issued.value&&(still||age>=.385)){
       api.storage.setItem(ticketKey,'G12');office.issued.value=1;
       api.foley('paper',.82)
     }
     if(still||age>=.997){begin('read');spoken=say(vera.dates)}
   }
   if(stage==='put'&&(still||age>=.363))cancel();
   if(still){blend=focus=0;return}
   const close=stage==='offer'||stage==='later'||stage==='print'||stage==='ready'||stage==='take';
   const a=1-exp(-dt*8.96);
   blend+=((close?1:0)-blend)*a;
   if(!close&&blend<.002)blend=0;
   if(!blend)focus=0;
   else if(close){
     const tilt=stage==='ready'?1:stage==='print'?smooth((print-.18)/1.04):stage==='take'?1-smooth((age-.32)/.669):0;
     focus+=(tilt-focus)*(1-exp(-dt*12.56))
   }
 }
 function frame(dt,time,p,input,camera,fov){
   update(dt,input);
   const fixed=api.reduced||!api.motion.amount;
   const printing=stage==='print'&&!fixed?print:-1;
   const sweep=printing<0?1:slideAt(printing);
   if(quiet||drop){
     quiet=max(0,quiet-dt);
     const next=api.reduced?Number(quiet>0):quiet?min(1,drop+dt*1.754):max(0,drop-dt*.96);
     if(drop!==next){
       if(next===1||next===0)api.foley('metal',.31/(1+.19*hypot(x-p.x,z-p.z)));
       drop=next;office.shutter(smooth(drop))
     }
   }
   const close=blend>.001;
   if(close){
     const a=smooth(blend)*min(1,api.motion.amount*1.64);
     eye.position.set(x+.083+.189*focus,1.619+.29*focus,z-1.114+.255*focus);
     eye.lookAt(aim.set(x-.024-.104*focus*(1-sweep),1.562-.471*focus,z+.596-focus*(.53+.479*sweep)));
     camera.position.lerp(eye.position,a);camera.quaternion.slerp(eye.quaternion,a);
     fov+=(lens(camera.aspect,34.5+8*focus,57+12*focus)-fov)*a
   }
   teller.pose(dt,time,p,printing,sweep,smooth(drop*1.67),close?camera.position:null);
   if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
   if(stage==='print'||stage==='ready'||stage==='take'||stage==='read'||stage==='put'){
     const hold=stage==='read'||stage==='put',take=stage==='take';
     const grip=hold?1:take?smooth(age/.385):0;
     const lift=hold?1:take?smooth((age-.385)/.569):0;
     const fan=hold?1:take?smooth((age-.554)/.443):0;
     const pocket=stage==='put'?smooth(age/.36):0;
     pair.show(camera,printing<0?3:print-first,printing<0?3:print-second,sweep,grip,lift,fan,pocket,fixed?0:time*60)
   }
   return close
 }
 function items(){
   if(!office.issued.value)return [];
   return [{id:'G12',name:'Two tickets to Chiefs',icon:'ticket',action:'Read the tickets',
     description:'Vera found two seats right on the aisle. Both are G12.'}]
 }
 return {frame,use,point,prompt,cancel,listener,items,alarm,
   read(){if(owned()){cancel();begin('read');spoken=null;api.foley('paper',.7)}},
   get inHand(){return stage==='take'||stage==='read'||stage==='put'},
   get active(){return !!stage||blend>.032}}
}
