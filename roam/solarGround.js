import {suitStep} from './surveyTerrain.js';
import {surveyBasin} from './surveyBasin.js';
import {surveyFlight,heading} from './surveyFlight.js';
import {tracks,landingGear} from './landing.js';
import {neighbours,earth} from './ephemeris.js';
import {lens} from './graphics.js';

const {min,max,sin,cos,hypot,round,floor,exp,PI}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

// An east/north tangent plane with the Sun, Earth and the terrain lit in
// one frame. Choose a sunlit ridge where Earth clears the lunar rim.
function horizon(T,b){
 const v=(...a)=>new T.Vector3(...a),sun=b.centre.clone().negate().normalize();
 const mother=neighbours[0],earthward=v(mother.x,mother.y,mother.z).sub(b.centre).normalize();
 const up=v(0,1,0).projectOnPlane(sun).normalize();
 if(b.key==='luna')up.crossVectors(sun,earthward).normalize().addScaledVector(earthward,.15).addScaledVector(sun,.42);
 else up.addScaledVector(sun,b.key==='mercury'?.277:.74);
 up.normalize();
 const look=b.key==='luna'?earthward.clone():v().crossVectors(sun,up).normalize().addScaledVector(sun,-.38);
 look.projectOnPlane(up).normalize();
 const right=v().crossVectors(look,up),back=look.negate();
 const axes=new T.Matrix3().set(right.x,up.x,back.x,right.y,up.y,back.y,right.z,up.z,back.z);
 const inverse=axes.clone().transpose();
 return {axes,origin:b.centre.clone().addScaledVector(up,b.r),ray:earthward.applyMatrix3(inverse),sun:sun.applyMatrix3(inverse)}
}

