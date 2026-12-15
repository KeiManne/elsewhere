import {liftDoor} from './footpath.js';
import {roofline} from './volgaDusk.js';
import {reliefMap,weather} from './relief.js';
import walnutPlate from './surfaces/joinery.jpg';
import cityPlate from '../assets/photos/mid/p12.jpg';
import {cooler} from './garage.js';
import {garageReceipt} from './garageReceipt.js';
import {roomLight} from './roomLight.js';
import {castMap} from './portFaces.js';
import volga from './surfaces/volga.webp';
import guests from './volgaHeads.json' with {type:'json'};
import {human} from './cityPeople.js';
import {salon,wheelPeriod,spinResult,croupier} from './volgaSalon.js';
import {scenery} from './boardwalk.js';
const {PI,min,max,hypot,sin,cos,abs,atan2,exp}=Math;
const clamp=x=>max(0,min(1,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ink=0x1a1220,brass=0xd19251,ivory=0xffdfab,walnut=0x4a2226,wine=0x8e2029;

function group(T,parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}

// Reuse the street grid. The tower skin occupies the same footprint as the old shops.
function tower(T,scene){
 const block=group(T,scene,5.53,0,liftDoor.z);
 block.rotation.y=-PI/2;
 const {box,rod,dot,sign,finish}=scenery(T,block);
 box(0,20.75,-5.52,8.46,34.5,8.79,0x40303a);
 for(let i=-4;i<=4;i++)box(i,20.25,-1.08,.12,34.2,.87,0x715154);
 for(let k=0;k<14;k++){
   const y=5.25+2.28*k;
   box(0,y-.86,-.96,8.45,.15,.23,0x211b29);
   for(let i=-4;i<4;i++){
     box(i+.5,y,-1.04,.81,1.33,.23,(i*i+7*k+11*i*k)%9>5?0xdc8859:0x261e2b)
   }
   for(const side of [-1,1]){
     box(4.24*side,y,-5.6,.14,1.35,8.62,0x2b2331);
     for(let j=0;j<6;j++){
       box(4.3*side,y,-2.25-j*1.34,.16,1.31,.12,0x694a4b);
       if((j*7+k*3)%5===0)box(4.31*side,y,-2.88-j*1.34,.15,1.27,1.1,0xd67f4f)
     }
   }
 }
 for(let k=0;k<3;k++){
   box(0,38+k,-5.52,8.9-k*1.65,1.3,9.3-k*1.7,0x493037);
   box(0,38.4+k,-5.52,9-k*1.65,.076,9.4-k*1.7,0xff895b)
 }
 rod(0,39,-5.5,0,45,-5.5,.135,ink);dot(0,45,-5.5,.22,0xff492b);
 // A brass lift in a row of shuttered businesses. The old marquee projects over the kerb.
 // Leave the centre of the podium hollow. The lift has enough depth to
 // close behind a passenger, even when the camera stays out by the car.
 box(0,3.64,-.47,8.65,1.49,.94,0x3d272d);
 box(0,1.42,-2.52,8.65,3.01,.18,0x271821);
 box(0,.027,-1.19,2.68,.055,2.838,0x56202a);
 box(0,2.853,-1.18,2.67,.054,2.54,0x592c2c);
 box(0,2.805,-1.15,1.9,.038,1.88,ivory);
 for(let i=-3;i<=3;i++)box(.28*i,2.781,-1.15,.015,.022,1.92,brass);
 for(let i=-1;i<=1;i++)box(0,2.78,-1.15+.68*i,1.94,.022,.018,brass);
 for(const x of [-1.12,1.12])box(x,.06,-1.16,.029,.009,2.342,brass);
 for(const z of [-2.25,-.063])box(0,.06,z,2.264,.009,.029,brass);
 for(let i=-7;i<=7;i++){
   box(i*.163,1.48,-2.405,.149,2.901,.093,i%2?0x84422c:0x713523);
   box(i*.163,1.17,-2.347,.017,2.45,.016,brass)
 }
 for(const y of [.2,1.036,2.671])box(0,y,-2.329,2.61,.058,.058,brass);
 for(const z of [.05,.125,.2])box(0,.058,z,2.49,.023,.037,brass);
 const panels=[];
 for(const side of [-1,1]){
   for(let j=0;j<17;j++)box(2.87*side,.098+j*.164,.026,2.18,.155,.087,j%3?0x503e40:0x493535);
   box(side*1.6,1.45,.01,.23,2.9,.23,ink);
   box(side*2.81,1.45,-1.24,3.03,2.96,2.48,0x3d272d);
   for(let j=0;j<8;j++){
     box(side*1.288,1.46,-.22-j*.29,.052,2.86,.277,0x7c422b);
     box(side*1.251,1.03,-.22-j*.29,.067,.071,.295,brass)
   }
   const panel=group(T,block);panels.push(panel);
   const face=scenery(T,panel);
   face.box(side*.608,1.447,-.07,1.206,2.894,.087,0x482734);
   for(let i=0;i<10;i++){
     face.box(side*(.119+i*.109),1.45,-.023,.081,2.89,.017,i%2?0x643736:0x713B37)
   }
   for(const x of [.036,.091,1.15])face.box(side*x,1.45,-.001,.024,2.89,.041,brass);
   for(let k=0;k<3;k++)box(side*(1.26+.072*k),1.45,.142,.035,2.86,.075,brass);
   for(let i=0;i<3;i++)face.rod(side*.09,1.5-i*.32,-.01,side*1.15,2.32-i*.32,-.01,.04,brass);
   face.finish();
   box(side*1.555,1.244,.153,.134,.369,.063,brass);
   dot(side*1.555,1.294,.2,.046,ivory);
   dot(1.54*side,2.19,.175,.134,ivory)
 }
 box(0,3,-.06,4.54,.19,2.05,ink);
 box(0,2.95,.971,4.54,.058,.039,0xff8f52);
 sign(0,3.61,.51,4.79,.99,'The Volga','#3e101c','#ffcd83',0,true);
 for(const side of [-1,1])sign(0,5.41,.5,2.61,1.04,'VOLGA','#54162a','#ffa96f',side*PI*.5);
 for(let i=0;i<4;i++){
   const x=2.23+i*.39,h=.215+(i%2)*.105;
   dot(x,h,.026,h,0x262030);box(x,h*2,.026,.075,.143,.077,0x3f3841)
 }
 for(let i=0;i<3;i++)box(-2.87+i*.24,1.44+.2*sin(4*i),.096,.39,.64,.019,[0x926a58,0x9c4538,0xcda678][i],.12-i*.095);
 finish();
 return k=>{
   const width=1.203*smooth(k);
   panels[0].position.x=-width;panels[1].position.x=width
 }
}

function panel(T,parent,x,y,z,w,h,canvas){
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
 mesh.position.set(x,y,z);parent.add(mesh);return mesh
}

// Distant lights are painted once. Nearer rooftops are separate geometry for parallax.
function skyline(T,room){
 const canvas=document.createElement('canvas');canvas.width=3072;canvas.height=896;
 const c=canvas.getContext('2d'),sky=c.createLinearGradient(0,0,0,896);
 let seed=763;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(const [stop,color] of [[0,'#372951'],[.29,'#a14562'],[.46,'#ff8356'],[.55,'#ffcb76'],[.9,'#672c47']])sky.addColorStop(stop,color);
 c.fillStyle=sky;c.fillRect(0,0,3072,896);
 const glow=c.createRadialGradient(1100,406,44,1100,406,376);
 glow.addColorStop(0,'#ffe2a1a8');glow.addColorStop(1,'#ff9b3000');
 const horizon=panel(T,room,0,2.85,-22,53,15.46,canvas);
 const photo=new Image();
 photo.onload=()=>{
   // Keith's dusk skyline. The window only sees the middle exposure
   // head on. Continue the edges into the two oblique views.
   const w=1810,h=w*photo.height/photo.width;
   for(const s of [-1,0,1]){
     c.save();c.translate(1536+s*w,482);c.scale(s?-1:1,1);
     c.drawImage(photo,-w/2,-h*.357,w,h);c.restore()
   }
   c.globalAlpha=.32;c.fillStyle=sky;c.fillRect(0,0,3072,896);c.globalAlpha=1;
   c.fillStyle=glow;c.fillRect(0,0,3072,896);
   c.fillStyle='#fff1bb';c.beginPath();c.arc(1100,405,43,0,2*PI);c.fill();
   for(let i=0;i<190;i++){
     c.fillStyle='rgba(255,230,199,.12)';c.fillRect(rand()*3072,260+rand()*198,9+rand()*94,.4+rand()*2)
   }
   horizon.material.map.needsUpdate=true
 };
 photo.src=cityPlate
}

// Two stamped fans meet at the centre of the runner. Bake the nap and
// the window bars into the weave once, instead of drawing raised trim.
function runner(T,room){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1120;
 const c=canvas.getContext('2d');
 c.fillStyle='#5e122d';c.fillRect(0,0,768,1120);
 for(const b of [14,23,38,84,94,100]){
   c.lineWidth=b===23||b===94?4:1.6;c.strokeStyle=b===38?'#9f492d':'#c27e48';
   c.strokeRect(b,b,768-2*b,1120-2*b)
 }
 c.translate(384,560);
 for(const sign of [-1,1]){
   c.save();c.scale(sign,sign);
   c.strokeStyle='#d99355';c.lineWidth=2.4;
   for(let j=-9;j<=9;j++){
     c.save();c.translate(325,j*51);c.rotate(PI*.25);
     c.strokeRect(-12,-12,24,24);c.fillStyle='#c7824f';c.fillRect(-6,-6,12,12);c.restore()
   }
   for(let j=-2;j<=2;j++){
     c.save();c.translate(0,j*181);
     c.strokeStyle='#a63d38';c.lineWidth=2.4;
     for(let k=0;k<7;k++){
       c.beginPath();c.moveTo(-278,65-k*9);c.lineTo(-206,2-k*9);
       c.lineTo(-91,2-k*9);c.lineTo(0,85-k*9);c.stroke()
     }
     c.lineWidth=1.7;c.strokeStyle='#d4864a';
     for(let k=-4;k<=4;k++){
       c.beginPath();c.moveTo(0,11);c.lineTo(k*12,55-abs(k)*8);c.stroke()
     }
     c.restore()
   }
   c.restore()
 }
 c.setTransform(1,0,0,1,0,0);
 const rays=c.createLinearGradient(0,0,0,1120);
 rays.addColorStop(0,'#24082eab');rays.addColorStop(.35,'#ffc06b1b');rays.addColorStop(1,'#22072188');
 c.fillStyle=rays;c.fillRect(0,0,768,1120);
 c.transform(1,0,.41,1,0,0);
 for(const x of [-366,-187,140,431]){c.fillStyle='#12032532';c.fillRect(x,0,15,1120)}
 const pixels=c.getImageData(0,0,768,1120);
 for(let i=0;i<pixels.data.length;i+=4){
   const n=((Math.imul(i,2654435761)>>>27)-16)*.72;
   pixels.data[i]+=n;pixels.data[i+1]+=n;pixels.data[i+2]+=n
 }
 c.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const rug=new T.Mesh(new T.PlaneGeometry(5.6,8.19),new T.MeshStandardMaterial({map,roughness:1}));
 rug.position.set(0,.024,.58);rug.rotation.x=-PI/2;room.add(rug)
}

export function* suite(T,scene,reduced,cast){
 const room=group(T,scene);room.visible=false;
 const material=new T.MeshStandardMaterial({roughness:.68});
 weather(material,reliefMap(T,room,walnutPlate),2.57,1.25,1.04);
 function props(parent){
   const batch=scenery(T,parent);
   return {...batch,finish(){
     batch.finish();
     parent.children.forEach(m=>{if(m.isInstancedMesh)m.material=material})
   }}
 }
 const {box,dot,rod,finish}=props(room);
 skyline(T,room);
 const lamp=new T.HemisphereLight(0xb2bce3,0x993342,.47);room.add(lamp);
 const rim=new T.DirectionalLight(0xffb164,5.53);
 // Match the azimuth and altitude used to bake the light reflected off the floor.
 rim.position.set(-4.272,4.128,-15.216);room.add(rim);
 rim.castShadow=!scene.userData.lowPower;
 rim.shadow.mapSize.set(1024,1024);rim.shadow.bias=-.00031;rim.shadow.normalBias=.014;
 Object.assign(rim.shadow.camera,{left:-8.42,right:8.42,top:6.85,bottom:-3.32,near:4,far:26});
 rim.shadow.camera.updateProjectionMatrix();
 const front=new T.DirectionalLight(0xffcca4,.62);front.position.set(4,2,6);room.add(front);
 for(let i=-20;i<=20;i++)box(i*.365,-.071,0,.36,.135,12,[0x583033,0x643835,0x50272a][(i+21)%3]);
 // Keep the skyline independent of the baked light inside the building.
 const city=roofline(T,room,reduced);
 box(0,5.38,.4,15,.19,13.1,0x291626);
 box(0,.22,-5.99,15,.44,.19,walnut);
 for(const x of [-5.41,-3.51,1.41,4.42])box(x,3.74,-5.91,.073,7.5,.14,ink);
 for(const y of [.48,4.75,5.9])box(0,y,-5.93,16,.092,.15,ink);
 for(const s of [-1,1]){
   box(s*7.25,3.31,0,.3,6.63,12,walnut);
   for(let i=0;i<10;i++)box(s*(5.53+i*.17),3,-5.51+.076*(i%2),.19,6,.14,i%2?wine:0x4d0b1c);
   box(6.21*s,2,-5.3,1.6,.16,.14,brass);
   for(let i=0;i<24;i++)box(s*7,2.87,-5.6+.46*i,.18,5.74,.087,0x361721);
   // Velvet half-walls to either side of the gaming floor.
   // Recess the cabinet behind the croupier. She stands in the space
   // between the brass lip and the end of the table.
   const recess=s<0?.54:0;
   box((6.5+recess/2)*s,.622,.477,.914-recess,1.25,6.662,0x371925);
   for(let k=-10;k<=10;k++)box(s*(6.008+recess),.614,.476+.306*k,.121,1.191,.239,k%2?0x5a2633:0x412131);
   box(s*(6.392+recess/2),1.289,.477,1.111-recess,.094,6.73,brass);
   const x=s*4.11;
   box(x,.05,-3.6,.68,.1,.68,brass);rod(x,0,-3.6,x,2.43,-3.6,.069,brass);
   const shade=new T.Mesh(new T.CylinderGeometry(.33,.56,.75,12),new T.MeshBasicMaterial({color:0xffbe74,toneMapped:false}));
   shade.position.set(x,2.21,-3.6);room.add(shade);
   // The stitching follows the taper. A dark lip keeps the glass out of
   // the floor lamp's silhouette when the sun goes down behind the desk.
   for(let k=0;k<28;k++){
     const a=k*PI/14,b=(k+1)*PI/14;
     rod(x+.56*cos(a),1.837,-3.6+.56*sin(a),x+.56*cos(b),1.837,-3.6+.56*sin(b),.021,walnut);
     if(k%2===0)rod(x+.56*cos(a),1.837,-3.6+.56*sin(a),x+.331*cos(a),2.585,-3.6+.331*sin(a),.009,brass)
   }
   const light=new T.PointLight(0xff913b,6.8,5);light.position.set(x,2,-3.6);room.add(light)
 }
 yield;
 runner(T,room);
 yield;
 for(const s of [-1,1])for(let i=-36;i<=36;i++)box(i*.074,.012,.58+s*4.13,.03,.012,.084,0xb98a65);
 // A garage invoice is tucked under the near catch on the cash case.
 const receipt=garageReceipt(T,room);
 // Inlaid desk with a green banker's lamp and a brass model of the twin moons.
 box(0,.53,-2.76,4.62,1.02,1.22,walnut);
 for(let i=-20;i<=20;i++)box(i*.11,.51,-2.13,.037,.9,.077,0x371925);
 for(const y of [.071,.933])box(0,y,-2.075,4.66,.041,.071,brass);
 box(0,1.058,-2.74,4.86,.163,1.52,0x27141d);
 box(0,1.15,-2.68,1.8,.027,.81,0x275051);
 box(-1.77,1.18,-2.73,.41,.087,.31,brass);rod(-1.77,1.2,-2.73,-1.77,1.68,-2.73,.052,brass);
 box(-1.77,1.66,-2.73,.71,.18,.343,0x1f7762);box(-1.77,1.56,-2.73,.62,.03,.29,ivory);
 for(let k=0;k<5;k++)box(-1.14,1.151+k*.013,-2.49,.41,.012,.54,ivory,0,sin(k)*.18);
 for(const [x,y,r] of [[1.72,1.56,.167],[2.03,1.42,.096]]){
   dot(x,y,-2.53,r,brass);rod(x,1.15,-2.53,x,y,-2.53,.028,brass)
 }
 // Pen, receipt book and a pull chain that catches light under the shade.
 rod(-1.25,1.222,-2.413,-1.05,1.222,-2.59,.014,ink);
 dot(-1.05,1.222,-2.59,.019,brass);
 rod(-1.5,1.55,-2.624,-1.5,1.332,-2.624,.005,brass);dot(-1.5,1.332,-2.624,.019,brass);
 for(let i=-2;i<=2;i++)box(-1.174,1.217,-2.485+.048*i,.21,.003,.008,0x634033);
 finish();
 yield;
 const boris=human(T,'boris',reduced,cast);
 room.add(boris.root);boris.root.position.set(.18,.046,-3.64);boris.root.rotation.y=PI;
 const parcel=cooler(T,room),gift=cooler(T,room);
 gift.scale.setScalar(.431);gift.visible=false;
 // Contact shadows from the low window light, without another shadow pass.
 const shade=document.createElement('canvas');shade.width=shade.height=96;
 const context=shade.getContext('2d'),falloff=context.createRadialGradient(48,48,0,48,48,48);
 falloff.addColorStop(0,'#150617a0');falloff.addColorStop(.54,'#15061763');falloff.addColorStop(1,'#15061700');
 context.fillStyle=falloff;context.fillRect(0,0,96,96);
 const soft=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,toneMapped:false});
 function shadeAt(x,z,w,h){
   const blob=new T.Mesh(new T.PlaneGeometry(w,h),soft);blob.rotation.x=-PI/2;
   blob.position.set(x,.046,z);room.add(blob);return blob
 }
 for(const s of [-1,1])shadeAt(s*4.11,-3.49,1.67,1.53);
 shadeAt(.2,-2.37,6.75,3.6);
 yield;
 const play=yield* salon(T,room,reduced,shadeAt,castMap(T,volga,guests.heads));
 yield;
 const glow=new T.PointLight(0xffb976,0,4.5);glow.position.set(4.28,2.74,.8);room.add(glow);
 const stamp=shadeAt(.85,-2.59,.83,.61);stamp.position.y=1.166;
 room.traverse(o=>{
   if(!o.material?.isMeshStandardMaterial)return;
   o.receiveShadow=true;o.castShadow=o.geometry.type!=='PlaneGeometry'
 });
 return {room,rim,city,boris,parcel,gift,play,glow,stamp,receipt,dispose:roomLight(T,room,'volga'),shadow:shadeAt(0,0,1.32,1.02)}
}

