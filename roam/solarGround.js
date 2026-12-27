import {downwash} from './downwash.js';
import {launchFrom} from './launchArc.js';
import {horizon,entryPath,entryEye,entryHeight,entryPitch} from './entryPath.js';
import {sites,suitStep} from './surveyTerrain.js';
import {surveyBasin} from './surveyBasin.js';
import {surveyFlight,heading} from './surveyFlight.js';
import {tracks,landingGear} from './landing.js';
import {earth} from './ephemeris.js';
import {lens} from './graphics.js';

const {min,max,sin,cos,hypot,round,floor,exp,PI}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

export function landingSite(T,api,b,radial,forward){
 const frame=horizon(T,b);
 const path=entryPath(T,radial,forward,frame.axes);
 const env=sites[b.key];
 const fillColor=new T.Color(env.air?env.haze:0x91afe9),bounce=new T.Color(env.shade),sunlight=new T.Color(env.air?0xffdfba:0xfffaf6);
 const skyPower=env.air?1.74:.59,power=b.key==='venus'?2.58:5.31;
 function light(area,fill,v,dir){
   fill.position.copy(dir);
   fill.color.lerp(fillColor,v*v);fill.groundColor.lerp(bounce,v*v);
   fill.intensity+=(skyPower-fill.intensity)*v*v;
   area.sun.intensity+=(power-area.sun.intensity)*v*v;area.sun.color.lerp(sunlight,v*v)
 }
 const root=new T.Group(),steps=surveyBasin(T,root,b.key,frame.sun);
 // Build the landing gear and dust with the terrain. They share the
 // flight scene's lights, so we can link their materials before entry.
 let basin=null,feet,gear,wash,linking;
 function build(){
   if(basin)return;
   const next=steps.next();
   if(!next.done)return;
   basin=next.value;
   const {ground,stones,site}=basin;
   feet=tracks(T,root,ground,Math.random,frame.sun,false,stones,site.gravity,site.tint);
   gear=landingGear(T,root,ground,feet);
   if(!api.reduced)wash=downwash(T,root,basin,frame.sun,api.foley)
 }
 function prepare(renderer,eye,lighting){
   if(!basin||linking===null)return;
   try{
     linking??=lighting.firstFigure(renderer,eye,root);
     if(linking.next().done)linking=null
   }catch(error){
     linking=null;console.warn('Surface preparation skipped',error)
   }
 }
 return {build,path,light,prepare,dispose(){linking?.return();steps.return();api.retire(root)},enter(scene,camera,area,fill,skiff,wings,stars,readout,status){
   linking?.return();linking=null;
   while(!basin)build();
   const {station,site,goal,obstacles,ground}=basin;
   const {axes,origin,sun,ray}=frame;
   scene.add(root);
   const u=stars.uniforms;
   u.grounded.value=1;u.exclude.value=b.index-earth;u.origin.value.copy(origin);u.axes.value.copy(axes);
   u.haze.value=site.air;u.skyTint.value.set(site.haze).convertLinearToSRGB();
   const tint=scene.fog.color.clone();
   scene.fog.color.set(site.haze);scene.fog.density=site.air*(b.key==='venus'?.0074:.0051);
   fill.color.copy(fillColor);fill.groundColor.copy(bounce);fill.intensity=skyPower;
   area.space.value=0;area.sky.material.uniforms.lightAxis.value.copy(sun);
   const lamp=area.sun;
   lamp.color.copy(sunlight);lamp.intensity=power;
   const saved=skiff.rider.concat(skiff.plumes).map(o=>[o,o.visible]);
   const look=new T.Vector3(),level=new T.Quaternion();
   const flag='sol-'+b.key;
   const solids=[[0,0,2.24],[0,goal,b.key==='mars'?2.19:1.73]];
   const {field}=site,second='sol-field-'+b.key;
   const title=readout.parentNode.querySelector('strong');
   const button=api.root.querySelector('#interact span');
   const blocks=[solids[1]];
   let age=api.reduced?4.38:0,leaving=false,walk=false,done=api.has(flag),since=50,near='',thrust=18;
   let x=0,z=-4.82,y=0,yaw=0,pitch=-.07,vy=0,vx=0,vz=0,flying=false,held=false;
   let pace=0,settle=0,kick=0,breath=1,focus=0,recognised=false;
   let recall=0,fieldDone=api.has(second),touchdown=0,ascent=null;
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
   const amount=api.motion.amount;level.setFromEuler(new T.Euler(b.key==='luna'?.09:-.105,0,0));
   const arrival=new T.Vector3();
   function write(s){if(readout.textContent!==s)readout.textContent=s}
   function leave(){
     if(leaving)return;
     if(walk&&hypot(x-solids[0][0],z-solids[0][1])>5.6)recall=.85;
     if(!api.reduced)ascent=launchFrom(T,b,frame,skiff,camera,low.craft,basin,!!recall);
     else recall=.85;
     leaving=true;api.root.classList.remove('surveying');
     api.root.querySelector('#launch').hidden=true;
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
         api.foley(b.key==='luna'?'moonBoot':b.key==='mars'?'sand':'stone',.43+.21*min(1,d/max(.001,dt*8)),side*.23)
       }
       breath-=dt;
       if(breath<=0&&d>0){api.foley('suitAir',input.boost?.87:.53);breath=input.boost?2.19:3.4}
     }
     const homeRange=hypot(x-solids[0][0],z-solids[0][1]),dist=hypot(x,z-goal);
     const away=hypot(x-field.x,z-field.z),atField=away<46;
     const label=atField?field.name:site.name;
     if(title.textContent!==label)title.textContent=label;
     // Let the phone pilot stop with the full canopy or both wheels in view.
     const wide=b.key==='mars'||b.key==='mercury',reach=lens(camera.aspect,4.34,wide?6.19:4.6);
     if(dist>=reach)recognised=false;
     const next=flying?'':activity.tracking?'field':away<(field.reach||5.22)?'field':dist<reach&&!recognised?'instrument':done&&!atField?'route':homeRange<4.5?'skiff':'';
     if((next!==near||next==='field'&&activity.use!==button.textContent)&&since>1.55){
       const route=b.key==='luna'?'Fly to the oval':'Fly to the '+field.name.toLowerCase();
       near=next;api.prompt(near==='skiff'?'Fly low':near==='instrument'?site.use:near==='route'?route:near==='field'?activity.use:'')
     }
     const remote=done||atField;
     const dx=remote?x-field.x:x,dz=remote?z-field.z:z-goal;
     write(atField?activity.caption:heading(Math.atan2(dx,dz)-yaw,hypot(dx,dz),remote?field.name:site.goal));
     if(since<4.4&&since+dt>=4.4&&!fieldDone)api.note(field.hint,3.31);
     const front=(cos(yaw)*(z-goal)+sin(yaw)*x)/max(.01,dist);
     const aim=smooth((reach+2.66-dist)/3)*smooth((front-.46)/.51);
     focus+=(aim-focus)*(1-exp(-dt*6));
     kick-=(186*settle+18*kick)*dt;settle+=dt*kick;
     const bob=.019*sin(PI*pace)*api.motion.amount+settle*api.motion.impacts;
     camera.position.set(x,y+1.646+bob,z);
     const tilt=plume>=0&&!api.reduced?.961*smooth(plume/.6)*(1-smooth((plume-.91)/.71))-.92*smooth((plume-1.59)/.86)*(1-smooth((plume-3.64)/1.39)):0;
     camera.rotation.set(pitch+amount*tilt+focus*(b.key==='mercury'?.092:b.key==='mars'?.077:-.019)*amount,yaw,0,'YXZ')
   }
   function update(dt,t,input){
     if(since<1.23&&since+dt>=1.23){api.foley('survey',.74)}
     since+=dt;station(t,since,done,api.reduced,ray,x,z-goal,dt);
     touchdown=max(0,touchdown-dt);
     if(leaving){
       if(recall>0){
         recall=max(0,recall-dt*(api.reduced?2:1));
         if(recall>.41)return false;
         if(api.reduced)return true
       }
       const reached=ascent.step(dt,api.motion.speed);
       const {power,above,age:seconds,arc}=ascent;
       const rig=skiff.root;
       ascent.sky(u);
       basin.move(rig.position.x,rig.position.z);
       if(seconds>=1.53)root.visible=false;
       for(const [o,visible] of saved)o.visible=visible;
       thrust=power*29;
       skiff.update(dt,t,thrust,0,0,0);
       wings(t,smooth(above/7),power,0,0,site.air?above:0,true);
       gear(rig,1-smooth((above-1.1)/5.61),false);
       if(seconds<1.41&&seconds+dt>=1.41)api.foley(site.air?'cloud':'pressure',.74);
       write('Altitude '+(arc.metres<1000?arc.metres+' m':round(arc.metres/1000)+' km'));
       lamp.target.position.copy(rig.position);lamp.position.copy(rig.position).addScaledVector(sun,76);
       wash?.(dt,rig,.72+power*.4,low.craft?.speed);
       feet.update(dt);
       return reached?arc:false
     }
     const prev=age;
     age=min(4.46,age+dt);
     const air=max(0,1-age/3.42),h=entryHeight*air*air;
     if(prev<3.42&&age>=3.42){api.foley('gear',.91);api.prompt('');status.textContent='Landed'}
     if(!walk&&!low.active&&age>=4.46){
       api.root.classList.add('surveying');
       disembark(x,z,0,b.key==='luna'?.09:-.105);
       api.note(done?site.report:site.use+'.',3.4);status.textContent='On foot'
     }
     const playing=activity.playing;
     activity.step(dt,t,low.craft,x,y,z);
     if(playing){
       if(!activity.playing||input.x||input.z)endGame()
       else{
         basin.move(camera.position.x,camera.position.z);
         write(activity.caption);api.prompt(activity.use)
       }
     }
     else if(low.active){low.update(dt,t,input);thrust=low.thrust}
     else if(walk)onFoot(dt,input);
     else{
       const power=min(1,h/21+.07),offset=air*air;
       const descend=api.reduced?1:smooth(age/1.12);
       const bank=sin(air*3.7)*.21*air*amount*descend;
       thrust=power*21;
       const rig=skiff.root;
       rig.position.set(-13*offset,h-.11,76*offset);
       rig.rotation.set(-air*.384*descend-entryPitch*(1-descend),-.132*sin(air*3)*descend,bank,'YXZ');
       skiff.update(dt,api.reduced?0:t,thrust,-bank,0,0);
       wings(api.reduced?0:t,smooth(h/8),power,bank,0,site.air?h*1.6:0,true);
       gear(rig,1-smooth((h-1.1)/5.61),prev<3.42&&age>=3.42&&!api.reduced);
       for(const [o,visible] of saved)o.visible=visible&&age<3.87;
       const join=smooth((age-3.42)/1.04);
       camera.position.copy(rig.position);
       camera.position.x+=2.89*sin(air*4.8)*amount+2.75*(1-power);
       camera.position.y+=3.36+power*2.89;
       camera.position.z+=camera.aspect<.83?14.58:9.6;
       let aim=1.19-power*1.33;
       if(descend<1){
         const match=entryEye(lens(camera.aspect,9.3,14.3));
         arrival.copy(rig.position);arrival.y+=match.rise;arrival.z+=match.back;
         camera.position.lerp(arrival,1-descend);aim+=(match.aim-aim)*(1-descend)
       }
       camera.lookAt(look.copy(rig.position).addScaledVector(camera.up,aim));
       if(join){
         camera.position.lerp(look.set(0,1.646,z),join);camera.position.x+=sin(join*PI)*2.41;
         camera.quaternion.slerp(level,join)
       }
       camera.fov=lens(camera.aspect);camera.updateProjectionMatrix();
       write(h<1?'Landing gear down':'Altitude '+round(h)+' m')
     }
     // The planet remains visible underneath the survey mesh until the
     // craters become resolvable. The camera never cuts away from the ship.
     const density=api.reduced?1:smooth(age/.62);
     basin.soil.opacity=density;basin.rock.opacity=smooth((density-.28)/.72);
     u.exclude.value=density<1?-1:b.index-earth;
     u.veil.value=smooth((age-.55)/.39);
     u.origin.value.copy(origin);
     if(density<1){
       arrival.copy(camera.position).sub(skiff.root.position).multiplyScalar(1-density).applyMatrix3(axes);
       u.origin.value.add(arrival).addScaledVector(look.setFromMatrix3Column(axes,1),h*.001)
     }
     const target=walk?camera.position:skiff.root.position;
     lamp.target.position.copy(target);lamp.position.copy(target).addScaledVector(sun,76);
     const lift=walk?0:low.active?min(1,low.thrust*.17):smooth((3.49-age)/.46);
     wash?.(dt,skiff.root,lift,low.craft?.speed);
     feet.update(dt);
     return false
   }
   return {update,leave,command,site,get outside(){return walk&&!leaving},get thrust(){return walk&&!leaving?null:thrust},
     get cover(){return recall>0?smooth((.85-recall)/.31)*smooth(recall/.36):low.active&&!leaving?low.cover:0},dispose(){
       for(const [o,visible] of saved)o.visible=visible;
       scene.fog.density=0;scene.fog.color.copy(tint);
       low.clear();u.grounded.value=0;u.exclude.value=-1;u.axes.value.identity();u.haze.value=0;u.veil.value=1;
       area.space.value=1;api.root.classList.remove('surveying')
     }}
 }}
}
