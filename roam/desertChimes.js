// Five weathered sandstone and brass wind-chime cairns marking the old night-trade
// trail across Arrakis. Buzz past them at speed on the skiff or ring them on foot
// to wake the chimes and light Saltwell's water store for the night run.
import {appendPart,surfaceNormals} from './surfaceNormals.js';
import {wash,flutter} from './skiffWake.js';
import {well} from './terrain.js';

const {sin,cos,min,max,abs,hypot,atan2,PI}=Math,tau=2*PI;
const STORAGE_KEY='km.desert.chimes';

export const CAIRNS=[
 {
   id:'basin',name:'Basin Wind Cairn',x:26,z:-14,yaw:.48,
   pitch:1,cue:'bell',
   note:'Three brass tubes hang inside a weathered meridian ring. Scratched into the dial plate: "Follow the wind chimes when the heat drops. The traders do not cross at noon."'
 },
 {
   id:'steps',name:'Red Steps Cairn',x:-62,z:-68,yaw:-.64,
   pitch:1.08,cue:'deskBell',
   note:'Sandstone blocks stacked against the west gale. The plate points across the flats: "Red Steps sends mint and post. Saltwell holds the cold store till dusk."'
 },
 {
   id:'saddle',name:'South Saddle Cairn',x:-44,z:62,yaw:.92,
   pitch:1.15,cue:'bell',
   note:'A low saddle where the trade wind splits around the ridge. Hammered into the bronze: "Take the high crest south for speed. Catch the lee slope on the drop."'
 },
 {
   id:'crest',name:'High Crest Sundial',x:-23,z:168,yaw:-.35,
   pitch:1.24,cue:'shopBell',
   note:'The gnomon casts a long thin line down the slip face. Under the scale: "Four chimes along the sand, one at the well. Ring all five and the vault shutter lifts."'
 },
 {
   id:'saltwell',name:'Saltwell Lantern Cairn',x:64,z:28,yaw:2.28,
   pitch:1.33,cue:'deskBell',
   note:'The last marker before Saltwell’s cliffs. A brass arrow points straight into the tunnel: "Lower cistern opens once the five bells answer."'
 }
];

function loadLit(api){
 const set=new Set();
 if(api.has?.('desert-chimes')){
   for(const c of CAIRNS)set.add(c.id);
   return set
 }
 const raw=api.storage?.getItem?.(STORAGE_KEY);
 if(raw){
   for(const token of raw.split(',')){
     if(CAIRNS.some(c=>c.id===token))set.add(token)
   }
 }
 return set
}

function saveLit(api,set){
 api.storage?.setItem?.(STORAGE_KEY,[...set].join(','))
}

