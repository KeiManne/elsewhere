import {grip} from './cityGags.js';
import shell from './coolerMesh.json' with {type:'json'};
import {finishes,plates} from './workshop.js';
import {scenery} from './boardwalk.js';

export const bay={x:-5.28,z:45.05,yaw:-.124};

// Pull-through service bay on Ocean Drive. Both ends have enough clearance
// for the chase camera while the car rolls out.
export function garage(T,scene){
 const root=new T.Group();
 root.position.set(bay.x,0,bay.z);root.rotation.y=bay.yaw;scene.add(root);
 const c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y);
 const {metal,lift}=finishes(T,root);
 const {box,rod,finish}=scenery(T,root,metal),sign=plates(T,root);
 const lights=scenery(T,root,new T.MeshLambertMaterial({color:0x000000,emissive:0xffeed4,toneMapped:false}));
 const teal=0x387173,deep=0x2b474d,tar=0x292629,foil=0xaea79b,cream=0xefd29b,orange=0xb84127;
 const half=Math.PI/2;
 // Galvanised skin, folded at the seams. The salt has taken the paint off the foot rail.
 box(-2.55,1.91,0,.16,3.82,7.4,0x797e78);
 box(-2.448,.62,0,.048,1.2,7.19,deep);
 box(-2.433,1.236,0,.092,.07,7.2,teal);
 box(-2.448,.104,0,.1,.17,7.22,tar);
 for(let i=-11;i<=11;i++){
   const z=i*.317;
   box(-2.46,2.38,z,.068,2.31,.022,0x647378);
   box(-2.429,2.38,z,.013,2.31,.018,0xc1b396)
 }
 for(const z of [-3.54,0,3.54]){
   box(0,3.77,z,5.27,.17,.135,tar);
   for(const y of [3.69,3.83])box(0,y,z,5.27,.033,.222,deep);
   for(const k of [-1,1]){
     const x=k*2.526;
     box(x,1.91,z,.211,3.82,.234,teal);
     box(x,.458,z,.23,.87,.26,cream);
     for(let i=0;i<3;i++)box(x,.17+i*.245,z,.245,.12,.269,tar,.31);
     box(x,.075,z,.31,.11,.34,0x3d4043);
     for(const side of [-1,1]){
       box(x,2.28,z+.116*side,.227,2.79,.022,deep);
       box(x+.086*side,.145,z,.037,.074,.31,foil)
     }
     rod(x,3.01,z,k*1.876,3.69,z,.103,deep)
   }
 }
 box(0,3.92,0,5.48,.167,7.62,deep);
 for(let k=0;k<19;k++)box(-2.628+k*.292,4.02,0,.064,.113,7.62,teal);
 for(let k=-8;k<=8;k++)box(k*.279,3.81,0,.08,.075,7.13,0x756e64);
 for(const z of [-2.68,0,2.68]){
   box(0,3.645,z,3.44,.092,.256,0x524e4c);
   box(0,3.59,z,3.36,.034,.279,0xb0a28c);
   for(const side of [-1,1]){
     lights.box(0,3.55,z+.066*side,3.17,.052,.056,0xfff5db);
     box(side*1.6,3.565,z,.073,.13,.246,foil)
   }
 }
 // Twin enamel fascia signs with returned metal edges.
 for(const side of [-1,1]){
   box(0,3.971,side*3.73,5.46,.84,.17,orange);
   for(const y of [3.568,4.377]){
     box(0,y,side*3.747,5.52,.047,.232,cream);
     box(0,y+.024,side*3.859,5.5,.017,.038,foil)
   }
   sign(0,3.977,side*3.821,5.31,.739,'Lucky’s Garage','#a7301a','#fff1c8',side<0?Math.PI:0);
   box(0,.026,side*3.61,4.8,.013,.12,0x645c51);
   for(let k=-26;k<=26;k++)box(k*.089,.037,side*3.61,.04,.011,.1,0x272323)
 }
 box(2.61,3.971,0,.21,.84,7.48,deep);
 for(const y of [3.568,4.377])box(2.64,y,0,.24,.05,7.74,cream);
 sign(2.755,3.977,0,7.13,.725,'TYRES   •   BRAKES','#1e4144','#ffdfab',half);
 // A scarred worktop, two drawer banks, bench vice and folded rag.
 box(-2.168,.54,.47,.495,.876,2.37,0x652b20);
 for(const z of [-.114,1.054]){
   for(let i=0;i<5;i++){
     const y=.227+i*.158;
     box(-1.916,y,z,.042,.141,1.139,i===2?0xac3621:0xc7462b);
     box(-1.885,y+.044,z,.042,.024,1.07,foil);
     box(-1.888,y,z-.414,.02,.04,.146,cream)
   }
   for(const end of [-1,1])box(-2.034,.09,z+.428*end,.135,.125,.088,tar)
 }
 box(-2.16,1.003,.47,.587,.079,2.45,0x493932);
 box(-2.16,1.049,.47,.592,.043,2.46,0xb18055);
 box(-2.16,1.155,-.486,.211,.166,.217,teal);
 box(-2.039,1.191,-.486,.316,.048,.107,deep);
 for(const side of [-1,1])box(-2.062+.114*side,1.261,-.486,.063,.161,.198,0x567173);
 rod(-1.897,1.062,-.438,-1.897,1.291,-.552,.021,foil);
 for(let k=0;k<6;k++)box(-1.89,1.028,.94+.042*k,.1,.11+.04*Math.sin(k),.052,0xa9937d,.19);
 // Pegboard, socket rail and spanners. A gap where a 14 mm should be.
 box(-2.398,1.787,.484,.07,1.3,2.476,0x4c4237);
 for(let i=-7;i<=7;i++)box(-2.361,1.832,.484+i*.153,.012,1.053,.018,0x342e2b);
 for(const y of [1.276,2.36])box(-2.334,y,.484,.095,.057,2.48,foil);
 for(let i=0;i<10;i++){
   const z=-.57+i*.141,y=2.12;
   box(-2.314,y+.04,z,.112,.027,.028,tar);
   if(i===5)continue;
   const w=.058-.0024*i,h=.49-.023*i;
   box(-2.305,y-h*.5,z,.031,h,w*.65,foil);
   for(const end of [0,1]){
     const cy=y-end*h;
     for(const side of [1,-1])rod(-2.299,cy,z,-2.299,cy+(1-end*2)*w,z+w*.77*side,w*.54,foil)
   }
   box(-2.283,1.366,z,.073,.126,.089,0xa3a19a);
   box(-2.283,1.42,z,.074,.016,.09,tar)
 }
 for(let i=0;i<5;i++){
   const z=.92+i*.136;
   box(-2.287,1.76,z,.028,.57,.028,foil);
   box(-2.287,1.589,z,.065,.231,.064,i%2?teal:orange)
 }
 box(-2.325,1.899,1.2,.22,.053,.87,tar);
 // An unfinished job on the counter. Tuck the service slip beneath a socket.
 box(-2.125,1.075,.303,.27,.004,.173,0xffebc9,0,-.19);
 for(let k=0;k<5;k++)box(-2.185+k*.026,1.079,.306+k*.005,.006,.002,.117,0x776d68,0,-.19);
 box(-2.099,1.099,.379,.057,.043,.052,0x645d58);
 for(let k=0;k<3;k++){
   const z=1.42+.114*k;
   box(-2.229,1.187,z,.094,.231,.091,[0x694334,0x983628,0x856746][k]);
   box(-2.229,1.198,z,.096,.065,.093,cream);
   box(-2.229,1.324,z,.067,.045,.067,tar)
 }
 box(-2.216,2.443,.46,.476,.081,2.65,0x565750);
 lights.box(-2.053,2.398,.46,.089,.026,2.469,0xffefd6);
 sign(-2.36,2.83,.48,1.49,.443,'CASH ONLY','#672b21','#ffeaba',half);
 // Cross-bay conduit, junction box and coiled airline.
 for(const y of [3.25,3.33])rod(-2.389,y,-3.37,-2.389,y,3.41,.041,0x9c9586);
 for(const z of [-1.17,2.145]){
   rod(-2.389,1.511,z,-2.389,3.314,z,.038,0xaaa399);
   box(-2.327,1.84,z,.179,.47,.275,0x858079);
   box(-2.231,1.88,z,.018,.312,.176,deep);
   box(-2.203,1.939,z,.072,.09,.076,orange)
 }
 for(let i=0;i<57;i++){
   const a=i*Math.PI/9,b=a+Math.PI/9;
   rod(-2.3+i*.0015,1.933+.38*Math.cos(a),2.756+.303*Math.sin(a),-2.3+(i+1)*.0015,1.933+.38*Math.cos(b),2.756+.303*Math.sin(b),.032,0xb75a26)
 }
 rod(-2.201,1.971,3.044,-2.102,1.014,3.126,.029,0xa64b1a);
 rod(-2.102,1.014,3.126,-2.099,.904,3.118,.046,foil);
 // A lathed shoulder on each used tyre keeps the rubber from reading as a cylinder.
 const section=[[.184,-.109],[.216,-.115],[.273,-.123],[.322,-.099],[.341,-.074],[.345,-.04],[.335,-.033],[.345,-.027],[.345,.027],[.335,.033],[.345,.04],[.341,.074],[.322,.099],[.273,.123],[.216,.115],[.184,.109],[.179,.077],[.179,-.077],[.184,-.109]];
 const tyres=new T.InstancedMesh(new T.LatheGeometry(section.map(p=>new T.Vector2(...p)),28),metal,11);
 let count=0;
 for(const z of [-2.72,-1.77,2.64])for(let i=0;i<(z<-2?5:3);i++){
   tyres.setMatrixAt(count,new T.Matrix4().makeTranslation(-2.096+.018*Math.sin(i*3),.152+.244*i,z+.033*Math.cos(i*2)));
   tyres.setColorAt(count++,new T.Color(i%2?0x2a292a:0x24242b))
 }
 root.add(tyres);
 // Box for the drum and two guide channels stay clear of both exit lanes.
 box(0,3.576,-3.423,4.93,.322,.413,deep);
 for(const side of [-1,1]){
   box(2.38*side,1.735,-3.47,.106,3.47,.142,0x455355);
   box(2.352*side,1.735,-3.444,.037,3.445,.146,foil)
 }
 finish();lights.finish();
 const blind=new T.Group();root.add(blind);
 const gate=scenery(T,blind,metal);
 // Slats go into the headbox one by one. The corrugation pitch stays fixed.
 const slats=23,pitch=3.47/slats;
 for(let i=0;i<slats;i++){
   const y=(i+.5)*pitch;
   gate.box(0,y,0,4.68,pitch,.064,i===4?orange:i===5?cream:0x77817f);
   gate.box(0,y-.061,0,4.68,.019,.108,0x495654);
   gate.box(0,y+.058,0,4.68,.019,.093,i===4?orange:0x9c9a90)
 }
 gate.finish();const curtain=blind.children[0];
 const parking=plates(T,blind)(0,1.765,.056,2.11,.409,'NO PARKING','#d6ab63','#391a0b');
 blind.position.set(0,.033,-3.47);
 root.traverse(m=>{if(m.material===metal)m.castShadow=m.receiveShadow=true});
 let open=0;
 function update(dt,p,_reduced,taken){
   const dx=p.x-bay.x,dz=p.z-bay.z;
   const next=taken||Math.abs(dx*c-dz*s)<5.5&&Math.abs(dx*s+dz*c+3.47)<4.12?1:0;
   open=Math.min(1,Math.max(0,open+(next?2.27:-1.55)*dt));
   lift.value=open;
   blind.position.y=.033+3.47*open;
   curtain.count=3*Math.ceil(slats*(1-open));
   // Hide the sign only once its lower edge has entered the drum housing.
   parking.visible=blind.position.y+1.56<3.43;
   blind.visible=open<1
 }

 function blocked(x,z){
   const dx=x-bay.x,dz=z-bay.z;x=dx*c-dz*s;z=dx*s+dz*c;
   if(open<.72&&Math.abs(z+3.47)<.17&&Math.abs(x)<2.46)return true;
   return Math.abs(z)<3.7&&(x>-2.67&&x<-2.055||Math.abs(x-2.53)<.122&&Math.abs(z-3.54*Math.round(z/3.54))<.145)
 }
 return {update,blocked}
}

