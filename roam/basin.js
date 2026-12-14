import {sandstone} from './sandstone.js';
import {reliefMap,weather} from './relief.js';
import bluff from './surfaces/bluff.jpg';
import shale from './surfaces/shale.jpg';
import lime from './surfaces/lime.jpg';
import {print} from './placements.js';
import {firmament,surfaceSun} from './sky.js';
import {desertFloor} from "./sand.js";
import {height as h,rim,border,orchardWidth,orchardBank} from './terrain.js';
import {noiseLayers} from '../src/sand.js';

export function* buildBasin(T,scene,camera){
 const {sin,cos,PI,abs,max,min,exp}=Math;
 let seed=19314;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const noise=yield* noiseLayers(T,rand);
 yield;
 const {wind,sky,space,loadLunarAtlas}=firmament(T,scene,noise);
 yield;
 const foot=desertFloor(T,scene,noise,sky.material.uniforms);
 yield;
 const sun=new T.DirectionalLight(0xffdeb2,4.04);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-33,right:33,top:27,bottom:-27,near:1,far:165});
 sun.shadow.mapSize.set(2048,2048);
 sun.shadow.bias=-.00024;sun.shadow.normalBias=.026;
 scene.add(sun,sun.target,new T.HemisphereLight(0xdbdef0,0xd39871,1.28));
 scene.fog=new T.FogExp2(0xb99575,.00546);
 const solids=[],batches=new Map(),cube=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1,0);
 const dummy=new T.Object3D(),col=new T.Color();
 const ochre=0x77391e, black=0x20191b;
 function solid(geo,x,y,z,w,l,d,color,yaw=0,roll=0,lean=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,l,d);dummy.rotation.set(lean,yaw,roll,'YXZ');dummy.updateMatrix();
   if(!batches.has(geo))batches.set(geo,[]);
   batches.get(geo).push([dummy.matrix.clone(),col.set(color).clone()]);
 }
 const box=(...args)=>solid(cube,...args),rock=(...args)=>solid(stone,...args);
 const poles=[];
 function flag(x,y,z,high,width,len,relay=false){
   box(x,y+high*.5,z,.064,high,.064,0x281e1b);
   const g=new T.PlaneGeometry(width,len,16,6);
   g.translate(-width/2,0,0);
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb4200d,emissive:0x530e03,side:T.DoubleSide,roughness:1}));
   const ad=relay&&print(T,'relay',width/len);
   if(ad){mesh.material.map=ad;mesh.material.color.set(0xffffff);mesh.material.emissive.set(0x000000)}
   mesh.position.set(x,y+high-len*.54,z);mesh.castShadow=true;scene.add(mesh);
   poles.push({mesh,g,original:g.attributes.position.array.slice(),w:width});
 }
 // A small cluster of wind towers marks the last pass before Port Nami.
 const drum=new T.CylinderGeometry(1,1,1,16),dome=new T.SphereGeometry(1,16,8,0,2*PI,0,PI/2);
 const litCube=cube.clone(),glint=(...args)=>solid(litCube,...args);
 // Rooftop terraces, cooling towers, antennas and verandas.
 function adobe(x,z,w,top,tint,cap){
   const base=h(x,z)-3,depth=w*.89;
   box(x,(top+base)/2,z,w,top-base,depth,tint);
   solids.push([x,z,w*.5+.48,depth*.5+.48]);
   box(x,top,z,w+.28,.38,depth+.28,0x5a3023);
   box(x,top+.2,z,w+.16,.18,depth+.16,tint);
   if(cap){
     solid(drum,x,top+.48,z,w*.385,.53,w*.385,0x4c2e2b);
     solid(dome,x,top+.73,z,w*.351,w*.31,w*.351,cap);
     box(x,top+1+w*.31,z,.063,1.38,.068,0x382124)
   }else{
     for(let j=0;j<2;j++){
       let bx=x+(j-.5)*w*.51;
       box(bx,top+.78,z,w*.18,.96,w*.32,tint);
       for(let k=0;k<3;k++)box(bx,top+.85+.146*k,z+w*.165,w*.164,.08,.036,0x281a1c)
     }
   }
   for(let j=0;j<4;j++){
     let px=x+(j-1.5)*w*.21;
     for(let k=0;k<2;k++){
       let y=top-.85-k*1.7;
       box(px,y,z+depth*.5,w*.132,.89,.32,0x231722);
       if(rand()<.55)glint(px,y,z+depth*.5+.18,w*.082,.58,.03,rand()<.5?0xffc666:0xff8942)
     }
   }
 }
 for(let i=0;i<17;i++){
   const x=border.city.x+(i%2?-1:1)*((i%2?21:16)+(i%5)*4.9),z=border.city.z+5+Math.floor(i/5)*6.85+rand();
   const top=h(x,z)+3+rand()*6;
   adobe(x,z,3.3+rand()*1.5,top,[0x99432a,0xc57b4a,0x5d3630,0xac6443][i%4],i%3?0:0xc3864e)
 }
 // The trail ends at two signal posts cut into the wind towers' stone.
 // Use the existing desert batches, even for the strips of evening light.
 for(const side of [-1,1]){
   const x=border.city.x+side*7.83,z=border.city.z;
   const sand=0xb67042,shade=0x673a2d,patina=0x43514b;
   solids.push([x,z,2.08,2.43]);
   box(x,.46,z,3.32,1.38,3.9,shade);
   box(x,1.16,z,3.14,.23,3.8,sand);
   box(x,3.49,z,2.66,4.52,3.49,sand);
   box(x,6.29,z,2.65,1.33,3.34,shade);
   box(x,6.99,z,2.93,.23,3.67,patina);
   for(const s of [-1,1]){
     const front=z+1.74*s;
     box(x,3.63,front,.68,4.24,.04,shade);
     box(x,4.14,front+.05*s,.46,3.11,.08,patina);
     glint(x,4.36,front+.094*s,.1,2.48,.037,0xffc368);
     for(let k=0;k<3;k++)box(x,1.81+k*.24,front+.056*s,.47,.1,.085,patina);
     for(let k=0;k<5;k++)glint(x+(k-2)*.49,6.28,z+1.69*s,.13,.51,.04,0xffca77)
   }
   box(x-side*.76,7.36,z,3.58,.57,2.86,sand);
   box(x-side*1.23,7.84,z,3.69,.45,2.66,sand);
   box(x-side*1.64,8.17,z,4.27,.33,2.69,patina);
   glint(x-side*3.63,8.17,z,.13,.17,2.73,0xffc071)
 }
 // The outer ridge shares the same beds, at lower resolution.
 yield;
 const mesa=sandstone(T,.7,38,8),skyline=sandstone(T,2.413,20,4);
 const spire=sandstone(T,3.2,31,7,.69),fin=sandstone(T,5.12,31,6,.34);
 const crestLine=sandstone(T,4.96,22,3,.49);
 // The salt road turns behind the cliffs. The deep reveal casts a strip
 // of shade over the skiff just before the cut to Ocean Drive.
 const gate=border.city;
 for(const s of [-1,1]){
   for(let i=0;i<4;i++){
     const x=gate.x+s*(13.9+i*8.9),z=gate.z-7.8-i*2.83;
     const top=14.1+4.3*sin(i*3.63+s)+i*2.86;
     solid(i%2?mesa:spire,x+(i===0?s*2.67:0),top*.34,z,8.88+i,top,10+i*2.31,i%2?0x995b3a:0x9e6041,.5*s+i*.22);
     solid(fin,x-s*.8,top*.11,z+6.35,6.12,top*.62,4.32,0x8a5035,-.9*s);
   }
   for(let i=1;i<=3;i++){
     const z=gate.z-3.03*i;
     box(gate.x+s*7.86,3.22,z,3.48,7.44,2.86,0x63352a);
     box(gate.x+s*6.32,5.96,z,1.31,1.62,2.93,0x793d2a,0,s*.55);
     glint(gate.x+s*6.09,2.14,z,.04,2.08,.19,0xffcf89)
   }
 }
 solid(mesa,gate.x+9.7,5.1,gate.z-44,23.5,20.5,16.3,0x92553b,-.23);
 solid(crestLine,gate.x-15.1,7.3,gate.z-72,31,27.8,14,0xc68754,.7);
 for(let i=0;i<6;i++){
   const z=gate.z-1.71*i;
   box(gate.x,7.16,z,14.88,1.25,1.61,0x6e3d30);
   box(gate.x,6.63,z,12.32,.46,.28,0x493030)
 }
 box(gate.x,7.91,gate.z-.28,13.42,.94,2.15,0xbc7245);
 box(gate.x,8.52,gate.z-.17,18.25,.28,3.14,0x4b4940);
 for(let i=-9;i<=9;i++)box(gate.x+i*.7,7.97,gate.z+.88,.54,.71,.23,i%2?0xa65c38:0xb16c44);
 for(let j=0;j<4;j++)for(let i=0;i<59;i++){
   const side=j%2?-1:1;
   const x=j<2?side*(rim+7):(i-29)*11.6,z=j<2?(i-29)*11.6:side*(rim+7);
   if((z<0&&abs(x-border.city.x)<70)||(abs(z+18)<46&&x<0)||(abs(z)<85&&x>0))continue;
   const tower=6+rand()**2*13,high=(z< -20&&x>-50&&x<10)?.23:1;
   const w=7+rand()*6,y=h(x,z)-12,angle=.27*j+.18*i;
   const relief=high*(tower*1.28+6.5*sin(i*.78)+2.7*sin(i*2.97));
   const wall=11+relief;
   const ridge=cos(i*1.17+j*.94);
   solid(ridge<-.17?crestLine:skyline,x,y+wall*.5,z,w*(1.43+ridge*.41),wall,w*1.36,0x81624d,angle);
   if(i%3)solid(skyline,x-6*side,y+wall*.27,z-5.3*side,w*.71,wall*.64,w*.59,0x87674e,2.43*angle)
 }
 // House walls. Sunport owns its own collision.
 solids.push([-146,123,5.09,2.95]);
 for(let i=0;i<113;i++){
   let x=(rand()-.5)*121,z=(rand()-.5)*120-17;
   if(Math.abs(x)<6&&z>-28)continue;
   for(let j=0;j<13;j++){
     const a=x+rand()*5,b=z+rand()*1.9,s=(.03+rand()**4)*(.098+rand()**6*.88);
     rock(a,h(a,b)-.1*s,b,s*1.4,s*.94,s*.96,rand()<.4?0x703721:0x4a291a,rand(),rand()*.5);
   }
 }
 for(let j=0;j<6;j++){
   const x=-8.5-j*1.2,z=1.8+rand()*2.3;
   rock(x,h(x,z)-.23,z,1.4,1.8*rand(),1.24,0x522b24,rand(),rand()*.4)
 }
 // Pools of rock, not a solid wall. The old trade routes pass between them.
 for(let i=0;i<118;i++){
   const theta=i*2.4,r=71+rand()*224,x=sin(theta)*r,z=cos(theta)*r;
   if((abs(x-border.city.x)<45&&z<0)||(abs(z+13)<44&&abs(x)>48))continue;
   if((abs(x+146)<24&&abs(z-118)<24)||Math.hypot(x+98,z+79)<34||Math.hypot(x-93,z-44)<30)continue;
   const size=3+rand()*11,top=5+rand()*22,b=h(x,z)-3;
   if((z>39&&abs(x)<118)||(z>90&&i%3)||abs(x)<90&&z<0)continue;
   const high=i%5===1||i%5===3,broken=i%3===2;
   solid(high?spire:broken?fin:mesa,x,b+top*.45,z,size*.91,top*1.13,size*.88,high?0x694734:0x835c46,theta);
   solid(broken?spire:fin,x+size*.46,b+top*.174,z+size*.22,size*.39,top*.75,size*.45,0x75513d,theta*.57);
   if(high||broken){
     const sign=cos(theta)<0?-1:1;
     solid(fin,x-.438*size,b+top*.08,z+.216*sign*size,size*.492,top*.673,size*.53,0x755443,-.17*theta);
     solid(spire,x-.49*size,b+top*.19,z-.48*sign*size,size*.257,top*.662,size*.293,0x795238,.41*theta)
   }
   // Shelves fracture downhill. Keep the solid core inside the mapped
   // outcrop and scatter only boot-height fragments on the open sand.
   for(let j=0;j<21;j++){
     const a=theta+j*2.41,r=size*(.66+.021*j);
     const u=x+cos(a)*r,w=z+sin(a)*r;
     const s=.06+.23*(.5+.5*sin(29*a))**3;
     rock(u,h(u,w)-s*.21,w,s*1.84,s,s*1.16,j%2?0x765642:0x594136,a,.19*cos(a))
   }
   solids.push([x,z,size*.87,size*.9])
 }
 // Blend the tree line and kerbs out onto the sand before entering each neighbourhood.
 for(const side of [-1,1]){
   for(let j=0;j<13;j++){
     const distance=31-j*2.38,x=border.valley.x+distance;
     const z=border.valley.z+side*(orchardWidth(distance)+1.89+.32*rand()),y=h(x,z);
     for(let u=0;u<3;u++){
       box(x,y-.26+u*.56,z+side*u*1.49,2.47,1.01,1.95,0x935330);
       box(x,y+.24+u*.56,z+side*u*1.49,2.48,.26,1.95,0x6e8b35)
     }
     if(j%3===0){
       // Short branches face into the opening. Use the same random stream
       // for every tree so the other crossings keep their original layout.
       const top=4.85+.84*cos(j*.49+side*2.1),coat=0x492a1f;
       box(x,y+top*.5,z,.67,top,.68,coat);
       solids.push([x,z,.75,.75]);
       for(const sign of [-1,1]){
         const branch=y+top-1.41+.35*sign;
         box(x+sign*.78,branch,z,.94,.46,.59,coat);
         box(x+sign*1.11,branch+.56,z,.49,1.01,.47,coat)
       }
       for(let k=0;k<25;k++){
         const angle=k*2.4+j*.73,r=2.41*Math.sqrt(k/25);
         const dx=cos(angle)*r,dz=sin(angle)*r;
         const crown=y+top+rand()*.93+1.05-r*.85;
         const petal=[0xffa7b5,0xe77d92,0xffd2c6,0xff9e9c][(j+k)%4];
         box(x+dx,crown,z+dz,1.27,.83+.47*(1-r/3),1.29,petal);
         if(k%3===1)box(x+dx,crown-.55,z+dz,.63,.53,.62,0xc65a72)
       }
     }
   }
   for(let j=0;j<39;j++){
     const x=border.circuit.x-39+j,z=side*6.39,y=h(x,z);
     box(x,y+.13,z,1.02,.41,.68,j%6<3?0xcf3518:0xffedc6);
     if(j%18===0)flag(x,y,z,3.9,1.42,.79)
   }
   for(let j=0;j<14;j++){
     // The direct line from the skiff curves in from the southwest.
     const shoulder=side<0?2.4+.194*(42-j*2.61):0;
     const x=border.city.x+side*(9.7+shoulder+rand()*1.7),z=border.city.z+42-j*2.61,y=h(x,z);
     const scale=1.58+rand()*2.4;
     const a=rand(),rise=1.1+.17*cos(j*3.1);
     solid(j%3?fin:spire,x,y+scale*.19,z,scale*1.15,scale*rise,scale*.95,
       j%2?0x935236:0x895138,a-.46,.084*cos(j*4));
     solids.push([x,z,scale*1.13+.31,scale*.91+.31]);
     for(let k=0;k<6;k++){
       const chip=(.06+.135*(.5+.5*sin(4.2*k+j))) *scale;
       rock(x-side*scale*(1+.16*cos(j+k)),y+chip*.24,z+1.52*sin(k*2.71+j),chip,chip*.74,chip*1.14,0x825035,k*1.7)
     }
     if(j%3===0){
       const top=y+7.7+rand()*4;
       box(x,.5*(y+top),z,.44,top-y+.21,.52,0x42272a,.2,side*.032);
       for(let k=0;k<13;k++){
         const a=k*2.4,length=2+rand()*1.8;
         for(let f=0;f<5;f++){
           const r=length*(f+.5)*.2;
           box(x+cos(a)*r,top+.63*sin(f*.84)-.088*f,z+sin(a)*r,length*.29,.13,.71-.103*f,k%2?0x254736:0x382f25,-a,.55-f*.31)
         }
       }
     }
   }
 }
 yield;
 const plaster=weather(new T.MeshStandardMaterial({roughness:.9}),reliefMap(T,scene,lime),5.4,1.9,1.32);
 const cliffs=weather(new T.MeshStandardMaterial({roughness:.94,vertexColors:true}),reliefMap(T,scene,bluff),9.6,2.8,2.36);
 const debris=weather(new T.MeshStandardMaterial({roughness:.91}),reliefMap(T,scene,shale),2.6,2.14,1.78);
 for(const [geo,arr] of batches){
   const distant=geo===skyline||geo===crestLine;
   const material=distant||geo===mesa||geo===spire||geo===fin?cliffs:geo===stone?debris:plaster;
   const set=new T.InstancedMesh(geo,geo===litCube?new T.MeshBasicMaterial({toneMapped:false}):material,arr.length);
   arr.forEach(([m,c],i)=>{set.setMatrixAt(i,m);set.setColorAt(i,c)});
   set.castShadow=!distant&&geo!==litCube;set.receiveShadow=!distant;
   scene.add(set);
 }
 const block=(x,z)=>orchardBank(x,z)||solids.some(([u,v,a,b])=>abs(x-u)<a&&abs(z-v)<b);
 function blocked(x,z){return abs(x)>rim||abs(z)>rim||block(x,z)}
 let meadow;
 function bloom(instant){
   if(!meadow)meadow=wakeFlowers(T,scene,rand,blocked,instant)
 }
 function update(dt,t,player,ride=true,reduced=false,contacts=null){
   if(meadow)meadow.value+=dt;
   foot.hero.value.copy(player);wind.value=foot.time.value=t;
   sun.target.position.copy(player);sun.position.set(...surfaceSun).add(player);
   for(const {g,original,w} of poles){
     const pos=g.attributes.position;
     for(let i=0;i<pos.count;i++){
       const u=-original[i*3]/w,v=original[i*3+1];
       pos.setY(i,v-u*.21+.16*u*sin(t*3.5-u*7.3+v));
       pos.setZ(i,u*(.32*sin(t*4.1-u*8+v)+.19*sin(t*1.8-u*6.)))
     }
     pos.needsUpdate=true;g.computeVertexNormals()
   }
   foot.drift(dt,t,player,ride,reduced,contacts);

 }
 return {sky,space,loadLunarAtlas,sun,court:foot.court,bloom,blocked,block,ground:h,pass:foot.pass,bed:foot.bed,surfaceY:foot.surfaceY,press:foot.drift.press,update}
}

