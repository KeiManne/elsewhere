import {terrainFlight} from './terrainFlight.js';
const {abs,min,max,cos,sin,atan2,hypot,round}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

export function heading(bearing,range,name){
 return (cos(bearing)>.88?'':sin(bearing)>0?'←  ':'→  ')+name+'   '+(range>1400?(range*.001).toFixed(1)+' km':round(range)+' m')
}

// Select a patch which supports all four feet and leaves a way off the ramp.
// Check the lip of each crater, not just the spot under the pilot.
export function landingPad(x,z,yaw,height,blocked){
 const c=cos(yaw),s=sin(yaw);
 let best=.51,pad=null;
 for(let i=0;i<196;i++){
   const r=1.13*Math.sqrt(i),a=2.39996323*i;
   const u=x+cos(a)*r,v=z+sin(a)*r;
   if(blocked(u,v,2.94)||blocked(u-3.76*s,v-3.76*c,.87))continue;
   const base=height(u,v);
   let span=0;
   for(let j=0;j<8;j++){
     const d=j*.785398;
     span=max(span,abs(height(u+1.62*cos(d),v+1.62*sin(d))-base))
   }
   if(span>.35||abs(base-height(u-3.76*s,v-3.76*c))>.96)continue;
   const cost=.013*r+span;
   if(cost<best){best=cost;pad={x:u,z:v,yaw};if(best<.124)break}
 }
 return pad
}

export function surveyFlight(T,api,basin,skiff,wings,camera,gear,saved,readout,status,blocks,signal,finish){
 const {height,ground,move,obstacles,site,goal,fieldY}=basin;
 const {field}=site;
 const rig=skiff.root,aim=new T.Vector3(),from=new T.Vector3(),last=new T.Quaternion();
 const pathStart=new T.Vector3(),direction=new T.Quaternion();
 let course=null,join=0,channel='',remote=false,braking=false;
 function blocked(x,z,w){
   for(const group of [blocks,obstacles])for(const [a,b,r] of group)if((x-a)**2+(z-b)**2<(w+r)**2)return true;
   return abs(x-field.x)<5&&abs(z-field.z)<6
 }
 function clearance(x,z){
   const h=height(x,z);
   if(abs(x)<5&&abs(z-goal)<4.4)return h+3.44;
   if(abs(x-field.x)<26&&abs(z-field.z)<22)return fieldY+(field.clearance||6);
   return h+1.4
 }
 function controls(){
   const stage=join||course.landing?'Landing':braking?'Braking':course.guide?'Following signal':'Low flight';
   if(stage===channel)return;
   channel=status.textContent=stage;
   const busy=stage==='Landing';
   api.vehicle(busy?'':braking?'Fly low':'Land here',busy?'':'W S thrust  ·  A D turn  ·  Space rise  ·  Shift boost');
   api.prompt(busy||braking?'':course.guide?'Take control':'Follow signal')
 }
 function start(yaw,follow,distance){
   from.copy(camera.position);last.copy(camera.quaternion);remote=distance>8.4;
   course=terrainFlight(rig.position.x,rig.position.z,yaw,height,clearance);
   move(rig.position.x,rig.position.z);
   if(follow)course.route(signal());
   api.clear();api.buttons('lowflight');api.note('');
   channel='';controls();api.foley('windup',.83)
 }
 function command(cmd){
   if(join||course.landing||course.p.travel<.33)return;
   if(cmd==='switch'){
     braking=!braking;course.route(null);
     api.foley('gear',.41)
   }else if(!braking&&(cmd==='use'||cmd==='primary')){
     course.route(course.guide?null:signal());api.foley('switch',.46)
   }
   controls()
 }
 function update(dt,t,input){
   const {p}=course;
   if(braking&&abs(p.speed)<4){
     braking=false;
     const pad=landingPad(p.x,p.z,p.yaw,ground,blocked);
     if(pad)course.land(pad);
     else api.note('Too steep to land. Try the flats or follow the signal.',3.1)
   }
   if(course.guide?.air&&signal()!==course.guide)course.route(null);
   const landed=join||course.step(dt,braking?{x:0,z:0,lookX:0,lookY:0}:input);
   move(p.x,p.z);
   if(landed&&!join){join=.001;api.foley('gear',.91)}
   const w=api.motion.amount;
   const bank=p.bank*(.25+.75*w),s=sin(p.yaw),c=cos(p.yaw);
   const floor=ground(p.x,p.z),y=max(floor,p.y);
   const altitude=y-floor;
   const roll=bank*(1-smooth(join*3)),power=landed?0:p.power;
   rig.position.set(p.x,y-.11,p.z);rig.rotation.set(p.pitch,p.yaw,roll,'YXZ');
   skiff.update(dt,api.reduced?0:t,power*27,-roll,0,0);
   wings(api.reduced?0:t,smooth(altitude/7),power,roll,max(-1,min(1,p.climb*.04)),site.air?altitude:0,true);
   gear(rig,1-smooth((altitude-1.1)/5.61),join===.001&&!api.reduced);
   for(const [o,visible] of saved)o.visible=visible&&join<.41;
   controls();
   const range=camera.aspect<.8?15:9.97;
   // Move the chase point in along the line of sight if a ridge gets
   // between the lens and the pilot. A chase camera must not see under a rim.
   let back=range+min(2.59,.021*abs(p.speed))*w;
   const rise=4.16+.79*smooth(altitude/8)-1.14*p.pitch*w;
   for(let i=1;i<9;i++){
     const u=i/8,d=back*u;
     if(ground(p.x+s*d,p.z+c*d)>y+rise*u-.36){back=max(3.3,d-1.3);break}
   }
   const high=ground(p.x+s*back,p.z+c*back);
   camera.position.set(p.x+s*back,max(high+1.13,y+rise),p.z+c*back);
   camera.lookAt(aim.set(p.x,y+1.48-1.21*smooth(altitude/18)+p.pitch*1.81*w,p.z));
   camera.rotateZ(roll*.15*w);
   const approach=smooth(p.travel/.88);
   if(!remote&&w&&approach<1){
     camera.position.lerp(from,1-approach);camera.position.y+=sin(approach*Math.PI)*2.39;
     camera.quaternion.slerp(last,1-approach)
   }
   if(join){
     const eye=smooth(join),x=p.x-3.76*s,z=p.z-3.76*c;
     pathStart.set(x,ground(x,z)+1.646,z);
     const level=hypot(x-field.x,z-field.z)<10?(field.look??-.105):-.105;
     direction.setFromEuler(new T.Euler(level,p.yaw,0,'YXZ'));
     camera.position.lerp(pathStart,eye).add(aim.set(c,1.47,-s).multiplyScalar(2.04*sin(eye*Math.PI)*w));
     camera.quaternion.slerp(direction,eye);
     join+=dt*(api.reduced?9:1.09);
     if(join>=1){
       course=null;join=0;
       finish(x,z,p.yaw);return
     }
   }
   const target=course.guide||signal(),dx=p.x-target.x,dz=p.z-target.z;
   const text=round(abs(p.speed))+' m/s   '+round(altitude)+' m up'+(target.name?'   '+heading(atan2(dx,dz)-p.yaw,hypot(dx,dz),target.name):'');
   if(readout.textContent!==text)readout.textContent=text
 }
 function clear(){course=null;join=0;braking=false}
 return {start,command,update,clear,get craft(){return course?.p},
   get active(){return !!course},
   get cover(){return remote&&course?1-smooth((course.p.travel-.06)/.41):0},
   get thrust(){return join?0:(course?.p.power||0)*29}}
}
