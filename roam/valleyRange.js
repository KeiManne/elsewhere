// Past the last editable column the river bends between two snow lines.
// The mountains share one static draw. No part is underneath the player.
export function range(T,scene){
 const {sin,cos,abs,floor,max}=Math;
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2400);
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
 // The path leaves the last rice terrace, crosses low sand and
 // disappears between two ridges. Put the cliffs on the far side.
 function outcrop(x,z,h,w,d,c){
   dummy.position.set(x,(h-2)*.5,z);dummy.scale.set(w,h+2,d);
   dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.set(c))
 }
 for(let row=0;row<9;row++){
   const z=42+row*4,width=row<4?2:3;
   for(let x=-61;x<=62;x+=width){
     const crest=sin(x*.137-row*.46)+.61*cos(x*.224+row*.529)+.36*cos(x*.09);
     const shoulder=Math.min(1,abs(x+4*sin(.41*row))*.086);
     const h=5.73+Math.round((.69+shoulder)*(crest+1.54)*row*.286*2)/2;
     outcrop(x,z,h,width,4,row<2?0xd69256:crest<0?0xc98251:0xe8a869)
   }
 }
 for(let x=-80;x<=80;x+=2){
   const v=abs(x+5),fold=2.09*sin(.41*x)+.89*sin(1.27*x);
   const scarp=max(0,Math.min(1,(v-9+fold)*.151)),height=9.5+scarp*(9+5*sin(.19*x)+fold);
   const line=82+4*cos(x*.115)+floor(fold);
   outcrop(x,line,height,2,12,0xb66b42);
   outcrop(x,line-6,6+.66*(height-7),2,6,0xd28b5b);
   const far=12+floor(7*abs(cos(.085*x))+(sin(.17*x)>.4?13:4)+fold);
   outcrop(x,105,far,2,17,0x965035)
 }
 mesh.receiveShadow=true;scene.add(mesh)
}
