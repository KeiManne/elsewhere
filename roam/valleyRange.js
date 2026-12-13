// Past the last editable column the river bends between two snow lines.
// The mountains share one static draw. No part is underneath the player.
export function range(T,scene){
 const {sin,cos,abs,floor,max}=Math;
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2200);
 const dummy=new T.Object3D(),tint=new T.Color();
 mesh.count=0;
 const rock=[0x374d6a,0x536278,0x425770],snow=[0xd3e4ef,0xffe7ca,0xf1edea];
 for(let face=0;face<3;face++){
   const north=face===0;
   for(let layer=0;layer<3;layer++){
     const width=layer===2?2:1.5;
     for(let u=-65;u<65;u+=width){
       const v=u+face*86+layer*15;
       const rough=2.4*sin(v*.43)+1.1*cos(v*.78)+.8*cos(1.26*v);
       const fold=abs(sin(v*.069)),ledge=1-abs(sin(v*.128));
       const hill=floor(7+layer*9+fold*10+ledge*(9+layer*3)+rough);
       const cut=abs(u-(face===2?6:4));
       const tall=max(5,floor(hill*(layer===2||north?1:Math.min(1,.16+cut*.045))));
       const depth=layer===0?4:12,r=42+layer*12+depth/2+floor(1.6*sin(v*.25));
       const cap=max(0,Math.min(8,floor(tall-24+rough*.67)));
       const colour=floor(abs(rough*2))%3;
       function step(y,h,c){
         if(h<=0)return;
         dummy.position.set(north?u:face===1?-r:r,y+h*.5,north?-r:u);
         dummy.scale.set(north?width:depth,h,north?depth:width);
         dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.set(c))
       }
       step(-6,6+tall-cap,layer===0&&tall<21?0x23454a:rock[colour]);
       step(tall-cap,cap,snow[colour]);
     }
   }
 }
 mesh.receiveShadow=true;scene.add(mesh)
}
