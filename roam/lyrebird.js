import {coastalFinish} from './streetGloss.js';
import {human} from './cityPeople.js';
import {scenery} from './boardwalk.js';

const {PI,sin,cos}=Math;
const white=0xe9e4d4,paint=0xefece2,alloy=0x8f9596,ink=0x14293a,teal=0x175858,orange=0xd75516;

// Each station describes the width, height and chine of a transverse
// section. Join the stations into one shell, including the two floats.
function shell(T,parent,gloss){
 const p=[],c=[],colour=new T.Color();
 function face(a,b,d){
   p.push(...a,...b,...d);
   for(let i=0;i<3;i++)c.push(colour.r,colour.g,colour.b)
 }
 function loft(x,y,h,tint,stations){
   colour.set(tint);
   let last;
   for(const [z,w,dy=0,top=w*.976] of stations){
     const ring=[[-w*.9,0],[w*.9,0],[w,.14],[w,.76],[top,1],[-top,1],[-w,.76],[-w,.14]]
       .map(([u,v])=>[x+u,y+dy+v*h,z]);
     for(let i=0;i<8;i++){
       const j=(i+1)%8;
       if(last){face(last[i],last[j],ring[i]);face(ring[i],last[j],ring[j])}
       else if(i>0&&i<7)face(ring[0],ring[j],ring[i])
     }
     last=ring
   }
   for(let i=1;i<7;i++)face(last[0],last[i],last[i+1])
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
   const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.18});
   // The glass runs through both cabins. Reflections move with the eye,
   // leaving just a narrow band of warm light above the seat backs.
   material.onBeforeCompile=shader=>{
     const position='varying vec3 ferryLocal,hullPos;\n';
     Object.assign(shader.uniforms,gloss);
     shader.vertexShader=position+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ferryLocal=position;hullPos=(modelMatrix*vec4(position,1.)).xyz;');
     shader.fragmentShader=position+coastalFinish+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 view=normalize(hullPos-cameraPosition);
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       vec3 r=reflect(view,n);
       float shear=length(fwidth(ferryLocal));
       float grout=abs(fract(ferryLocal.z*.344+.5)-.5);
       float spray=sin(7.11*ferryLocal.z+1.18*sin(39.*ferryLocal.z));
       if(vColor.r<.02 && vColor.b>.031 && ferryLocal.y>2.04){
         // The long parallax of a shifting skyline breaks at each pane.
         vec3 eye=normalize(vViewPosition);
         float side=abs(dot(normal,eye));
         float glass=1.-.76*side;
         float height=ferryLocal.y>4.?ferryLocal.y-4.08:ferryLocal.y-2.09;
         float band=smoothstep(.755,.797,height)*(1.-smoothstep(.824,.86,height));
         float cabin=step(.14,fract(ferryLocal.z*.38-eye.x*.3));
         r.y+=.004*spray;
         vec3 env=streetView(hullPos,normalize(r),.64)*streetReady;
         vec3 sky=mix(vec3(.037,.091,.103),vec3(.47,.31,.24),smoothstep(-.08,.24,r.y));
         outgoingLight=outgoingLight*.31+(sky*.43+.51*env)*glass*mix(.5,1.,smoothstep(.02,.51,height))
                      +vec3(.62,.32,.087)*band*cabin*side;
       }else{
         // Salt crystals gather just above the break in the antifouling.
         float salt=1.-smoothstep(.19,.4,ferryLocal.y-.046*spray);
         float seam=(1.-smoothstep(.002,.006+.25*shear,grout))*(1.-smoothstep(.019,.066,shear));
         outgoingLight*=1.-.17*seam-.12*salt;
         outgoingLight+=coastLobe(hullPos,n,vColor,reflectedLight.directDiffuse,.28+salt*.38,.019);
         outgoingLight+=vec3(.051,.103,.114)*max(0.,-n.y)*smoothstep(.21,1.4,ferryLocal.y);
       }
       #include <opaque_fragment>`)
   };
   const mesh=new T.Mesh(g,material);
   mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
 }
 return {loft,finish}
}

