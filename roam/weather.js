// Vesper's recorder. The rotor, fabric, snow and plotted gusts follow the
// same wind clock. Only the paper moves once a print has been requested.
const {sin,cos,PI,floor,min,max}=Math;
const wind=t=>12+2.1*sin(t*1.47)+1.7*sin(t*3.73)+.72*sin(t*8.2)+.27*sin(t*12.7);

export function weather(T,root,rotor,z){
 function card(w,h,x,y,depth,width,height,lit){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;
   const plane=new T.Mesh(new T.PlaneGeometry(width,height),lit?
     new T.MeshBasicMaterial({map:m,toneMapped:false}):
     new T.MeshStandardMaterial({map:m,side:T.DoubleSide,roughness:.85}));
   plane.position.set(x,y,z+depth);root.add(plane);
   return {plane,m,ctx:c.getContext('2d')}
 }
 const face=card(480,184,0,1.52,.38,.865,.334,true);
 const strip=card(220,288,-.132,1.19,.418,.366,.475,false);
 strip.plane.geometry.translate(0,-.2375,0);
 strip.plane.castShadow=true;
 const sock=new T.CylinderGeometry(.078,.226,1.57,14,20,true);
 sock.rotateZ(-PI/2);sock.translate(.785,0,0);
 const pos=sock.attributes.position,rest=pos.array.slice(),dye=[];
 const red=new T.Color(0xff4214),white=new T.Color(0xfff4cd);
 for(let i=0;i<pos.count;i++)(floor(pos.getX(i)*3.17+.001)%2?white:red).toArray(dye,i*3);
 sock.setAttribute('color',new T.Float32BufferAttribute(dye,3));
 const sleeve=new T.Mesh(sock,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.76}));
 sleeve.position.set(1.92,3.58,z-.69);sleeve.castShadow=true;root.add(sleeve);
 function trace(ctx,t,w,h){
   ctx.beginPath();
   for(let i=0;i<w;i+=2){
     const y=h*(.5-(wind(t-(w-i)/21)-12)/10);
     if(i)ctx.lineTo(i,y);else ctx.moveTo(i,y)
   }
   ctx.stroke()
 }
 function display(t){
   const b=face.ctx;
   b.fillStyle='#071923';b.fillRect(0,0,480,184);
   b.fillStyle='#ffdb93';b.font='bold 24px monospace';b.fillText('VESPER   /   MET 08',18,32);
   b.fillStyle='#cbfff3';b.font='bold 64px monospace';b.fillText(wind(t).toFixed(1),17,115);
   b.font='bold 23px monospace';b.fillText('m/s',18,156);
   b.save();b.translate(192,52);b.fillStyle='#235060';
   for(let i=0;i<=6;i++)b.fillRect(i*45,0,1,106);
   for(let i=0;i<=4;i++)b.fillRect(0,i*26,270,1);
   b.lineWidth=3;b.strokeStyle='#91f4de';trace(b,t,270,104);b.restore();
   b.fillStyle='#ff7448';b.fillRect(429,17,29,15);
   face.m.needsUpdate=true
 }
 let age=1,printed=false,second=-1;
 function print(t,day){
   const b=strip.ctx;
   b.fillStyle='#ffecc2';b.fillRect(0,0,220,288);
   b.fillStyle='#4a301c';b.font='bold 31px monospace';b.fillText('DAY '+day,28,68);
   b.fillRect(27,81,166,2);
   b.font='bold 27px monospace';b.fillText(wind(t).toFixed(1)+' m/s',29,127);
   for(let i=8;i<285;i+=13){b.fillRect(6,i,4,6);b.fillRect(210,i,4,6)}
   b.save();b.translate(25,152);b.lineWidth=3;b.strokeStyle='#a63018';trace(b,t,170,105);b.restore();
   strip.m.needsUpdate=true;age=0;printed=true
 }
 function update(dt,t,position,reduced){
   const air=wind(t);
   rotor.rotation.y+=dt*(reduced?.48:air*.31);
   const phase=reduced?0:t;
   if(!reduced||second<0){
     for(let i=0;i<pos.count;i++){
       const x=rest[i*3],u=x/1.57;
       pos.setY(i,rest[i*3+1]-u*u*(reduced?.15:.32-.016*air)+.045*u*sin(phase*8-6*u));
       pos.setZ(i,rest[i*3+2]+u*(.24+.073*sin(phase*5-4*u)))
     }
     pos.needsUpdate=true
   }
   const tick=floor(t*6),near=position.z<z+8&&Math.abs(position.x)<8;
   if(second<0||near&&tick!==second){display(tick/6);second=tick}
   strip.plane.visible=printed;
   if(printed){
     age=reduced?1:min(1,age+dt*2.31);
     strip.plane.scale.y=.035+.965*(.86*age+.14*floor(age*6)/6);
     strip.plane.rotation.x=-.26-.073*sin(phase*8)-.06*sin(phase*12.9)
   }
   return air
 }
 return {print,update}
}
