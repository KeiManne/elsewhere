import {alarmStreet,knockDown} from './cityPeople.js';
import {slots} from './weaponWheel.js';
import {streetLook} from './streetLook.js';
import {heldProps} from './streetPropsHeld.js';

// Props and people share the same street. A single arcade action can
// touch a resident only once, even if several contact samples overlap.
const moves={
 glock:{beat:.29,sound:'pop'},
 ak:{beat:.112,sound:'rattle'},
 shotgun:{beat:.68,sound:'boom'},
 bat:{beat:.52,sound:'swing'}
};
export function streetActions(T,scene,camera,api,hero,p,road,props,residents,traffic=[]){
 const glance=api.reduced?null:streetLook(T,hero,residents);
 const carry=heldProps(T,hero,road.ground&&scene);
 const key='km.street.equipped',saved=api.storage?.getItem(key);
 let id=slots.includes(saved)?saved:'none',uses=0,beat=0,age=1,queued=false,windup=false,face=0;
 const v=()=>new T.Vector3(),origin=v(),dir=v(),end=v(),tip=v(),forward=v();
 const pose=new T.Object3D(),gold=new T.Color(0xffad45),white=new T.Color(0xfff9dc);
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.64),new T.MeshBasicMaterial({toneMapped:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),48);
 sparks.visible=false;sparks.frustumCulled=false;scene.add(sparks);
 const streaks=[],near=[];
 const ground=road.ground||(()=>0),solid=road.solid||((x,z,h)=>h<=3.7&&road.blocked(x,z));
 function streak(at,dx,dy,dz,duration,width,length){
   if(streaks.length===sparks.instanceMatrix.count)return;
   streaks.push({at:at.clone(),vel:v().set(dx,dy,dz),duration,width,length})
 }
 function contact(kind){
   const bat=kind==='bat',wide=kind==='shotgun';
   camera.getWorldDirection(forward);
   origin.copy(p);origin.y=hero.root.position.y+1.26;
   if(bat)forward.set(-Math.sin(camera.rotation.y),0,-Math.cos(camera.rotation.y));
   else{
     carry.tip(tip);
     if(!api.reduced)for(let j=0;j<6;j++){
       dir.set(1.09*Math.sin(j*2.39),1.09*Math.cos(j*2.39),-1.71).applyQuaternion(camera.quaternion);
       streak(tip,dir.x,dir.y,dir.z,.047+j*.004,.014,.063)
     }
     // The reticle belongs to the over-the-shoulder view. Ignore scenery
     // behind Keith, especially when the camera is up against a wall.
     const behind=end.subVectors(origin,camera.position).dot(forward);
     end.copy(camera.position).addScaledVector(forward,Math.max(0,behind));
     origin.copy(end)
   }
   let fallen=null;
   let noise='';
   const limit=bat?2.2:32,count=wide?5:bat?3:1;
   near.length=0;
   for(const n of residents){
     if(!n.root.visible||n.root.userData.seated||n.down?.fatal)continue;
     const a=n.root.position;
     if((a.x-origin.x)**2+(a.z-origin.z)**2<(limit+1)**2)near.push(n)
   }
   for(let i=0;i<count;i++){
     dir.copy(forward);
     if(i){
       const fan=(i%2?1:-1)*Math.ceil(i/2)*(bat?.52:.047);
       dir.x+=forward.z*fan;dir.z-=forward.x*fan;
       if(wide)dir.y+=i<3?.03:-.034;
       dir.normalize()
     }
     let target='';
     for(let d=.25;d<=limit;d+=.2){
       end.copy(origin).addScaledVector(dir,d);
       const floor=ground(end.x,end.z);
       if(end.y<=floor+.03){end.y=floor+.03;target='stone';break}
       if(solid(end.x,end.z,end.y-floor)){target='masonry';break}
       if(end.y<floor+1.42&&!road.clear(end.x,end.z,.12)){target='bodywork';break}
       const knocked=props?.knock(end.x,end.y,end.z,dir.x,dir.z,bat?.75:.24);
       if(knocked){target=knocked==='post'?'post':'plastic';break}
       for(const n of near){
         const a=n.root.position;
         if(end.y<a.y||end.y>a.y+(n.down?.time>.3&&!bat?.53:(n.seat?1.2:1.83)*n.root.scale.y))continue;
         if((a.x-end.x)**2+(a.z-end.z)**2>.12)continue;
         knockDown(n,dir.x*Math.cos(n.root.rotation.y)-dir.z*Math.sin(n.root.rotation.y)<0?-1:1,
           {x:dir.x,z:dir.z,damage:bat?.55:1});
         if(n.name&&api.speaker===n.name)api.stopVoice();
         fallen=n;target='person';break
       }
       if(target)break
     }
     if(!bat&&!api.reduced){
       const distance=end.distanceTo(tip),delta=v().subVectors(end,tip);
       streak(tip,delta.x/.08,delta.y/.08,delta.z/.08,.08,.009,Math.min(1.9,distance*.26))
     }
     if(!target||target==='person')continue;
     noise=target;
     for(let j=0;j<(api.reduced?2:7);j++){
       const a=j*2.4;
       streak(end,Math.sin(a)*2,1+j*.45,Math.cos(a)*2,.19+j*.026,.031,.083)
     }
   }
   if(noise)api.foley(noise,.76);
   alarmStreet(residents,p,bat?6:34,api,!bat);
   if(fallen)alarmStreet(residents,fallen.root.position,12,api);
   if(!bat){
     let nearest=17,pan=0;
     for(const b of traffic){
       const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);
       if(d>24||b.pace<1.4||b.alarm>0)continue;
       b.alarm=4.8+Math.abs(dx)*.026;
       if(d<nearest){
         nearest=d;
         const m=camera.matrixWorld.elements;pan=(m[0]*dx+m[2]*dz)/Math.max(1,d)
       }
     }
     if(nearest<17)api.foley('horn',.74-nearest*.033,pan)
   }
 }
 function draw(dt){
   let n=0;
   for(let i=streaks.length-1;i>=0;i--){
     const s=streaks[i];s.duration-=dt;
     if(s.duration<=0){streaks.splice(i,1);continue}
     s.vel.y-=dt*12;s.at.addScaledVector(s.vel,dt);
     pose.position.copy(s.at);pose.lookAt(end.copy(s.at).add(s.vel));
     const fade=Math.min(1,24*s.duration);
     pose.scale.set(s.width*fade,s.width*fade,s.length*fade);pose.updateMatrix();
     sparks.setMatrixAt(n,pose.matrix);sparks.setColorAt(n++,s.duration<.075?gold:white)
   }
   sparks.visible=!!n;sparks.count=n;
   if(n){sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true}
 }
 function suspend(){
   glance?.clear();carry.hide();sparks.visible=false;streaks.length=0;
   queued=windup=false;age=1;beat=face=0
 }
 function pick(next){
   if(!slots.includes(next))return;
   suspend();id=next;api.storage?.setItem(key,id);api.foley('switch')
 }
 function update(dt,held,feet){
   const move=moves[id];
   if(!move){if(feet)glance?.step(dt,feet);return}
   beat=Math.max(0,beat-dt);age+=dt;
   const bat=id==='bat',start=(queued||held&&id==='ak')&&!beat;
   queued=false;
   if(start){
     age=0;uses++;beat=move.beat;windup=bat;
     api.foley(move.sound)
   }
   face+=((age<.36?1:0)-face)*(1-Math.exp(-dt*21));
   if(face>.001){
     const a=camera.rotation.y-hero.root.rotation.y;
     hero.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*face
   }
   carry.update(id,camera,Math.max(0,1-age/(bat?.48:.25)),!!road.ground&&!hero.root.visible);
   if(start&&!bat||windup&&age>=.19){contact(id);windup=false}
   if(streaks.length)draw(dt)
 }
 return {pick,update,suspend,align:carry.align,trigger(){queued=true},get id(){return id},get armed(){return id!=='none'},get uses(){return uses}}
}
