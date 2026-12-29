import {mountKeepsake} from './keepsakeProp.js';

const {sin,cos,min,max,hypot,exp,floor,round}=Math;
const smooth=v=>{v=min(1,max(0,v));return v*v*(3-2*v)};

// A local tangent frame over the shelf. Keep the orbital position in flight.js.
// A missed approach rewinds the same arc. Once parked, climb over the mast.
export function iceRun(T,camera,api,skiff,wings,clouds,readout,status,basin){
 const where=new T.Vector3(),centre=new T.Vector3();
 const aim=new T.Vector3(),eye=new T.Vector3(),gaze=new T.Quaternion(),level=new T.Quaternion();
 // During cloud-out change reference frames without changing the size
 // or angle of the skiff in the view. The same pose joins the climb out.
 const offset=skiff.root.quaternion.clone().invert();
 const inOrbit=camera.position.clone().sub(skiff.root.position).applyQuaternion(offset);
 offset.multiply(camera.quaternion);
 const lens=new T.Quaternion();
 const footpath=[[0,1.98,0],[-26,2.56,.72]];
 const {rider,plumes}=skiff;
 const saved=[...rider,...plumes].map(o=>[o,o.visible]);
 const ground=basin.ground;
 const touch=4.32,park=5.33;
 let descent=0,age=0,climb=false,outbound=false,landed=false,walk=false,near='',pace=0;
 let yaw=0,pitch=0,x=0,z=-2.37,vx=0,vz=0,pan=0,glance=0,lastAlt=132;
 let time=0,entry=api.has('ice-log')?1:0,wind=0,lastGold=null;
 const shelfScene=skiff?.root?.parent||null;
 const tape=shelfScene?mountKeepsake(T,shelfScene,api,'vesper',{ground,isPaused:()=>!walk}):null;
 function syncGold(){
   if(typeof skiff?.setGold!=='function')return;
   const next=api?.passport?.isGoldTrimActive?.()??api?.keepsakes?.goldActive;
   if(typeof next==='boolean'&&next!==lastGold){lastGold=next;skiff.setGold(next)}
 }
 syncGold();
 const write=s=>{if(readout.textContent!==s)readout.textContent=s};
 api.note('');api.prompt('Pull up');status.textContent='Descending';api.foley('windup',.5);
 api.buttons('boarding');api.vehicle('Fly to Alba','');
 function leave(){
   if(climb)return;
   climb=true;
   if(walk){
     outbound=true;walk=false;api.buttons('boarding');
     eye.copy(camera.position);gaze.copy(camera.quaternion)
   }
   near='';status.textContent='Climbing';api.note('');api.prompt('Land again');
   api.vehicle('Fly to Alba','');api.foley('windup')
 }
 function returnToIce(){
   if(!climb)return;
   climb=false;status.textContent=landed?'Landed':'Descending';api.prompt(landed?'':'Pull up')
 }
 function use(){
   if(climb){returnToIce();return}
   if(!walk||near==='skiff'){leave();return}
   if(near==='tape'&&tape?.use()){
     near='';api.prompt('');syncGold();return
   }
   if(near==='station'){
     const lines=['The wind blew the weather report away.','Found yesterday’s report. It was windy.','Tied the report to the desk.','Has anyone seen a desk?'];
     if(!entry)api.discover('ice-log','Vesper weather log');
     const day=842+entry;
     basin.print(time,day,()=>{
       if(walk&&hypot(x,z+26)<7)api.foley('paper',.54,pan)
     });
     api.note('Day '+day+'. '+lines[entry],5);
     api.foley('windClock',1,pan);
     entry=entry===lines.length-1?1:entry+1;
     near=''
   }
 }
 function surface(dt,input){
   yaw-=input.lookX*.0036;pitch=max(-1.36,min(1.36,pitch-input.lookY*.0036));
   const speed=(input.boost?6.8:4.4)/max(1,hypot(input.x,input.z));
   const traction=1-exp(-dt*8);
   vx+=((cos(yaw)*input.x-sin(yaw)*input.z)*speed-vx)*traction;
   vz+=((-sin(yaw)*input.x-cos(yaw)*input.z)*speed-vz)*traction;
   const oldX=x,oldZ=z;
   x+=vx*dt;z+=vz*dt;
   const r=hypot(x,z);
   if(r>94){x*=94/r;z*=94/r}
   // Drop the velocity into a solid so that letting go at the mast never
   // causes an extra step. The tripod sits behind a ring of anchor cables.
   // A flat front stops a held thumb sliding the pilot past the printer.
   for(const [cz,limit,half] of footpath){
     const cx=max(-half,min(half,x)),d=hypot(x-cx,z-cz);
     if(d<limit){
       const a=Math.atan2(x-cx,z-cz),sx=sin(a),sz=cos(a);
       x=cx+sx*limit;z=cz+sz*limit;
       const normal=min(0,sx*vx+sz*vz);vx-=sx*normal;vz-=sz*normal
     }
   }
   const steps=pace,dx=x-oldX,dz=z-oldZ,d=hypot(dx,dz);
   pace+=d/.858;
   if(d>.00001&&floor(pace)!==floor(steps)){
     const side=floor(pace)%2?1:-1,ux=dx/d,uz=dz/d;
     basin.feet.print({x:x-.12*side*uz,z:z+.12*side*ux,ux,uz,side},api.reduced);
     api.foley('iceStep',min(.83,.32+d/max(.001,dt)*.076),side*.24)
   }
   const floorY=ground(x,z);
   tape?.update(dt,time,x,floorY,z,yaw);
   const extent=hypot(x,z+26),home=hypot(x,z);
   const next=extent<3.6?'station':home<4?'skiff':tape?.prompt?'tape':'';
   if(next!==near){
     near=next;
     api.prompt(near==='station'?(entry?'Read the next entry':'Read the weather log'):near==='skiff'?'Take off':near==='tape'?tape.prompt:'')
   }
   pan=(-cos(yaw)*x+sin(yaw)*(z+26))/extent;
   wind+=dt;
   if(extent<11&&wind>1.13){
     wind=0;api.foley('vane',1-extent/12,pan)
   }
   write((entry?'Skiff   '+round(home):'Weather station   '+round(extent))+' m');
   // Glance down at the instrument while approaching it head on.
   const front=((26+z)*cos(yaw)+x*sin(yaw))/extent;
   const read=smooth((6-extent)/3)*smooth((front-.65)/.35);
   glance+=(read-glance)*(1-exp(-dt*7));
   where.set(x,floorY+1.63+.022*sin(pace*Math.PI)*api.motion.amount,z);
   camera.position.copy(where);camera.rotation.set(pitch-.105*glance*api.motion.amount,yaw,0,'YXZ')
 }
 function update(dt,t,input){
   time=t;syncGold();
   const rate=climb?park/3.65:1;
   age=min(park,age+(climb?-rate:1)*dt);
   if(age<0)return true;
   const u=max(0,1-age/touch),pull=outbound?0:u,rise=outbound?smooth(u):0;
   const h=132*(pull*pull+rise*rise);
   const vertical=264*rate*(pull+rise*6*u*(1-u))/touch;
   if((!climb&&descent>48&&vertical<=48)||(climb&&descent<64&&vertical>=64))api.foley('cloud',.71);
   if(!climb&&lastAlt>84&&h<=84)api.foley('buffet',.46);
   lastAlt=h;
   descent=vertical;
   const cross=age-touch;
   const hit=cross>=0&&!landed&&!climb;
   const rock=cross>=0&&!climb?-.122*sin(18*cross)*exp(-7*cross):0;
   if(cross<0&&landed){
     landed=false;
     if(!api.reduced)basin.feet.kick(0,0,16)
   }
   if(hit){
     landed=true;api.foley('gear',.82);api.foley('iceStep',1);status.textContent='Landed';
     api.prompt('')
   }
   if(!climb&&!walk&&age>=park){
     walk=true;vx=vz=0;
     // If the pilot cancels lift-off, return to their own footprints and
     // heading, including when boarding from the far side of the skiff.
     api.note(entry?'The weather station has another entry.':'Walk to the mast to read the weather log.',4);
     api.buttons('ice');api.vehicle('Fly to Alba','W A S D walk  ·  Shift run  ·  Drag to look');
     status.textContent='On foot'
   }
   const bank=.155*sin(pull*5.5)*pull;
   skiff.root.position.set(-23*pull*pull,h+rock-.11,124*pull*pull-66*rise*rise);
   skiff.root.rotation.set(-.29*pull+.31*rise,-.29*sin(pull*3),bank,'YXZ');
   const power=min(1,h/32);
   if(!walk){
     skiff.update(dt,api.reduced?0:t,18*power,-bank,0,rock*2);
     wings(api.reduced?0:t,smooth(h/8),power,bank,0,h,true);
     basin.gear(skiff.root,1-smooth((h-1.1)/5.6),hit&&!api.reduced);
     for(const o of rider)o.visible=age<4.65;
     for(const o of plumes)o.visible=age<4.59;
   }
   if(walk)surface(dt,input);
   else{
     const dist=camera.aspect<.85?14.5:8.9;
     const join=smooth((age-4.22)/1.11);
     camera.position.copy(skiff.root.position);
     camera.position.x+=sin(pull*4.3)*4+2.7*(1-power);
     camera.position.y+=3.28+power*1.28;
     camera.position.z+=dist;
     aim.copy(skiff.root.position);aim.y+=1.18-.45*power;
     camera.lookAt(aim);
     if(join&&!outbound){
       // Go round the starboard turbine on the way down to eye level.
       camera.position.lerp(aim.set(0,1.63,-2.37),join);
       camera.position.x+=2.27*sin(join*Math.PI);
       camera.position.y+=.31*sin(join*Math.PI);
       camera.quaternion.slerp(level,join)
     }
     where.copy(skiff.root.position);
     tape?.update(dt,t,camera.position.x,camera.position.y,camera.position.z,0);
     write(h<1?(landed&&!climb?'Settling on the ice':climb?'Lifting off':'Landing gear down'):
       'Altitude '+round(h)+' m   ·   '+round(vertical)+' m/s')
   }
   // The same rail works backwards when a pilot puts the skiff down
   // again before the engines have even fired.
   const settle=min(1,(park-age)*3.65/(park*.985));
   if(!walk&&outbound&&settle<1){
     const a=Math.atan2(eye.x,eye.z),b=Math.atan2(camera.position.x,camera.position.z);
     const u=smooth(settle),turn=a+Math.atan2(sin(b-a),cos(b-a))*u;
     const radius=hypot(eye.x,eye.z)*(1-u)+u*hypot(camera.position.x,camera.position.z)+1.07*sin(u*Math.PI);
     camera.position.set(radius*sin(turn),eye.y*(1-u)+camera.position.y*u+.95*sin(u*Math.PI),radius*cos(turn));
     camera.lookAt(aim.copy(skiff.root.position).addScaledVector(camera.up,1.18));
     camera.quaternion.slerp(gaze,1-smooth(settle/.48))
   }
   const cover=1-smooth(age/1.24);
   if(cover&&!api.reduced){
     aim.copy(inOrbit).applyQuaternion(skiff.root.quaternion).add(skiff.root.position);
     camera.position.lerp(aim,cover);
     camera.quaternion.slerp(lens.multiplyQuaternions(skiff.root.quaternion,offset),cover)
   }
   basin.cloudCover(clouds(dt,t,centre,h,skiff.root.position,1,0,cover,basin.sun));
   basin.update(dt,t,where);
   return false
 }
 function dispose(){
   tape?.dispose();
   clouds(0,0,centre,0,centre);
   for(const [o,visible] of saved)o.visible=visible;
   basin.dispose()
 }
 return {update,use,leave,returnToIce,dispose,get climbing(){return climb},get outside(){return walk||outbound&&landed},get thrust(){return min(30,descent*.48)}}
}