// One painted stripe below the windows, with a lyrebird tail at either end.
function livery(T,parent){
 const art=document.createElement('canvas');art.width=2048;art.height=128;
 const ctx=art.getContext('2d');
 ctx.fillStyle='#ece9dc';ctx.fillRect(0,0,2048,128);
 ctx.fillStyle='#0b3c4d';ctx.fillRect(0,100,2048,28);
 ctx.fillStyle='#e39542';ctx.fillRect(0,93,2048,4);
 ctx.fillStyle='#0d3545';ctx.textAlign='center';ctx.font='bold 66px Helvetica';
 ctx.fillText('G T A   5 . 5',1024,75);
 for(let i=0;i<2;i++){
   ctx.save();ctx.translate(i*2048,0);ctx.scale(1-2*i,1);
   for(let j=0;j<5;j++){
     ctx.fillStyle=['#1c4054','#317d86','#73a3a0','#e9ac52','#c06239'][j];
     ctx.beginPath();ctx.moveTo(24,121);ctx.bezierCurveTo(373,101,462-j*32,113-j*21,687-39*j,9);
     ctx.bezierCurveTo(437-j*35,6,490-j*42,103-j*24,24,126);ctx.fill()
   }
   ctx.restore()
 }
 const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const panel=new T.MeshStandardMaterial({map,roughness:.44});
 for(const s of [-1,1]){
   const sign=new T.Mesh(new T.PlaneGeometry(21,1.14),panel);
   sign.position.set(s*4.317,.848,0);sign.rotation.y=s*PI/2;sign.receiveShadow=true;
   parent.add(sign)
 }
}

