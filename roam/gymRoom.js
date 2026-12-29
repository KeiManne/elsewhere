import {finish as surface} from './stock.js';
import {streetView} from './streetView.js';
import {streetPlate} from './streetPlate.js';
import streets from './surfaces/ocean-drive.webp';
import {gymDoor,slidingFrame} from './gymWindow.js';
import {grainPixels} from './grain.js';
import {reliefMap,weather} from './relief.js';
import steelPlate from './surfaces/steel.jpg';
import floorMat from './surfaces/mat.jpg';
import plaster from './surfaces/clay.jpg';
import {regulars} from './gymRegulars.js';
import {gymMark} from './gymMark.js';
import {createRopeSprings} from './gymSpar.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
// Integr8. One unit is a metre. The front doors sit on z=0, facing in.
const {PI,abs,sin,cos,min,max,hypot,atan2,exp}=Math;
const ring={x:-.65,z:-11.4,y:.64,half:3.28};
const gate={x:ring.x,z:-6.86},trouble={x:6.89,z:-12.62};
const black=0x151920,navy=0x091b32,blue=0x19569a,steel=0x888f95,ivory=0xf4f0ea,red=0xbb2034;
const bagLine=[-5.92,-8.155,-10.39,-12.625,-14.86].map(z=>({x:-6.44,z}));
const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
const fixtures=[
 [ring.x,ring.z,3.82,3.82],[gate.x,-7.456,.969,.563],
 [-5.437,-2.037,2.424,.777],[7.902,-6.661,.957,3.987],
 [7.935,-18.921,.919,3.461],[-5.365,-21.125,3.127,3.255]
];