// The doors sit between the player and the camera until the lift arrives.
function lift(T,room){
 const doors=group(T,room,0,0,5.25);
 const wings=[-1,1].map(s=>{
   const wing=group(T,doors),{box,rod,finish}=scenery(T,wing);
   box(s*3,1.5,0,6,9,.066,0x31202b);
   for(let i=0;i<12;i++)box(s*(.19+i*.14),1.5,.049,.093,9,.03,i%2?0x603333:0x552b2e);
   for(let j=0;j<9;j++){
     const dx=.234+j*.156;
     box(s*dx,1.49,.077,.011,8.66,.013,j%2?0x9c5839:0x783932)
   }
   for(let i=0;i<3;i++)rod(s*.094,1.65-i*.39,.079,s*1.81,2.91-i*.39,.079,.027,brass);
   for(const x of [.023,.106,1.834,1.91])box(s*x,1.6,.063,.024,9,.033,brass);
   // Brushed bronze catches the light along the handles as the doors part.
   for(const x of [.165,1.739]){
     box(s*x,1.6,.109,.015,8.28,.024,0xc58d52);
     for(let i=0;i<4;i++)box(s*x,.47+.776*i,.126,.047,.038,.027,0xe7bd8c)
   }
   finish();return wing
 });
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=112;
 const strip=panel(T,doors,0,2.34,.13,1.06,.31,canvas),ctx=canvas.getContext('2d');
 let last=-1;
 return (k,up)=>{
   const floor=Math.round(18*smooth(k/.62));
   if(last!==floor){
     last=floor;ctx.fillStyle='#200e16';ctx.fillRect(0,0,384,112);
     ctx.strokeStyle='#ca8b50';ctx.lineWidth=4;ctx.strokeRect(3,3,378,106);
     ctx.strokeStyle='#855332';ctx.lineWidth=2;ctx.strokeRect(10,10,364,92);
     ctx.shadowColor='#ff9054';ctx.shadowBlur=7;
     ctx.fillStyle='#ffc17c';ctx.font='bold 72px monospace';ctx.textAlign='center';
     ctx.fillText(floor===18?'PH':!floor?'LOBBY':(up?'▲  ':'▼  ')+floor,192,81);
     strip.material.map.needsUpdate=true
   }
   const open=smooth((k-.67)/.33);doors.visible=k<1;
   strip.visible=k<.674;wings[0].position.x=-5.5*open;wings[1].position.x=5.5*open
 }
}