export function lyrebird(T,scene,shore){
 const boat=new T.Group();scene.add(boat);
 const metal=shore.surface(new T.MeshStandardMaterial({roughness:.37,metalness:.32}),'steel');
 const timber=scenery(T,boat,shore.surface(new T.MeshStandardMaterial({roughness:.51}),'oak'));
 const {box,oval,rod,tube,sign,finish}=scenery(T,boat,metal);
 const warm=0xbd8746,sole=0x804724;
 const {loft,finish:seal}=shell(T,boat,shore.gloss);
 const plan=(l,w,end=.16)=>[[-l,end,.2],[-l+.83,w*.69,.116],[-l+2,w*.9,.03],[-l*.72,w],[l*.72,w],[l-2,w*.9,.03],[l-.83,w*.69,.116],[l,end,.2]];
 for(const s of [-1,1]){
   const x=s*3.27;
   const float=plan(15.6,1.04,.066);
   loft(x,-.53,.827,ink,float);
   loft(x,.285,1.135,white,float);
   loft(x,1.39,.086,alloy,float);
   for(let j=-3;j<=3;j++){
     // Rubber rubbing strake and individual scuppers.
     box(4.331*s,.29,j*3.06,.093,.092,3.03,ink);
     box(4.296*s,1.309,j*3.06+.89,.037,.044,.43,ink)
   }
 }
 loft(0,.618,.813,paint,plan(14.18,4.18,2.91));
 loft(0,1.415,.12,ink,plan(14.24,4.23,2.95));
 // An open vestibule cuts right through the cabin.
 for(const [a,b,w] of [[-12.9,2.53,3.71],[4.47,12.8,3.71]]){
   const u=a<0?a+1.76:a+.14,v=b>5?b-1.7:b-.14;
   loft(0,1.507,.605,paint,[[a,2.63],[u,w],[v,w],[b,2.63]]);
   loft(0,2.09,1.19,0x18374a,[[a+.175,2.56,0,2.19],[u,w-.015,0,w-.14],[v,w-.015,0,w-.14],[b-.175,2.56,0,2.19]]);
   for(let z=u;z<=v;z+=1.29){
     for(const s of [-1,1]){
       box(s*(w-.032),2.67,z,.106,1.19,.042,0x76888a,0,0);
       box(s*w,2.29,z+.56,.016,.068,1.07,0x50656b)
     }
   }
   for(const s of [-1,1])for(const z of [u,v])box(s*w,2.49,z,.193,2,.221,white)
 }
 loft(0,3.258,.24,white,plan(13.39,4.19,2.6));
 loft(0,3.48,.08,alloy,plan(13.49,4.27,2.67));
 // The aft and forward saloons meet at the boarding lobby. Steel door
 // frames, rub rails, stair lights and route cards share the hull draw.
 box(0,1.545,3.5,7.64,.019,1.87,0x354148);
 for(let i=-19;i<=19;i++)box(.19*i,1.557,3.5,.011,.011,1.82,0x132132);
 box(4.162,1.493,3.5,.921,.093,1.968,ink);
 for(let j=0;j<10;j++)box(3.794+j*.085,1.548,3.5,.04,.014,1.94,j>7?0xecab52:alloy);
 for(const s of [-1,1]){
   const side=3.5+.888*s;
   box(0,2.388,side,7.17,1.681,.094,0xe0dace);
   box(0,1.665,side-.062*s,7.23,.206,.039,alloy);
   box(0,2.873,side-.055*s,7.18,.102,.046,teal);
   box(0,3.197,side-.117*s,7.129,.103,.328,ink);
   for(const x of [-2.17,.012,2.17]){
     const door=side-.085*s;
     box(x,2.369,door,1.771,1.571,.072,0x52636b);
     for(const k of [-1,1]){
       box(x+.42*k,2.366,door-s*.043,.818,1.533,.043,0x8d9a9b);
       box(x+.42*k,2.613,door-s*.067,.651,.626,.051,0x233838);
       box(x+.42*k,2.628,door-s*.078,.578,.497,.046,0x344c5a);
       box(x+.42*k,2.142,door-s*.067,.814,.042,.032,orange)
     }
     for(const j of [-1,1]){
       rod(x+.847*j,2.364,door-.071*s,x+.847*j,2.364,door-.152*s,.041,alloy);
       rod(x+.847*j,2.17,door-.152*s,x+.847*j,2.774,door-.152*s,.036,alloy)
     }
     box(x,3.139,3.5+s*.702,1.377,.027,.119,0xffe297);
     box(x,1.56,side-.181*s,1.742,.012,.046,0xf2be58)
   }
   for(const x of [-3.295,3.295]){
     box(x,2.436,side-.101*s,.38,.619,.149,0x1a4450);
     for(let i=0;i<4;i++)box(x,2.573-.057*i,side-.179*s,.225,.015,.013,0xe1dfa8);
     box(x,2.288,side-.181*s,.178,.07,.012,orange)
   }
   box(3.55,1.56,3.5+s*.424,.068,.014,.85,0xe8aa32)
 }
 // Raised pilot house. A reverse rake gives each screen a dark brow.
 for(const [y,h,tint,span,w] of [[3.52,.61,white,9.9,3.26],[4.08,1.06,0x152939,9.34,3.13],[5.14,.18,paint,9.77,3.47]]){
   loft(0,y,h,tint,[[-span,1.91],[-span+.81,w*.89],[-span+2,w],[span-2,w],[span-.81,w*.89],[span,1.91]])
 }
 for(const s of [-1,1]){
   for(let j=-6;j<=6;j++){
     box(s*3.125,4.605,j*1.17,.108,1.04,.039,alloy,0,0,.085);
     if(j%2)box(s*3.148,4.98,j*1.17+.55,.021,.12,.991,0x3e515b)
   }
   for(let j=-2;j<=2;j++)rod(j*.83,4.05,s*9.36,j*.79,5.19,s*9.39,.042,ink);
   {
     const x=s;
     for(const y of [1.87,2.16,2.39])rod(x*4.02,y,-2.48,x*4.02,y,2.37,.035,alloy);
     for(const z of [2.55,4.45]){
       box(x*3.745,2.41,z,.23,1.79,.16,ink);
       box(x*3.881,2.84,z,.034,.497,.08,0xe0a228)
     }
     for(const z of [-2.49,2.37,4.66,9.47,11.53])rod(x*4.02,1.48,z,x*4.02,2.41,z,.041,alloy);
     for(const y of [1.87,2.16,2.39])rod(x*4.02,y,4.66,x*4.02,y,11.55,.035,alloy)
   }
   for(let k=0;k<3;k++){
     const x=s*2.36,z=-3.4+k*1.51;
     oval(x,5.52,z,.39,.305,.718,0xd2c9b6);
     for(const dz of [-.28,.28])box(x,5.54,z+dz,.78,.55,.039,alloy)
   }
   // Quarter-sawn boards end at the inlaid rail, before the deck tapers.
   for(let j=-16;j<=16;j++){
     const span=2.92-.25*Math.max(0,Math.abs(j)-11);
     timber.box(j*.198,3.572,s*(9.513+span*.5),.191,.031,span,[0xa86f40,0x976137,0xa16841][(j+16)%3])
   }
   for(let i=0;i<8;i++){
     const x=(i-3.5)*.76;
     box(x,3.86,11.16*s,.699,.18,.578,teal);
     box(x,4.14,10.92*s,.699,.604,.12,teal);
     timber.box(x,4.446,10.92*s,.71,.054,.147,sole);
     tube(x-.338,3.914,11.451*s,x+.338,3.914,11.451*s,.021,white);
     for(const k of [-1,1]){
       oval(x+.221*k,4.242,10.983*s,.021,.021,.012,warm);
       rod(x+.346*k,3.823,11.298*s,x+.346*k,4.101,11.298*s,.029,alloy);
       timber.box(x+.346*k,4.101,11.13*s,.051,.038,.423,sole)
     }
     tube(x,3.583,11.16*s,x,3.82,11.16*s,.097,alloy);
     tube(x,3.57,11.16*s,x,3.608,11.16*s,.237,ink);
     tube(x,3.55,12.42*s,x,4.501,12.42*s,.046,alloy);
     tube(x,3.564,12.42*s,x,3.62,12.42*s,.136,ink);
     tube(x,4.393,12.42*s,x,4.508,12.42*s,.064,warm)
   }
   timber.box(0,4.512,12.42*s,5.397,.066,.087,sole);
   for(let i=1;i<4;i++)tube(-2.66,4.49-.229*i,s*12.42,2.66,4.49-.229*i,s*12.42,.026,alloy);
   // Safety skiff and falls tucked into the lee of the observation deck.
   if(s<0){
     oval(.74,2.117,-13.84,1.79,.32,.787,0xf5911e);
     oval(.74,2.253,-13.855,1.76,.253,.764,0xce590b);
     box(.74,2.422,-13.891,1.678,.254,1.087,alloy);
     for(const x of [-.36,1.84]){
       rod(x,1.58,-13.23,x,3.33,-13.26,.082,white);
       rod(x,3.31,-13.24,x,3.3,-14.52,.081,white);
       rod(x,2.411,-14.381,x,3.284,-14.413,.024,ink)
     }
   }
   for(const x of [-1,1]){
     for(const [h,width] of [[4.513,.081],[4.261,.026],[4.032,.026],[3.803,.026]]){
       const rail=h>4.4?timber.tube:tube;
       rail(x*2.654,h,s*12.42,x*3.89,h,s*10.85,width,h>4.4?sole:alloy);
       rail(x*3.89,h,s*10.85,x*3.89,h,s*8.92,width,h>4.4?sole:alloy)
     }
     for(const [u,v] of [[3.27,11.634],[3.89,10.85],[3.89,8.92]]){
       tube(x*u,3.51,s*v,x*u,4.519,s*v,.053,alloy);
       oval(x*u,4.51,s*v,.056,.052,.056,warm);
       tube(x*u,3.49,s*v,x*u,3.634,s*v,.12,ink)
     }
     box(x*3.79,3.89,s*10.56,.35,.39,.39,orange);
     // The end rails turn in along the chine and join the boarding gates.
     for(const [u,z] of [[3.11,13.64],[1.12,13.64]]){
       rod(x*u,1.475,s*z,x*u,2.416,s*z,.057,alloy);
       box(x*u,1.585,s*z,.107,.16,.107,ink)
     }
     for(const h of [1.855,2.127,2.39]){
       const w=h>2.2?.048:.028;
       rod(x*4.02,h,11.52*s,x*3.11,h,13.64*s,w,alloy);
       rod(x*3.11,h,13.64*s,0,h,13.64*s,w,alloy);
       if(s<0)rod(x*4.02,h,-11.52,x*4.02,h,-2.49,w,alloy)
     }
     if(s<0)for(const z of [-11.52,-9.28,-7.02,-4.749])rod(x*4.02,1.478,z,x*4.02,2.399,z,.046,alloy);
     box(x*3.17,1.537,s*14.13,.331,.078,.284,ink);
     box(x*3.17,1.653,s*14.13,.081,.234,.081,alloy);
     box(x*3.17,1.744,s*14.13,.311,.074,.094,alloy);
     for(let k=0;k<5;k++)box(x*3.04,.716+.132*k,s*(15.37-k*.085),.154,.039,.117,ink)
   }
   sign(s*3.29,3.794,-3.36,3.77,.443,'LYREBIRD','#e5e3d5','#112634',s*PI/2)
 }
 rod(0,5.14,.4,0,7.4,.4,.117,white);
 for(const s of [-1,1]){
   rod(s*1.35,5.16,.4,0,6.81,.4,.066,alloy);
   box(s*.7,6.24,.4,1.41,.097,.111,alloy);
   box(s*1.28,6.34,.4,.169,.154,.18,s>0?0x258557:0xaf1912);
   rod(s*1.64,5.21,4.33,s*1.72,7.16,4.73,.043,alloy)
 }
 oval(0,6.91,.4,.695,.127,.22,paint);
 oval(0,5.67,-4,.657,.52,.657,white);
 box(0,5.35,-4,1.16,.194,1.18,ink);
 // The tapered, striped burgee is pinned along the halyard. Its free
 // edge follows the apparent wind, including when the shuttle reverses.
 const cloth=new T.PlaneGeometry(1,1,12,3),p=cloth.attributes.position,colour=[];
 for(let j=0;j<p.count;j++)colour.push(...new T.Color(j%13<3?white:j%13===4?ink:orange).toArray());
 cloth.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 const flag=new T.Mesh(cloth,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}));
 flag.position.set(0,7.744,.4);boat.add(flag);
 tube(0,7.276,.4,0,8.243,.4,.072,white);
 oval(0,8.261,.4,.089,.088,.089,warm);
 function flutter(t,speed,yaw){
   flag.rotation.y=Math.atan2(speed*3.78+.33,1)-yaw;
   for(let i=0;i<p.count;i++){
     const a=(i%13)/12,h=.5-Math.floor(i/13)/3;
     p.setXYZ(i,1.924*a,(.873-.753*a)*h-a*a*(.4-.293*Math.abs(speed))+.058*a*sin(5.12*t-6*a),
       a*(.177*sin(7.27*t-a*8)+.093*sin(9.317*t-14*a+h)))
   }
   p.needsUpdate=true;cloth.computeVertexNormals()
 }
 flutter(0,0,0);
 livery(T,boat);finish();timber.finish();seal();
 boat.traverse(o=>{if(o.isInstancedMesh)o.castShadow=o.receiveShadow=true});
 const passengers=[];
 for(const s of [-1,1]){
   const guest=human(T,s>0?11:4,false);
   guest.seat(1);guest.root.rotation.y=s>0?PI:0;
   guest.root.position.set(s>0?1.14:1.9,3.58,s*11.22);
   for(const {arm,elbow,hip,knee,shoe} of guest.limbs){
     hip.rotation.x=1.59;knee.rotation.x=-1.638;shoe.rotation.x=.042;
     arm.rotation.x=.24;elbow.rotation.x=.77
   }
   passengers.push(guest);boat.add(guest.root)
 }
 return {boat,passengers,flutter,foam:bowWash(T,boat,shore)}
}

