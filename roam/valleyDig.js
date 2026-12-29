// Chips are transient. Dropped blocks remain physical until they reach the courier.
import {depth,B} from './seams.js';
import {EXTRA,isPlaceable,tileSlot} from './valleyCraft.js';

const {sin,cos,max,min,floor,hypot,exp,PI}=Math;

// Damped spring-settle profile for newly placed blocks. Scales stay >= 1.004
// throughout the active window so the shell seats snugly over the static voxel
// with zero z-fighting and zero secondary chunk rebuilds.
export const SETTLE_DURATION=.21;
export function springSettle(age){
 if(!(age>=0)||age>=SETTLE_DURATION)return {active:false,sx:1,sy:1,sz:1,lift:0};
 const u=age/SETTLE_DURATION;
 const env=exp(-4.6*u)*(1-u);
 const wave=sin(u*PI*2.5);
 const sy=1.004+env*(.082+.038*wave);
 const sx=1.004+env*(.082-.032*wave);
 const lift=env*.048*(1-u);
 return {active:true,sx,sy,sz:sx,lift}
}

export function fractureFrame(progress){
 return min(9,max(0,floor(progress*10)))
}

// Secondary accent colours per block so voxel break debris matches real
// veins, petals, brass chimes, grass/soil layers and paper lantern frames.
const ACCENTS={
 1:[0x83ab45,0x739842,0x805234,0xc4d977],
 2:[0xb67946,0x995d32,0xd69b63],
 3:[0xeac187,0xd6ab72,0xf6d8a8],
 4:[0xbd3824,0x8e271a,0xde5c44],
 5:[0xfb93a6,0xffd7d8,0xd86f88,0xffeff2],
 6:[0xffdf69,0xffed9a,0x77422f],
 7:[0x377f62,0x4d9a62,0x266347],
 8:[0x51546c,0x3c3f54,0x727690],
 9:[0xfff1dc,0xe4e8f2,0xffffff],
 10:[0x805234,0x643d25,0x9b6844],
 11:[0x77422f,0x5a3022,0x995e42],
 12:[0xb68c62,0xce9d67,0x9b734e],
 15:[0x4ecfa6,0x2b7d72,0xfff1dc],
 [B.sunstone]:[0x514151,0xffce48,0xe29728,0xfff79a],
 [B.copper]:[0x455754,0xda7949,0x55ac91,0xa4d6b5],
 [B.basalt]:[0x312f41,0x232130,0x4c4a5e],
 [B.glass]:[0x77d8e9,0xdbfaff,0xacdcff],
 [B.iron]:[0x67575c,0xd4a78f,0xf8e1d3],
 [B.cap]:[0xc45039,0xffe284,0xfffdea],
 [B.core]:[0x343960,0x46f3ff,0x4a9be0,0xe6f7ff],
 [B.ochre]:[0xbe663e,0xee9542,0x8f412a],
 [B.pine]:[0x285746,0x447c5d,0x92c086],
 [B.coal]:[0x524c50,0x1b1922,0x383644],
 [B.cactus]:[0x5c8849,0x2a653f,0xc1c580],
 [EXTRA.lantern]:[0xffe4b5,0xfff5d6,0x5c3326,0xe3656e],
 [EXTRA.chime]:[0xb3703f,0xf3b84c,0xffe48f,0x5e3422]
};

export function debrisColours(b){
 return ACCENTS[b]||null
}

