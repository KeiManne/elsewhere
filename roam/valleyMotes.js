import {landings} from './seams.js';
import {EXTRA} from './valleyCraft.js';

const {sin,cos,floor,abs,hypot,exp,min,max}=Math;

// Pure per-mote reactive swirl physics so unit tests can verify wake response directly.
export function pushMote(m,px,py,pz,vx,vz,dt){
 const speed=hypot(vx,vz);
 const dx=m.x-px,dy=m.y-(py+1.1),dz=m.z-pz;
 const d2=dx*dx+dy*dy+dz*dz;
 if(speed>.35&&d2<11.56){
   const d=Math.sqrt(d2)+.05;
   const falloff=max(0,1-d/3.4);
   const push=falloff*falloff*min(1.6,speed*.24)*dt*9;
   // Tangential swirl + gentle upward eddy in the player's slipstream.
   m.ox+=(dx/d*.55-vz*.18)*push;
   m.oz+=(dz/d*.55+vx*.18)*push;
   m.oy+=.42*push
 }
 const damp=exp(-dt*2.4);
 m.ox*=damp;m.oy*=damp;m.oz*=damp;
 // Keep displacement subtle and organic.
 m.ox=max(-.85,min(.85,m.ox));
 m.oy=max(-.45,min(.75,m.oy));
 m.oz=max(-.85,min(.85,m.oz))
}

// Luminous floating crystal motes in the mine vaults plus warm paper-lantern
// fireflies at dusk. One single InstancedMesh draw call.
export function crystalMotes(T,scene,api,get){
 const maxMotes=164;
 const geo=new T.BoxGeometry(.052,.052,.052);
 const mat=new T.MeshBasicMaterial({transparent:true,opacity:.86,depthWrite:false,toneMapped:false});
 const mesh=new T.InstancedMesh(geo,mat,maxMotes);
 mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=4;scene.add(mesh);
 const dummy=new T.Object3D(),tint=new T.Color();
 const motes=[];

 let seed=7319;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);

 function addCluster(cx,cy,cz,count,spread,height,colours,mineOnly=true){
   for(let i=0;i<count&&motes.length<maxMotes-28;i++){
     const a=rand()*6.283,r=(.35+rand()*.65)*spread;
     motes.push({
       bx:cx+cos(a)*r,by:cy+.45+rand()*height,bz:cz+sin(a)*r,
       x:0,y:0,z:0,ox:0,oy:0,oz:0,
       phase:rand()*6.283,speed:.55+rand()*.65,size:.7+rand()*.85,
       colour:colours[i%colours.length],mineOnly,lantern:false
     })
   }
 }

 // Seed glowing motes around the mine seams and deep caverns.
 const palettes=[
   [0xffdc78,0xffb752,0xfff3b8], // West mine sunstone seam
   [0xd68c54,0x73cfa8,0xffcf77], // Copper works
   [0xff9357,0xffd782,0xe86b42], // Mushroom halls
   [0x8ae8ff,0xc7f7ff,0x64b8ff], // Ice caves
   [0xffc66e,0x8598d8,0xffe49c], // Black seams
   [0x56ecff,0x99f8ff,0x45a4ff], // Crystal vault
   [0x63f0ff,0xc2fcff,0x7abaff]  // End of the line
 ];
 landings.forEach(([x,y,z],i)=>{
   const count=i>=5?22:i===3?18:12;
   addCluster(x+.5,y,z+.5,count,i>=5?6.2:4.8,i>=5?4.8:3.4,palettes[i])
 });
 // Extra shimmer right by the sunstone face and lift terminal.
 addCluster(-27.2,1.6,17.5,10,2.2,2.4,palettes[0]);
 addCluster(16.2,-92.4,-11.8,14,2.8,3.2,palettes[6]);

 const lanternMotes=[];
 function syncLantern(x,y,z,value){
   for(let i=lanternMotes.length-1;i>=0;i--){
     if(lanternMotes[i].lx===x&&lanternMotes[i].ly===y&&lanternMotes[i].lz===z)lanternMotes.splice(i,1)
   }
   if(value!==EXTRA.lantern)return;
   for(let k=0;k<3&&lanternMotes.length<28;k++){
     const a=k*2.094+((x*17+z*31)&7)*.3;
     lanternMotes.push({
       lx:x,ly:y,lz:z,
       bx:x+.5+cos(a)*.78,by:y+.42+k*.18,bz:z+.5+sin(a)*.78,
       x:x+.5,y:y+.5,z:z+.5,ox:0,oy:0,oz:0,
       phase:a,speed:.9+k*.22,size:.68+k*.16,
       colour:k===1?0xfff1be:0xffbe7d,mineOnly:false,lantern:true
     })
   }
 }

 function update(dt,t,p,vx,vz,sun){
   const underground=p.y<4.5;
   const dusk=sun<.55;
   if(!underground&&!dusk&&!lanternMotes.length){
     mesh.visible=false;mesh.count=0;return
   }
   const reduced=api.reduced;
   let count=0;
   const stepList=(list)=>{
     for(const m of list){
       if(m.mineOnly&&!underground)continue;
       if(m.lantern&&!underground&&!dusk&&m.by>4.5)continue;
       const dx=m.bx-p.x,dy=m.by-p.y,dz=m.bz-p.z;
       if(dx*dx+dy*dy+dz*dz>289)continue;
       const drift=reduced?0:t*m.speed+m.phase;
       m.x=m.bx+.34*cos(drift)+m.ox;
       m.y=m.by+.26*sin(drift*1.35)+m.oy;
       m.z=m.bz+.34*sin(drift*.87)+m.oz;
       if(!reduced&&dt>0)pushMote(m,p.x,p.y,p.z,vx,vz,dt);
       if(get(floor(m.x),floor(m.y),floor(m.z)))continue;
       const pulse=reduced?.85:.58+.42*sin(t*2.9+m.phase*2.1);
       const scale=m.size*pulse;
       dummy.position.set(m.x,m.y,m.z);
       dummy.rotation.set(drift*.6,drift,drift*.4);
       dummy.scale.setScalar(scale);
       dummy.updateMatrix();
       mesh.setMatrixAt(count,dummy.matrix);
       mesh.setColorAt(count++,tint.set(m.colour))
     }
   };
   stepList(motes);
   stepList(lanternMotes);
   mesh.visible=count>0;
   mesh.count=count;
   if(count){
     mesh.instanceMatrix.needsUpdate=true;
     mesh.instanceColor.needsUpdate=true
   }
 }

 function dispose(){
   scene.remove(mesh);
   mesh.dispose();
   geo.dispose();
   mat.dispose()
 }

 return {update,syncLantern,dispose,get count(){return mesh.count}}
}
