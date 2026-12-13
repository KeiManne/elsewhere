import {blueBasin} from './blueBasin.js';
const {sin,cos,min,max,hypot,exp}=Math;
const smooth=v=>{v=min(1,max(0,v));return v*v*(3-2*v)};

// Local tangent frame for Vesper. The orbital position is kept in the parent
// so that departure can actually resume the great circle the player left.
export function iceRun(T,scene,camera,api,skiff,wings,clouds,readout,status){
 const basin=blueBasin(T,scene),where=new T.Vector3(),centre=new T.Vector3();
 const aim=new T.Vector3(),eye=new T.Vector3(),gaze=new T.Quaternion();
 const body=skiff.root.children[0];
 const rider=body.children.filter(o=>o.isGroup&&o.position.y>1||o.isMesh&&o.material.roughness===.94);
 const plumes=body.children.filter(o=>o.material?.uniforms?.force);
 const saved=[...rider,...plumes].map(o=>[o,o.visible]);
 const ground=basin.ground,wind=api.has('ice-log');
 let age=0,depart=0,landed=false,walk=false,sampled=wind,near='',pace=0;
 let yaw=0,pitch=0,x=.27,z=-2.37,vx=0,vz=0;
 const write=s=>{if(readout.textContent!==s)readout.textContent=s};
 api.note('');api.prompt('');status.textContent='Descending';api.foley('windup',.5);
 function leave(){
   if(depart)return;
   depart=.001;eye.copy(camera.position);gaze.copy(camera.quaternion);
   status.textContent='Climbing';api.prompt('');api.foley('windup')
 }
 function use(){
   if(!walk||depart)return;
   if(near==='skiff')leave();
   if(near==='station'){
     if(!sampled)api.discover('ice-log','Vesper weather log');
     api.note(sampled?'Still windy. I checked twice.':'Day 842. The wind blew the weather report away.',5);
     api.foley('windClock');sampled=true;
     near=''
   }
 }
 function surface(dt,input){
   yaw-=input.lookX*.0036;pitch=max(-1.36,min(1.36,pitch-input.lookY*.0036));
   const speed=(input.boost?6.8:4.4)/max(1,hypot(input.x,input.z));
   const traction=1-exp(-dt*8);
   vx+=((cos(yaw)*input.x-sin(yaw)*input.z)*speed-vx)*traction;
   vz+=((-sin(yaw)*input.x-cos(yaw)*input.z)*speed-vz)*traction;
   x+=vx*dt;z+=vz*dt;
   const r=hypot(x,z);
   if(r>94){x*=94/r;z*=94/r}
   for(const [cz,limit] of [[0,1.92],[-26,1.28]]){
     const d=hypot(x,z-cz);
     if(d<limit){const a=Math.atan2(x,z-cz);x=sin(a)*limit;z=cz+cos(a)*limit}
   }
   const steps=pace;pace+=hypot(vx,vz)*dt/1.61;
   if(Math.floor(pace)!==Math.floor(steps))api.foley('iceStep',.7,Math.floor(pace)%2?.24:-.24);
   const extent=hypot(x,z+26),home=hypot(x,z);
   const next=extent<3.4?'station':home<4?'skiff':'';
   if(next!==near){
     near=next;api.prompt(near==='station'?(sampled?'Read the next entry':'Read the weather log'):near?'Take off':'')
   }
   write((sampled?'Skiff   '+Math.round(home):'Weather station   '+Math.round(extent))+' m');
   where.set(x,ground(x,z)+1.63+.022*sin(pace*6.28)*api.motion.amount,z);
   camera.position.copy(where);camera.rotation.set(pitch,yaw,0,'YXZ')
 }
 function update(dt,t,input){
   age+=dt;
   if(depart)depart+=dt;
   const returning=depart>0;
   if(depart>=3.65)return true;
   const pull=max(0,1-age/4.32),rise=smooth((depart-.68)/2.97);
   const h=132*(pull*pull+rise*rise);
   const u=min(1,max(0,(depart-.68)/2.97));
   const rate=264*(pull/4.32+rise*6*u*(1-u)/2.97);
   const cross=age-4.32;
   const rock=cross>=0?-.122*sin(18*cross)*exp(-7*cross):0;
   if(cross>=0&&!landed&&!depart){
     landed=true;api.foley('bodywork',.55);api.foley('iceStep',1);status.textContent='Landed'
   }
   if(!returning&&!walk&&age>=5.33){
     walk=true;api.note('There’s a weather station across the ice. Walk up to the mast.',4);
     status.textContent='On foot'
   }
   const bank=.155*sin(pull*5.5)*pull;
   skiff.root.position.set(-23*pull*pull,h+rock-.11,124*pull*pull-66*rise*rise);
   skiff.root.rotation.set(-.29*pull+.31*rise,-.29*sin(pull*3),bank,'YXZ');
   const power=min(1,h/32);
   skiff.update(dt,t,18*power,-bank);
   wings(t,smooth(h/8),power,bank);
   for(const o of rider)o.visible=age<4.65||depart>.54;
   for(const o of plumes)o.visible=age<4.59||depart>.34;
   if(walk&&!returning)surface(dt,input);
   else{
     const dist=camera.aspect<.85?14.5:8.9;
     const join=smooth((age-4.22)/1.11)*(returning?0:1);
     camera.position.copy(skiff.root.position);
     camera.position.x+=sin(pull*4.3)*4+2.7*(1-power);
     camera.position.y+=3.28+power*1.28;
     camera.position.z+=dist;
     aim.copy(skiff.root.position);aim.y+=1.18-.45*power;
     camera.lookAt(aim);
     if(returning){
       const back=1-smooth(depart/.77);
       camera.position.lerp(eye,back);camera.quaternion.slerp(gaze,back)
     }else if(join){
       camera.position.lerp(eye.set(x,1.63,z),join);camera.quaternion.slerp(gaze.identity(),join)
     }
     where.copy(skiff.root.position);
     write('Altitude '+Math.round(h)+' m   ·   '+Math.round(rate)+' m/s')
   }
   clouds(t,centre,h,1,0,max(1-smooth(age/1.24),smooth((depart-2.79)/.82)));
   basin.update(dt,t,where);
   return false
 }
 function dispose(){
   clouds(0,centre,0);
   for(const [o,visible] of saved)o.visible=visible;
   basin.dispose()
 }
 return {update,use,leave,dispose}
}
