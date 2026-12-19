import {scenery} from './boardwalk.js';
import {lyrebird} from './lyrebird.js';
const {min,max,hypot,sin,cos,atan2,PI,abs}=Math;
const names=['North Pier','Pier 8'],berth=[-59,19];
const walk=2.83,sail=21,land=walk+sail;
const smooth=(a,b,t)=>{const q=min(1,max(0,(t-a)/(b-a)));return q*q*(3-2*q)};
const mix=(a,b,t)=>a+(b-a)*t;

// The inshore sandbar reaches 44 m out at low tide. Slide both ends
// clear of the piles before making way along the beach. Both piers use
// the same opening on the starboard side of a double-ended shuttle.
export function ferryPath(t,out={}){
 const off=smooth(0,.33,t)-smooth(.67,1,t);
 out.x=-41.57-21.6*off;
 out.z=-62.5+78*smooth(.14,.86,t);
 out.yaw=-.348*(smooth(.043,.21,t)-smooth(.21,.43,t)-smooth(.57,.79,t)+smooth(.79,.957,t));
 return out
}
function jetty(T,scene){
 const frame=0x18333a,steel=0x819595,paint=0xeee0bb,orange=0xe46222,ink=0x161c22,slat=0x824531;
 const structure=new T.Group();scene.add(structure);
 const mat=new T.MeshStandardMaterial({roughness:.58,metalness:.16});
 const {box,rod,oval,sign,finish}=scenery(T,structure,mat),gates=[];
 for(let i=0;i<2;i++){
   const z=berth[i];
   for(const s of [-1,1]){
     // A riveted windbreak, timber seating and a rolled standing seam.
     const row=z+3.89*s;
     for(let j=0;j<3;j++){
       const x=-28.64+j*2.77;
       box(x,1.51,row,.131,2.97,.121,frame);
       box(x,.218,row,.263,.422,.227,steel);
       box(x,2.793,row-.65*s,.12,.134,2,frame,0,0,-s*.142);
       rod(x,1.837,row,x,2.878,row-s*1.3,.091,frame);
       for(const k of [1.858,1.971,2.705,2.82])oval(x+.068,k,row,.023,.025,.025,steel)
     }
     for(let j=0;j<6;j++){
       box(-25.87,.489,row-s*(.22+j*.094),5.65,.069,.081,slat);
       box(-25.87,.683+j*.101,row-s*(.22-j*.021),5.65,.078,.05,slat)
     }
     for(const x of [-28.4,-26.79,-24.93,-23.34])box(x,.235,row-s*.45,.091,.448,.46,frame);
     for(const h of [.13,1.76,2.48])box(-25.87,h,row,5.64,.089,.053,steel);
     box(-25.87,2.95,row-s*.67,6.41,.125,2.11,frame,0,0,-s*.142);
     for(let j=-6;j<=6;j++)box(-25.87+j*.494,3.029,row-s*.67,.037,.079,2.113,steel,0,0,-s*.142);
     for(const x of [-27.258,-24.46]){
       box(x,2.856,row-s*1.33,1.89,.071,.141,frame);
       box(x,2.808,row-s*1.33,1.72,.033,.093,paint)
     }
     // Ferry gate, lifebuoy, cast steel mooring heads, deck strip.
     for(const y of [.14,.48,.88])box(-32.36,y,z+s*3.28,.08,.063,3.32,frame);
     for(let j=0;j<7;j++)box(-32.36,.5,z+s*(1.68+j*.48),.046,.94,.043,steel);
     for(const x of [-32.46,-30.31]){
       box(x,.218,z+s*4.18,.32,.42,.33,ink);
       box(x,.44,z+s*4.18,.61,.124,.327,orange)
     }
     for(const x of [-32.82,-33.18]){
       box(x,.23,z+s*3.21,.387,1.05,1.63,ink);
       for(const h of [.21,.48])box(x,h,z+s*3.21,.42,.044,1.67,steel)
     }
     box(-32.15,1.72,z+s*1.652,.157,3.42,.193,frame);
     box(-32.15,.458,z+s*1.652,.219,.927,.238,orange);
     box(-32.19,2.21,z+s*1.64,.177,.142,.241,paint);
     box(-31.67,.035,z+s*3.23,.18,.01,3.54,0xd29645);
     for(let j=0;j<6;j++)box(-31.96+j*.35,.035,z+s*1.5,.194,.008,.075,paint)
   }
   const buoy=new T.Mesh(new T.TorusGeometry(.339,.087,8,31),new T.MeshStandardMaterial({color:orange}));
   buoy.rotation.y=PI/2;buoy.position.set(-32.18,.923,z-2.82);structure.add(buoy);
   for(let j=0;j<4;j++)box(-32.18,.923+sin(j*PI/2)*.338,z-2.82+cos(j*PI/2)*.338,.19,.132,.18,paint,0,0,j*PI/2);
   box(-32.17,3.353,z,1.09,.146,3.99,frame);
   box(-31.92,3.032,z,.18,.69,3.33,frame);
   sign(-31.816,3.039,z,3.18,.649,i?'NORTH PIER':'PIER 8','#091d20','#ffe1a1',PI/2);
   sign(-32.695,3.045,z,3.07,.535,i?'8  /  SOUTH':'1  /  NORTH','#091d20','#ffe3ba',-PI/2);
   const gate=new T.Group();scene.add(gate);gates.push(gate);
   gate.position.set(-32.31,.073,z);
   const bridge=scenery(T,gate,mat);
   bridge.box(-2.546,0,0,5.17,.123,2.57,steel);
   for(let k=0;k<30;k++)bridge.box(-.162-k*.168,.071,0,.044,.021,2.5,frame);
   for(const s of [-1,1]){
     bridge.box(-2.54,.113,s*1.207,5.06,.189,.125,orange);
     for(const h of [.55,1.03])bridge.box(-2.54,h,s*1.207,5.06,.055,.047,paint);
     for(let j=0;j<5;j++)bridge.box(-.089-j*1.235,.55,s*1.207,.046,.986,.05,steel)
   }
   bridge.finish(true)
 }
 finish(true);
 for(const group of [structure,...gates])group.traverse(o=>{if(o.isInstancedMesh)o.castShadow=true});
 return gates
}