export function quarry(T,scene,api,map,palette,get,waterLevel,liquid,splash,collect){
 let seed=982;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const cracks=document.createElement('canvas');cracks.width=320;cracks.height=32;
 const g=cracks.getContext('2d');
 // A crack branches from a central impact. Each frame retains the previous cuts
 // and adds edge chips in late stages so fracture reads clearly on dark and light stone.
 function crack(x,y,angle,length,frame,branch){
   for(let i=0;i<length;i++){
     const a=angle+(random()-.5)*1.38;
     x+=cos(a);y+=sin(a);
     if(x<0||y<0||x>=31||y>=31)return;
     const from=min(9,frame+floor(i*.35));
     for(let j=from;j<10;j++){
       const w=j-from>=4&&!branch?2:1,xx=floor(x)+j*32;
       g.fillStyle=j>=7?'#fff3c7c8':'#ffe8ae99';g.fillRect(xx,floor(y)+1,w,w);
       g.fillStyle='#1f1312';g.fillRect(xx,floor(y),w,w)
     }
     if(!branch&&i%4===3)crack(x,y,angle+(random()<.5?1:-1)*1.18,7,from+1,true)
   }
 }
 for(let i=0;i<9;i++)crack(16,16,i*PI*2/9+.25,24,i%5,false);
 // Late-stage edge stress chips near the corners right before shatter.
 for(let j=6;j<10;j++){
   const chips=(j-5)*4;
   for(let k=0;k<chips;k++){
     const cx=k%2?1+floor(random()*5):25+floor(random()*5);
     const cy=k<chips/2?1+floor(random()*5):25+floor(random()*5);
     g.fillStyle='#fff0c490';g.fillRect(j*32+cx,cy+1,2,1);
     g.fillStyle='#1f1312cc';g.fillRect(j*32+cx,cy,2,2)
   }
 }
 const crackMap=new T.CanvasTexture(cracks);
 crackMap.colorSpace=T.SRGBColorSpace;crackMap.generateMipmaps=false;
 crackMap.magFilter=crackMap.minFilter=T.NearestFilter;crackMap.repeat.x=.1;
 const decalGeo=new T.BoxGeometry(1.006,1.006,1.006);
 const decalMat=new T.MeshBasicMaterial({
   map:crackMap,transparent:true,opacity:.72,alphaTest:.15,depthWrite:false,
   toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
 });
 const decal=new T.Mesh(decalGeo,decalMat);
 decal.visible=false;scene.add(decal);

 const gChip=new T.BoxGeometry(),chipCount=220;
 const chipMat=new T.MeshLambertMaterial();
 const chips=new T.InstancedMesh(gChip,chipMat,chipCount+3);
 const waterTint=new T.Color(0x99e8e2);
 chips.setColorAt(0,waterTint);
 chips.receiveShadow=true;
 chips.frustumCulled=false;chips.count=0;scene.add(chips);
 const part=Array.from({length:chipCount},()=>({time:0,tint:new T.Color(),cube:0,float:0}));
 let head=0;
 const dummy=new T.Object3D();
 const chimeTints=[new T.Color(0xffe58f),new T.Color(0xffbd6b),new T.Color(0xfff7d6),new T.Color(0xdba05c)];
 const accentColors=new Map();
 for(const [id,hexes] of Object.entries(ACCENTS)){
   accentColors.set(+id,hexes.map(h=>new T.Color(h)))
 }

 function pickTint(out,material){
   if(!material){out.copy(waterTint);return}
   const list=accentColors.get(material);
   if(list&&list.length){
     out.copy(list[floor(random()*list.length)]).multiplyScalar(.76+random()*.42);
     return
   }
   const base=palette[material];
   out.copy(base||waterTint).multiplyScalar(.62+random()*.64)
 }

 function burst(material,x,y,z,n,force,ax=0,ay=0,az=0,cubic=0){
   const total=api.reduced?Math.ceil(n*.22):n;
   for(let i=0;i<total;i++){
     const b=part[head++%chipCount],a=random()*6.283,v=(.55+random()*3.05)*force;
     b.x=x+.66*(random()-.5)*force;b.z=z+.66*(random()-.5)*force;b.y=y+.16*(random()-.2);
     b.dx=cos(a)*v+ax*force;b.dz=sin(a)*v+az*force;b.dy=(1.05+random()*4.6+ay)*force;
     b.size=(cubic?.075+random()*.072:.048+random()*.078)*Math.sqrt(force);
     pickTint(b.tint,material);
     b.time=.29+random()*.41;b.spin=a*3;b.cube=cubic;b.float=0
   }
 }

 // Gentle rising golden-cedar notes when a Cedar chime rings.
 function chime(x,y,z,step=0){
   const total=api.reduced?2:7;
   for(let i=0;i<total;i++){
     const b=part[head++%chipCount],a=(i/total)*6.283+step*.7+random()*.4;
     b.x=x+.5+cos(a)*.28;b.z=z+.5+sin(a)*.28;b.y=y+.92+random()*.18;
     b.dx=cos(a)*(.32+random()*.35);b.dz=sin(a)*(.32+random()*.35);b.dy=.95+random()*.85;
     b.size=.044+random()*.032;
     b.tint.copy(chimeTints[(i+step)%chimeTints.length]);
     b.time=.46+random()*.28;b.spin=a*2;b.cube=1;b.float=1
   }
 }

 // Pooled spring-settle meshes: 8 reusable slots with in-place UV updates so
 // block placement feels snappy with zero per-edit allocations and zero extra chunk rebuilds.
 const settlePoolSize=8;
 const settleMat=new T.MeshLambertMaterial({
   map,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 });
 const settleShades=[];
 for(let i=0;i<24;i++){
   const sh=[.82,.98,1,.62,1.02,.93][floor(i/4)];
   settleShades.push(sh,sh,sh)
 }
 const settles=Array.from({length:settlePoolSize},()=>{
   const geo=new T.BoxGeometry(1,1,1);
   geo.setAttribute('color',new T.Float32BufferAttribute(settleShades,3));
   const mesh=new T.Mesh(geo,settleMat);
   mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=true;
   scene.add(mesh);
   return {mesh,geo,uv:geo.attributes.uv,active:false,age:0,x:0,y:0,z:0,nx:0,ny:1,nz:0,b:0}
 });
 const settleBaseUV=settles[0].uv.array.slice();
 let settleHead=0;

 function spawnSettle(x,y,z,b,nx,ny,nz){
   if(api.reduced)return;
   const slot=settles[settleHead++%settlePoolSize];
   if(slot.b!==b){
     slot.b=b;
     const uv=slot.uv,tex=tileSlot(b);
     for(let i=0;i<24;i++){
       const face=floor(i/4);
       const side=b===1&&face!==2?face===3?10:13:tex;
       uv.setXY(i,(side+.049+.902*settleBaseUV[i*2])/32,.049+.902*settleBaseUV[i*2+1])
     }
     uv.needsUpdate=true
   }
   slot.x=x;slot.y=y;slot.z=z;slot.nx=nx;slot.ny=ny;slot.nz=nz;
   slot.age=0;slot.active=true;
   slot.mesh.visible=true;
   const st=springSettle(0);
   slot.mesh.position.set(x+.5+nx*st.lift,y+.5+ny*st.lift,z+.5+nz*st.lift);
   slot.mesh.scale.set(st.sx,st.sy,st.sz)
 }

 let hitPulse=0,crackCell=null,crackProgress=0;
 function fracture(cell,progress=0){
   crackCell=cell||null;
   crackProgress=progress;
   decal.visible=!!cell;
   if(!cell)return;
   const pulse=api.reduced?0:hitPulse;
   const jitter=pulse*.016;
   decal.position.set(
     cell.x+.5+(jitter?(random()-.5)*jitter:0),
     cell.y+.5+(jitter?(random()-.5)*jitter:0),
     cell.z+.5+(jitter?(random()-.5)*jitter:0)
   );
   decal.scale.setScalar(1.006+.008*progress+.014*pulse);
   decalMat.opacity=.58+.38*min(1,progress);
   crackMap.offset.x=fractureFrame(progress)*.1
 }

 function surface(b){
   return b===2||b===11||b===EXTRA.chime||b===EXTRA.lantern?'wood':b===12?'sand':[1,5,7,9,10].includes(b)?'grass':b===15?'metal':'stone'
 }
 function strike(b,strength){
   // The tool hits the block independently of the player's stride.
   if(b===EXTRA.lantern){api.foley?.('paper',strength*.72);api.foley?.('timber',strength*.38);return}
   if(b===EXTRA.chime){api.foley?.('timber',strength*.76);return}
   const kind=b===B.glass?'glass':({wood:'timber',grass:'turf',sand:'scoop',metal:'plating',stone:'rock'})[surface(b)];
   api.foley?.(kind,strength)
 }
 function place(x,y,z,b,nx=0,ny=1,nz=0){
   strike(b,.73);
   spawnSettle(x,y,z,b,nx,ny,nz);
   if(api.reduced)return;
   for(const sign of [-1,1]){
     burst(b,x+.5+sign*.52,y+.036,z+.5,3,.37,sign,0,0,0);
     burst(b,x+.5,y+.036,z+.5+sign*.52,3,.37,0,0,sign,0)
   }
 }
 function hit(q,b,broken){
   const dx=q.px-q.x,dy=q.py-q.y,dz=q.pz-q.z;
   hitPulse=1;
   if(broken){
     // Layered shatter: chunky cubic voxel cores from the block interior plus crisp face splinters.
     burst(b,q.x+.5,q.y+.5,q.z+.5,24,.96,dx*.5,dy*.5+.45,dz*.5,1);
     burst(b,q.x+.5+dx*.45,q.y+.5+dy*.45,q.z+.5+dz*.45,18,1.08,dx,dy+.2,dz,0)
   }else{
     burst(b,q.x+.5+dx*.5,q.y+.5+dy*.5,q.z+.5+dz*.5,8,.58,dx,dy,dz,0)
   }
   strike(b,broken?.92:.38)
 }
 const loose=[],models=new Map(),material=new T.MeshLambertMaterial({map,vertexColors:true});
 function miniature(b){
   if(!models.has(b)){
     const geometry=new T.BoxGeometry(.37,.37,.37),uv=geometry.attributes.uv,col=[];
     const tex=tileSlot(b);
     for(let i=0;i<24;i++){
       const side=floor(i/4),sh=[.84,.57,1.13,.39,.98,.66][side];
       const tile=b===1&&side!==2?side===3?10:13:tex;
       uv.setXY(i,(tile+.05+.9*uv.getX(i))/32,.05+.9*uv.getY(i));
       col.push(sh,sh,sh)
     }
     geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));models.set(b,geometry)
   }
   const mesh=new T.Mesh(models.get(b),material);
   mesh.castShadow=mesh.receiveShadow=true;return mesh
 }
 // Keep one hidden loose-block sample so background warmup can compile
 // the drop shader and shadow depth pass before the player digs a block.
 const looseSample=miniature(1);
 looseSample.visible=false;
 const meshes=[decal,chips,settles[0].mesh,looseSample];
 for(const m of meshes)m.userData.warmAlways=true;
 const warmGroup=new T.Group();
 warmGroup.visible=false;
 warmGroup.children.push(...meshes);
 const key='km.valley.loose',glint=new T.Color(0xfff4b9);
 let nearest=null;
 function save(){
   try{api.storage.setItem(key,JSON.stringify(loose.map(({b,x,y,z})=>[b,x,y,z])))}catch{}
 }
 function add(b,x,y,z,toss=true){
   const mesh=miniature(b);mesh.position.set(x,y,z);scene.add(mesh);
   loose.push({mesh,b,x,y,z,dx:toss?random()*1.6-.8:0,dy:toss?4.3:0,dz:toss?random()*1.6-.8:0,age:0,turn:random()*6.28,lift:0,pulling:false});
   if(toss)save()
 }
 try{
   for(const [b,x,y,z] of JSON.parse(api.storage.getItem(key)||'[]')){
     if(Number.isInteger(b)&&isPlaceable(b)&&[x,y,z].every(Number.isFinite)&&Math.abs(x)<41&&Math.abs(z)<41&&y>-depth&&y<48)add(b,x,y,z,false)
   }
 }catch{}
 let stroke=0;
 function step(p,force,wet,yaw=0){
   if(wet){
     const entry=force>.7;
     stroke=entry?0:stroke>0?-1:1;
     let x=p.x+.38*stroke*cos(yaw),z=p.z-.38*stroke*sin(yaw);
     if(!liquid(x,z)){x=p.x;z=p.z}
     splash(x,z);
     burst(0,x,waterLevel+.03,z,entry?14:6,force);
     api.foley('swim',force,stroke*.39);
     return
   }
   const b=get(floor(p.x),floor(p.y-.045),floor(p.z));
   if(!b)return;
   burst(b,p.x,p.y+.03,p.z,force>.64?14:5,force);
   if(b===B.glass)api.foley('iceStep',force);
   else if(b===B.core)api.foley('glass',force*.61);
   else api.foley?.(surface(b),force)
 }
 const palm=new T.Vector3();
 function unobstructed(p,q){
   const dx=q.x-p.x,dz=q.z-p.z,dy=q.mesh.position.y-p.y-1.53;
   for(let n=1;n<14;n++){
     const a=n/14;
     if(get(floor(p.x+dx*a),floor(p.y+1.53+dy*a),floor(p.z+dz*a)))return false
   }
   return true
 }
 function update(dt,t,p,camera){
   if(hitPulse>0){
     hitPulse*=exp(-dt*18);
     if(hitPulse<.01)hitPulse=0;
     if(crackCell)fracture(crackCell,crackProgress)
   }
   for(const slot of settles){
     if(!slot.active)continue;
     slot.age+=dt;
     const st=springSettle(slot.age);
     if(!st.active){slot.active=false;slot.mesh.visible=false;continue}
     slot.mesh.position.set(slot.x+.5+slot.nx*st.lift,slot.y+.5+slot.ny*st.lift,slot.z+.5+slot.nz*st.lift);
     slot.mesh.scale.set(st.sx,st.sy,st.sz)
   }
   if(camera)palm.set(.317*min(1,camera.aspect/1.24),-.275,-.558).applyQuaternion(camera.quaternion).add(camera.position);
   else palm.set(p.x,p.y+.94,p.z);
   let count=0;
   for(const q of part){
     if(q.time<=0)continue;
     q.time-=dt;
     const drag=exp(-(q.float?3.4:2.2)*dt);q.dx*=drag;q.dz*=drag;
     if(q.float){q.dy*=exp(-1.8*dt)}else q.dy-=dt*14;
     q.x+=dt*q.dx;q.z+=dt*q.dz;
     const y=q.y+q.dy*dt;
     if(!q.float&&q.dy<0&&get(floor(q.x),floor(y),floor(q.z))){
       q.dy*=-.28;q.dx*=.64;q.dz*=.64;q.y=floor(y)+1.017
     }else q.y=y;
     const r=q.size*max(0,min(1,q.time*(q.float?3.5:7)));
     dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(q.spin,q.time*7,q.spin+q.time*9);
     if(q.cube)dummy.scale.set(r,r*.92,r*.96);
     else dummy.scale.set(r,.46*r,.72*r);
     dummy.updateMatrix();chips.setMatrixAt(count,dummy.matrix);chips.setColorAt(count++,q.tint)
   }
   let changed=false,best=Infinity;
   nearest=null;
   for(let i=loose.length-1;i>=0;i--){
     const q=loose[i],mesh=q.mesh;
     q.age+=dt;
     const reach=hypot(p.x-q.x,p.z-q.z),height=mesh.position.y-p.y;
     // Reaching sideways into a pit shouldn't cost the player a block of pickup range.
     if(!q.pulling&&q.age>.28&&reach<2.65&&height> -2.1&&height<3&&unobstructed(p,q)){
       q.pulling=true;q.caught=0;q.from=mesh.position.clone()
     }
     if(q.pulling){
       // The hand is a moving destination. Keep the saved drop at its real
       // coordinates until it has joined the inventory, even on a map jump.
       const u=min(1,(q.caught+=dt)/.265);
       const ease=u*u*(3-2*u);
       mesh.position.lerpVectors(q.from,palm,ease);
       if(!api.reduced)mesh.position.y+=.27*sin(u*PI);
       mesh.scale.setScalar(1-.59*ease);
       if(u===1){
         scene.remove(mesh);loose.splice(i,1);collect(q.b);changed=true;continue
       }
     }else{
       const wet=q.y<waterLevel&&liquid(q.x,q.z,q.y);
       const drag=exp(-dt*(wet?4:1.7));
       q.dx*=drag;q.dz*=drag;
       const dx=q.x+q.dx*dt,dz=q.z+q.dz*dt;
       if(!get(floor(dx),floor(q.y),floor(q.z))&&Math.abs(dx)<39.82)q.x=dx;else q.dx*=-.23;
       if(!get(floor(q.x),floor(q.y),floor(dz))&&Math.abs(dz)<39.82)q.z=dz;else q.dz*=-.23;
       q.dy+=dt*(wet?10:-16);
       if(wet)q.dy*=exp(-dt*4);
       const y=q.y+q.dy*dt;
       if(!wet&&y<waterLevel&&q.dy< -1&&liquid(q.x,q.z,y)){
         splash(q.x,q.z);
         burst(0,q.x,waterLevel,q.z,6,.5)
       }
       const ix=floor(q.x),iz=floor(q.z),below=floor(y-.19);
       if(get(ix,floor(q.y),iz)){q.y+=dt*5.2;q.dy=0}
       else if(q.dy>0&&get(ix,floor(y+.19),iz))q.dy*=-.24;
       else if(q.dy<0&&get(ix,below,iz)){
         q.y=below+1.19;q.dy=q.dy< -1.4?-q.dy*.29:0;q.dx*=.47;q.dz*=.47
       }else q.y=y
       // Keep the collectible above the lip of a freshly dug hole, even on a riverbank.
       const iy=floor(q.y);
       const pocket=!get(ix,iy+1,iz)&&((get(ix-1,iy,iz)&&get(ix+1,iy,iz))||(get(ix,iy,iz-1)&&get(ix,iy,iz+1)));
       const surface=liquid(ix,iz,q.y)&&!get(ix,floor(waterLevel),iz);
       const lift=surface?max(0,min(.36,waterLevel+.34-q.y)):pocket?iy+1.24-q.y:0;
       q.lift+=(lift-q.lift)*(1-exp(-dt*14));
       mesh.position.set(q.x,q.y+q.lift+(api.reduced?.08:.12+.065*sin(q.turn+4*t)),q.z);
       const distance=hypot(reach,mesh.position.y-p.y-.94);
       if(distance<best){best=distance;nearest=q}
     }
     mesh.rotation.set(.05,api.reduced?.59:q.turn+t*1.75,0)
   }
   if(nearest&&best<16){
     const {x,y,z}=nearest.mesh.position;
     const r=api.reduced?.11:.048+.162*max(0,sin(nearest.turn+t*4))**4;
     if(r>.016){
       dummy.position.set(x+.19,y+.31,z);dummy.rotation.set(0,.38,0);
       for(let j=0;j<3;j++){
         dummy.scale.set(j===0?r*.77:.032,j===1?r:.032,j===2?r*.77:.032);
         dummy.updateMatrix();chips.setMatrixAt(count,dummy.matrix);chips.setColorAt(count++,glint)
       }
     }
   }
   chips.count=count;
   if(count)chips.instanceMatrix.needsUpdate=chips.instanceColor.needsUpdate=true;
   if(changed)save()
 }
 function dispose(){
   if(loose.length)save();
   warmGroup.children.length=0;
   for(const geo of models.values())geo.dispose();
   material.dispose();
   decalGeo.dispose();decalMat.dispose();crackMap.dispose();
   cracks.width=cracks.height=0;
   gChip.dispose();chipMat.dispose();chips.dispose();
   for(const slot of settles){scene.remove(slot.mesh);slot.geo.dispose()}
   settleMat.dispose()
 }
 return {burst,chime,fracture,hit,add,step,update,dispose,place,meshes,warmGroup,get nearest(){
   if(!nearest)return null;
   const {x,y,z}=nearest.mesh.position;
   return {x,y,z,b:nearest.b}
 }}
}