// The last ray leaves a trail of wildflowers, starting at the sundial.
function wakeFlowers(T,scene,rand,blocked,instant){
 const {sin,cos,PI,hypot}=Math,points=[],colours=[],ages=[],flowers=[];
 function face(a,b,c,colour){
   points.push(...a,...b,...c);
   const tint=new T.Color(colour);
   for(let j=0;j<3;j++)colours.push(tint.r,tint.g,tint.b)
 }
 const tip=[.07,.48,0],leaf=0x779846;
 face([-.021,-.09,0],[.022,-.09,0],tip,leaf);
 face([0,-.09,-.019],[0,-.09,.019],tip,leaf);
 face([0,0,0],[.09,.16,.005],[.24,.27,.04],0x7e9c43);
 face([0,.06,0],[-.08,.23,-.05],[-.21,.31,.01],0x4e7440);
 for(let j=0;j<5;j++){
   const a=j*2*PI/5,petal=(delta,r,y)=>[.07+cos(a+delta)*r,y,sin(a+delta)*r];
   const l=petal(-.72,.132,.535),m=petal(0,.17,.59+.04*sin(a)),r=petal(.72,.132,.535);
   face(tip,l,m,0xffffff);face(tip,m,r,0xffe5cb);
   face([.07,.54,0],petal(-.66,.075,.527),petal(.66,.075,.527),0xffaa16)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 const clock={value:instant?12:0};
 for(let j=0;j<122;j++){
   const base=j<15?[8+(rand()-.5)*17,-28+rand()*11]:[(rand()-.5)*89,(rand()-.5)*84-14];
   const colour=[0xfc4111,0xffce53,0xfff3c4,0xe22e12,0xf27610][j%5];
   for(let i=0;i<16;i++){
     const x=base[0]+(rand()-.5)*6,z=base[1]+(rand()-.5)*3.1+.54*sin(.8*x);
     if(blocked(x,z))continue;
     flowers.push([x,z,.47+rand()*.97,rand()>.21?colour:0xffe9b7]);
     ages.push(hypot(x-8,z+31)*.056+rand()*.34)
   }
 }
 g.setAttribute('germination',new T.InstancedBufferAttribute(new Float32Array(ages),1));
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
   shader.uniforms.spring=clock;
   shader.vertexShader='attribute float germination; uniform float spring;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed=position*smoothstep(0.,.76,spring-germination);
     transformed.x+=transformed.y*transformed.y*.19*sin(spring*2.5+instanceMatrix[3].x*.75);
   `)
 };
 const field=new T.InstancedMesh(g,mat,flowers.length),d=new T.Object3D(),c=new T.Color();
 flowers.forEach(([x,z,size,colour],i)=>{
   d.position.set(x,h(x,z)-.03,z);d.rotation.set(rand()*.37,rand()*PI*2,rand()*.48-.24);
   d.scale.setScalar(size);d.updateMatrix();field.setMatrixAt(i,d.matrix);field.setColorAt(i,c.set(colour))
 });
 scene.add(field);return clock
}