export function landingSite(T,api,b){
 const frame=horizon(T,b);
 const root=new T.Group(),steps=surveyBasin(T,root,b.key,frame.sun);
 let basin=null;
 function build(){if(!basin)basin=steps.next().value}
 return {build,dispose(){steps.return();api.retire(root)},enter(scene,camera,area,fill,skiff,wings,stars,readout,status){
   while(!basin)build();
   const {station,site,goal,obstacles,ground}=basin;
   const {axes,origin,sun,ray}=frame;
   scene.add(root);
   const feet=tracks(T,root,ground,Math.random,sun,false,basin.stones,site.gravity,site.tint);
   const gear=landingGear(T,root,ground,feet);
   const u=stars.uniforms;
   u.grounded.value=1;u.exclude.value=b.index-earth;u.origin.value.copy(origin);u.axes.value.copy(axes);
   u.haze.value=site.air;u.skyTint.value.set(site.haze).convertLinearToSRGB();
   const tint=scene.fog.color.clone();
   scene.fog.color.set(site.haze);scene.fog.density=site.air*(b.key==='venus'?.0074:.0051);
   fill.color.set(site.air?site.haze:0x91afe9);
   fill.groundColor.set(site.shade);fill.intensity=site.air?1.74:.59;
   area.space.value=0;area.sky.material.uniforms.lightAxis.value.copy(sun);
   const lamp=area.sun;
   lamp.color.set(site.air?0xffdfba:0xfffaf6);lamp.intensity=b.key==='venus'?2.58:5.31;
   const saved=skiff.rider.concat(skiff.plumes).map(o=>[o,o.visible]);
   const from=new T.Vector3(),look=new T.Vector3(),view=new T.Quaternion(),level=new T.Quaternion();
   const flag='sol-'+b.key;
   const solids=[[0,0,2.24],[0,goal,b.key==='mars'?2.19:1.73]];
   const {field}=site,second='sol-field-'+b.key;
   const title=readout.parentNode.querySelector('strong');
   const button=api.root.querySelector('#interact span');
   const blocks=[solids[1]];
   let age=api.reduced?4.38:0,leaving=false,walk=false,done=api.has(flag),since=50,near='',thrust=18;
   let x=0,z=-4.82,y=0,yaw=0,pitch=-.07,vy=0,vx=0,vz=0,flying=false,held=false;
   let pace=0,settle=0,kick=0,breath=1,focus=0,recognised=false;
   let recall=0,fieldDone=api.has(second),touchdown=0,goUp=0;
   function complete(){
     if(!fieldDone){fieldDone=true;api.remember(second)}
   }
   const activity=basin.works.begin(api,camera,complete,fieldDone);
   for(const [a,c,r] of basin.works.blocks){
     const body=[field.x+a,field.z+c,r];blocks.push(body);solids.push(body)
   }
   const base={x:0,z:goal+7.48,yaw:0,name:site.goal};
   const other={x:field.x,z:field.z+(field.reach??5.07)+2.41,yaw:0,name:field.name};
   const home={x:0,z:0,yaw:0,name:'Landing site'};
   function signal(){return activity.tracking||(!done?base:fieldDone&&hypot(x-field.x,z-field.z)<46?home:other)}
   const low=surveyFlight(T,api,basin,skiff,wings,camera,gear,saved,readout,status,blocks,signal,disembark);
   function disembark(u,v,a,tilt=-.105){
     x=u;z=v;y=ground(x,z);yaw=a;pitch=hypot(x-field.x,z-field.z)<10?(field.look??-.105):tilt;
     [solids[0][0],solids[0][1]]=[skiff.root.position.x,skiff.root.position.z];
     flying=held=recognised=false;vx=vz=vy=0;near='';focus=0;walk=true;touchdown=.27;
     api.clear();api.buttons('city');api.vehicle('Fly low','W A S D walk  ·  Shift run  ·  Space jump');
     api.prompt('');status.textContent='On foot'
   }
   function board(guide){
     if(flying||touchdown>0)return;
     walk=false;
     low.start(yaw,guide,hypot(x-solids[0][0],z-solids[0][1]))
   }
   const amount=api.motion.amount;level.setFromEuler(new T.Euler(pitch,0,0));
   function write(s){if(readout.textContent!==s)readout.textContent=s}
   function leave(){
     if(leaving)return;
     if(low.active||walk&&(solids[0][0]||solids[0][1])){
       goUp=api.reduced?.69:.001
     }else if(walk){
       from.copy(camera.position);view.copy(camera.quaternion);
       if(hypot(x,z)>5.6)recall=.85
     }
     leaving=true;age=min(age,4.46);api.root.classList.remove('surveying');
     api.vehicle('','');api.buttons('boarding');api.prompt('');api.note('');status.textContent='Lifting off';api.foley('windup',.68)
   }
   function command(cmd){
     if(leaving)return;
     if(cmd==='launch'||cmd==='exit'){leave();return}
     if(activity.playing){
       if(cmd==='switch'){endGame();return}
       if(cmd==='use'||cmd==='primary')activity.act();
       return
     }
     if(low.active){low.command(cmd);return}
     if(walk&&cmd==='switch'){board(false);return}
     if(cmd!=='use'&&cmd!=='primary')return;
     if(!walk){leave();return}
     if(near==='skiff'||near==='route'){board(near==='route');return}
     if(near==='field'){
       if(activity.tracking){board(true);return}
       const lift=activity.act(x,z);near='';api.prompt('');
       if(lift){vy=lift.vy;vx=lift.vx;vz=lift.vz;flying=true}
       if(activity.playing){api.vehicle('Leave pitch','');api.buttons('boarding');api.prompt(activity.use)}
       return
     }
     if(near==='instrument'){
       if(!done){api.remember(flag);done=true}
       since=0;api.prompt('');near='';recognised=true;
       api.foley('latch',.8);
       if(b.key==='venus')api.foley('pressure',.72);
       if(b.key==='mars')api.foley('gear',.34);
       api.note(site.report,4.35)
     }
   }
   function endGame(){
     activity.exit();basin.move(x,z);near='';api.prompt('');
     api.buttons('city');api.vehicle('Fly low','W A S D walk  ·  Shift run  ·  Space jump')
   }
   function onFoot(dt,input){
     yaw-=input.lookX*.0036;pitch=max(-1.44,min(1.44,pitch-input.lookY*.0036));
     const stride=(input.boost?8.52:5.49)/max(1,hypot(input.x,input.z));
     const plume=activity.plume??-1;
     const acceleration=1-exp(-dt*(flying?plume>=0&&!input.x&&!input.z?.062:1.36:8));
     vx+=((cos(yaw)*input.x-sin(yaw)*input.z)*stride-vx)*acceleration;
     vz+=((-sin(yaw)*input.x-cos(yaw)*input.z)*stride-vz)*acceleration;
     if(!flying&&input.jump&&!held){
       flying=true;vy=2.65+site.gravity*.136;api.foley('moonBoot',.31)
     }
     held=input.jump;
     const prevX=x,prevZ=z;
     x+=vx*dt;z+=vz*dt;
     if(!flying||plume<0||y<basin.fieldY+2.21)for(const group of [solids,obstacles])for(const [a,c,r] of group){
       const dx=x-a,dz=z-c;
       if(dx*dx+dz*dz>r*r)continue;
       const d=hypot(dx,dz)||1,nx=dx/d,nz=dz/d;
       x=a+r*nx;z=c+r*nz;
       const into=min(0,vx*nx+vz*nz);vx-=nx*into;vz-=nz*into
     }
     const step=suitStep(ground,prevX,y,prevZ,x,z,vx,vz);
     ({x,z,vx,vz}=step);
     basin.move(x,z);
     const {floorY}=step;
     if(step.drop)flying=true;
     if(flying){
       y+=dt*(vy-.5*dt*site.gravity);vy-=dt*site.gravity;
       if(y<=floorY){
         kick=min(0,max(-4,vy));flying=false;y=floorY;vy=0;
         if(!api.reduced)feet.kick(x,z,4);
         api.foley('moonBoot',.79)
       }
     }else{
       y=floorY;
       const dx=x-prevX,dz=z-prevZ,d=hypot(dx,dz);
       const last=floor(pace);pace+=d/(1.02+.13*(input.boost?1:0));
       if(d&&floor(pace)!==last){
         const side=last%2?1:-1,ux=dx/d,uz=dz/d;
         feet.print({x:x-.118*side*uz,z:z+.118*side*ux,ux,uz,side},api.reduced);
         api.foley('stone',.35+.21*min(1,d/max(.001,dt*8)),side*.23)
       }
       breath-=dt;
       if(breath<=0&&d>0){api.foley('suitAir',input.boost?.87:.53);breath=input.boost?2.19:3.4}
     }
     const homeRange=hypot(x-solids[0][0],z-solids[0][1]),dist=hypot(x,z-goal);
     const away=hypot(x-field.x,z-field.z),atField=away<46;
     const label=atField?field.name:site.name;
     if(title.textContent!==label)title.textContent=label;
     if(dist>=4.34)recognised=false;
     const next=flying?'':activity.tracking?'field':away<(field.reach||5.22)?'field':dist<4.34&&!recognised?'instrument':done&&!atField?'route':homeRange<4.5?'skiff':'';
     if((next!==near||next==='field'&&activity.use!==button.textContent)&&since>1.55){
       const route=b.key==='luna'?'Fly to the oval':'Fly to the '+field.name.toLowerCase();
       near=next;api.prompt(near==='skiff'?'Fly low':near==='instrument'?site.use:near==='route'?route:near==='field'?activity.use:'')
     }
     const remote=done||atField;
     const dx=remote?x-field.x:x,dz=remote?z-field.z:z-goal;
     write(atField?activity.caption:heading(Math.atan2(dx,dz)-yaw,hypot(dx,dz),remote?field.name:site.goal));
     if(since<4.4&&since+dt>=4.4&&!fieldDone)api.note(field.hint,3.31);
     const front=(cos(yaw)*(z-goal)+sin(yaw)*x)/max(.01,dist);
     const aim=smooth((7-dist)/3)*smooth((front-.46)/.51);
     focus+=(aim-focus)*(1-exp(-dt*6));
     kick-=(186*settle+18*kick)*dt;settle+=dt*kick;
     const bob=.019*sin(PI*pace)*api.motion.amount+settle*api.motion.impacts;
     camera.position.set(x,y+1.646+bob,z);
     const tilt=plume>=0&&!api.reduced?.961*smooth(plume/.6)*(1-smooth((plume-.91)/.71))-.92*smooth((plume-1.59)/.86)*(1-smooth((plume-3.64)/1.39)):0;
     camera.rotation.set(pitch+amount*tilt+focus*(b.key==='mercury'?.092:b.key==='mars'?.077:-.019)*amount,yaw,0,'YXZ')
   }
   function update(dt,t,input){
     if(since<1.23&&since+dt>=1.23){api.beep(884,.147);api.foley('switch',.51)}
     since+=dt;station(t,since,done,api.reduced,ray);
     touchdown=max(0,touchdown-dt);
     if(goUp){
       goUp+=dt;
       skiff.root.position.y+=19*dt*goUp;
       if(!walk&&!api.reduced)camera.position.y+=12*dt*goUp;
       thrust=26;return goUp>.78
     }
     if(recall>0){
       recall=max(0,recall-dt*(api.reduced?2:1));
       if(recall>.41)return false;
       age=min(age,3.38)
     }
     const prev=age;
     age=min(4.46,age+dt*(leaving?api.reduced?-13.1:-1.57:1));
     const air=max(0,1-age/3.42),h=95*air*air;
     if(!leaving&&prev<3.42&&age>=3.42){api.foley('gear',.91);api.prompt('');status.textContent='Landed'}
     if(!leaving&&!walk&&!low.active&&age>=4.46){
       api.root.classList.add('surveying');
       disembark(x,z,0,b.key==='luna'?.09:-.105);
       api.note(done?site.report:site.use+'.',3.4);status.textContent='On foot'
     }
     const playing=activity.playing;
     if(!leaving)activity.step(dt,t,low.craft,x,y,z);
     if(playing){
       if(!activity.playing||input.x||input.z)endGame()
       else{
         basin.move(camera.position.x,camera.position.z);
         write(activity.caption);api.prompt(activity.use)
       }
     }
     else if(low.active){low.update(dt,t,input);thrust=low.thrust}
     else if(walk&&!leaving)onFoot(dt,input);
     else{
       const power=min(1,h/21+.07),offset=air*air;
       const bank=sin(air*3.7)*.21*air*amount;
       thrust=power*21;
       const rig=skiff.root;
       rig.position.set(-13*offset,h-.11,76*offset);
       rig.rotation.set(-air*.384,-.132*sin(air*3),bank,'YXZ');
       skiff.update(dt,api.reduced?0:t,thrust,-bank,0,0);
       wings(api.reduced?0:t,smooth(h/8),power,bank,0,h,true);
       gear(rig,1-smooth((h-1.1)/5.61),prev<3.42&&age>=3.42&&!api.reduced);
       for(const [o,visible] of saved)o.visible=visible&&age<3.87;
       const join=smooth((age-3.42)/1.04);
       camera.position.copy(rig.position);
       camera.position.x+=2.89*sin(air*4.8)*amount+2.75*(1-power);
       camera.position.y+=3.36+power*2.89;
       camera.position.z+=camera.aspect<.83?14.58:9.6;
       camera.lookAt(look.copy(rig.position).addScaledVector(camera.up,1.19-power*1.33));
       if(join&&!leaving){
         camera.position.lerp(look.set(0,1.646,z),join);camera.position.x+=sin(join*PI)*2.41;
         camera.quaternion.slerp(level,join)
       }else if(join&&leaving&&walk){
         camera.position.lerp(from,join);camera.position.y+=1.71*sin(join*PI);
         camera.quaternion.slerp(view,join)
       }
       camera.fov=lens(camera.aspect);camera.updateProjectionMatrix();
       write(h<1?leaving?'Firing engines':'Landing gear down':'Altitude '+round(h)+' m')
     }
     const target=walk&&!leaving?camera.position:skiff.root.position;
     lamp.target.position.copy(target);lamp.position.copy(target).addScaledVector(sun,76);
     feet.update(dt);
     return age<=0
   }
   return {update,leave,command,site,get outside(){return walk&&!leaving},get thrust(){return walk&&!leaving?null:thrust},
     get cover(){return goUp?smooth(goUp/.69):low.active?low.cover:recall>0?smooth((.85-recall)/.31)*smooth(recall/.36):1-smooth(age/.66)},dispose(){
       for(const [o,visible] of saved)o.visible=visible;
       scene.fog.density=0;scene.fog.color.copy(tint);
       low.clear();u.grounded.value=0;u.exclude.value=-1;u.axes.value.identity();u.haze.value=0;
       area.space.value=1;api.root.classList.remove('surveying')
     }}
 }}
}