export function buildDesertChimes(T,scene,api,area){
 const h=area.ground,mobile=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const root=new T.Group();root.name='WindChimes';scene.add(root);

 const lit=loadLit(api);
 const stoneMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.14});
 const metalMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.58});
 const tubeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.68});
 const lampMat=new T.MeshBasicMaterial({toneMapped:false});
 const ribbonMat=new T.MeshStandardMaterial({color:0xb8381c,roughness:.9,side:T.DoubleSide});
 const haloMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 uv2;void main(){uv2=uv*2.-1.;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying vec2 uv2;void main(){float r=dot(uv2,uv2);if(r>1.)discard;float g=exp(-r*4.2)*(1.-smoothstep(.35,1.,r));gl_FragColor=sRGBTransferEOTF(vec4(1.,.74,.3,g*.52));
#include <colorspace_fragment>
}`
 });

 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),ring=new T.TorusGeometry(1,.065,6,24),orb=new T.SphereGeometry(1,10,7);
 const d=new T.Object3D(),c=new T.Color(),v=new T.Vector3();

 function makeBatch(mat,castShadow){
   const pos=[],rgb=[],idx=[];
   function part(geo,tint,x,y,z,w,b,l,rx=0,ry=0,rz=0,parentM){
     d.position.set(x,y,z);d.rotation.set(rx,ry,rz,'YXZ');d.scale.set(w,b,l);d.updateMatrix();
     if(parentM)d.matrix.premultiply(parentM);
     appendPart(pos,rgb,idx,geo,d.matrix,c.set(tint))
   }
   function finish(){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
     g.setIndex(idx);surfaceNormals(T,g);g.computeBoundingSphere();
     const m=new T.Mesh(g,mat);
     m.castShadow=castShadow;m.receiveShadow=true;
     root.add(m);return m
   }
   return {part,finish}
 }

 const stone=makeBatch(stoneMat,true);
 const metal=makeBatch(metalMat,!mobile);
 const anchor=new T.Object3D();
 const nodes=[];

 const stoneDark=0x7c5942,stoneMid=0x9c7253,stoneLight=0xb88b63;
 const iron=0x2c2327,brass=0xc88d4b,copper=0x9f5932;

 for(let i=0;i<CAIRNS.length;i++){
   const spec=CAIRNS[i],y=h(spec.x,spec.z);
   anchor.position.set(spec.x,y,spec.z);anchor.rotation.set(0,spec.yaw,0);anchor.updateMatrix();
   const M=anchor.matrix;
   // Stepped sandstone plinth sunk deep into the dune crest so no corner ever floats.
   stone.part(cyl,stoneDark,0,-.62,0,.78,1.56,.78,0,0,0,M);
   stone.part(cyl,stoneMid,0,.28,0,.62,.42,.62,0,.3,0,M);
   stone.part(cyl,stoneLight,0,.62,0,.48,.28,.48,0,.7,0,M);
   stone.part(cube,stoneDark,0,.84,0,.66,.12,.66,0,PI*.25,0,M);
   // Brass sundial table and angled gnomon fin.
   metal.part(cyl,iron,0,.94,0,.41,.09,.41,0,0,0,M);
   metal.part(cyl,brass,0,1.0,0,.36,.035,.36,0,0,0,M);
   metal.part(cube,brass,0,1.16,-.04,.022,.34,.22,.42,0,0,M);
   // Twin iron stanchions rising to the curved meridian yoke and lantern hood.
   for(const s of [-1,1]){
     metal.part(cyl,iron,s*.31,2.08,0,.042,2.35,.042,0,0,-s*.045,M);
     metal.part(cyl,brass,s*.31,1.35,0,.06,.07,.06,0,0,0,M);
     metal.part(cyl,brass,s*.25,2.95,0,.056,.065,.056,0,0,0,M)
   }
   // Crossbar for the three brass resonance chimes.
   metal.part(cyl,iron,0,3.04,0,.038,.74,.038,0,0,PI*.5,M);
   // Meridian ring crowning the cairn.
   metal.part(ring,brass,0,3.72,0,.56,.56,.56,0,0,0,M);
   metal.part(ring,copper,0,3.72,0,.42,.42,.42,0,PI*.5,0,M);
   // Hooded lantern cap above the ring.
   metal.part(cyl,iron,0,4.34,0,.22,.08,.22,0,0,0,M);
   metal.part(cyl,brass,0,4.45,0,.06,.19,.06,0,0,0,M);

   nodes.push({
     ...spec,
     index:i,
     y,
     lit:lit.has(spec.id),
     swing:0,
     speed:0,
     wake:{lift:0,speed:0},
     ringEnergy:0,
     cooldown:0,
     glow:lit.has(spec.id)?1:0
   })
 }
 stone.finish();
 metal.finish();

 // 15 articulated brass chime tubes (3 per cairn) in a single draw call.
 const tubeGeo=new T.CylinderGeometry(.032,.036,1,10);
 tubeGeo.translate(0,-.5,0);
 const tubeColors=new Float32Array(tubeGeo.attributes.position.count*3);
 c.setHex(0xdca255);
 for(let i=0;i<tubeColors.length;i+=3){tubeColors[i]=c.r;tubeColors[i+1]=c.g;tubeColors[i+2]=c.b}
 tubeGeo.setAttribute('color',new T.BufferAttribute(tubeColors,3));
 const tubes=new T.InstancedMesh(tubeGeo,tubeMat,CAIRNS.length*3);
 tubes.castShadow=!mobile;tubes.receiveShadow=true;tubes.frustumCulled=false;
 root.add(tubes);

 // 5 glowing lantern cores + 5 soft additive dusk/lit halos.
 const lampGeo=new T.CylinderGeometry(.115,.13,.31,10);
 const lamps=new T.InstancedMesh(lampGeo,lampMat,CAIRNS.length);
 lamps.frustumCulled=false;root.add(lamps);

 const haloGeo=new T.PlaneGeometry(1.18,1.18);
 const halos=new T.InstancedMesh(haloGeo,haloMat,CAIRNS.length);
 halos.frustumCulled=false;halos.renderOrder=2;root.add(halos);

 // 5 fluttering crimson trade ribbons tied to the west stanchion.
 const ribbonGeo=new T.PlaneGeometry(1.18,.15,8,1);
 ribbonGeo.translate(.59,0,0);
 const ribbons=new T.InstancedMesh(ribbonGeo,ribbonMat,CAIRNS.length);
 ribbons.castShadow=false;ribbons.frustumCulled=false;root.add(ribbons);

 for(const g of [cube,cyl,ring,orb])g.dispose();

 const dimLamp=new T.Color(0x523726),litLamp=new T.Color(0xffd27a),ringLamp=new T.Color(0xfff4cf);
 const workColor=new T.Color();
 let near=null;

 function blocked(x,z){
   for(let i=0;i<nodes.length;i++){
     const n=nodes[i],dx=x-n.x,dz=z-n.z;
     if(dx*dx+dz*dz<.74*.74)return true
   }
   return false
 }

 function ringNode(node,t,strength,pan=0,byWake=false){
   const fresh=!node.lit;
   node.lit=true;
   node.ringEnergy=1;
   node.speed+=(byWake?4.8:3.4)*max(.4,strength);
   node.cooldown=byWake?2.4:1.1;
   if(fresh){
     lit.add(node.id);
     saveLit(api,lit)
   }
   api.foley?.(node.cue,.46+.36*min(1,strength),pan);
   if(fresh){
     api.foley?.('deskBell',.42,pan,.11);
     area.press?.(node.x,node.z,t,.68)
   }else if(byWake){
     area.press?.(node.x,node.z,t,.42)
   }
   if(fresh){
     const count=lit.size;
     if(count===CAIRNS.length&&!api.has?.('desert-chimes')){
       api.discover?.('desert-chimes','All five wind chimes answered. Saltwell’s water store is open for the night run.');
       api.foley?.('singing',.72,pan,.28)
     }else if(byWake){
       api.note?.(node.name+' rung ('+count+' of '+CAIRNS.length+').',3.1)
     }
   }
 }

 function update(dt,t,player,camera,ride,vx=0,vz=0){
   near=null;
   const time=api.reduced?0:t;
   const speed=hypot(vx,vz);
   const reach=ride?5.4:4.2;
   let best=reach;
   const right=camera?.matrixWorld?.elements;

   let tubeIdx=0;
   for(let i=0;i<nodes.length;i++){
     const n=nodes[i];
     const dx=n.x-player.x,dz=n.z-player.z,dist=hypot(dx,dz);
     if(n.cooldown>0)n.cooldown=max(0,n.cooldown-dt);
     if(n.ringEnergy>0)n.ringEnergy=max(0,n.ringEnergy-dt*.45);
     const targetGlow=n.lit?1:0;
     n.glow+=(targetGlow-n.glow)*(dt>0?1-Math.exp(-dt*4.2):1);

     // Wake excitation when skiff rockets past.
     let gust=0;
     if(ride&&!api.cover&&speed>7&&dist<11.5){
       const w=wash(dx,dz,vx,vz,false);
       const proximity=max(0,1-dist/9.5);
       gust=max(w,proximity*min(1,(speed-7)/14));
       if(gust>.28&&n.cooldown<=0){
         const pan=right?.76*(right[0]*dx+right[2]*dz)/max(1,dist):0;
         ringNode(n,t,gust,pan,true)
       }
     }
     const wakeLift=flutter(n.wake,dt,gust);

     // Damped harmonic pendulum for the three hanging chimes.
     if(dt>0&&!api.reduced){
       const drive=sin(time*1.9+i*1.7)*.05+wakeLift*.38;
       const accel=-22*(n.swing-drive)-2.8*n.speed;
       n.speed+=accel*dt;
       n.swing+=n.speed*dt;
       n.swing=max(-.68,min(.68,n.swing))
     }else{
       n.swing=0;n.speed=0
     }

     const cs=cos(n.yaw),sn=sin(n.yaw);
     const ringPulse=n.ringEnergy;
     for(let k=-1;k<=1;k++){
       const len=.64-k*.11;
       const localX=k*.18;
       const wx=n.x+localX*cs,wz=n.z-localX*sn;
       const phaseOffset=k*.36;
       const sway=n.swing*(1+.16*k)+sin(time*3.4+i+phaseOffset)*(.03+.09*ringPulse);
       d.position.set(wx,n.y+3.02,wz);
       d.rotation.set(sway*.65,n.yaw,sway,'YXZ');
       d.scale.set(1,len,1);
       d.updateMatrix();
       tubes.setMatrixAt(tubeIdx++,d.matrix)
     }

     // Lantern core + warm halo beacon.
     d.position.set(n.x,n.y+4.16,n.z);
     d.rotation.set(0,n.yaw,0);
     const pulse=1+.08*ringPulse+.03*sin(time*2.6+i);
     d.scale.set(pulse,1,pulse);
     d.updateMatrix();
     lamps.setMatrixAt(i,d.matrix);
     workColor.copy(dimLamp).lerp(litLamp,n.glow).lerp(ringLamp,ringPulse*.75);
     lamps.setColorAt(i,workColor);

     const haloScale=(n.glow*.92+ringPulse*.95)*(n.glow>.02||ringPulse>.02?1:0);
     d.position.set(n.x,n.y+4.16,n.z);
     d.rotation.set(0,0,0);
     d.scale.setScalar(max(.0001,haloScale));
     d.updateMatrix();
     halos.setMatrixAt(i,d.matrix);

     // Ribbon streams downwind (wind dir (-0.38, 0.925)) and whips with skiff wake.
     const rx=n.x-.31*cs,rz=n.z+.31*sn;
     const windYaw=atan2(-.38,.925)+sin(time*2.9+i)*.14+wakeLift*.48;
     d.position.set(rx,n.y+2.82,rz);
     d.rotation.set(.12*sin(time*4.7+i),windYaw,-.24+.35*wakeLift+.1*sin(time*5.3+i),'YXZ');
     d.scale.set(1,1,1);
     d.updateMatrix();
     ribbons.setMatrixAt(i,d.matrix);

     if(dist<best){best=dist;near=n}
   }

   tubes.instanceMatrix.needsUpdate=true;
   lamps.instanceMatrix.needsUpdate=true;
   if(lamps.instanceColor)lamps.instanceColor.needsUpdate=true;
   halos.instanceMatrix.needsUpdate=true;
   ribbons.instanceMatrix.needsUpdate=true;
 }

 function use(t=0){
   if(!near)return false;
   const node=near;
   const wasLit=node.lit;
   ringNode(node,t,.9,0,false);
   const count=lit.size;
   const nextUnlit=nodes.find(n=>!n.lit);
   const done=count===CAIRNS.length;
   const progress=done?'All five wind chimes are lit. Saltwell’s lower water store will open when you visit the tunnel.':count+' of '+CAIRNS.length+' wind chimes lit.';
   const button=done?'Mark Saltwell':nextUnlit?'Mark next cairn':'Close';
   const run=done?()=>api.route?.(well.name):nextUnlit?()=>api.route?.(nextUnlit.name):null;
   api.read?.({
     title:node.name,
     kicker:wasLit?'Desert sundial, '+count+' of '+CAIRNS.length:'Wind chime woken, '+count+' of '+CAIRNS.length,
     body:node.note+' '+progress,
     button:run?button:undefined,
     run:run||undefined
   });
   return true
 }

 function chartPoints(){
   const out=[];
   for(let i=0;i<nodes.length;i++){
     const n=nodes[i];
     if(n.lit||i===0||lit.size>0){
       out.push({x:n.x,z:n.z,name:n.name,icon:n.lit?'sun':'relay'})
     }
   }
   return out
 }

 // Prime instance matrices and colours at build time so USE_INSTANCING_COLOR compiles upfront.
 update(0,0,{x:0,z:0},null,false,0,0);

 return {
   root,
   nodes,
   blocked,
   update,
   use,
   get litCount(){return lit.size},
   get complete(){return lit.size===CAIRNS.length},
   get prompt(){return !near?'':near.lit?'Inspect '+near.name:'Ring '+near.name},
   get points(){return chartPoints()}
 }
}
