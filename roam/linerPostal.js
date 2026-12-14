import {droids} from './linerDroids.js';

const {abs,PI,cos,sin,min,max,hypot,atan2}=Math;
const clamp=n=>min(1,max(0,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n));

// Latch releases a parcel and Zip locks onto the guide rail for the catch.
// The moving target is judged at release, including on a slow or touch device.
export function postal(T,scene,camera,api,tex,use,block,actor,dockZ){
 const {station,zip,dot,magnet,boxes,animate}=droids(T,scene,tex);
 const {x:home,z:start}=station.position,end=-6.23;
 const reduced=api.reduced;
 let active=false,clock=0,phase=0,offset=0,launch=0,hit=false,caught=0,attempts=0,won=0;
 let gifted=api.has('liner-magnet'),enabled=gifted,keys='',label='';
 const eye=new T.Vector3(),view=new T.Quaternion(),approach=new T.Vector3();
 let returnTime=0,oldFov=0;
 const portrait=new T.Group(),loader=station.clone();
 loader.position.set(0,0,0);loader.rotation.y=PI;portrait.add(loader);
 actor.model.add(magnet);magnet.position.set(-.476,.84,-.085);magnet.scale.setScalar(.414);
 block(home,start,2,1.7);
 const name='Parcel toss';
 const point={x:home,z:start,name,icon:'robot'};
 const mint=0x5fffc7,amber=0xffc052;
 const rod=new T.BoxGeometry(),lamp=new T.MeshBasicMaterial({color:amber,toneMapped:false});
 const guide=new T.Group();scene.add(guide);
 const marks=new T.InstancedMesh(new T.SphereGeometry(.047,8,5),lamp,17);
 guide.add(marks);
 const marker=new T.Object3D();
 function flight(p,u,height){
   p.set(home,1.801+u*(height-1.801)+6.15*u*(1-u),start-1+(end-start+1)*u)
 }
 function path(){
   for(let i=0;i<marks.count;i++){
     flight(marker.position,(1+i)/18,1.585+caught*.342);
     marker.scale.setScalar(i%4===0?1.55:.89);marker.updateMatrix();
     marks.setMatrixAt(i,marker.matrix)
   }
   marks.instanceMatrix.needsUpdate=true;marks.computeBoundingSphere()
 }
 const rails=new T.InstancedMesh(rod,lamp,14);
 guide.add(rails);
 for(let j=0;j<2;j++){
   const s=j?1:-1;
   for(let i=0;i<7;i++){
     marker.position.set(home+s*(1.58+.26*i),.085,end+1.63);
     marker.rotation.y=s*.48;marker.scale.set(.133,.066,.631);
     marker.updateMatrix();rails.setMatrixAt(j*7+i,marker.matrix)
   }
 }
 const lens=new T.Mesh(new T.TorusGeometry(1.61,.049,6,48),lamp);
 lens.rotation.x=PI/2;lens.position.set(home,.079,end);guide.add(lens);
 const halo=new T.Mesh(new T.PlaneGeometry(6,4),new T.MeshBasicMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.49}));
 halo.rotation.x=-PI/2;halo.position.set(home,.067,end);guide.add(halo);
 const slips=new T.InstancedMesh(new T.BoxGeometry(.089,.043,.136),new T.MeshBasicMaterial({toneMapped:false}),21);
 slips.frustumCulled=false;guide.add(slips);
 for(let i=0;i<21;i++)slips.setColorAt(i,new T.Color([0xffd885,0x7af9fa,0xff6424][i%3]));
 let burst=0;
 function confetti(dt){
   burst=max(0,burst-dt);
   slips.visible=burst>0&&!reduced;
   if(!slips.visible)return;
   const u=1-burst/.64;
   for(let i=0;i<21;i++){
     const a=i*2.4,r=.23+u*(1.1+i%4*.536);
     marker.position.set(home+cos(a)*r,1.39+caught*.342+u*(4+i%3*.66)-5*u*u,end+sin(a)*r);
     marker.rotation.set(i+u*8,a+u*4,u*11);
     marker.scale.setScalar(min(1,(1-u)*2.8));
     marker.updateMatrix();slips.setMatrixAt(i,marker.matrix)
   }
   slips.instanceMatrix.needsUpdate=true
 }
 function begin(){
   if(active)return;
   api.clear();active=true;clock=launch=caught=attempts=won=burst=0;
   phase=1.52;offset=2.97;label='';returnTime=0;oldFov=camera.fov;
   approach.copy(zip.position);
   eye.copy(camera.position);view.copy(camera.quaternion);
   keys=api.root.querySelector('#keys')?.textContent||'';
   api.root.classList.add('parcels');
   api.vehicle('Leave sorter','E to throw  ·  F to leave');
   api.speak('Latch','Land three parcels in Zip’s basket. Throw when the lights turn green.');
   path()
 }
 use(home,start,'Play parcel toss with Latch',begin,0,3.74);
 let nod=0,attention=0,berth=0,side=1,offsetZ=0;
 const chat=use(home,end,'Talk to Zip',()=>{
   nod=.76;api.beep(628,.15);
   api.speak('Zip',gifted?'“If you see a box marked fragile, it’s my lunch.”':'“Latch does the throwing. I get the complaints.”')
 },0,2.91,'Zip');
 function leave(){
   if(!active)return;
   active=false;guide.visible=false;returnTime=won&&!reduced?4.1:0;
   api.root.classList.remove('parcels','catching');
   api.vehicle('',keys);api.prompt('');api.clear();
   if(!won)api.note('Latch kept your shift open. Come back any time.',2.2);
   camera.position.copy(eye);camera.quaternion.copy(view);camera.fov=oldFov;camera.updateProjectionMatrix()
 }
 const ready=()=>burst<=0&&abs(offset)<(reduced?1.43:1.12);
 function action(key){
   if(key==='switch'){leave();return}
   if(clock<.34||launch||won||burst||!['use','primary','jump'].includes(key))return;
   launch=.0001;hit=ready();attempts++;
   api.foley('switch',.62);api.beep(283,.102)
 }
 function receive(){
   burst=.64;caught++;
   api.beep([0,523,659,784][caught],.226);api.foley('metal',.48);
   if(caught<3){path();return}
   won=.001;
   if(!gifted){
     enabled=gifted=true;
     api.discover('liner-magnet','Latch gave you his magnet. Walk near a loose nut and it’ll jump into your pack.')
   }else if(attempts===3)api.speak('Latch','Three from three. You’re doing my shift tomorrow.');else api.note('Three deliveries in '+attempts+' throws. Latch stamps your timesheet.',3.5)
 }
 function shift(dt){
   clock+=dt;
   const speed=(1.39+caught*.37)*(reduced?.72:1);
   if(won){
     won+=dt;
     if(won>=1.92){leave();return}
   }else if(launch){
     const prev=launch;launch+=dt;
     if(hit){
       offset*=1-smooth(launch/.485);
       if(launch>=.53){
         phase=cos(phase)>0?0:PI;offset=0;launch=0;receive()
       }
     }else{
       phase+=dt*speed;offset=2.98*sin(phase);
       if(prev<.68&&launch>=.68){
         api.beep(118,.175);api.foley('metal',.72);
         if(!api.speaking)api.speak('Zip',attempts%2?'“That one was marked fragile.”':'“It’s fine. It was already in pieces.”')
       }
       if(launch>=1.063)launch=0
     }
   }else{
     phase+=dt*speed;offset=2.98*sin(phase)
   }
   const lit=won||burst||(launch?hit:ready());
   const colour=lit?mint:amber;
   lamp.color.setHex(colour);halo.material.color.copy(lamp.color);
   marks.visible=!launch&&!won&&!burst;guide.visible=true;
   const text=(won?'Delivered':burst?'Caught':launch?'In flight':lit?'Throw now':'Throw parcel')+' · '+caught+'/3';
   if(label!==text){
     api.root.classList.toggle('catching',!!lit&&!launch);
     api.prompt(text);label=text
   }
   const narrow=camera.aspect<.86,k=reduced?1:smooth(clock/.53)*(1-smooth((won-1.49)/.43));
   camera.position.set(home+(narrow?.97:1.29),narrow?4.96:4.15,narrow?8.37:7.78);
   camera.lookAt(home,1.756,-4.92);
   if(k<1){camera.position.lerp(eye,1-k);camera.quaternion.slerp(view,1-k)}
   const fov=narrow?min(86,max(62,2*atan2(4.94,camera.aspect*14)*180/PI)):44;
   const lens=oldFov+(fov-oldFov)*k;
   if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
   confetti(dt)
 }
 // First trip: Dot meets the courier opposite the collection stand. On
 // repeat visits she waits by the band. The lift stays straight ahead.
 const startZ=dockZ??37.95,range=dockZ?3.75:3.36;
 const guidePoint={x:-2.41,z:startZ,name:'Dot',icon:'mail'};
 let escort=0,steer=false;
 const directions=use(guidePoint.x,guidePoint.z,'Ask Dot about the cantina',()=>{
   escort=.001;steer=true;api.route('Cantina');
   api.speak('Dot','Follow me. If anyone asks, I’m delivering the bill.',null,null,true);
   api.beep(740,.113)
 },0,range,'Dot');
 function direct(dt,x,z){
   if(escort){
     escort+=dt;
     if(z<startZ-6||x< -5.1||z>51||active)escort=0
   }
   // Stay just ahead, even if the player stops. Roll back if they turn away.
   // Wait beside the jamb, clear of the player's line through the arch.
   const goal=escort?min(47.63,max(startZ,z+4.3)):startZ;
   guidePoint.z+=max(-dt*13,min(dt*13,goal-guidePoint.z));
   const bend=smooth((guidePoint.z-44.78)/2.85);
   guidePoint.x=-2.41-1.03*bend;
   // Dot rolls onto the next corner before her centre clears it.
   // Each of the two candidate treads may be supporting the ball.
   const z0=guidePoint.z-6.745,tread=Math.floor(z0*2),run=.5*(tread+1)-z0;
   const floor=Math.min(6.45,(tread+1)*.19),next=Math.min(6.45,(tread+2)*.19);
   dot.position.set(guidePoint.x,Math.max(floor+.579,next+Math.sqrt(.579**2-run*run)),guidePoint.z);
   const facing=atan2(x-dot.position.x,z-dot.position.z)-dot.rotation.y;
   dot.rotation.y+=atan2(sin(facing),cos(facing))*(reduced?1:1-Math.exp(-dt*13));
   directions.x=dot.position.x;directions.z=dot.position.z;
   directions.r=escort||guidePoint.z>startZ+.01?0:range
 }
 function update(dt,t,x,z,deck=0){
   if(active)shift(dt);
   station.visible=active||!deck&&hypot(x-home,z-start)<47;
   zip.visible=active||!deck&&hypot(x-home,z-end)<45;
   dot.visible=z>9&&!active;direct(dt,x,z);
   guide.visible=active;magnet.visible=enabled;
   const flash=active&&launch?sin(PI*clamp(launch/.34)):0;
   const celebrate=active&&burst?sin(burst*PI/.64):0;
   const depart=active?smooth((won-.51)/1.59):0;
   // Leave the rail to meet the courier. Keep the rotors above head
   // height when they walk under the basket or jump up to it.
   const meet=!active&&!returnTime&&!deck&&abs(x-home)<4.83&&abs(z-end)<4.62;
   const servo=reduced?1:1-Math.exp(-dt*6.2);
   if(attention<.01||abs(z-end)>1)side=z<end?-1:1;
   attention+=((meet?1:0)-attention)*servo;
   berth+=(max(-2.81,min(2.81,x-home))*.86-berth)*servo;
   const lateral=active?offset:2.94*sin(t*.67)*(1-attention)+attention*berth;
   // Back away a little so the face clears the lip of the basket.
   offsetZ+=(side*1.54*Number(meet)-offsetZ)*servo;
   const rail=end-offsetZ;
   const dip=attention*smooth((abs(z-rail)-1.31)/1.03);
   zip.position.set(home+lateral,.899+(active?0:1.84+.18*sin(t*2.1)*(1-.81*attention)-.93*dip)+depart*5+.193*celebrate,rail-depart*30);
   if(active&&!reduced)zip.position.lerp(approach,1-smooth(clock/.54));
   // After a dispatch, return along the ceiling rail before descending.
   returnTime=max(0,returnTime-dt);
   if(returnTime){
     const f=returnTime/4.1;
     zip.position.x-=sin(f*PI)*4.497;zip.position.z-=smooth(f)*30;
     zip.position.y+=2.64*smooth(f)+8.5*sin(f*PI)**2
   }
   chat.x=zip.position.x;chat.z=zip.position.z;chat.r=active||returnTime?0:2.91+abs(offsetZ);
   nod=max(0,nod-dt);
   const facing=(side<0?PI:0)+side*atan2(x-zip.position.x,max(.8,side*(z-rail)));
   const target=active?-.09*lateral:attention*facing-.09*lateral*(1-attention);
   const delta=target-zip.rotation.y;
   const turn=zip.rotation.y+atan2(sin(delta),cos(delta))*(reduced||active?1:1-Math.exp(-dt*9));
   zip.rotation.set(-.21*depart+(reduced?0:.144*sin(nod*8.26)),turn,reduced?0:active?-.058*cos(phase):.067*cos(t*.67)*(1-.79*attention));
   animate(t,x,z,active,flash,celebrate,dt,reduced,!reduced&&escort?sin(PI*clamp(escort/2.36)):0,api);
   for(let j=0;j<boxes.length;j++){
     const parcel=boxes[j];
     parcel.visible=active?j<=caught:j===0&&station.visible;
     if(!parcel.visible)continue;
     parcel.rotation.set(0,0,0);
     if(active&&j<caught){
       parcel.position.set(0,.69+j*.342,0).applyQuaternion(zip.quaternion).add(zip.position);
       parcel.quaternion.copy(zip.quaternion)
     }else if(active&&launch){
       const u=clamp(launch/.53);
       flight(parcel.position,u,1.589+caught*.342);
       if(!reduced)parcel.rotation.x=2*PI*u;
       if(u===1){
         const v=clamp((launch-.53)/.15);
         parcel.position.y+=(.193-parcel.position.y)*v*v;
         parcel.position.z-=v*.97;
         parcel.position.y+=.373*abs(sin(clamp((launch-.68)/.377)*PI*2))*(1-clamp((launch-.68)/.377));
         parcel.scale.setScalar(1-smooth((launch-.858)/.192))
       }
     }else parcel.position.set(home,1.801,start-1);
     if(!(active&&launch&&j===caught&&launch>.858))parcel.scale.setScalar(1)
   }
 }
 return {
   guide(yaw,x,z,dx,dt){
     if(!steer)return yaw;
     if(abs(dx)>.1||!escort||x< -4.1||z>47){steer=false;return yaw}
     // Aim along the aisle first. Turning at the sign hits the solid wall.
     const turn=smooth((z-41.9)/2.6);
     const goal=atan2(x+.65+7.45*turn,z-45.68);
     return yaw+atan2(sin(goal-yaw),cos(goal-yaw))*(reduced?1:1-Math.exp(-dt*8))
   },
   source(name){
     if(name==='Dot')return [guidePoint.x,guidePoint.z];
     if(name==='Latch')return [home,start];
     if(name==='Zip')return [zip.position.x,zip.position.z]
   },
   pilot:zip,point,guidePoint,action,update,leave,dispose:leave,get active(){return active},get magnetic(){return enabled},
   item:()=>gifted?
     {id:'magnet',name:'Latch’s magnet',icon:'robot',model:magnet,description:'Pull in loose nuts from across the aisle.',action:enabled?'Stow':'Equip',active:enabled}:
     {id:'sorter',name,icon:'robot',model:portrait,description:'Help Latch load three parcels at the foot of the ramp. He’ll give you a magnet.',action:'Find Latch'},
   equip(id){
     if(id==='sorter')api.route(name);
     if(id==='magnet'&&gifted){enabled=!enabled;api.foley('switch',.45)}
   }
 }
}