// Each float parts the water to both sides. Fragments leave the knuckle at
// the boat's speed and fall behind the bow on a short ballistic path.
function bowWash(T,boat,shore){
 const count=2240,particles=new Float32Array(count*3);
 for(let i=0;i<count;i++){
   particles[3*i]=i%2?1:-1;
   particles[3*i+1]=i%4<2?1:-1;
   particles[3*i+2]=i*.61803398875%1
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(particles,3));
 g.boundingSphere=new T.Sphere(new T.Vector3(),18);
 const foam=new T.Points(g,new T.ShaderMaterial({
   uniforms:{clock:shore.motionTime,wake:{value:shore.wake}},transparent:true,depthWrite:false,
   vertexShader:`
     uniform float clock;
     uniform vec4 wake;
     varying float cover;
     void main(){
       float seed=position.z,side=position.x,edge=position.y;
       float noise=fract(seed*237.1);
       float pace=abs(wake.w);
       float up=pace*(1.07+2.94*noise*noise);
       float age=fract(clock*(1.868+noise*.441)+seed);
       float t=age*2.*up/9.81;
       float height=max(0.,t*(up-4.905*t));
       float drift=fract(seed*19.214);
       vec3 p=vec3(3.27*side+edge*(.108+t*(1.719+drift*3.23)),.09+height,
           sign(wake.w)*(15.78-pace*t*(8.75+5.75*drift)-drift*.64));
       vec4 eye=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp((18.+43.*drift)*(1.-.69*noise)*projectionMatrix[1][1]/max(1.,-eye.z),1.,11.);
       cover=(.173+.4*drift)*pace*(1.-smoothstep(.32,1.,age));
     }`,
   fragmentShader:`
     varying float cover;
     void main(){
       vec2 r=gl_PointCoord*2.-1.;
       gl_FragColor=vec4(.612,.835,.86,cover*exp(-2.7*dot(r,r)));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 boat.add(foam);return foam
}