// The pink cooler changes hands twice during the delivery.
// One Cycles bake for the stockroom, the player's hand and Boris' desk.
// Decode once per module. Three disposes and re-uploads the shared GPU buffers
// with the city, keeping the original typed arrays across visits.
let sample;
export function cooler(T,parent){
 if(!sample){
   const [bytes,...parts]=shell.map(data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
   const src=new DataView(bytes.buffer),n=bytes.length/12;
   const xyz=new Float32Array(n*3),norm=new Int8Array(n*3),rgb=new Float32Array(n*3);
   const colour=new T.Color(),geometry=new T.BufferGeometry();
   for(let i=0;i<n;i++){
     const a=i*12;
     for(let k=0;k<3;k++){
       xyz[i*3+k]=src.getInt16(a+k*2,true)/10000;
       norm[i*3+k]=src.getInt8(a+6+k)
     }
     colour.setRGB(bytes[a+9]/255,bytes[a+10]/255,bytes[a+11]/255,T.SRGBColorSpace).toArray(rgb,i*3)
   }
   geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
   geometry.setAttribute('normal',new T.BufferAttribute(norm,3,true));
   geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
   sample=new T.Group();
   const paint=new T.MeshPhongMaterial({vertexColors:true,shininess:39,specular:0x292026});
   // All three draw ranges share the same baked colours and coordinates.
   for(const [i,index] of parts.entries()){
     const part=new T.BufferGeometry();
     for(const [name,attr] of Object.entries(geometry.attributes))part.setAttribute(name,attr);
     part.setIndex(new T.BufferAttribute(new Uint16Array(index.buffer),1));
     const joint=new T.Group(),mesh=new T.Mesh(part,paint);
     if(i===1)joint.position.set(0,.321,-.185);
     if(i===2)joint.position.y=.248;
     mesh.position.copy(joint.position).negate();
     mesh.castShadow=mesh.receiveShadow=true;
     joint.add(mesh);sample.add(joint)
   }
 }
 // A room may attach its own probe textures to the material. Keep geometry
 // shared across visits without retaining a previous room's shader hooks.
 const item=sample.clone();parent.add(item);
 const paint=item.children[0].children[0].material.clone();
 for(const part of item.children)part.children[0].material=paint;
 item.open=k=>{
   item.children[2].rotation.x=1.49*Math.min(1,k*2.67);
   item.children[1].rotation.x=-1.62*Math.max(0,(k-.375)/.625)
 };
 return item
}

// The handle is 515 mm above the base in the baked model. Follow the wrist,
// not the hips, and pivot the loaded box at the grip as the shoulders turn.
export function carryCooler(T,hero){
 const box=cooler(T,hero.root),{arm,elbow}=hero.limbs.find(l=>l.s===1);
 const pivot=new T.Vector3(),hand=new T.Vector3(),reach=grip(T,hero);
 function hold(bend=0,raise=0,lift=0){
   const swing=arm.rotation.x*.157;
   arm.rotation.set(-.098+swing+1.03*bend+1.527*raise,-.04,.421-.13*bend-.166*raise);
   elbow.rotation.set(.247+.046*bend+.489*raise,0,-.052);
   const s=T.MathUtils.smoothstep;
   const weight=lift?s(lift,.034,.239)*(1-s(lift,.76,1.16)):0;
   if(weight){
     // One handle throughout the transfer. The standing mark is 685 mm
     // behind it. Lift clear before stepping back, then fold the elbow.
     const up=s(lift,.422,.594),back=1-s(lift,.203,.409);
     hero.body.rotation.x-=.238*weight;
     hero.body.rotation.y+=.132*weight;
     hero.head.rotation.x-=.218*weight;
     reach(1,.386,1.292+.129*up+.107*back,-.685+.112*up+.356*back,weight,null,null,.354)
   }
   elbow.localToWorld(hand.set(-.006*(1-weight),-.354,-.01*(1-weight)));
   hero.root.worldToLocal(hand);
   box.rotation.set((-swing*.54-.103*bend)*(1-weight),0,-.034*(1-weight));
   box.position.copy(hand).sub(pivot.set(0,.515,0).applyQuaternion(box.quaternion))
 }
 return {box,hold}
}