export function* gymRoom(T,scene,camera,api={},cast){
 const root=new T.Group();scene.add(root);
 const members=regulars(T,root,api,cast);
 let open=false,fallen=false,time=0;
 function blocked(x,z){
   if(abs(x)>8.433||z< -24.451||z>(abs(x)<1.14?.18:-.549))return true;
   if(members.blocked(x,z))return true;
   if(!fallen&&hypot(x-trouble.x,z-trouble.z)<.73)return true;
   if(bagLine.some(b=>hypot(x-b.x,z-b.z)<.611))return true;
   return fixtures.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)
 }
 // Batches are split by material, including glossier vinyl on the mats,
 // and the grit on the concrete. All furniture is built in local metres.
 let state=49076;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 function group(parent,x=0,y=0,z=0){const p=new T.Group();p.position.set(x,y,z);parent.add(p);return p}
 function map(w,h,draw,options){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   draw(c.getContext('2d',options),w,h);
   const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
 }
 function noise(c,w,h,power){
   state=grainPixels(c,w,h,power,state)
 }
 function mesh(parent,geo,m,x=0,y=0,z=0){
   const a=new T.Mesh(geo,m);a.position.set(x,y,z);parent.add(a);return a
 }
 const chalk=new T.MeshStandardMaterial({roughness:.82}),vinyl=new T.MeshStandardMaterial({roughness:.397});
 const glow=new T.MeshBasicMaterial({toneMapped:false}),steelWork=new T.MeshStandardMaterial({roughness:.51,metalness:.17});
 // Painted steel, concrete and leather each catch the ceiling lights.
 // World-space falloff anchors the wall pads and gives the bags their seams.
 for(const m of [chalk,vinyl,steelWork]){
   m.customProgramCacheKey=()=> 'integr8-mat';
   m.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 gymPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       gymPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     `);
     shader.fragmentShader='varying vec3 gymPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 p=gymPoint;
       vec2 d=mod(p.xz+vec2(3.19,4.08),vec2(5.18,4.07))-vec2(2.59,2.035);
       float light=1.0-.3*smoothstep(.5,2.88,length(d));
       light*=.56+.44*smoothstep(-.03,.6,p.y);
       vec3 grain=fract(p*vec3(131.,74.53,143.781));
       light*=.962+.076*fract(dot(grain,grain.yzx)*132.21);
       diffuseColor.rgb*=light;
     `)
   }
 }
 surface(T,scene,vinyl,'hide');
 weather(chalk,reliefMap(T,scene,plaster),3.46,1.12,.68);
 weather(steelWork,reliefMap(T,scene,steelPlate),2.67,1.29,.93);
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,14),ball=new T.SphereGeometry(.5,10,7);
 const parts=new Map(),dummy=new T.Object3D(),paint=new T.Color();
 function piece(shape,m,x,y,z,w,h,d,colour,yaw=0,tilt=0,pitch=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(pitch,yaw,tilt,'YXZ');dummy.updateMatrix();
   if(!parts.has(shape))parts.set(shape,new Map());
   const batch=parts.get(shape);
   if(!batch.has(m))batch.set(m,[]);
   batch.get(m).push([dummy.matrix.clone(),colour])
 }
 function flush(parent=root,cast=false){
   for(const [shape,items] of parts)for(const [m,list] of items){
     const b=new T.InstancedMesh(shape,m,list.length);
     b.castShadow=cast;b.receiveShadow=m!==glow;
     list.forEach(([mt,c],i)=>{b.setMatrixAt(i,mt);b.setColorAt(i,paint.setHex(c))});
     parent.add(b)
   }
   parts.clear()
 }
 function box(...p){piece(cube,chalk,...p)}
 function shiny(...p){piece(cube,vinyl,...p)}
 function lamp(...p){piece(cube,glow,...p)}
 function bulb(x,y,z,w,h,d,c){piece(ball,glow,x,y,z,w,h,d,c)}
 function oval(...p){piece(ball,vinyl,...p)}
 function pipe(x,y,z,a,b,c,r,col=black,m=steelWork){
   const u=a-x,v=b-y,w=c-z;
   piece(pole,m,x+u/2,y+v/2,z+w/2,r,hypot(u,v,w),r,col,atan2(u,w),0,atan2(hypot(u,w),v))
 }
 function panel(parent,x,y,z,width,height,texture,yaw=0,emissive=false,angle=0){
   const m=emissive?new T.MeshBasicMaterial({map:texture,toneMapped:false}):new T.MeshLambertMaterial({map:texture});
   const a=mesh(parent,new T.PlaneGeometry(width,height),m,x,y,z);a.rotation.set(angle,yaw,0,'YXZ');return a
 }
 function spot(x,y,z,tone,power,r){
   const l=new T.PointLight(tone,power,r);l.position.set(x,y,z);root.add(l);return l
 }
 yield;
 const mark=map(1024,320,(c,w,h)=>{
   c.fillStyle='#fffcf6';c.fillRect(0,0,w,h);gymMark(c,115,52,794,'#144e91');
   c.font='bold 58px monospace';c.textAlign='center';c.fillStyle='#194f8f';c.fillText('SINCE 1986',512,267);
   for(let i=0;i<30;i++){c.fillStyle='rgba(117,126,144,'+(.029*rand())+')';c.fillRect(rand()*w,0,rand()*53,h)}
   noise(c,w,h,16)
 });
 const whiteMark=map(1024,208,(c,w,h)=>{
   c.fillStyle='#0a1321';c.fillRect(0,0,w,h);gymMark(c,60,35,904,'#fffefa');noise(c,w,h,16)
 });
 const timer=map(512,112,(c,w,h)=>{
   c.fillStyle='#030512';c.fillRect(0,0,w,h);c.fillStyle='#837bff';c.font='bold 94px monospace';c.textAlign='center';
   c.shadowBlur=17;c.shadowColor='#466dff';c.fillText('02:42',w*.49,87)
 });
 timer.userData.keepCanvas=true;
 let lastTime=-1;
 let shadowClock=-1;
 function tick(t,remaining){
   if(key.shadow.autoUpdate===false&&(shadowClock<0||t-shadowClock>=(scene.userData.lowPower?1/15:1/20)||t<shadowClock)){
     key.shadow.needsUpdate=true;shadowClock=t
   }
   const r=remaining??(180-Math.floor(18+t)%180);if(r===lastTime)return;
   lastTime=r;
   const c=timer.image.getContext('2d');
   c.save();c.shadowBlur=0;c.fillStyle='#030512';c.fillRect(0,0,512,112);
   c.fillStyle='#8b81ff';c.shadowBlur=17;c.fillText('0'+Math.floor(r/60)+':'+String(r%60).padStart(2,'0'),251,87);
   c.restore();timer.needsUpdate=true
 }
 const brand=0x1959bc;
 scene.background=new T.Color(0x23324b);
 scene.fog=new T.FogExp2(0x344462,.015);
 const fill=new T.HemisphereLight(0xbacffa,0xc6a48c,.412);root.add(fill);
 // The ceiling and lighting truss stay out of the shadow map. A single
 // raking key picks up both fighters, the hanging bags and the loose pads.
 const key=new T.DirectionalLight(0xffefe2,1.94);
 const mobileShadow=scene.userData.touchAuto||scene.userData.lowPower;
 key.position.set(-11.39,14.81,-8.26);key.target.position.set(0,0,-12.5);root.add(key,key.target);
 key.castShadow=true;key.shadow.mapSize.set(mobileShadow?1024:1536,mobileShadow?1024:1536);
 if(mobileShadow){key.shadow.autoUpdate=false;key.shadow.needsUpdate=true}
 Object.assign(key.shadow.camera,{left:-15,right:15,top:14,bottom:-14,near:1,far:41});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00024;key.shadow.normalBias=.017;
 const rim=new T.DirectionalLight(0xb3d2ff,1.47);rim.position.set(3.56,2.67,-8);root.add(rim);
 spot(-.56,3.712,-11.927,0xfff3e1,21.9,6.56);
 spot(5.97,3.818,-12.53,0xc2eaff,14.2,6.92);
 spot(-4.574,3.627,-6.78,0xffedd8,12.3,6.276);
 spot(2.37,2.874,-.4,0xffab72,19.28,8.84);
 spot(-3.58,3.525,-21.257,0xbfe7ff,22.175,7.344);
 yield;
 // An overhead light bake keeps subtle shadows beneath the rails and bags.
 const matScale=scene.userData.touchAuto||scene.userData.lowPower?.5:1;
 const mat=map(1296*matScale,1800*matScale,(c,w,h)=>{
   c.scale(72*matScale,72*matScale);c.translate(9,25);
   c.fillStyle='#171b21';c.fillRect(-9,-25,18,25);
   for(let x=-9;x<9;x++)for(let z=-25;z<0;z++){
     const b=34+rand()*6;c.fillStyle='rgb('+b+','+(b+4)+','+(b+8)+')';c.fillRect(x+.004,z+.005,.991,.99)
   }
   for(let x=-9;x<4;x++)for(let z=-25;z< -17;z++){
     const q=92+rand()*13;c.fillStyle='rgb(26,'+q+','+(q+72)+')';c.fillRect(x+.003,z+.005,.995,.993)
   }
   for(let x=-5;x<3;x++)for(let z=-17;z< -4;z+=2){
     const q=193+rand()*10;c.fillStyle='rgb('+q+','+(q-4)+','+(q-9)+')';c.fillRect(x+.003,z+.005,.992,1.992)
   }
   c.fillStyle='#277646';c.fillRect(3.72,-23,2.6,20);
   for(let j=0;j<12;j++){
     c.fillStyle=j%2?'#235e362a':'#e7f6a211';c.fillRect(3.72,-23+j*20/12,2.6,20/12)
   }
   c.fillStyle='#dcead5';
   for(const x of [3.851,6.146])c.fillRect(x,-22.906,.046,19.784);
   for(let j=0;j<=20;j++){
     const y=-3.147-j*.982;
     c.fillRect(3.882,y,j%5?.295:2.3,.041);c.fillRect(5.879,y,.281,.041);
     if(j%5===0){
       c.font='bold .297px monospace';c.fillText(String(j).padStart(2,'0'),4.031,y-.054);
       c.fillText(String(j).padStart(2,'0'),5.706,y-.054)
     }
   }
   for(let i=0;i<46200;i++){
     c.fillStyle=i%2?'#05271748':'#c1e17c3a';c.fillRect(3.72+rand()*2.6,-23+rand()*20,.012,.028+rand()*.032)
   }
   // Worn pivot marks are concentrated at the working side of each bag.
   c.lineCap='round';
   for(const q of bagLine)for(let i=0;i<47;i++){
     c.beginPath();const a=rand()*PI;
     c.arc(q.x+.93+rand()*.57,q.z+(rand()-.5)*1.14,.054+rand()*.163,a,a+rand()*1.86);
     c.lineWidth=.011+rand()*.027;c.strokeStyle=i%2?'#e3d9c212':'#050f281c';c.stroke()
   }
   // The softest edge of a pool of light spans several paint pixels.
   // Draw light separately so the labels and scuffs still read at full resolution.
   const sheet=document.createElement('canvas');sheet.width=w/4;sheet.height=h/4;
   const light=sheet.getContext('2d',{willReadFrequently:true});light.scale(18*matScale,18*matScale);light.translate(9,25);
   function pool(x,z,r,s,col){
     light.save();light.translate(x,z);light.scale(r,s);
     const grad=light.createRadialGradient(0,0,.022,0,0,1);
     grad.addColorStop(0,col);grad.addColorStop(1,'rgba(0,0,0,0)');
     light.fillStyle=grad;light.fillRect(-1,-1,2,2);light.restore()
   }
   for(const x of [-5.744,-.65,4.772])for(let i=0;i<6;i++){
     const z=-2.047-4.071*i;
     pool(x,z,3.32,3.26,'#bfd9ff4e');
     pool(x,z,1.87,1.92,'#fff8cd53')
   }
   for(const x of [-9,9])for(const z of [-1,-6,-11,-16,-21,-25])pool(x,z,2.25,6.44,'#00071180');
   // The light from Ocean Drive breaks up at the door frames and fades
   // into the white mat. Coordinates follow the mullions at the entrance.
   light.save();light.transform(1,0,.71,1,0,0);
   const dusk=light.createLinearGradient(0,0,0,-7.04);
   dusk.addColorStop(0,'#ffb86753');dusk.addColorStop(.49,'#fca15d35');dusk.addColorStop(1,'#ffa35b00');
   light.fillStyle=dusk;light.shadowBlur=4.75*matScale;light.shadowColor='#ffb469a6';
   for(const s of [-1,1])for(const x of [.03,1.48,3.01]){
     light.fillRect(s*x,-.09,s*1.353,-6.93)
   }
   light.restore();
   light.shadowBlur=14*matScale;light.shadowColor='#010818c9';light.shadowOffsetY=4.5*matScale;
   for(const [x,z,a,b] of fixtures){light.fillStyle='#080d14';light.fillRect(x-a+.274,z-b+.274,2*a-.548,2*b-.548)}
   light.shadowBlur=0;light.shadowOffsetY=0;
   for(const z of [-6.594,-19.24])for(const u of [-2.791,0,2.791])pool(7.542,z+u,.724,.462,'#000511d2');
   for(let i=0;i<5;i++){pool(7.421,-4.367-i*1.14,.972,2.11,'#03070f63');pool(7.421,-16.85-i*1.2,.972,2.11,'#03070f63')}
   for(let i=0;i<11;i++)pool(-3.821+i*.653,-7.94,1.149,.602,'#01091c90');
   pool(-.65,-7.687,2.166,1.335,'#020c23b8');
   for(const x of [-7.46,7.82])pool(x,-1.946,2.36,2.74,'#060a19bd');
   c.drawImage(sheet,-9,-25,18,25);
   sheet.width=sheet.height=0;
   noise(c,w,h,21)
 },{willReadFrequently:true});
 yield;
 const floor=mesh(root,new T.PlaneGeometry(18,25),new T.MeshStandardMaterial({map:mat,roughness:.684}),0,0,-12.5);
 floor.rotation.x=-PI/2;floor.receiveShadow=true;
 weather(floor.material,reliefMap(T,scene,floorMat),2.35,3.2,1.54);
 // Extend the landing past the cutaway doors for the reverse chase shot.
 for(let i=-4;i<=4;i++)box(i*1.98,-.087,1.77,1.969,.165,3.54,0x736864);
 box(0,.003,.02,9.08,.021,.129,steel);
 box(0,.006,-.178,1.921,.018,.812,navy);
 // Pad the wall, then expose the service channels in the top band.
 box(0,2.421,-25.091,18,4.87,.196,0xe6e4dd);
 box(0,4.942,-12.491,18.27,.203,25.24,0x202734);
 for(let i=0;i<18;i++)shiny(-8.5+i,1.032,-24.89,.991,2.064,.193,i%2?0x181c23:0x1b1e25);
 for(const s of [-1,1]){
   box(9.088*s,2.406,-12.5,.179,4.844,25,0xdbd9d4);
   for(let j=0;j<25;j++){
     shiny(8.871*s,1.041,-.5-j,.218,2.077,.991,j%2?0x141920:0x191d23);
     if(j%4===1)box(8.957*s,3.536,-.501-j,.073,2.842,.085,0xa9acae)
   }
   for(const y of [4.242,4.397])pipe(8.71*s,y,-.1,8.71*s,y,-24.917,.093);
   for(let j=0;j<7;j++){
     const z=-1.6-j*3.52;
     box(s*8.672,4.269,z,.31,.47,.071,0x30333f);
     pipe(s*8.744,4.32,z,s*8.744,2.08,z,.041,steel)
   }
 }
 box(-.671,3.06,-24.89,6.377,1.947,.102,0xd0d2d7);
 panel(root,-.671,3.062,-24.831,6.291,1.901,mark);
 for(const s of [-1,1])for(const v of [-1,1])oval(-.672+s*3.036,3.061+v*.863,-24.81,.047,.047,.021,steel);
 box(5.717,3.147,-24.789,2.14,.506,.196,black);
 panel(root,5.717,3.147,-24.68,2.002,.438,timer,0,true);
 box(5.708,2.425,-24.713,2.314,.074,.51,black);
 box(5.761,2.69,-24.691,1.093,.456,.377,0x272a2e);
 for(const s of [-1,1])oval(5.762+s*.366,2.68,-24.506,.248,.248,.039,black);
 // Dark I-beams, suspended rails, return ducts and small fittings.
 for(let j=0;j<9;j++){
   const z=-.526-j*2.989;
   box(0,4.592,z,18,.323,.084,black);
   for(const h of [4.436,4.76])box(0,h,z,18,.044,.299,0x272b32);
   for(const x of [-7,-2.7,2.786,7.18])box(x,4.615,z,.137,.31,.14,0x39404d)
 }
 for(const x of [-7.466,-3.574,-2.917,2.917,6.873]){
   const diameter=abs(x)>6?.453:.077;
   pipe(x,4.268,-.061,x,4.268,-24.888,diameter,0x323a42);
   for(let j=0;j<11;j++){
     const z=-1.24-j*2.271;
     pipe(x,4.268,z,x,4.268,z+.041,diameter+.041,0x181f29)
   }
 }
 const shell=new T.CylinderGeometry(.932,1.761,1,16);
 const glowMap=map(96,96,(c,w,h)=>{
   const g=c.createRadialGradient(48,48,0,48,48,48);
   for(const [k,a] of [[0,.83],[.18,.27],[.5,.047],[1,0]])g.addColorStop(k,'rgba(178,207,255,'+a+')');
   c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 const beam=new T.SpriteMaterial({map:glowMap,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending});
 for(const x of [-5.744,-.65,4.772])for(let i=0;i<6;i++){
   const z=-2.047-4.071*i;
   if((i+1)%3===0&&x>0){
     box(x,4.404,z,1.643,.096,1.219,steel);
     lamp(x,4.341,z,1.53,.06,1.109,0xdcf3ff);
     box(x,4.314,z,1.62,.064,.044,black)
   }else{
     pipe(x,4.797,z,x,3.987,z,.024);
     piece(shell,steelWork,x,3.897,z,.159,.237,.159,black);
     pipe(x,3.742,z,x,3.798,z,.54,black);bulb(x,3.732,z,.352,.051,.352,0xfffdee);
     const o=new T.Sprite(beam);o.position.set(x,3.683,z);o.scale.set(1.78,1.583,1);root.add(o)
   }
 }
 flush();
 // White, lightly worn canvas on a black raised skirt. Keep the side
 // ropes in four batches so the chase camera never looks through one.
 const {x:rx,z:rz,y:ry,half:rh}=ring;
 box(rx,.277,rz,7.08,.55,7.08,0x10141b);
 shiny(rx,.563,rz,7.093,.131,7.093,0x161a22);
 yield;
 const fabric=map(1024,1024,(c,w,h)=>{
   c.fillStyle='#efece4';c.fillRect(0,0,w,h);c.lineWidth=1;
   for(let i=0;i<560;i++){
     c.strokeStyle='rgba(81,78,76,'+(.047*rand())+')';
     c.beginPath();c.arc(w*(.36*rand()+.34),h*(.38*rand()+.311),rand()*242,rand(),3*rand());c.stroke()
   }
   for(const x of [29,995])for(const z of [29,995]){
     const g=c.createRadialGradient(x,z,.63,x,z,121);g.addColorStop(0,'#19193298');g.addColorStop(1,'#19193200');c.fillStyle=g;
     c.fillRect(x-121,z-121,242,242)
   }
   // Rope and corner spill. Rub through the weave in the two pivot zones.
   const wash=c.createRadialGradient(512,502,104,512,502,641);
   wash.addColorStop(0,'#ffedd809');wash.addColorStop(.53,'#33589821');wash.addColorStop(1,'#10254f97');
   c.fillStyle=wash;c.fillRect(0,0,w,h);
   for(let i=0;i<472;i++){
     const a=i*1.236,r=141+97*Math.sin(33.1*i),x=512+r*Math.cos(a),y=512+r*Math.sin(a);
     c.strokeStyle=i%7?'#8d745613':'#61472c20';
     c.beginPath();c.ellipse(x,y,14+i%32,11+i%16,a,a,a+.36+i%5*.18);c.stroke()
   }
   c.globalAlpha=.35;gymMark(c,308,482,408,'#175899');c.globalAlpha=1;
   for(let i=0;i<4;i++){
     // Canvas edging, seam, and two contrasting strips of corner tape.
     const shade=c.createLinearGradient(0,0,0,178);
     shade.addColorStop(0,'#24365c46');shade.addColorStop(1,'#24365c00');
     c.fillStyle=shade;c.fillRect(0,0,w,178);
     c.fillStyle=i%2?'#244b8a':'#ae2532';c.fillRect(0,0,151,13);c.fillRect(0,0,13,151);
     c.translate(w,0);c.rotate(PI/2)
   }
   c.strokeStyle='#918c8c';c.lineWidth=2;c.strokeRect(16,16,992,992);
   c.setLineDash([4,3]);c.lineWidth=1;c.strokeRect(20,20,984,984);
   for(let i=0;i<h;i+=3){c.fillStyle='#44382708';c.fillRect(0,i,w,1)}
   noise(c,w,h,26)
 });
 const canvas=mesh(root,new T.PlaneGeometry(7.077,7.077),new T.MeshStandardMaterial({map:fabric,bumpMap:fabric,bumpScale:.008,roughness:.82}),rx,ry,rz);
 canvas.rotation.x=-PI/2;canvas.receiveShadow=true;
 for(let j=0;j<3;j++){
   const y=(j+1)*.16,z=-7.179-j*.323;
   box(rx,y*.5,z,1.189,y,.33,0x262e39);
   pipe(rx-.591,y,z+.156,rx+.591,y,z+.156,.031,steel);
   for(let i=0;i<4;i++)box(rx,y+.0015,z+.098-i*.065,1.148,.004,.019,black)
 }
 flush();
 const corners=[];
 let striker;
 for(const s of [-1,1])for(const q of [-1,1]){
   const x=rx+rh*s,z=rz+rh*q;
   const c=s===q?blue:s===-1?red:0xf3f4f3;
   pipe(x,ry,z,x,ry+1.431,z,.127,0x444854);
   pipe(x,ry+1.401,z,x,ry+1.474,z,.176,c,vinyl);
   for(let i=0;i<4;i++){
     const h=.932+i*.309;
     shiny(x-s*.163,h,z-q*.163,.312,.313,.174,c,s*q*PI/4);
     shiny(x-s*.163,h-.143,z-q*.163,.32,.02,.182,0x202630,s*q*PI/4)
   }
   const part=group(root);
   if(q>0&&s>0){
     // Brass round bell bolted to the outer face of the blue corner.
     box(x,1.361,z+.102,.409,.568,.085,0x784325);
     for(const a of [-1,1])for(const b of [-1,1])oval(x+.174*a,1.36+.249*b,z+.151,.023,.023,.014,steel);
     pipe(x,1.414,z+.147,x,1.414,z+.222,.344,0x744817);
     oval(x,1.414,z+.218,.352,.352,.139,0xe7a143);
     oval(x,1.414,z+.287,.036,.036,.028,0x492615);
     striker=group(part,x+.144,1.139,z+.226);
   }
   flush(part,true);corners.push({s,q,part})
 }
 pipe(0,0,0,-.177,.044,0,.019,steel);
 oval(-.174,.044,0,.071,.063,.071,0x41312b);
 flush(striker);
 const walls=[];
 // Flex the centre of each rope without detaching either end. All four walls
 // use lightweight dynamic rope spans so fighters can bow any side outward.
 const anchor=1.54,ropeEnd=rh-.54,ropeHeight=.931-.043*sin((rh-anchor)*PI/(rh*2));
 const ropeGeo=new T.CylinderGeometry(.028,.028,1,12);
 const upAxis=new T.Vector3(0,1,0),segDir=new T.Vector3(),segQuat=new T.Quaternion();
 function span3(mesh,i,x,y,z,u,v,w){
   const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz);
   dummy.position.set((x+u)*.5,(y+v)*.5,(z+w)*.5);
   if(len>.0001){
     segDir.set(dx/len,dy/len,dz/len);
     segQuat.setFromUnitVectors(upAxis,segDir);
     dummy.quaternion.copy(segQuat)
   }else dummy.quaternion.identity();
   dummy.scale.set(1,len+.013,1);dummy.updateMatrix();
   mesh.setMatrixAt(i,dummy.matrix)
 }
 const spans=new T.InstancedMesh(ropeGeo,vinyl,12);
 spans.position.z=rh;spans.frustumCulled=false;
 for(let i=0;i<12;i++)spans.setColorAt(i,paint.setHex(brand));
 const sideRopes=[spans];
 for(let face=1;face<4;face++){
   const mesh=new T.InstancedMesh(ropeGeo,vinyl,12);
   mesh.position.z=rh;mesh.frustumCulled=false;
   const col=face===2?0xe2e0d6:brand;
   for(let i=0;i<12;i++)mesh.setColorAt(i,paint.setHex(col));
   sideRopes.push(mesh)
 }
 const ropeSprings=createRopeSprings(ring);
 let load=.03,velocity=0;
 function updateWallRopes(face,openingGap,bow,contact,backLoad){
   const mesh=sideRopes[face];
   const shifts=[-.238,-.488,1.024,.806];
   const end=face===0?anchor:ropeEnd;
   const baseY=face===0?ropeHeight:.931-.043*sin((rh-ropeEnd)*PI/(rh*2));
   const cx=clamp((contact+end)/(2*end),.16,.84)*(2*end)-end;
   const halfSpan=face===0?.47:.52;
   const left=max(-end+.18,cx-halfSpan),right=min(end-.18,cx+halfSpan);
   for(let j=0;j<4;j++){
     const edgeY=baseY+j*.309;
     let midY=edgeY-.043*(1-sin((rh-end)*PI/(rh*2)));
     if(face===0)midY=edgeY+openingGap*shifts[j];
     else if(face===2&&j===3)midY=.931+3*.309-.04-backLoad;
     // Middle two ropes carry the fighter's hips and shoulders most directly.
     const ropeBow=bow*(j===1||j===2?1:j===3?.82:.55);
     span3(mesh,3*j,-end,edgeY,0,left,midY,ropeBow);
     span3(mesh,3*j+1,left,midY,ropeBow,right,midY,ropeBow);
     span3(mesh,3*j+2,right,midY,ropeBow,end,edgeY,0)
   }
   mesh.instanceMatrix.needsUpdate=true
 }
 updateWallRopes(0,0,0,0,0);
 updateWallRopes(1,0,0,0,0);
 updateWallRopes(2,0,0,0,load);
 updateWallRopes(3,0,0,0,0);
 for(let face=0;face<4;face++){
   const side=group(root,rx,0,rz);side.rotation.y=face*PI/2;walls.push(side);
   side.add(sideRopes[face]);
   for(const sign of [-1,1]){
     const post=group(side,sign*rh,0,rh);
     const end=face?ropeEnd:anchor;
     for(let j=0;j<4;j++){
       const y=.931+j*.309,arm=rh-end;
       const edge=-sign*arm;
       const count=face?1:4;
       for(let k=0;k<count;k++){
         const a=k/count,b=(k+1)/count;
         const h=f=>y-.043*sin(f*arm*PI/(rh*2));
         pipe(edge*a,h(a),0,edge*b,h(b),0,.056,face===2?0xe2e0d6:brand,vinyl)
       }
       pipe(-sign*.076,y,0,-sign*.425,y-.006,0,.078,black,vinyl);
       for(let q=0;q<4;q++)pipe(-sign*(.452+q*.043),y-.009,0,-sign*(.481+q*.043),y-.01,0,.062,0xe9e7df);
     }
     shiny(-sign*1.735,1.366,.004,.039,.974,.08,0x132950);
     flush(post)
   }
   const skirt=group(root,rx,0,rz);skirt.rotation.y=side.rotation.y;
   for(const s of [-1,1]){
     panel(skirt,s*1.955,.321,3.548,1.764,.351,whiteMark);
     for(let j=0;j<9;j++)box(s*(.128+j*.393),.482,3.555,.021,.15,.027,0x292c34)
   }
   flush(skirt)
 }
 // A striped towel over the top rope. Follow the roll over the cord,
 // with the longer end hanging outside the ring.
 const towel=new T.PlaneGeometry(.521,1,26,20),cloth=towel.attributes.position;
 const dye=new T.Float32BufferAttribute(new Float32Array(cloth.count*3),3);
 for(let i=0;i<cloth.count;i++){
   const x=cloth.getX(i),f=i/27|0,a=PI*clamp((f-7)/5);
   const fold=.012*sin(x*47)+.009*sin(x*22+f*.27);
   cloth.setXYZ(i,x,1.811-max(0,7-f,f-12)*.062+.052*sin(a)+.6*fold,
     -(f>11?.075:.055)*cos(a)+fold);
   paint.setHex(f===17||f===19||f===2?navy:ivory);
   dye.setXYZ(i,paint.r,paint.g,paint.b)
 }
 towel.setAttribute('color',dye);towel.computeVertexNormals();
 const towelMesh=mesh(walls[0],towel,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),-2.42,0,rh);
 towelMesh.castShadow=towelMesh.receiveShadow=true;
 // Soft vinyl bags with a tapered crown and base. Four slings meet at the
 // pivot. Each bag responds independently to contact from any direction.
 const bagGeo=new T.LatheGeometry([[.001,-1.891],[.133,-1.888],[.196,-1.867],[.219,-1.828],[.224,-1.77],[.225,-.318],[.218,-.256],[.172,-.193],[.064,-.153],[.001,-.152]].map(a=>new T.Vector2(...a)),22);
 const strapGeo=new T.TorusGeometry(.052,.009,7,13);
 const bagFrameX=-6.44;
 box(bagFrameX,3.027,-10.389,.191,.218,10.804,black);
 for(const z of [-5.074,-9.243,-13.698,-15.696]){
   box(-7.621,3.027,z,2.457,.219,.176,black);
   box(-8.751,2.382,z,.157,1.462,.227,black);
   pipe(-8.719,1.826,z,-7.046,3.032,z,.117);
   pipe(-6.431,3.065,z,-6.431,4.785,z,.076)
 }
 const bags=bagLine.map(({x,z},i)=>{
   const c=[red,black,red,0x22385f,black][i],hook=group(root,x,2.912,z);
   pipe(x,3.047,z,x,2.918,z,.046,steel);
   flush();
   const body=group(hook,0,-.637,0);
   piece(bagGeo,vinyl,0,0,0,1,1,1,c);
   piece(strapGeo,steelWork,0,.598,0,.72,.84,.72,steel);
   for(let j=0;j<4;j++){
     const a=j*PI/2+.785,v=.193*sin(a),w=.193*cos(a);
     pipe(0,.584,0,v,-.202,w,.028,black);
     shiny(v*1.089,-.305,w*1.089,.064,.324,.03,black,a,.015);
     piece(strapGeo,steelWork,v,-.146,w,1,1,1,steel,a);
     for(const y of [-.264,-.389])piece(ball,steelWork,.234*sin(a),y,.234*cos(a),.02,.02,.011,steel,a)
   }
   for(const y of [-.443,-1.763]){
     pipe(0,y,0,0,y+.063,0,.475,black,vinyl);
     for(const v of [.004,.051])pipe(0,y+v,0,0,y+v+.008,0,.479,steel)
   }
   for(const s of [-1,1])pipe(s*.224,-.441,0,s*.224,-1.72,0,.011,black,vinyl);
   // The double target stripe continues all the way round the bag.
   for(const y of [-1.297,-1.225])pipe(0,y,0,0,y+.026,0,.463,i%2?brand:ivory,vinyl);
   panel(body,0,-.642,.226,.311,.077,whiteMark);
   flush(body,true);
   return {x,z,hook,body,kx:0,kz:0,vx:0,vz:0,impact:0}
 });
 // The blue mat behind the ring has a chain link corner, as in the club.
 const chain=map(256,256,(c,w,h)=>{
   c.lineWidth=7;c.strokeStyle='#171b20';
   for(let i=-2;i<6;i++)for(const u of [-1,1]){
     c.beginPath();c.moveTo(i*128,0);c.lineTo(i*128+u*256,h);c.stroke()
   }
 });
 chain.wrapS=chain.wrapT=T.RepeatWrapping;chain.repeat.set(17,12);
 const net=new T.MeshLambertMaterial({map:chain,alphaTest:.4,side:T.DoubleSide});
 const cage=[[-8.358,-18.236],[-5.235,-18.236],[-3.859,-18.236],[-2.546,-19.616],[-2.546,-22.462],[-3.899,-23.925],[-8.353,-23.925]];
 const ruby=0x184eaf;
 box(-5.447,.055,-21.068,5.929,.11,5.932,ruby);
 for(let i=0;i<cage.length;i++){
   const [x,z]=cage[i];
   pipe(x,.068,z,x,2.371,z,.166,blue,vinyl);
   for(const h of [.176,2.205])pipe(x,h,z,x,h+.081,z,.176,black);
   if(!i)continue;
   const [u,v]=cage[i-1],w=hypot(x-u,z-v);
   for(const h of [.204,2.321])pipe(u,h,v,x,h,z,.117,black,vinyl);
   mesh(root,new T.PlaneGeometry(w,2.114),net,(x+u)*.5,1.244,(z+v)*.5).rotation.y=atan2(v-z,x-u)
 }
 // Digital interval display, spare pads, bench and rows of training gear.
 const kit=[red,0x1d2941,0x191d25,ivory,0x264ea4,0x181e22,0x535766,0xe1b04f];
 function glove(x,y,z,c,q=1){
   oval(x,y+.157,z,.257,.289,.223,c,-PI*.5);
   oval(x-.092,y+.111,z+.057,.138,.188,.13,c);
   shiny(x,y+.074,z-.051,.226,.128,.189,c);
   box(x,y+.047,z+.061,.181,.064,.023,q?0x191920:ivory)
 }
 function bottle(x,y,z,c){
   pipe(x,y,z,x,y+.243,z,.082,c,vinyl);
   pipe(x,y+.238,z,x,y+.261,z,.089,black);pipe(x,y+.25,z,x,y+.286,z,.037,ivory)
 }
 for(const z of [-6.594,-19.24]){
   box(8.751,1.072,z,.099,2.143,5.87,0x11141a);
   for(let i=0;i<5;i++)box(8.431,i*.501+.077,z,.896,.059,5.936,0x303741);
   for(let j=0;j<=9;j++){
     const u=z-2.933+j*.649;
     box(8.426,1.069,u,.882,2.048,.052,0x333842);
     if(j===9)continue;
     for(let i=0;i<4;i++){
       if(rand()<.267)continue;
       const h=.114+i*.501,c=kit[Math.floor(rand()*kit.length)];
       if((i+j)%4===1){
         box(8.329,h+.106,u+.342,.527,.22,.446,c);
         box(8.058,h+.133,u+.315,.029,.047,.464,black)
       }else for(const o of [0,1])glove(8.229,h,u+.196+o*.255,c,i%2)
     }
   }
   box(7.543,.423,z,.445,.105,5.946,0x997553);
   for(const u of [-2.791,0,2.791])box(7.542,.204,z+u,.329,.421,.108,black);
   bottle(7.548,.478,z-.311,ruby);bottle(7.528,.478,z+.641,red);
   box(7.524,.515,z-.849,.352,.076,.503,ivory);
   box(7.691,.392,z-.81,.142,.334,.412,ivory)
 }
 // Small hanging striking pads near the right-hand wall.
 for(let j=0;j<6;j++){
   const z=-11.308-j*.592;
   box(8.561,1.658,z,.202,.099,.119,steel);
   shiny(8.421,1.275,z,.165,.689,.437,j%2?red:blue);
   for(const y of [1.077,1.518])box(8.327,y,z,.038,.075,.421,black)
 }
 // Stackable vinyl shields. The lower pad slips first, then the top of the
 // stack tumbles into the lane. Parked shields no longer block the runner.
 flush();
 const contact=map(64,64,(c,w,h)=>{
   const f=c.createRadialGradient(32,32,0,32,32,32);
   f.addColorStop(0,'#02070eee');f.addColorStop(.536,'#05091086');f.addColorStop(1,'#04091200');c.fillStyle=f;c.fillRect(0,0,w,h)
 });
 const soft=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,toneMapped:false});
 const shades=[],shields=[];
 const bagShades=new T.InstancedMesh(new T.PlaneGeometry(),soft,bags.length);
 bagShades.frustumCulled=false;root.add(bagShades);
 const landing=[[.56,-.21],[.47,1.1],[-.1,-1.19],[-.54,1.13],[-1.13,-1.48],[-1.68,1.31],[-2.57,-1.13]];
 const padCore=new RoundedBoxGeometry(.642,.194,.879,2,.047);
 const guardCircle=new T.TorusGeometry(1,.073,6,28);
 for(let j=0;j<7;j++){
   const pad=group(root,trouble.x,.099+.202*j,trouble.z);
   const c=j%3===0?red:j%3===1?black:brand;
   piece(padCore,vinyl,0,0,0,1,1,1,c);
   for(const s of [-1,1]){
     box(.365*s,0,0,.038,.046,.239,black);
     for(const end of [-1,1]){
       box(.339*s,0,end*.116,.067,.051,.042,black);
       box(.151*s,0,end*.44,.053,.139,.012,black);
       box(.151*s,.002,end*.449,.031,.019,.005,steel)
     }
     for(const y of [-.061,.061]){
       box(0,y,.438*s,.566,.009,.009,ivory);
       box(.32*s,y,0,.009,.009,.798,ivory)
     }
     box(.32*s,.002,.298,.012,.086,.097,ivory)
   }
   box(0,0,.444,.112,.051,.008,ivory);box(0,0,.45,.078,.023,.004,navy);
   // Inset target on the top pad is visible as it hits the turf.
   if(j===6)for(const r of [.14,.06])piece(guardCircle,vinyl,0,.094,0,r,r,r,ivory,0,0,PI/2);
   const shadow=mesh(root,new T.PlaneGeometry(1.034,1.329),soft);
   shadow.rotation.x=-PI/2;shades.push(shadow);
   flush(pad,true);pad.rotation.y=.054*sin(j*25);shields.push(pad)
 }
 yield;
 // Reception and equipment drop at the glazed entrance.
 box(-5.448,.48,-2.066,4.194,.964,1.051,0x39404c);
 for(let j=0;j<38;j++)box(-7.435+j*.107,.486,-2.601,.067,.936,.041,0x1c2230);
 const oak=surface(T,scene,new T.MeshStandardMaterial({roughness:.427}),'oak');
 piece(new RoundedBoxGeometry(4.333,.124,1.221,2,.019),oak,-5.45,1.019,-2.062,1,1,1,0xbb875b);
 for(const side of [-1,1]){
   piece(cube,steelWork,-5.45,1.004,-2.062+side*.611,4.278,.021,.006,steel);
   piece(cube,steelWork,-5.45+side*2.167,1.004,-2.062,.006,.021,1.184,steel)
 }
 panel(root,-5.45,.563,-2.637,2.118,.419,whiteMark,PI);
 box(-6.442,1.404,-2.071,.769,.461,.067,black);
 box(-6.441,1.179,-2.079,.084,.23,.11,steel);
 bottle(-4.095,1.083,-1.71,red);
 // A split ring with the keys to the lockers, beside the check-in book.
 const brass=0xdca956;
 piece(strapGeo,steelWork,-3.649,1.087,-2.493,.654,.654,.644,steel,0,0,PI/2);
 for(const [a,b] of [[-.23,0],[.481,.008]]){
   const dx=-sin(a),dz=-cos(a);
   const x=-3.649+dx*.031,z=-2.493+dz*.031,y=1.086+b;
   piece(cube,steelWork,x+dx*.044,y,z+dz*.044,.012,.006,.076,brass,a);
   for(const t of [.046,.061,.072])piece(cube,steelWork,x+dx*t-.005*cos(a),y,z+dz*t+.005*sin(a),.021,.005,.006,brass,a);
   piece(strapGeo,steelWork,x,y,z,.339,.386,.374,brass,a,0,PI/2)
 }
 const number=map(128,80,(c,w,h)=>{
   c.fillStyle='#12325b';c.fillRect(0,0,w,h);c.fillStyle='#ecdfbd';c.textAlign='center';
   c.font='bold 48px monospace';c.fillText('08',w*.5,56);noise(c,w,h,16)
 });
 shiny(-3.586,1.091,-2.48,.098,.014,.065,navy,-.21);
 panel(root,-3.586,1.099,-2.48,.098,.065,number,Math.PI-.21,false,-PI/2);
 for(let i=0;i<3;i++)box(-4.588,1.094+i*.015,-2.177,.37,.015,.495,ivory,.168*i);
 // Quote panel above the bags and a framed collection in the lobby.
 const plaque=map(512,280,(c,w,h)=>{
   c.fillStyle='#133e75';c.fillRect(0,0,w,h);c.fillStyle='#f1f7fc';c.textAlign='center';c.font='italic bold 44px sans-serif';
   ['A true black belt','maintains the','mindset of','a beginner.'].forEach((v,i)=>c.fillText(v,256,61+i*55,458))
 });
 panel(root,-8.921,2.932,-3.003,2.342,1.264,plaque,PI/2);
 for(let j=0;j<7;j++){
   const z=-10.768-1.384*j;
   box(-8.916,2.845,z,.108,.946,.723,black);
   box(-8.85,2.845,z,.029,.843,.619,ivory);
   // A rank belt and the ends of its knot in each shadow box.
   const belt=[0xebca4f,0xe48b3e,0x398553,blue,0x674189,0x754c39,black][j];
   box(-8.81,2.947,z,.046,.076,.491,belt);
   for(const s of [-1,1])box(-8.793,2.843,z+s*.082,.041,.261,.067,belt,0,0,s*.661);
   box(-8.773,2.947,z,.047,.103,.102,belt);
   box(-8.824,2.542,z,.016,.061,.249,0xba924d)
 }
 flush();
 const entrance=group(root);
 // Keep the car the player left outside. A map jump has no outgoing street.
 const outside=api.fromStreet?.((renderer,city)=>streetView(T,renderer,city,gymDoor.z,.38,96));
 const pane=outside?.texture||streetPlate(T,streets);
 if(!outside)pane.colorSpace=T.SRGBColorSpace;
 const view=panel(entrance,0,1.659,.196,9.176,3.381,pane,PI,true);
 if(outside)view.material.addEventListener('dispose',()=>outside.dispose());
 view.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 panePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     panePoint=(modelMatrix*vec4(position,1.)).xyz;
   `);
   s.fragmentShader='varying vec3 panePoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 ray=normalize(panePoint-cameraPosition);
     // Stop at the kerb below the threshold and at the far lane above it.
     float reach=clamp(panePoint.y/max(.001,-ray.y),1.92/max(.04,ray.z),5.72/max(.04,ray.z));
     vec3 delta=panePoint+ray*reach-vec3(0.,1.974,.32);
     vec2 projected=mat2(.971338,-.237703,.237703,.971338)*delta.yz;
     vec2 uv=.5+vec2(-delta.x,projected.x)/(max(.034,projected.y)*vec2(4.44245,2.221225));
     vec3 coast=texture2D(map,clamp(uv,.002,.998)).rgb;
     float edge=max(abs(uv.x-.5),abs(uv.y-.5));
     coast=mix(coast,vec3(.27,.264,.248),smoothstep(.471,.519,edge));
     float glare=pow(clamp(1.-ray.z,0.,1.),3.);
     vec3 sky=coast*vec3(1.12,1.02,.97)+vec3(.029,.042,.058);
     diffuseColor.rgb*=mix(sky,vec3(.159,.203,.239),.06+.59*glare);
   `)
 };
 for(const s of [-1,1]){
   box(s*6.817,2.4,.105,4.39,4.878,.212,0xe6e4df);
   box(s*4.511,1.681,-.073,.218,3.363,.252,navy);
   for(const u of [1.18,2.98])box(s*u,1.681,-.032,.094,3.36,.122,black);
   box(s*2.82,.193,.028,3.33,.38,.15,black);
   for(const h of [.56,.66,2.51])box(s*2.82,h,.021,3.32,.049,.032,blue);
 }
 box(0,4.044,.113,9.223,1.666,.229,0xe6e6e3);
 box(0,3.048,-.043,9.177,.342,.174,black);
 box(0,2.911,-.13,4.869,.048,.091,steel);
 box(0,3.082,-.143,4.828,.151,.033,navy);
 panel(entrance,0,3.937,-.015,3.781,1.118,mark,PI);
 const way=map(384,149,(c,w,h)=>{
   c.fillStyle='#10864d';c.fillRect(0,0,w,h);c.fillStyle='#f7fff6';c.font='bold 104px sans-serif';c.fillText('EXIT',71,113)
 });
 panel(entrance,0,3.039,-.226,.881,.338,way,PI,true);
 box(0,3.04,-.161,.918,.374,.109,black);
 flush(entrance);
 const leaves=[];
 const glass=new T.MeshPhongMaterial({transparent:true,opacity:.22,color:0xbcd9f0,shininess:52,side:T.DoubleSide,depthWrite:false});
 for(const s of [-1,1]){
   const leaf=group(entrance);leaves.push({s,leaf});
   slidingFrame(s,box);
   mesh(leaf,new T.PlaneGeometry(1.105,2.813),glass,0,1.45,0);
   flush(leaf)
 }
 // Wall fans sit above the cubbies. The wire guards stay fixed as the rotors turn.
 const fans=[],guardRing=new T.TorusGeometry(1,.021,4,26);
 for(const z of [-4.73,-9.5,-16.958,-21.234]){
   const x=8.224,y=2.931;
   pipe(x,y,z,8.869,y,z,.111,steel);
   for(let i=1;i<7;i++)piece(guardRing,steelWork,x-.133,y,z,i*.072,i*.072,i*.072,steel,-PI/2);
   for(let i=0;i<11;i++){
     const a=i*PI*2/11;
     pipe(x-.14,y,z,x-.131,y+.443*sin(a),z+.443*cos(a),.014,0x8c9ea6)
   }
   oval(x-.123,y,z,.141,.177,.177,0x263440);
   flush();
   const rotor=group(root,x,y,z);fans.push(rotor);
   for(let i=0;i<4;i++){
     const a=i*PI/2;
     oval(0,.236*cos(a),.236*sin(a),.084,.378,.141,0x495a62,0,0,a);
   }
   flush(rotor)
 }
 // The laminated card at the steps keeps this player's best round.
 const card=map(640,272,()=>{});card.userData.keepCanvas=true;
 function scorecard(best){
   const c=card.image.getContext('2d');
   c.fillStyle='#e1deca';c.fillRect(0,0,640,272);
   c.fillStyle='#243458';c.fillRect(0,0,640,68);c.fillStyle='#faf6e8';
   c.font='bold 38px sans-serif';c.fillText('CLEAN HITS     /     30 SEC',28,47);
   c.strokeStyle='#98a5b3';c.lineWidth=2;
   for(let i=110;i<264;i+=48){c.beginPath();c.moveTo(28,i);c.lineTo(612,i);c.stroke()}
   c.fillStyle='#292c32';c.font='italic bold 63px Georgia';
   c.fillText(best===null?'First round':'Your best',28,149);
   c.fillStyle='#2b4787';c.fillText(best===null?'?':String(best),488,149);
   c.fillStyle='#ad3024';c.font='italic 48px Georgia';c.fillText(api.has?.('phil-coffee')&&!api.has?.('phil-lid')?'Coffee at reception':'No shoes. Ta, Phil.',32,239);
   card.needsUpdate=true
 }
 scorecard(api.storage.getItem('integr8.hits'));
 box(rx-1.132,1.01,rz+rh+.08,.641,.306,.028,0x573726);
 panel(root,rx-1.132,1.01,rz+rh+.098,.608,.259,card);
 box(rx-1.132,1.16,rz+rh+.114,.172,.052,.018,steel);flush();
 const kitPanel=map(1024,178,(c,w,h)=>{
   c.fillStyle='#163969';c.fillRect(0,0,w,h);c.fillStyle='#fffaf2';c.font='bold 81px sans-serif';c.textAlign='center';c.fillText(api.has?.('phil-chase')?'KEITH. LEAVE THEM.':'PUT THE PADS BACK',512,118,958)
 });
 panel(root,8.924,2.739,-12.988,3.063,.562,kitPanel,-PI/2);
 let opening=0,slide=0,bell=0,sensor=false,cheerLevel=0,ropeDirty=false;
 function ringBell(volume=1.34){
   bell=.42;
   const x=rx+rh-camera.position.x,z=rz+rh-camera.position.z;
   const right=camera.matrixWorld.elements;
   api.foley('bell',volume,.72*(x*right[0]+z*right[2])/max(1,hypot(x,z)))
 }
 function cheer(strength=1){cheerLevel=max(cheerLevel,clamp(strength))}
 function knock(){if(!fallen){fallen=true;time=0}}
 function reset(){
   fallen=false;time=0;open=false;opening=bell=cheerLevel=0;
   ropeSprings.reset();ropeDirty=false;
   for(let f=0;f<4;f++)updateWallRopes(f,0,0,0,f===2?load:0);
   for(const b of bags)b.vx=b.vz=b.kx=b.kz=b.impact=0
 }
 function setOpen(value=true){open=!!value}
 const centre=new T.Vector3();
 function bagCentre(point,kick){
   const b=bags[bagLine.indexOf(point)];
   return centre.set(0,kick?-1.87:-1.49,0).applyQuaternion(b.hook.quaternion).add(b.hook.position)
 }
 function hitBag(x,z,force=1){
   let q,best=1.59;
   for(const b of bags){
     const d=hypot(x-b.x,z-b.z);
     if(d<best){q=b;best=d}
   }
   if(!q)return false;
   const dx=q.x-x,dz=q.z-z,h=max(.16,hypot(dx,dz)),k=clamp(force)*1.014;
   q.vx+=k*dx/h;q.vz+=k*(dx||dz?dz/h:.764);
   // Bound the energy of repeated strikes without clamping the angle at
   // the end of each arc. A returning bag can absorb the next blow.
   const limit=max(1,hypot(q.vx,q.vz)/1.15);
   q.vx/=limit;q.vz/=limit;q.impact=force;
   return true
 }
 function update(dt,t,player,active=false,remaining=null,rest=0,fighters=null){
   const cam=camera.position,still=api.reduced;
   bell=max(0,bell-dt);striker.rotation.z=still?0:-.36*(bell/.42)**2*cos(32*(.42-bell));
   cheerLevel=max(0,cheerLevel-dt*.92);
   // Leave room for a whole step between the arrival mark and the sensor.
   // Keep the leaves apart until the last shoulder clears the track.
   const walkIn=!!player&&player.z>(sensor?-1.818:-1.375)&&abs(player.x)<(sensor?1.86:1.61);
   if(dt&&walkIn!==sensor&&(walkIn?slide<.1:slide>.9))api.foley?.('runner',walkIn?.88:.57);
   sensor=walkIn;
   const f=walkIn?1:0;
   slide+=(f-slide)*(still||!dt?1:1-exp(-dt*(walkIn?11:6.4)));
   for(const {s,leaf} of leaves)leaf.position.set(s*(.581+slide*1.135),0,-.119);
   for(const [i,o] of fans.entries())o.rotation.x=still?0:t*(6.787+i*.531);
   tick(t,remaining);
   members.update(dt,t,player,remaining,fallen,camera,cheerLevel);
   entrance.visible=cam.z<-.042;
   // A ringside camera can cross two ropes at once near a corner. The
   // walk-in gap is independent, so it can close again during the bout.
   const u=cam.x-rx,v=cam.z-rz,cut=active&&cam.y>ry+.18;
   const limit=abs(u)>rh-.76&&abs(v)>rh-.76?rh-.76:rh-.396;
   for(let i=0;i<4;i++){
     const towards=i===0?v:i===1?u:i===2?-v:-u;
     walls[i].visible=!cut||towards<limit
   }
   for(const {s,q,part} of corners)part.visible=!cut||u*s<rh-.76||v*q<rh-.76;
   let backChanged=false,frontChanged=false;
   const weight=rest*.03;
   if(load!==weight||velocity){
     const h=min(dt,.04);
     velocity+=(485*(weight-load)-14.8*velocity)*h;
     load+=h*velocity;
     if(still||!dt||abs(load-weight)+abs(velocity)<.0001){load=weight;velocity=0}
     backChanged=true
   }
   const target=open?1:0;
   if(target!==opening){
     opening=still||abs(target-opening)<.001?target:opening+(target-opening)*(1-exp(-dt*9.26));
     frontChanged=true
   }
   const spring=fighters?ropeSprings.step(fighters,dt,still):ropeDirty?ropeSprings.step([],dt,still):null;
   if(spring){
     if(spring.twang>.15&&!still)api.foley?.('cord',.26+.34*spring.twang);
     for(let face=0;face<4;face++){
       const w=spring.walls[face];
       if(spring.active||ropeDirty||(face===0&&frontChanged)||(face===2&&backChanged)){
         updateWallRopes(face,face===0?opening:0,w.bow,w.contact,face===2?load:0)
       }
     }
     ropeDirty=spring.active
   }else{
     if(frontChanged)updateWallRopes(0,opening,0,0,0);
     if(backChanged)updateWallRopes(2,0,0,0,load)
   }
   for(const [i,b] of bags.entries()){
     const h=min(.065,dt);
     const approaching=b.kx*b.vx+b.kz*b.vz;
     b.vx-=(8.93*b.kx+1.94*b.vx)*h;b.vz-=(8.93*b.kz+1.94*b.vz)*h;
     b.kx+=b.vx*h;b.kz+=b.vz*h;
     if(!still&&approaching>0&&b.kx*b.vx+b.kz*b.vz<=0&&hypot(b.kx,b.kz)>.118)api.foley?.('metal',.31);
     // A portrait camera behind the west corner can reach the bag line.
     b.hook.visible=!cut||cam.x>b.x+.5||abs(cam.z-b.z)>1.12;
     const swing=still?.29:1;
     b.hook.rotation.z=swing*min(.38,max(-.38,b.kx+(still?0:.021*sin(t*1.873+i*2.11))));
     b.hook.rotation.x=swing*min(.38,max(-.38,-b.kz+(still?0:.035*cos(t*1.847+i*1.772))));
     b.hook.rotation.y=.386*sin(i*1.41)+(still?0:.063*sin(t*.711+i));
     b.impact*=exp(-h*17);
     const squash=swing*.065*b.impact;
     b.body.scale.set(1+squash,1-squash,1+squash);
     dummy.position.set(0,-2.5+1.84*squash,0).applyQuaternion(b.hook.quaternion).add(b.hook.position);
     const spread=1.08+.55*dummy.position.y;
     dummy.position.y=.008;dummy.rotation.set(-PI/2,0,0);dummy.scale.set(spread,spread,1);
     dummy.updateMatrix();bagShades.setMatrixAt(i,dummy.matrix)
   }
   bagShades.instanceMatrix.needsUpdate=true;
   if(fallen)time+=dt;
   for(const [i,pad] of shields.entries()){
     const delay=i*.026,air=.144+Math.sqrt(.0412*i),land=delay+air;
     const f=fallen?still?1:clamp((time-delay)/air):0;
     const rebound=fallen&&!still?sin(PI*clamp((time-land)/.206)):0;
     const lift=.202*i*(1-f*f)+.053*rebound;
     const tilt=sin(PI*f)-rebound*.195,slide=f*(1.37-.37*f);
     const [dx,dz]=landing[i];
     pad.rotation.set((i-3)*.104*tilt,.054*sin(i*25)+slide*sin(i*16)*.305,(.22+i*.128)*tilt,'YXZ');
     const edge=.41*abs(sin(pad.rotation.x))+.283*abs(sin(pad.rotation.z));
     pad.position.set(trouble.x+dx*slide,.099+max(lift,edge)+.048*sin(PI*f),trouble.z+dz*slide);
     if(fallen&&!still&&time>=land&&time-dt<land)api.foley?.(i===6?'tumble':'plastic',.36+.039*i,dx*.24);
     const s=shades[i];s.visible=lift<.32;
     if(s.visible){s.position.set(pad.position.x,.009,pad.position.z);s.rotation.set(-PI/2,pad.rotation.y,0,'YXZ')}
   }
 }
 return {ring,gate,trouble,blocked,knock,reset,setOpen,ringBell,cheer,scorecard,bagCentre,hitBag,update,bags:bagLine}
}
