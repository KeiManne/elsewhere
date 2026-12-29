// Shared Death Star combat helpers: windup telegraph curves, directional
// deflect checks, reduced-motion-safe hit-stop, and zero-allocation spark/arc FX.
const {min,max,sin,cos,PI,hypot,atan2}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));

// Map remaining windup time into telegraph urgency, inner ring expansion and colour.
export function telegraphState(wind,duration){
 if(!(wind>0)||!(duration>0)){
   return {active:false,progress:0,phase:'idle',imminent:false,fillScale:0,colour:0xff8a32,pulse:0}
 }
 const progress=clamp(1-wind/duration,0,1);
 const imminent=progress>=.62;
 const phase=imminent?'imminent':progress>=.25?'windup':'tell';
 const fillScale=.22+.78*progress;
 const colour=imminent?0xfff0a3:phase==='windup'?0xff6126:0xffa838;
 const pulse=imminent?.55+.45*sin(progress*PI*6):.25+.35*progress;
 return {active:true,progress,phase,imminent,fillScale,colour,pulse}
}

// Check if a player swing catches an attacking rival inside the deflect window.
export function deflectCheck(px,pz,tx,tz,wind,duration,radius){
 const distance=hypot(tx-px,tz-pz);
 const state=telegraphState(wind,duration);
 const deflected=distance<=radius&&state.active&&state.progress>=.45;
 const yaw=atan2(tx-px,tz-pz);
 return {
   deflected,
   distance,
   yaw,
   midX:px+(tx-px)*.55,
   midZ:pz+(tz-pz)*.55,
   progress:state.progress,
   bonusStagger:deflected?.55:0
 }
}

// Subtle hit-stop timer that always yields zero freeze under reduced motion
// or when impact motion is turned off.
export function createHitStop(){
 let remaining=0;
 return {
   trigger(seconds,reduced,impacts=1){
     if(reduced||!impacts||!(seconds>0))return 0;
     remaining=max(remaining,min(.075,seconds));
     return remaining
   },
   step(dt,reduced,impacts=1){
     if(reduced||!impacts||remaining<=0){
       remaining=0;
       return {frozen:false,dt,ratio:0}
     }
     remaining=max(0,remaining-dt);
     return {frozen:true,dt:dt*.08,ratio:clamp(remaining/.06,0,1)}
   },
   reset(){remaining=0},
   get active(){return remaining>0},
   get remaining(){return remaining}
 }
}