// Use the turning lid as the target, so the wrist follows the hinge as
// well as the pull across the desk. Solve both links in coat coordinates.
function followGrip(T){
 const down=new T.Vector3(0,-1,0),grip=down.clone(),upper=down.clone(),lower=down.clone();
 const q=new T.Quaternion();
 return (boris,parcel,gift,lift,weight)=>{
   const {arm,elbow}=boris.limbs[0];
   parcel.children[1].localToWorld(grip.set(-.18,.025,.095));
   if(lift)grip.lerp(gift.localToWorld(lower.set(0,.515,0)),lift);
   boris.body.worldToLocal(grip).sub(arm.position);
   const d=max(.042,min(grip.length(),.632)),a=.297,b=.338;
   // Elbow falls slightly out from the hip.
   const near=(d*d+a*a-b*b)/(2*d);
   grip.setLength(d);
   upper.set(-.871,-1,.463).addScaledVector(grip,-upper.dot(grip)/(d*d));
   upper.setLength(Math.sqrt(max(0,a*a-near*near))).addScaledVector(grip,near/d);
   q.setFromUnitVectors(down,upper.normalize());
   arm.quaternion.slerp(q,weight);
   lower.copy(grip).addScaledVector(upper,-a).applyQuaternion(q.invert()).normalize();
   elbow.quaternion.slerp(q.setFromUnitVectors(down,lower),weight)
 }
}

