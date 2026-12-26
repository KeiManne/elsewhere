import {grasp} from './grasp.js';
import {complexion} from './afterglow.js';
import {reliefMap} from './relief.js';
import skin from './surfaces/palm.webp';
import {motor,stylus} from './recordMotion.js';

const {sin,cos,PI,min,max}=Math;
const ease=x=>(x=max(0,min(1,x)),x*x*(3-2*x));

function startButton(T,scene){
 const mount=new T.Group();scene.add(mount);mount.position.set(-1.796,1.231,-.45);
 const steel=new T.MeshStandardMaterial({color:0xcfc5ac,metalness:.54,roughness:.246});
 steel.userData.polish=true;
 const skirt=new T.Mesh(new T.CylinderGeometry(.047,.05,.009,40),steel);mount.add(skirt);
 const cap=new T.Mesh(new T.CylinderGeometry(.042,.044,.027,48),steel);
 const rim=new T.Mesh(new T.TorusGeometry(.034,.0017,6,48),new T.MeshStandardMaterial({color:0x25221c}));
 rim.rotation.x=PI/2;rim.position.y=.013;cap.add(rim);mount.add(cap);
 const hand=new T.Group();
 const data=reliefMap(T,scene,skin,true);
 const wrist=[38,55,155];
 const mesh=grasp(T,wrist,.091,1.32,[
   [[-27,16,67],[-.46,-.53,-.72],[-26,52,105]],
   [[0,8,0],[-.035,-.787,-.616],[1,62,42]],
   [[31,11,19],[.068,-.846,-.528],[25,63,44]],
   [[54,14,26],[.118,-.951,-.298],[47,58,59]],
   [[78,21,43],[.21,-.901,-.38],[66,52,62]]
 ],1,.17);
 const fingers=new T.Mesh(mesh,complexion(T,data,false));
 const coat=new T.Mesh(new T.LatheGeometry([[.028,-.01],[.046,-.007],[.049,.001],[.048,.009],[.046,.012],[.049,.014],
   [.049,.041],[.054,.046],[.061,.053],[.058,.064],[.067,.091],[.069,.17],[.08,.39],[.083,.75]].map(v=>new T.Vector2(...v)),24),
   new T.MeshStandardMaterial({color:0x272026,roughness:.81}));
 coat.position.set(.038,.051,.163);coat.rotation.set(1.72,0,-.49);
 hand.add(fingers,coat);hand.scale.setScalar(1.172);mount.add(hand);hand.visible=false;
 const hem=new T.Mesh(new T.TorusGeometry(.048,.0021,6,32),new T.MeshStandardMaterial({color:0x916644,roughness:.718}));
 hem.rotation.x=PI/2;hem.position.y=.011;coat.add(hem);
 return (age,show)=>{
   const press=ease((age-.174)/.073)*(1-ease((age-.29)/.063));
   cap.position.y=.0175-.011*press;
   const reach=show*ease(age/.221)*ease((.59-age)/.29);
   hand.visible=reach>.001;
   if(hand.visible){
     data.load();
     hand.position.set(.132*(1-reach),.031-.011*press+(1-reach)*.058,.684*(1-reach));
     hand.rotation.y=.42*(1-reach)
   }
   return reach
 }
}

export function recordDeck(T,scene,camera,room,api){
 const {arm,spinning}=room,button=startButton(T,scene);
 const shot=new T.Object3D();
 const label=spinning.material.map;label.userData.keepCanvas=true;
 let age=5,live=false,cue=0,speed=0,clock=0,side=false,direct=false,blend=0,origin=0;
 arm.rotation.order='YXZ';
 function start(on,b,local){
   origin=blend;age=0;live=on;direct=local&&!api.reduced&&api.motion.amount>0;
   if(side!==b){
     side=b;clock=0;
     const c=label.image.getContext('2d');
     c.fillStyle=b?'#164b44':'#b93119';c.fillRect(0,0,256,256);
     c.fillStyle='#ffdfa2';c.textAlign='center';c.font='italic bold 33px Georgia';
     c.fillText(b?'The Odd Nuts':'After Hours',128,87,192);
     c.font='bold 15px monospace';c.fillText(b?'SIDE B      33 ⅓':'SIDE A      33 ⅓',128,183);
     c.strokeStyle='#ffc482';c.lineWidth=2;c.beginPath();c.arc(128,128,116,0,2*PI);c.stroke();
     label.needsUpdate=true
   }
 }
 function update(dt,input){
   if(input.x||input.z||input.lookX||input.lookY||input.jump||api.motion.amount===0)direct=false;
   age+=dt;
   const delay=live?.172:.076,drive=min(dt,max(0,age-delay));
   const motorTime=live?.49-delay:.29-delay;
   cue=api.reduced?Number(live):max(0,min(1,cue+(live?1:-1)*drive/motorTime));
   if(cue===0)clock=0;
   if(!api.reduced){
     if(cue===1)clock+=dt;
     const coast=motor(max(0,dt-drive),!live,speed),current=motor(drive,live,coast.speed);
     speed=current.speed;spinning.rotation.z=(spinning.rotation.z-current.radians-coast.radians)%(2*PI)
   }
   const {yaw,lift}=stylus(cue,clock);
   arm.rotation.set(lift,yaw,0);
   blend=direct?(origin+(1-origin)*ease(age/.24))*ease((1.72-age)/.58):max(0,blend-6.1*dt);
   const wrist=button(age,direct?1:blend);
   const z=.546*cos(lift)-.07*sin(lift);
   arm.userData.mechanism.value.set(-spinning.rotation.z,-.869+sin(yaw)*z,-.99+cos(yaw)*z,wrist);
   if(!blend)return;
   // Keep the controls live. A fresh look or step gives the eye back
   // while the motor completes its movement independently.
   const narrow=camera.aspect<.92;
   const weight=blend*api.motion.amount;
   shot.position.set(-1.111,1.91+(narrow?.69:0),narrow?.279:-.04);
   const wide=camera.aspect>1.74;
   shot.lookAt(-1.316,wide?1.211:1.271,-.746);
   shot.rotateY(PI);
   camera.position.lerp(shot.position,weight);
   camera.quaternion.slerp(shot.quaternion,weight);
 }
 return {start,update,cancel(){direct=false;blend=0}}
}
