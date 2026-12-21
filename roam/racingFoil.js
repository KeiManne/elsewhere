// Riveted aluminium aerofoil. Build the blade, its inset racing stripes
// and its end plates once. The hinge sits over the two black uprights.
export function foilStamp(T){
 const positions=[],normals=[],strips=[];
 const paint=-1,trim=-2;
 const alloy=0xa8a9ae,carbon=0x252431,brass=0xc9973e;
 function press(shape,c,x,y,z,rx=0,ry=0,rz=0){
   if(shape.index)shape=shape.toNonIndexed();
   shape.rotateX(rx);shape.rotateY(ry);shape.rotateZ(rz);shape.translate(x,y,z);
   const {position,normal}=shape.attributes;
   positions.push(...position.array);normals.push(...normal.array);
   strips.push([c,position.count])
 }
 const section=[[-.336,.023],[-.329,.043],[-.312,.057],[-.234,.063],
    [.071,.029],[.34,.017],[.34,-.016],[.075,-.039],[-.25,-.057],[-.315,-.027]];
 function extrusion(rim,w,edge){
   const path=new T.Shape(rim.map(([z,y])=>new T.Vector2(-z,y)));
   const g=new T.ExtrudeGeometry(path,{depth:w-2*edge,bevelEnabled:!!edge,bevelSegments:2,bevelSize:edge,bevelThickness:edge});
   return g.rotateY(Math.PI/2)
 }
 const cut=[-.991,-.834,-.796,-.752,-.668,.668,.752,.796,.834,.991];
 for(let i=1;i<cut.length;i++)press(extrusion(section,cut[i]-cut[i-1],0),i%2?paint:trim,cut[i-1],0,0);
 press(new T.BoxGeometry(1.967,.032,.053),carbon,0,-.013,.34);
 press(new T.BoxGeometry(1.974,.013,.049),trim,0,.009,.34);
 for(const s of [-1,1]){
   const edge=[[-.337,.034],[-.312,.082],[.103,.119],[.311,.088],
     [.347,.048],[.347,-.109],[.198,-.161],[-.281,-.104],[-.337,-.054]];
   press(extrusion(edge,.065,.017),paint,s<0?-1.037:1.008,0,0);
   press(new T.CylinderGeometry(.092,.092,.16,12),carbon,s*.529,-.048,0,0,0,Math.PI/2);
   for(const r of [.423,.635])press(new T.CylinderGeometry(.073,.073,.046,12),brass,s*r,-.048,0,0,0,Math.PI/2);
   for(const z of [-.251,.182]){
     press(new T.CylinderGeometry(.027,.027,.016,8),alloy,s*1.061,0,z,0,0,Math.PI/2);
     press(new T.BoxGeometry(.018,.009,.031),carbon,s*1.068,0,z,.7)
   }
 }
 const position=new T.Float32BufferAttribute(positions,3),normal=new T.Float32BufferAttribute(normals,3);
 // Same casting for all seven paint schemes.
 return (body,stripe)=>{
   const colors=new T.BufferAttribute(new Uint8Array(position.count*3),3,true);
   const colour=new T.Color();
   let i=0;
   for(const [c,n] of strips){
     colour.set(c===paint?body:c===trim?stripe:c);
     for(let j=0;j<n;j++)colors.setXYZ(i++,colour.r,colour.g,colour.b)
   }
   return new T.BufferGeometry().setAttribute('position',position)
     .setAttribute('normal',normal).setAttribute('color',colors)
 }
}

export function racingFoil(T,root,geometry,material){
 material.vertexColors=true;
 const blade=new T.InstancedMesh(geometry,material,1);
 blade.receiveShadow=true;blade.position.set(0,1.368,1.237);root.add(blade);
 let angle=-.158;
 return (dt,rapid,brake,air,impact,quiet)=>{
   const target=quiet?-.158:air?-.068:-.158-.54*rapid*brake+.124*impact;
   angle=quiet||!rapid?target:angle+(target-angle)*(1-Math.exp(-13*dt));
   blade.rotation.x=angle
 }
}
