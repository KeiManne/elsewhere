import {printPose,releaseTime} from './weatherSlip.js';
// Vesper's recorder. The rotor, fabric, snow and plotted gusts follow the
// same wind clock. Only the paper moves once a print has been requested.
const {sin,cos,PI,floor,min,max}=Math;
const wind=t=>12+2.1*sin(t*1.47)+1.7*sin(t*3.73)+.72*sin(t*8.2)+.27*sin(t*12.7);

export function weather(T,root,rotor,z,ground){
 function card(w,h,x,y,depth,width,height,lit){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.userData.keepCanvas=true;
   const plane=new T.Mesh(new T.PlaneGeometry(width,height,lit?1:6,lit?1:22),lit?
     new T.MeshBasicMaterial({map:m,toneMapped:false}):
     new T.MeshStandardMaterial({map:m,side:T.DoubleSide,roughness:.85}));
   plane.position.set(x,y,z+depth);root.add(plane);
   return {plane,m,ctx:c.getContext('2d')}
 }
 const face=card(480,184,0,1.52,.38,.865,.334,true);
 const reports=[0,1].map(()=>{
   const slip=card(220,288,-.132,1.174,.423,.366,.475,false);
   slip.plane.castShadow=slip.plane.receiveShadow=true;
   slip.plane.visible=false;
   slip.plane.geometry.boundingSphere=new T.Sphere(new T.Vector3(),.61);
   slip.plane.material.alphaTest=.44;
   slip.bed=(x,depth)=>ground(x,z+depth);
   return slip
 });
 let strip=reports[0];
 const rope=new T.CatmullRomCurve3([[-.398,1.144,.444],[-.37,1.048,.495],[-.201,1.037,.473],
   [-.073,1.039,.477],[.079,1.06,.483],[.136,1.143,.444]].map(v=>new T.Vector3(...v)));
 const string=new T.Mesh(new T.TubeGeometry(rope,24,.009,7,false),new T.MeshStandardMaterial({color:0xac2a0a,roughness:.78}));
 string.position.z=z;string.visible=false;root.add(string);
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
   b.fillStyle='#00142648';
   for(let i=0;i<184;i+=3)b.fillRect(0,i,480,1);
   const edge=b.createLinearGradient(0,0,75,184);
   edge.addColorStop(0,'#fff9e533');edge.addColorStop(.16,'#eef9ff13');edge.addColorStop(.5,'#fff0');
   b.fillStyle=edge;b.fillRect(0,0,480,184);
   face.m.needsUpdate=true
 }
 let second=-1;
 function print(t,day,tear){
   if(strip.plane.visible){
     if(!strip.free||strip.age<releaseTime)strip.plane.visible=false;
     strip=strip===reports[0]?reports[1]:reports[0]
   }
   strip.free=day===842||day===845;
   strip.tear=tear;
   strip.tied=day===844;strip.landed=false;strip.age=0;strip.plane.visible=true;
   const b=strip.ctx;
   b.fillStyle='#ffecc2';b.fillRect(0,0,220,288);
   b.fillStyle='#4a301c';b.font='bold 31px monospace';b.fillText('DAY '+day,28,68);
   b.fillRect(27,81,166,2);
   b.font='bold 27px monospace';b.fillText(wind(t).toFixed(1)+' m/s',29,127);
   for(let i=8;i<285;i+=13){b.clearRect(6,i,4,6);b.clearRect(210,i,4,6)}
   b.fillStyle='#b79763';
   for(let i=0;i<288;i+=3)b.fillRect(14,i,1,2);
   b.fillStyle='#694334';b.font='13px monospace';b.fillText('VP     08   /   MET',27,27);
   b.save();b.translate(25,152);b.lineWidth=3;b.strokeStyle='#a63018';trace(b,t,170,105);b.restore();
   strip.m.needsUpdate=true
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
   for(const slip of reports)if(slip.plane.visible&&!slip.landed){
     if(!reduced&&slip.free&&slip.age<releaseTime&&slip.age+dt>=releaseTime)slip.tear?.();
     slip.age+=dt;
     slip.landed=printPose(slip.plane,t,slip.age,air,slip.free,reduced,slip.bed)===1;
     slip.plane.position.z+=z
   }
   string.visible=!!strip.tied&&(reduced||strip.age>.41)
   return air
 }
 return {print,update}
}