export function waterBus(T,scene,camera,api,shore,hero,p,station=0){
 const {boat,passengers,foam}=lyrebird(T,scene,shore),gates=jetty(T,scene),track={};
 const eye=new T.Vector3(),look=new T.Vector3(),ramp=new T.Vector3(),at=new T.Vector3();
 const start=eye.clone(),lens=eye.clone(),forward=camera.quaternion.clone();
 let moored=station?1:0,age=0,from=0,to=0,travel=moored,call=0,aboard=false;
 let pan=0,tilt=0,deck=false,heading=0,step=0,skip=false;
 function gate(){
   if(p.x> -29.18||p.x< -32.41)return -1;
   return berth.findIndex(z=>abs(z-p.z)<1.69)
 }
 function prompt(){
   const here=gate();
   if(here<0)return '';
   if(!api.has('pier'))return 'Check tickets';
   return call?'Skip wait':moored===here?'Ferry to '+names[1-here]:'Call the ferry'
 }
 function hail(){
   if(aboard||call)return false;
   call=.001;return true
 }
 function board(tickets){
   const here=gate();
   if(here<0)return false;
   if(!api.has('pier')){tickets();return true}
   if(call){call=1;return true}
   if(moored!==here){
     hail();api.note('The ferry’s on its way.',2.5);return true
   }
   from=here;to=1-here;age=pan=tilt=step=0;aboard=true;deck=skip=false;
   start.copy(p);heading=hero.root.rotation.y;lens.copy(camera.position);forward.copy(camera.quaternion);
   api.clear();api.prompt('');api.buttons('boarding');api.vehicle('','Boarding');
   api.foley('mooring',.39);
   return true
 }
 function command(name){
   if((name==='use'&&step===1)||name==='reset'){skip=true;return}
   if(name==='view'&&step===1){deck=!deck;pan=tilt=0}
 }
 function position(t){
   ferryPath(travel,track);
   const time=api.reduced?0:t;
   const speed=smooth(0,.23,travel)-smooth(.77,1,travel);
   const direction=call?1-2*moored:to-from;
   const roll=.026+.084*speed;
   boat.position.set(track.x,roll*sin(time*1.33),track.z);
   boat.rotation.set(.057*roll*sin(time*.903),track.yaw,.084*roll*sin(time*1.077),'YXZ');
   if(!api.reduced)boat.rotation.x-=direction*.016*speed;
   foam.visible=!api.reduced&&!scene.userData.lowPower&&speed>.05;
   for(const [i,guest] of passengers.entries()){
     const look=sin(time*.63+i*2);
     guest.head.rotation.y=.56*look+.26;
     guest.head.rotation.x=-.137+.053*cos(2.4*time+i);
     guest.body.rotation.x=.078+.012*sin(time*2+i)
   }
   shore.wake.set(track.x,track.z,track.yaw,speed*direction);
   for(let i=0;i<2;i++){
     const g=gates[i],home=abs(travel-i);
     g.rotation.z=-.277-smooth(0,.063,home)*.711-.006*sin(time*1.33)
   }
 }
 position(0);
 function operate(dt,t,input){
   if(!aboard){
     if(call){
       if(call<.047&&call+dt/13>=.047&&p.x< -22)api.foley('ferry',.44);
       call=min(1,call+dt/13);travel=mix(moored,1-moored,call);
       if(call===1){
         moored=1-moored;call=0;
         if(hypot(p.x+31,p.z-berth[moored])<31)api.foley('ferry',.47)
       }
     }
     position(t);return false
   }
   age=skip?max(land,age+dt):age+dt;
   skip=false;
   const cross=min(1,max(0,(age-walk)/sail)),back=age>=land;
   travel=mix(from,to,cross);
   position(t);
   if(!step&&age>=walk){
     step=1;api.foley('ferry',.77);api.buttons('ferry');
     api.prompt('Skip crossing');
     api.note('Next stop, '+names[to]+'.',2.25);
     api.vehicle('',api.mobile()?'Drag to look around':'V change view  ·  Drag to look around')
   }
   if(step===1&&back){
     step=2;moored=to;api.buttons('boarding');api.prompt('');api.vehicle('','Arriving');
     api.foley('mooring',.82)
   }
   const z=berth[back?to:from];
   const q=back?1-min(1,(age-land)/walk):min(1,age/walk);
   const u=q+.019*sin(-2*PI*q);
   const x=mix(back?-29.16:start.x,-38.62,u);
   ramp.set(x,.033+min(1,max(0,(-x-32.276)/5.04))*(1.514+boat.position.y),mix(back?z:start.z,z,smooth(0,.36,u)));
   const walking=step!==1;
   hero.root.visible=walking;
   if(walking){
     hero.root.position.copy(ramp);
     hero.root.rotation.y=back?-PI/2:heading+atan2(cos(heading),sin(heading))*smooth(0,.19,u);
     hero.update(dt,t,Math.abs((back?-29.16:start.x)+38.62)/walk,0,0,0,0,smooth(.81,.974,u));
     if(hero.root.userData.footfall)api.foley(x< -32?'metal':'wood',.65)
   }else{
     pan-=input.lookX*.0049+input.x*dt*1.2;
     tilt=min(.76,max(-.54,tilt-input.lookY*.003+input.z*dt*.9))
   }
   at.copy(walking?ramp:boat.position);
   shore.track(at);
   if(deck&&!walking){
     const dir=to===1?1:-1;
     camera.position.set(-1.55,5.15,dir*10.47).applyEuler(boat.rotation).add(boat.position);
     camera.rotation.set(-.116+tilt,boat.rotation.y+(dir===1?PI:0)-dir*.46+pan,0,'YXZ')
   }else{
     if(!walking){
       // Cut on the last step through the vestibule. The view stays
       // seaward, clear of both awnings, from cast-off until landfall.
       const open=smooth(.03,.95,cross);
       const a=-PI*.5+(to-from)*(.87-1.57*open)+pan;
       const length=23.47+min(35,14.7/camera.aspect)-4.2*abs(cross-.5);
       const rise=max(2.15,7.7+4.67*sin(PI*cross)-length*.61*tilt);
       look.copy(boat.position);look.y+=2.83;
       eye.set(look.x+length*sin(a),rise,look.z+length*cos(a));
       camera.position.copy(eye);camera.lookAt(look)
     }else{
       look.copy(ramp);look.y+=1.08;
       const up=smooth(0,.87,q),behind=back?-1:1;
       const height=mix(2.09,back?2.882:2.29,up);
       eye.set(look.x+behind*(4.18-.72*up),height,look.z+.35*(1-up));
       const take=smooth(0,.47,age);
       camera.position.lerpVectors(lens,eye,take);
       camera.lookAt(look);
       if(take<1)camera.quaternion.slerp(forward,1-take)
     }
   }
   if(age<land+walk)return false;
   p.copy(ramp);p.y=0;aboard=false;hero.root.visible=true;hero.root.rotation.y=-PI/2;
   return true
 }
 return {board,operate,prompt,command,hail,get crossing(){return !!call},get remaining(){return call?13*(1-call):0},get active(){return aboard},get pier(){return moored},
   get position(){return at},get destination(){return names[to]}}
}