export function penthouse(T,scene,camera,api,hero,parcel,cast){
 const portal=tower(T,scene),follow=followGrip(T);
 let den,doors,exterior,sky,reflect,fog,lens,step=1,returning=false,angle=0,place=0,pan=0,pitch=0;
 const player=new T.Vector3(),bg=new T.Color(0x211628);
 const origin=new T.Vector3(),start=new T.Vector3(),palm=new T.Vector3();
 let dance=0,clock=0,lid=0,reply=false,shoulder=-1,shot=0,called=-1,paid=0,applause=0,focus=0,reading=false;
 let last=api.storage.getItem('km.volga.napkin'),repeat=false;
 let call='',dealer=0,watch=false,reaction='';
 const choice=()=>player.z>.224?'black':'red';
 let seen=api.storage.getItem('km.volga.encore')==='1';
 const replyEye=new T.Vector3(),replyView=new T.Object3D();
 let souvenir=false,onDesk=false,returnVisit=false,gesture=0,voiceTime=0;
 function confirmGift(){
   if(!souvenir)return;
   souvenir=onDesk=false;
   api.note('Boris gave you a mini cooler.',2.25)
 }
 const atDesk=()=>abs(player.x)<=1.61&&player.z<-.64;
 const atTable=()=>player.x< -1.61&&player.z<1.57;
 const atCash=()=>player.x<-1.61&&player.z>=1.57&&player.z<4.56;
 const atStage=()=>player.x>1.61&&hypot(player.x-4.588,player.z+.151)<3.57;
 // Clearance includes the arm carrying the cooler. Keep the centre aisle
 // straight between the lift and Boris, and let guests circle the luggage.
 function clear(x,z){
   if(abs(x)>5.49||z< -1.59||z>4.69)return false;
   if(x< -2.17&&z<1.51)return false;
   if(x< -2.35&&x> -4.74&&z<3.34&&z>1.27)return false;
   if(hypot(x+2.84,z-3.25)<.78||hypot(x+3.94,z-3.45)<.78)return false;
   if(hypot(x-4.588,z+.151)<2.22||hypot(x-2.97,z+2.28)<.9)return false;
   return true
 }
 const atLift=()=>abs(player.x)<1.6&&player.z>3.83;
 function home(){
   reading=false;place=api.has('boss')?1:0;player.set(0,.046,3.39);called=-1;reply=watch=souvenir=onDesk=returnVisit=false;gesture=voiceTime=paid=lid=shot=applause=focus=dealer=0;angle=pan=pitch=0;step=1;returning=false;
   api.vehicle('','WASD move  ·  Drag to look  ·  E interact')
 }
 // Build while the courier is on the street. A nearby return can reach
 // the lift before the last step, so either path finishes the same room.
 let build,warm;
 function part(){
   build??=suite(T,scene,api.reduced,cast);
   const step=build.next();
   if(step.done){den=step.value;doors=lift(T,den.room);build=null}
 }
 function prepare(renderer,light){
   if(den?.room.visible)return true;
   if(!den){part();return false}
   warm??=light.interior(renderer,camera,den.room,hero.root);
   return warm.next().done
 }
 function enter(){
   if(den?.room.visible)return;
   while(!den)part();
   warm?.return();warm=null;
   exterior=scene.children.filter(o=>o!==hero.root&&o.visible);
   exterior.forEach(o=>o.visible=false);
   sky=scene.background;reflect=scene.onBeforeRender;fog=scene.fog;lens=camera.fov;
   scene.onBeforeRender=()=>{};scene.background=bg;scene.fog=null;den.room.visible=true;
   scene.userData.salonSun=den.rim;
   home();dance=0;step=api.reduced?1:0;
   hero.root.visible=true;api.prompt('');api.note('');api.foley('liftRide',.86);
   update(0,0,{x:0,z:0})
 }
 function leave(){
   if(!den?.room.visible)return;
   confirmGift();
   den.room.visible=false;exterior.forEach(o=>o.visible=true);
   scene.onBeforeRender=reflect;scene.background=sky;scene.fog=fog;
   delete scene.userData.salonSun;
   scene.userData.focusAmount=0;
   camera.fov=lens;camera.updateProjectionMatrix();api.prompt('')
 }
 function use(){
   if(step<1||returning||api.has('boss')&&place<1)return;
   if(atLift()){
     if(api.reduced)return 'leave';
     returning=true;api.prompt('');api.foley('liftSlide',.76);return
   }
   if(atTable()){
     if(called!==-1||api.speaker==='Croupier')return;
     // Match the salon's 8.2 second cycle. Bets close before the ball
     // enters the pocket. Joining late calls the following round.
     call=choice();paid=0;called=Math.floor(clock/wheelPeriod+.41);api.foley('roulette');return
   }
   if(atStage()){
     if(!applause){
       repeat=seen;seen=true;api.storage.setItem('km.volga.encore','1');
       applause=2.08;api.foley('encore',.84,.48)
     }
     return
   }
   if(atCash()){
     reading=!reading;api.foley('paper');api.note('');
     if(reading)api.storage.setItem('km.volga.receipt','1');
     return
   }
   if(!atDesk()&&player.z>3.82){api.note('The lift is at the end of the red carpet.',2.25);return}
   if(!atDesk()){api.note('Boris is by the window. Walk back to the lift to leave.',2.35);return}
   if(!api.has('boss')){
     shoulder=-1;start.copy(player);
     api.discover('boss','');
   }else{
     if(lid||api.speaker==='Boris Orlov')return;
     shoulder=player.x<-.61?1:-1;reply=true;
     api.speak('Boris Orlov','Do me a favour. If anyone asks, I came up through the ranks. My mum still thinks I run the lift.');
     returnVisit=api.spokenLine.startsWith('Mum')
   }
 }
 function update(dt,t,input){
   const prev=step;
   step=clamp(step+dt*(returning?-1.24:.65));
   if(returning&&step===0)return 'leave';
   if(!returning&&prev<.62&&step>=.62){api.foley('bell',.55);api.foley('liftSlide',.82)}
   if(returning&&prev>.67&&step<=.67)api.foley('liftRide',.52);
   doors(step,!returning);
   const ready=step===1&&!returning;
   const prior=place,handing=api.has('boss')&&place<1;
   if(handing)place=api.reduced?1:min(1,place+dt/1.18);
   const drift=input.x||input.z||input.lookX||input.lookY;
   if(drift||returning||api.speaker!=='Boris Orlov')reply=false;
   if(drift||returning||api.speaker!=='Croupier')watch=false;
   const run=ready?(input.boost?6.11:4.09)/max(1,hypot(input.x,input.z)):0;
   const dx=run*input.x,dz=-run*input.z;
   if(reading&&(dx||dz||input.lookX||input.lookY)){reading=false;api.foley('paper')}
   const x=player.x,z=player.z;
   if(handing&&!api.reduced){
     player.set(.075,.046,-1.57).lerp(start,1-smooth(place/.438));
     angle+=atan2(sin(-angle),cos(angle))*(1-exp(-dt*14))
   }else{
     if(clear(x+dx*dt,z))player.x+=dx*dt;
     if(clear(player.x,z+dz*dt))player.z+=dz*dt
   }
   const vx=player.x-x,vz=player.z-z;
   if((vx||vz)&&!handing){
     const a=atan2(-vx,-vz)-angle;angle+=atan2(sin(a),cos(a))*(1-exp(-dt*19))
   }
   if(!handing&&!vx&&!vz){
     const target=atDesk()?atan2(x-.18,z+3.64):atCash()?atan2(x+3.118,z-2.777):
       atTable()?atan2(x+4.844,z-.224):atStage()?atan2(x-4.588,z+.151):angle;
     angle+=atan2(sin(target-angle),cos(target-angle))*(1-exp(-dt*9))
   }
   hero.root.position.copy(player);hero.root.rotation.y=angle;hero.update(dt,t,dt?hypot(vx,vz)/dt:0);
   if(hero.root.userData.footfall)api.foley('wood',abs(player.x)>2.8?.48:.18);
   den.shadow.position.set(player.x+.047,.046,player.z+.124);
   if(!atTable()){called=-1;paid=0}
   if(paid)paid=call===choice()?max(0,paid-dt):0;
   if(called!==-1){
     const stop=(called+.822)*wheelPeriod;
     clock=api.reduced?stop:min(stop,clock+dt*3.72);
     if(clock===stop){
       const roll=spinResult(called,call,!!last);
       reaction=!roll.number?'zero':!roll.won?'loss':last?'again':'won';
       last=roll.number+' '+roll.colour;
       api.storage.setItem('km.volga.napkin',last);
       api.storage.setItem('km.volga.call',call);
       api.foley('switch',.8);api.foley('paper');called=-1;paid=1.336;
       watch=!drift;api.speak('Croupier',roll.reply)
     }
   }else if(!api.reduced)clock+=dt;
   const dealTime=api.spokenTime('Croupier');
   const steady=api.reduced||api.motion.amount===0;
   const faceDealer=watch&&atTable()&&dealTime>.35;
   dealer=steady?Number(faceDealer):clamp(dealer+dt*(faceDealer?1.74:-3.1));
   dance+=dt;den.city(dance);
   den.play(dt,dance,clock,api.mouth('Croupier'),dealTime,api.reduced?0:applause/2.08,repeat,last,called!==-1||paid?call:choice(),atTable(),reaction);
   if(applause>0){
     const beat=Math.floor(applause*3.2);
     applause=atStage()?max(0,applause-dt):0;
     if(api.has('boss')&&applause&&beat!==Math.floor(applause*3.2))api.foley('clap',.91,.09);
     if(!api.reduced&&applause)for(const {arm,elbow,s} of hero.limbs){
       // With a hand on the cooler, call for an encore with a wave.
       if(!api.has('boss')){
         if(s===-1){arm.rotation.z=-2.24;elbow.rotation.z=-.6+.37*sin(11*applause)}
         continue
       }
       arm.rotation.x=1.07;arm.rotation.z=s*.189;
       elbow.rotation.x=.76;elbow.rotation.z=-s*(.56+.33*cos(applause*PI*6.4))
     }
   }
   den.glow.intensity=api.reduced?0:8*sin(applause*PI/2.08);
   const look=atan2(player.x-.18,3.64+player.z);
   den.boris.update(dt,t,0,look*.74);
   const voice=api.mouth('Boris Orlov');
   den.boris.head.talk(voice);
   den.parcel.visible=api.has('boss');
   den.stamp.visible=den.parcel.visible&&place>.395;
   if(den.parcel.visible){
     // Keith sets it on the near edge. Only after contact can Boris slide
     // it over the blotter. The handle clears his hand before the lid opens.
     const raised=smooth(place/.41)*(1-smooth((place-.52)/.19));
     const set=smooth((place-.36)/.14),pull=smooth((place-.55)/.24);
     if(place<.71)parcel.hold(0,raised);
     if(place<.5)parcel.box.getWorldPosition(origin);
     den.parcel.position.set(.455+.271*pull,1.162,-2.368-.51*pull).lerp(origin,1-set);
     den.parcel.rotation.y=(1-set)*angle-.118*pull;
     den.parcel.rotation.x=-.038*sin(PI*set);
     // Close the lid again once Boris has checked the contents.
     if(!api.reduced&&place>.77&&(lid||handing)){
       // If Keith steps away before the pass, leave it on the blotter.
       if(lid<.572&&!atDesk())onDesk=true;
       const before=lid;
       lid=min(1,lid+dt/2.167);
       if(before<.59&&lid>=.59)api.foley('cooler',.39,.17);
     }
     den.parcel.open(smooth(lid/.129)*(1-smooth((lid-.391)/.216)));
     if(lid===1)lid=0;
     den.stamp.position.x=den.parcel.position.x;den.stamp.position.z=den.parcel.position.z;
     if(prior<.5&&place>=.5)api.foley('cooler',.91,.16);
     if(prior<.775&&place>=.775){
       reply=!drift;onDesk=api.reduced;
       souvenir=true;
       api.speak('Boris Orlov','You can keep this one. I’ve got another six at home.')
     }
   }
   if(!lid&&api.speaker!=='Boris Orlov')confirmGift();
   const gift=den.gift;
   gift.visible=lid>0||onDesk;
   if(onDesk&&!lid)gift.position.set(.212,1.162,-2.38);
   if(!api.reduced){
     const b=den.boris,time=api.spokenTime('Boris Orlov');
     // Keep the last pose as the voice drops away. Looking away releases
     // the camera, but the speaker still finishes his sentence.
     if(time>=0)voiceTime=time;
     gesture+=(Number(time>=0)-gesture)*(1-exp(-dt*(time>=0?6.8:12)));
     const r=gesture,spoken=voiceTime;
     // Follow the lid until it opens, then meet the visitor’s eyes.
     const release=lid?1-smooth((lid-.577)/.183):+handing;
     const glance=api.has('boss')?smooth((place-.12)/.43)*release:0;
     const reach=smooth((place-.28)/.31)*release;
     b.body.rotation.x-=(.51-.197*smooth((place-.57)/.26))*reach;
     b.body.position.z-=.097*reach;
     b.head.rotation.x+=.375*reach;
     const shrug=r*smooth((spoken-1.09)/.49)*(1-smooth((spoken-2.26)/.66));
     // A look over his shoulder at the lift when Mum comes up.
     const liftLook=returnVisit?r*smooth((spoken-2.79)/.53)*(1-smooth((spoken-4.31)/.46)):
       r*smooth((spoken-5.19)/.58)*(1-smooth((spoken-6.85)/.67));
     b.head.talk(voice,.91*shrug+.39*liftLook,-.91*liftLook+.65*glance);
     b.head.rotation.y=look*.81+.042*sin(2.4*dance)+.28*glance-.34*liftLook+.139*shoulder*r;
     b.head.rotation.x+=-.269*glance-.043+.052*sin(3.7*dance)*r;
     b.head.rotation.z+=.116*shrug;
     b.body.rotation.y+=look*.225-.089*r-.134*liftLook;
     b.body.rotation.x-=.076*r*smooth((spoken-.39)/.38)*(1-smooth((spoken-1.67)/.56));
     // Boris lifts the miniature out by its handle. The large lid starts
     // closing only once the base of the small box clears the rim.
     const lift=smooth((lid-.118)/.144);
     if(lid){
       const rise=smooth((lid-.218)/.179),pass=smooth((lid-.346)/.245);
       const take=smooth((lid-.572)/.195),drop=smooth((lid-.76)/.228);
       const hand=hero.limbs[0],up=onDesk?0:smooth((lid-.411)/.179)*(1-drop);
       hand.arm.rotation.x+=1.477*up;hand.arm.rotation.z+=.296*up;
       hand.elbow.rotation.x+=.188*up;
       hand.elbow.localToWorld(palm.set(-.006,-.354,-.01));palm.y-=.222;
       if(onDesk)palm.set(.212,1.162,-2.38);
       gift.rotation.set(-.12*sin(PI*pass),-.118+.27*pass,-.028*sin(PI*take));
       gift.position.set(.695-.483*pass,1.261+.359*rise-.135*pass,-2.813+.265*pass).lerp(palm,take);
       if(drop>.92&&!onDesk)gift.visible=false
     }
     if(reach)follow(b,den.parcel,gift,gift.visible?lift:0,reach);
     const free=b.limbs[1];
     free.arm.rotation.z+=.147+.185*shrug;
     free.arm.rotation.x+=.12+.155*shrug;
     free.elbow.rotation.x+=.64+.796*shrug+.34*reach;
     free.elbow.rotation.z-=.367*shrug
   }
   const mobile=camera.aspect<.9,k=smooth((step-.69)/.31),near=smooth((2.7-player.z)/4.29);
   if(ready){
     pan=max(-1.398,min(1.398,pan-(input.lookX||0)*.0041));
     pitch=max(-.68,min(.858,pitch-(input.lookY||0)*.0041));
     if(dx||dz){pan*=exp(-dt*6);pitch*=exp(-dt*6)}
   }
   // Frame the whole floor from the lift. Along either side of the rug the
   // shoulder view turns towards the table or stage as the guest walks over.
   const side=Math.sign(player.x)*smooth((abs(player.x)-1.15)/1.02)*(1-.51*near);
   const close=abs(side)*smooth((4.39-player.z)/2.414)*(1-smooth((abs(player.x)-2.3)/2.1));
   // Keep controls live during both replies. A step or drag breaks the close shot.
   const framed=atDesk()&&ready&&!drift&&(handing||reply);
   shot=steady?Number(framed):shot+(Number(framed)-shot)*(1-exp(-dt*(framed?4.8:8)));
   if(shot<.001)shot=0;
   const take=smooth(shot);
   // Start on the whole exchange. Closing in before the parcel reaches
   // the desk sends the camera through Keith twice in half a second.
   // Static shots keep the desk in frame until the line finishes,
   // including the instant handover under reduced motion.
   const offer=handing||steady&&souvenir?1:lid?1-smooth((lid-.66)/.234):0;
   const portrait=smooth(dealer);
   const fov=(mobile?73:65-8*near-6*close)-(mobile?32:25)*take+offer*take*(mobile?17:8)-(mobile?24:16)*portrait;
   if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
   const shift=(mobile?.71:1.147)+.237*near-side*1.496;
   const cx=player.x+shift*(1-smooth((abs(player.x)-2.4)/1.2)),tx=player.x+shift*.26+side*1.4*(1-smooth((abs(player.x)-2.4)/1.2));
   camera.position.set((cx+(side*.511-cx)*close)*k,1.79+k*(.827-.306*near+.227*close),7.49+(player.z+3.923-7.49-min(close*1.236,.541*(player.z+1.59)))*k);
   // The croupier stands at the far end. While the ball is rolling,
   // clear Keith's shoulder so the landing pocket stays in the frame.
   const frame=called!==-1||paid?1:mobile&&atTable()?.47:mobile&&atStage()?.86:applause?.86:0;
   focus+=(frame-focus)*(api.reduced?1:1-exp(-dt*8));
   const left=player.x<0;
   camera.position.x+=((left?-2.511:mobile?.41:1.19)-camera.position.x)*focus;
   camera.position.y+=((left?3.577:2.26)-camera.position.y)*focus;
   camera.position.z+=((left?2.522:mobile?5.21:3.758)-camera.position.z)*focus;
   const centre=(tx+(side*4.437-tx)*close)*k,eye=1.84-(.567-.149*near)*k;
   camera.lookAt(centre+((left?-4.68:4.442)-centre)*focus,eye+((left?1.09:1.237)-eye)*focus,(player.z-1.61)*(1-focus)+.22*focus);
   scene.userData.focusAmount=take;
   if(take){
     const point=den.boris.root.position;
     replyEye.set(.127+shoulder*(mobile?.608+.426*offer:.829)+player.x*.42,1.753+(mobile?.368:.216)*offer,-1.914+1.118*offer);
     replyView.position.set(.215+(mobile?.216:.157)*offer,1.782-(mobile?.334:.262)*offer,-3.52+(mobile?.466:0)*offer);
     camera.position.lerp(replyEye,take);
     // Look from the window back at the eye. Object3D looks down its
     // positive Z, so the same rotation looks down the camera's negative Z.
     replyView.lookAt(replyEye);camera.quaternion.slerp(replyView.quaternion,take);
     scene.userData.focusDepth=hypot(point.x-replyEye.x,point.z-replyEye.z)
   }
   if(portrait){
     // Travel in over the felt once the ball has settled. Stay on this
     // side of the two seated players and let a drag take the camera back.
     replyEye.set(-4.77,1.712,.733);
     replyView.position.set(croupier.x,mobile?1.736:1.609,croupier.z);
     replyView.lookAt(replyEye);
     camera.position.lerp(replyEye,portrait);
     camera.quaternion.slerp(replyView.quaternion,portrait);
     scene.userData.focusDepth=1.23;scene.userData.focusAmount=portrait
   }
   camera.rotateY(pan*(1-take)*(1-portrait));camera.rotateX(pitch*(1-take)*(1-portrait));
   den.receipt(camera,reading,api.reduced||!ready||!dt,dt);
   api.prompt(!ready||handing?'':atDesk()?lid||api.speaker==='Boris Orlov'?'':api.has('boss')?'Talk to Boris':'Give Boris the cooler':atLift()?'Take the lift down':
     atTable()?called===-1&&api.speaker!=='Croupier'?'Call '+choice():'':atCash()?reading?'Fold the receipt':'Read the garage receipt':atStage()&&!applause?(api.has('boss')?seen?'Applaud again':'Applaud':'Call for an encore'):'');
   if(ready&&atLift()&&player.z>4.42&&input.z<0)return use()
 }
 function soundPan(){
   const {x,z}=camera.position,m=camera.matrixWorld.elements;
   const dx=4.58-x,dz=-.151-z;
   return .56*(m[0]*dx+m[2]*dz)/max(1,hypot(dx,dz))
 }
 return {prepare,soundPan,dispose(){build?.return();warm?.return();den?.dispose()},get inside(){return !!den?.room.visible},portal,speaker:name=>name==='Croupier'?croupier:den.boris.root.position,enter,leave,update,use,home}
}
