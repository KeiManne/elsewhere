// Chips are transient. Dropped blocks remain physical until they reach the courier.
import {block,depth,B} from './seams.js';
export function quarry(T,scene,api,map,palette,get,waterLevel,liquid,splash,collect){
 const {sin,cos,max,min,floor,hypot,exp}=Math;
 let seed=982;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const cracks=document.createElement('canvas');cracks.width=320;cracks.height=32;
 const g=cracks.getContext('2d');
 // A crack branches from a central impact. Each frame retains the previous cuts.
 function crack(x,y,angle,length,frame,branch){
   for(let i=0;i<length;i++){
     const a=angle+(random()-.5)*1.4;
     x+=cos(a);y+=sin(a);
     if(x<0||y<0||x>=31||y>=31)return;
     const from=min(9,frame+floor(i*.37));
     for(let j=from;j<10;j++){
       const w=j-from>=5&&!branch?2:1,xx=floor(x)+j*32;
       g.fillStyle='#ffe8ae99';g.fillRect(xx,floor(y)+1,w,w);
       g.fillStyle='#231614';g.fillRect(xx,floor(y),w,w)
     }
     if(!branch&&i%5===3)crack(x,y,angle+(random()<.5?1:-1)*1.2,6,from+1,true)
   }
 }
 for(let i=0;i<8;i++)crack(16,16,i*Math.PI/4+.3,24,i%5,false);
 const crackMap=new T.CanvasTexture(cracks);
 crackMap.colorSpace=T.SRGBColorSpace;crackMap.generateMipmaps=false;
 crackMap.magFilter=crackMap.minFilter=T.NearestFilter;crackMap.repeat.x=.1;
 const decal=new T.Mesh(new T.BoxGeometry(1.006,1.006,1.006),new T.MeshBasicMaterial({map:crackMap,alphaTest:.47,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 decal.visible=false;scene.add(decal);
 const gChip=new T.BoxGeometry(),chipCount=148;
 const chips=new T.InstancedMesh(gChip,new T.MeshLambertMaterial(),chipCount+3);
 chips.receiveShadow=true;
 chips.frustumCulled=false;chips.count=0;scene.add(chips);
 const part=Array.from({length:chipCount},()=>({time:0,tint:new T.Color()}));
 let head=0;
 const dummy=new T.Object3D();
 function burst(material,x,y,z,n,force,ax=0,ay=0,az=0){
   for(let i=0;i<(api.reduced?Math.ceil(n*.22):n);i++){
     const b=part[head++%chipCount],a=random()*6.28,v=(.5+random()*2.9)*force;
     b.x=x+.7*(random()-.5)*force;b.z=z+.7*(random()-.5)*force;b.y=y+.12*random();
     b.dx=cos(a)*v+ax*force;b.dz=sin(a)*v+az*force;b.dy=(.9+random()*4.7+ay)*force;
     b.size=(.05+random()*.085)*Math.sqrt(force);
     b.tint.copy(material?palette[material]:waterTint).multiplyScalar(.56+random()*.71);
     b.time=.27+random()*.39;b.spin=a*3
   }
 }
 const waterTint=new T.Color(0x99e8e2);
 function fracture(cell,progress){
   decal.visible=!!cell;
   if(!cell)return;
   decal.position.set(cell.x+.5,cell.y+.5,cell.z+.5);
   crackMap.offset.x=min(9,floor(progress*10))*.1
 }
 function surface(b){
   return b===2||b===11?'wood':b===12?'sand':[1,5,7,9,10].includes(b)?'grass':b===15?'metal':'stone'
 }
 function strike(b,strength){
   // The tool hits the block independently of the player's stride.
   const kind=b===B.glass?'glass':({wood:'timber',grass:'turf',sand:'scoop',metal:'plating',stone:'rock'})[surface(b)];
   api.foley?.(kind,strength)
 }
 function place(x,y,z,b){
   strike(b,.73);
   if(api.reduced)return;
   for(const sign of [-1,1]){
     burst(b,x+.5+sign*.52,y+.036,z+.5,3,.37,sign,0,0);
     burst(b,x+.5,y+.036,z+.5+sign*.52,3,.37,0,0,sign)
   }
 }
 function hit(q,b,broken){
   const dx=q.px-q.x,dy=q.py-q.y,dz=q.pz-q.z;
   burst(b,q.x+.5+dx*.5,q.y+.5+dy*.5,q.z+.5+dz*.5,broken?37:6,broken?1:.55,dx,dy,dz);
   strike(b,broken?.92:.38)
 }
 const loose=[],models=new Map(),material=new T.MeshLambertMaterial({map,vertexColors:true});
 function miniature(b){
   if(!models.has(b)){
     const geometry=new T.BoxGeometry(.37,.37,.37),uv=geometry.attributes.uv,col=[];
     for(let i=0;i<24;i++){
       const side=floor(i/4),sh=[.84,.57,1.13,.39,.98,.66][side];
       const tile=b===1&&side!==2?side===3?10:13:b;
       uv.setXY(i,(tile+.05+.9*uv.getX(i))/32,.05+.9*uv.getY(i));
       col.push(sh,sh,sh)
     }
     geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));models.set(b,geometry)
   }
   const mesh=new T.Mesh(models.get(b),material);
   mesh.castShadow=mesh.receiveShadow=true;return mesh
 }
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
     if(Number.isInteger(b)&&block(b)&&[x,y,z].every(Number.isFinite)&&Math.abs(x)<41&&Math.abs(z)<41&&y>-depth&&y<48)add(b,x,y,z,false)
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
   if(camera)palm.set(.317*min(1,camera.aspect/1.24),-.275,-.558).applyQuaternion(camera.quaternion).add(camera.position);
   else palm.set(p.x,p.y+.94,p.z);
   let count=0;
   for(const q of part){
     if(q.time<=0)continue;
     q.time-=dt;
     const drag=exp(-2.2*dt);q.dx*=drag;q.dz*=drag;q.dy-=dt*14;
     q.x+=dt*q.dx;q.z+=dt*q.dz;
     const y=q.y+q.dy*dt;
     if(q.dy<0&&get(floor(q.x),floor(y),floor(q.z))){
       q.dy*=-.28;q.dx*=.64;q.dz*=.64;q.y=floor(y)+1.017
     }else q.y=y;
     const r=q.size*max(0,min(1,q.time*7));
     dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(q.spin,q.time*7,q.spin+q.time*9);dummy.scale.set(r,.46*r,.72*r);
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
       if(!api.reduced)mesh.position.y+=.27*sin(u*Math.PI);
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
   for(const geo of models.values())geo.dispose();
   material.dispose()
 }
 return {burst,fracture,hit,add,step,update,dispose,place,get nearest(){
   if(!nearest)return null;
   const {x,y,z}=nearest.mesh.position;
   return {x,y,z,b:nearest.b}
 }}
}
