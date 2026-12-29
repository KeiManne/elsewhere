import {sponsors} from './sponsors.js';

export function print(T,key,aspect){
 const slot=sponsors[key];
 if(!slot?.name?.trim())return null;
 const art=document.createElement('canvas'),w=art.width=768,h=art.height=Math.round(w/aspect);
 const g=art.getContext('2d'),texture=new T.CanvasTexture(art);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 texture.name='Sponsor / '+key;
 g.fillStyle=slot.paper||'#ffefcf';g.fillRect(0,0,w,h);
 g.fillStyle=slot.ink||'#17263a';g.textAlign='center';g.textBaseline='middle';
 const name=slot.name.trim();
 g.font='bold 100px Georgia';
 const size=Math.min(.72*h,85*w/g.measureText(name).width);
 g.font='bold '+size+'px Georgia';g.fillText(name,w/2,h*.52);
 if(/^data:image\/(png|jpeg|webp);base64,/.test(slot.image)){
   texture.userData.keepCanvas=true;
   let disposed=false;
   const image=new Image();
   const releaseAfterUpload=()=>{
     texture.userData.keepCanvas=false;
     const prev=texture.onUpdate;
     texture.onUpdate=t=>{
       prev?.(t);
       if(t.image===art){art.width=art.height=0;t.onUpdate=prev}
     };
     texture.needsUpdate=true
   };
   texture.addEventListener('dispose',()=>{
     disposed=true;image.onload=image.onerror=null;art.width=art.height=0
   });
   image.onload=()=>{
     if(disposed||!art.width||!art.height)return;
     const fit=Math.min(w/image.width,h/image.height);
     g.fillStyle=slot.paper||'#ffefcf';g.fillRect(0,0,w,h);
     g.drawImage(image,(w-fit*image.width)/2,(h-fit*image.height)/2,fit*image.width,fit*image.height);
     releaseAfterUpload()
   };
   image.onerror=()=>{if(!disposed&&art.width&&art.height)releaseAfterUpload()};
   image.src=slot.image
 }
 return texture
}

export function decal(T,root,key,w,h,x,y,z,yaw=0,pitch=0){
 const map=print(T,key,w/h);
 if(!map)return null;
 const mat=new T.MeshStandardMaterial({map,roughness:.78,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.23});
 const face=new T.Mesh(new T.PlaneGeometry(w,h),mat);
 face.name=map.name;face.position.set(x,y,z);face.rotation.set(pitch,yaw,0,'YXZ');
 face.receiveShadow=true;root.add(face);return face
}

export function coastalBlimp(T,scene){
 if(!sponsors.airship?.name?.trim())return;
 const body=new T.Group(),hull=new T.MeshStandardMaterial({color:0xffebc5,roughness:.44});
 const trim=new T.MeshStandardMaterial({color:0x183548,roughness:.59});
 const air=new T.Mesh(new T.SphereGeometry(1,48,24),hull);air.scale.set(13,3.7,3.7);body.add(air);
 function box(x,y,z,w,h,d){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),trim);m.position.set(x,y,z);body.add(m);return m
 }
 box(-.3,-3.75,0,4.6,1.1,1.54);
 for(const sign of [-1,1]){
   box(-11,sign*2.13,0,3.68,2.42,.18).rotation.z=-sign*.5;
   box(-11,0,sign*2.13,3.68,.18,2.42).rotation.y=sign*.5;
   const face=decal(T,body,'airship',15,3.99,0,0,0,sign===1?0:Math.PI);
   const g=new T.PlaneGeometry(15,3.99,36,10),p=g.attributes.position;
   for(let j=0;j<p.count;j++)p.setZ(j,.052+3.7*Math.sqrt(1-(p.getX(j)/13)**2-(p.getY(j)/3.7)**2));
   g.computeVertexNormals();face.geometry.dispose();face.geometry=g
 }
 scene.add(body);
 let a=.52;
 return (dt,still)=>{
   if(!still)a+=dt*.031;
   body.position.set(-38+16*Math.cos(a),31+1.3*Math.sin(3*a),-12-53*Math.sin(a));
   body.rotation.y=Math.atan2(53*Math.cos(a),-16*Math.sin(a))
 }
}

export function landingFlag(T,scene,ground){
 const x=-4.6,z=3.6,y=ground(x,z);
 const flag=decal(T,scene,'lander',1.84,.92,x+.92,y+1.85,z,Math.PI);
 if(!flag)return;
 const pole=new T.Mesh(new T.CylinderGeometry(.026,.036,2.56,12),new T.MeshStandardMaterial({color:0xaeb4b8}));
 pole.position.set(x,y+1.12,z);pole.castShadow=true;flag.castShadow=true;scene.add(pole)
}