// Zero-allocation impact-spark bursts and directional deflect crescent arcs.
export function combatFX(T,scene,tex,reduced){
 const SPARKS=56;
 const sparkData=Array.from({length:SPARKS},()=>({life:0,maxLife:.3,x:0,y:0,z:0,vx:0,vy:0,vz:0,floor:0,r:1,g:.9,b:.6}));
 const sparkPos=new Float32Array(SPARKS*6);
 const sparkCol=new Float32Array(SPARKS*6);
 const sparkGeom=new T.BufferGeometry();
 const posAttr=new T.BufferAttribute(sparkPos,3);posAttr.setUsage(T.DynamicDrawUsage);
 const colAttr=new T.BufferAttribute(sparkCol,3);colAttr.setUsage(T.DynamicDrawUsage);
 sparkGeom.setAttribute('position',posAttr);
 sparkGeom.setAttribute('color',colAttr);
 sparkGeom.setDrawRange(0,0);
 const sparkMat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const sparkLines=new T.LineSegments(sparkGeom,sparkMat);
 sparkLines.frustumCulled=false;sparkLines.visible=false;
 scene.add(sparkLines);

 const ARCS=4;
 const arcGeom=new T.RingGeometry(.52,.98,18,1,-PI*.42,PI*.84);
 const arcs=Array.from({length:ARCS},()=>{
   const mat=new T.MeshBasicMaterial({color:0x7beeff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
   const mesh=new T.Mesh(arcGeom,mat);
   mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh);
   return {mesh,mat,life:0,maxLife:.2,scale:1,tilt:0}
 });

 const flashMat=new T.SpriteMaterial({map:tex,color:0xfff4cf,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const flash=new T.Sprite(flashMat);
 flash.visible=false;scene.add(flash);

 const tmpCol=new T.Color();
 let sparkCursor=0,arcCursor=0,flashLife=0,flashScale=1;

 function emit({x,y,z,floor=0,yaw=0,colour=0x5ce8ff,deflect=false,heavy=false}){
   // Directional crescent arc (works cleanly even in reduced motion, calmly).
   const slot=arcs[arcCursor++%ARCS];
   slot.maxLife=deflect?.24:heavy?.2:.16;
   slot.life=slot.maxLife;
   slot.scale=deflect?1.95:heavy?1.65:1.28;
   slot.mesh.position.set(x,y,z);
   slot.mesh.rotation.set(PI*.48+(deflect?-.28:heavy?.16:-.18),yaw,deflect?.22:-.32,'YXZ');
   slot.mat.color.setHex(deflect?0xfff1a8:colour);
   slot.mesh.visible=true;

   flashLife=deflect?.15:.1;
   flashScale=deflect?2.25:heavy?1.75:1.25;
   flash.position.set(x,y,z);
   flashMat.color.setHex(deflect?0xfff6c4:colour);
   flash.visible=true;

   if(reduced)return;
   const count=deflect?22:heavy?16:10;
   const fx=sin(yaw),fz=cos(yaw);
   tmpCol.setHex(deflect?0xffe885:colour);
   for(let i=0;i<count;i++){
     const p=sparkData[sparkCursor++%SPARKS];
     const spread=(i/max(1,count-1)-.5)*2.5+(Math.random()-.5)*.4;
     const ca=cos(spread),sa=sin(spread);
     const dirX=fx*ca-fz*sa,dirZ=fx*sa+fz*ca;
     const spd=(deflect?6.4:4.8)+Math.random()*(deflect?5.2:3.8);
     p.maxLife=(deflect?.34:.24)+Math.random()*.16;
     p.life=p.maxLife;
     p.x=x;p.y=y;p.z=z;p.floor=floor+.05;
     p.vx=dirX*spd;p.vy=(deflect?3.2:2.1)+Math.random()*3.8;p.vz=dirZ*spd;
     const hot=i%3===0;
     p.r=hot?1:tmpCol.r;p.g=hot?.97:tmpCol.g;p.b=hot?.86:tmpCol.b
   }
 }

 function update(dt){
   if(flashLife>0){
     flashLife=max(0,flashLife-dt);
     const u=flashLife/.15;
     flash.visible=flashLife>0;
     flash.scale.setScalar(flashScale*(.65+.55*(1-u)));
     flashMat.opacity=min(1,u*(reduced?.45:.95))
   }
   for(const a of arcs){
     if(a.life<=0)continue;
     a.life=max(0,a.life-dt);
     const u=1-a.life/a.maxLife;
     a.mesh.visible=a.life>0;
     a.mesh.scale.setScalar(a.scale*(reduced?.9:.55+.78*u));
     a.mat.opacity=(1-u)*(1-u)*(reduced?.48:.92)
   }
   let active=0;
   for(let i=0;i<SPARKS;i++){
     const p=sparkData[i];
     if(p.life<=0)continue;
     p.life=max(0,p.life-dt);
     if(p.life<=0)continue;
     p.vy-=17*dt;
     p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
     if(p.y<p.floor){p.y=p.floor;p.vy*=-.42;p.vx*=.68;p.vz*=.68}
     const fade=p.life/p.maxLife;
     const tail=.036+.025*fade;
     const idx=active*6;
     sparkPos[idx]=p.x;sparkPos[idx+1]=p.y;sparkPos[idx+2]=p.z;
     sparkPos[idx+3]=p.x-p.vx*tail;sparkPos[idx+4]=p.y-p.vy*tail;sparkPos[idx+5]=p.z-p.vz*tail;
     sparkCol[idx]=p.r*fade;sparkCol[idx+1]=p.g*fade;sparkCol[idx+2]=p.b*fade;
     sparkCol[idx+3]=p.r*fade*.15;sparkCol[idx+4]=p.g*fade*.15;sparkCol[idx+5]=p.b*fade*.15;
     active++
   }
   sparkLines.visible=active>0;
   if(active>0){
     sparkGeom.setDrawRange(0,active*2);
     posAttr.needsUpdate=true;colAttr.needsUpdate=true
   }
 }

 function dispose(){
   sparkLines.removeFromParent();sparkGeom.dispose();sparkMat.dispose();
   flash.removeFromParent();flashMat.dispose();
   for(const a of arcs){a.mesh.removeFromParent();a.mat.dispose()}
   arcGeom.dispose()
 }

 return {emit,update,dispose}
}
