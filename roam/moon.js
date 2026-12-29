import {weather,reliefMap} from './relief.js';
import fines from './surfaces/fines.jpg';
import daylight from './surfaces/alba.webp';
import breccia from './surfaces/shale.jpg';
import {routes} from './post.js';
import {entry,lens as arrivalLens,setback} from './lunarTurn.js';
import {tracks,landingGear,gravel} from './landing.js';
import {makeTraveller} from './rover.js';
import {keithHead} from './keith.js';
import {landingFlag} from './placements.js';
import {bodies,firmament,landingFrame} from './sky.js';
import {noiseLayers} from '../src/sand.js';
import {plateHull} from './airframe.js';
import {makeSkiff} from '../sun/skiff.js';
import {glider} from './wings.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

const {PI,hypot,sin,cos,exp,min,max,abs,floor}=Math;
const clamp=(n,a=0,b=1)=>min(b,max(a,n));
function smooth(a,b,n){const t=clamp((n-a)/(b-a));return t*t*(3-2*t)}
const paper={x:0,z:5.6,name:'Delivery',icon:'mail'},pad={x:3.4,z:-2.8,name:'Skiff',icon:'rocket'};

// The atlas and local basin share one coordinate frame. Let the survey
// resolve into relief during the last second on both sides of the trip.
const resolveGround='1.-smoothstep(64.,121.,cameraPosition.y)';
const surfaceBlend=T=>({blending:T.CustomBlending,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor});

// A shallow, heavily pitted landing site inside a much larger impact basin.
// The survey, player and landing gear all use this same field.
function basin(random){
 const field=Float32Array.from({length:65536},()=>random()-.5);
 function noise(x,z){
   const i=floor(x),j=floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
   const x0=i&255,x1=(i+1)&255,z0=(j&255)<<8,z1=((j+1)&255)<<8;
   return (field[x0+z0]*(1-a)+field[x1+z0]*a)*(1-b)+(field[x0+z1]*(1-a)+field[x1+z1]*a)*b
 }
 const radius=bodies[0].r;
 const craters=[[-5.7,.4,3.1],[3.1,3.6,1.83],[1.3,-3.1,.69],[-1.7,-1.4,.96],[8,15,7],[-12,12,4],[-16,-7,6.8],[6,-9,4.6],[0,41,18],[19.4,27.1,5.2],[27,-12.6,8.8],[-30.8,14,11.6],[-14,-31,13.1],[37,21,5.1],[-44,-12,6.3],[3,-26,5.3]];
 return function ground(x,z){
   const r=Math.sqrt(x*x+z*z),far=smooth(23,124,r);
   const a=noise(x*.052+2,z*.052),b=noise(x*.156,z*.156),c=noise(x*.38,z*.38);
   let h=(.18+smooth(4,36,r)*2.4)*(a+.4*b+.15*c)+.14*c+.067*noise(x*1.2,z*1.2)+.02*noise(x*4,z*4);
   if(r<64)for(const [u,v,radius] of craters){
     const d2=(x-u)*(x-u)+(z-v)*(z-v);
     if(d2>radius*radius*2.8)continue;
     const d=Math.sqrt(d2)/radius+.063*c;
     h+=radius*(.102*smooth(.64,.98,d)*(1-smooth(.98,1.66,d))-.22*(1-smooth(.12,.95,d)))
   }
   if(r>23){
     const crag=abs(noise(x*.021+11,z*.021)-.09);
     const rim=1-smooth(164,274,r);
     const folds=abs(b+.34*c-.12);
     h+=far*rim*(1.9+30*crag+7*a+6*folds+1.2*c);
     // Bend the horizon away from the same tangent as the orbital camera.
     h-=smooth(23,64,r)*r*r/(radius+Math.sqrt(max(0,radius*radius-r*r)))
   }
   return h
 }
}

function* regolith(T,scene,ground,noise,sun){
 // Build the nonuniform grid directly in the upload buffers. Reuse the
 // same coordinates for every row and keep the original triangle diagonal.
 const cells=326,n=cells+1,g=new T.BufferGeometry();
 const p=new T.BufferAttribute(new Float32Array(n*n*3),3);
 const normals=new T.BufferAttribute(new Float32Array(n*n*3),3);
 const index=new Uint32Array(cells*cells*6);
 const axis=Float64Array.from({length:n},(_,i)=>{
   const v=Math.fround(2*i/cells-1);
   return v*(18+243*v**6+354*v**16)
 });
 g.setAttribute('position',p);g.setAttribute('normal',normals);
 for(let row=0;row<n;row++){
   if(row%22===0)yield;
   const z=axis[row];
   for(let col=0;col<n;col++){
     const x=axis[col],a=row*n+col;
     p.setXYZ(a,x,ground(x,z),z);
     if(row===cells||col===cells)continue;
     const k=(row*cells+col)*6;
     index[k]=a;index[k+1]=a+n;index[k+2]=a+1;
     index[k+3]=a+n;index[k+4]=a+n+1;index[k+5]=a+1
   }
 }
 g.setIndex(new T.BufferAttribute(index,1));
 for(let row=0;row<n;row++){
   if(row%96===0)yield;
   for(let col=0;col<n;col++){
     const i=row*n+col,l=col?i-1:i,r=col<cells?i+1:i;
     const a=row?i-n:i,b=row<cells?i+n:i;
     const dx=(p.getY(l)-p.getY(r))/(p.getX(r)-p.getX(l));
     const dz=(p.getY(a)-p.getY(b))/(p.getZ(b)-p.getZ(a));
     const norm=1/Math.sqrt(dx*dx+1+dz*dz);
     normals.setXYZ(i,dx*norm,norm,dz*norm)
   }
 }
 const dust=reliefMap(T,scene,fines),field=reliefMap(T,scene,daylight);
 field.plate.wrapS=field.plate.wrapT=T.ClampToEdgeWrapping;
 const mat=new T.ShaderMaterial({
   ...surfaceBlend(T),lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),soil:{value:noise},sand:{value:dust.plate},ready:dust.loaded,field:{value:field.plate},surveyed:field.loaded,sun:{value:sun}},
   vertexShader:`
     #include <common>
     #include <shadowmap_pars_vertex>
     varying vec3 point,face;
     void main(){
       vec3 transformedNormal=normalMatrix*normal;
       vec4 worldPosition=modelMatrix*vec4(position,1.);
       point=worldPosition.xyz;face=normal;
       #include <shadowmap_vertex>
       gl_Position=projectionMatrix*viewMatrix*worldPosition;
     }`,
   fragmentShader:`
     #include <common>
     #include <packing>
     #include <shadowmap_pars_fragment>
     uniform bool receiveShadow;
     #include <shadowmask_pars_fragment>
     uniform sampler2D soil,sand,field;
     uniform float ready,surveyed;
     uniform vec3 sun;
     varying vec3 point,face;
     void main(){
       vec2 q=point.xz;
       vec3 wide=texture2D(soil,q*.014).rgb;
       vec3 mid=texture2D(soil,q*.151+wide.r*.093).rgb;
       vec3 fine=texture2D(soil,q*.61).rgb;
       float grain=texture2D(soil,q*.068).b-.5;
       float r=distance(cameraPosition,point);
       vec3 n=normalize(face);
       // Backscatter peaks when the sun is behind the observer. The broken
       // mineral underneath shows through on the steeper crater walls.
       vec3 v=normalize(cameraPosition-point);
       float grit=(fine.g-.5)+.63*(mid.g-.5);
       vec3 fines=texture2D(sand,q*.61+mid.gb*.018).rgb-.5;
       vec3 gravel=texture2D(sand,mat2(.31,.95,-.95,.31)*q*.192+wide.r*.124).rgb-.5;
       float nearField=ready*(1.-smoothstep(11.,59.,r));
       vec2 tilt=fines.gb*.94+vec2(.31*gravel.g+.95*gravel.b,.31*gravel.b-.95*gravel.g)*.51;
       vec3 grainN=normalize(n+nearField*vec3(tilt.x,0.,tilt.y));
       // Larger fractures remain visible beyond the footprint scale.
       vec3 fracture=texture2D(sand,q*.038+vec2(.022,.061)*point.y+.048*wide.gr).rgb-.5;
       float ridge=ready*smoothstep(11.,42.,r)*smoothstep(.027,.37,1.-n.y);
       grainN=normalize(grainN+vec3(fracture.g,0.,fracture.b)*ridge*1.22);
       // The near map follows the boots and the landing gear. The bake
       // keeps the sun behind the same ridge during the whole descent.
       vec3 survey=texture2D(field,q/384.+.5).rgb;
       float extent=surveyed*(1.-smoothstep(164.,191.,max(abs(q.x),abs(q.y))));
       float ao=mix(1.,survey.g,extent);
       float indirect=survey.b*extent;
       float farEdge=smoothstep(7.,14.,length(q));
       float disk=smoothstep(.12,.92,survey.r);
       float shadow=min(getShadowMask(),mix(1.,disk,farEdge*extent));
       float direct=max(0.,dot(grainN,sun)+.058*grain+.054*grit);
       float facing=max(.08,dot(grainN,v));
       float lunar=direct/(direct+facing);
       float light=shadow*min(1.,sqrt(.79*direct+.52*lunar));
       float veins=.81+.27*wide.r+.115*mid.r+.12*grain+.067*(fine.b-.5)+.1*(wide.g-.5);
       float shelf=smoothstep(.03,.43,1.-n.y);
       veins*=1.-shelf*(.14+.16*grain);
       veins*=1.+ridge*clamp(fracture.r-.081,-.52,.13);
       veins*=1.+nearField*clamp(.82*gravel.r+.75*fines.r,-.48,.26);
       float back=pow(max(.0,dot(v,sun)),11.);
       float sparkle=nearField*pow(max(0.,dot(grainN,normalize(sun+v))),44.)*smoothstep(.74,.97,fine.r);
       float horizon=pow(1.-clamp(dot(n,v),0.,1.),3.);
       vec3 ink=vec3(.08,.084,.105)*(.52+.48*n.y)+vec3(.36,.345,.332)*sqrt(indirect);
       vec3 lit=mix(vec3(.851,.827,.802),vec3(.698,.662,.639),shelf);
       vec3 stone=mix(ink,lit,light)*veins*(.5+.5*ao);
       stone+=vec3(.17,.153,.124)*light*back+vec3(.24,.22,.19)*light*sparkle+.021*vec3(.73,.81,1.)*horizon*light;
       float pad=length((q-vec2(3.4,-2.8))*vec2(.76,.88));
       float seat=length((q-vec2(0.,5.6))*vec2(.86,1.13));
       stone*=1.-.52*exp(-seat*seat*1.36)-.18*exp(-pad*pad*1.21);
       gl_FragColor=vec4(stone,${resolveGround});
      gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      #include <colorspace_fragment>

     }`
 });
 const terrain=new T.Mesh(g,mat);terrain.renderOrder=-2;
 terrain.castShadow=terrain.receiveShadow=true;
 scene.add(terrain);
 // Far vertices are widely spaced. Sample the rendered triangles so loose stones
 // always touch the surface, even at the edge of the crater.
 function cell(v){
   let a=0,b=cells;
   while(b-a>1){const m=(a+b)>>1;if(p.getX(m)>v)b=m;else a=m}
   return a
 }
 return (x,z)=>{
   const i=cell(x),j=cell(z),k=i+j*n;
   const u=(x-p.getX(i))/(p.getX(i+1)-p.getX(i)),v=(z-p.getX(j))/(p.getX(j+1)-p.getX(j));
   if(u+v<=1)return p.getY(k)*(1-u-v)+p.getY(k+1)*u+p.getY(k+n)*v;
   return p.getY(k+1+n)*(u+v-1)+p.getY(k+1)*(1-v)+p.getY(k+n)*(1-u)
 }
}

// Exposed stone has layers of fine, broken striations under the dust.
function mineral(T,scene,noise,color){
 const material=new T.MeshStandardMaterial({...surfaceBlend(T),color,roughness:.97});
 material.onBeforeCompile=shader=>{
   shader.uniforms.grit={value:noise};
   shader.vertexShader='varying vec3 spot;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      spot=position;
      #ifdef USE_INSTANCING
        spot=(instanceMatrix*vec4(spot,1.)).xyz;
      #endif
   `);
   shader.fragmentShader='varying vec3 spot; uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=spot.xz+spot.y*vec2(.37,.85);
      vec3 coarse=texture2D(grit,st*.27).rgb;
      vec3 granule=texture2D(grit,st*.98).rgb;
      float seam=spot.y*9.+spot.x*1.37+coarse.r*2.4+granule.g*.12;
      float fissure=abs(fract(seam)-.5);
      float crack=(1.-smoothstep(.0,.05,fissure))*(1.-smoothstep(.09,.41,fwidth(seam)));
      diffuseColor.rgb*=.38+.57*coarse.g+.39*granule.b+.68*(granule.r-.5)-.26*crack;
      diffuseColor.rgb+=vec3(.04,.047,.064)*smoothstep(.53,.84,coarse.r);
   `).replace('#include <opaque_fragment>',`#include <opaque_fragment>\n gl_FragColor.a=${resolveGround};`)
 };
 return weather(material,reliefMap(T,scene,breccia),2.18,1.64,1.15)
}

// Basalt chips, scree and fractured blocks in a handful of instanced draws.
function basalt(T,scene,ground,rand,solids,noise){
 const loose=[];
 const m=mineral(T,scene,noise,0xffffff);
 const d=new T.Object3D(),c=new T.Color();
 for(let k=0;k<5;k++){
   const g=new T.IcosahedronGeometry(1,k<2?0:2),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     const w=1+.14*sin(x*7+z*15+6*y+k)+.074*cos(4*z-13*y);
     const cut=min(w,.89/max(.1,abs(x-.38*z+.16*y)),.96/max(.1,abs(z+.28*x-.14*y)));
     const top=min(.75+.18*x+.12*z,.83-.26*x+.06*z,w*y);
     p.setXYZ(i,cut*x+.23*y,top,cut*z-.11*x)
   }
   g.computeVertexNormals();
   const rocks=new T.InstancedMesh(g,m,k<2?1510:310);
   if(k<2){rocks.instanceMatrix.setUsage(T.DynamicDrawUsage);loose.push(rocks)}
   rocks.castShadow=rocks.receiveShadow=true;
   let n=0;
   for(let i=0;i<rocks.count;i++){
     const a=rand()*2*PI,r=rand()**.84*(k<2?26:k<4?39:90);
     const x=r*cos(a),z=r*sin(a),scale=(k<2?.012+.076*rand()**3:.074+rand()**5*(.35+.038*r));
     if(abs(x)<1.65&&z>-8&&z<8&&scale>.116||hypot(x-pad.x,z-pad.z)<2.52||hypot(x,z-paper.z)<1.44)continue;
     d.position.set(x,ground(x,z)-scale*.14,z);d.rotation.set(rand()*.8,rand()*6,rand()-.5);
     d.scale.set(scale*(.75+.5*rand()),scale*(.45+.52*rand()),scale);
     d.updateMatrix();rocks.setMatrixAt(n,d.matrix);rocks.setColorAt(n++,c.set(0xb8b5b4).multiplyScalar(.23+rand()*.8));
     if(scale>.56&&r<26)solids.push([x,z,scale+.11])
   }
   rocks.count=n;scene.add(rocks)
 }
 // A split block throws a long shadow across the far lip of the bowl.
 // Keep the pad, the walk to the letter and the view from the rock clear.
 const outcrops=[
   [-8.2,10.5,2.29,2.65,1.72,.89],[-5.73,10.22,.95,1.38,.78,1.11],
   [-7.83,8.56,1.07,.64,1.31,1.38],[-5.46,8.95,.51,.44,.65,1.08],
   [14.2,26.2,3.24,3.54,3.12,-.6],[11,24.1,1.51,1.88,1.35,-.32],
   [16.8,20.2,2.44,.96,1.38,.12],[18,-21,3.6,2.1,4,.7],
   [20,-16.8,1.66,1.25,2.02,.4],[-19,-18,3.35,2.41,2.23,2.5]
 ];
 const block=new T.IcosahedronGeometry(1,11),p=block.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const plane=.48*x+.21*z+y;
   const s=1.16+.049*sin(7*x-9*z+11*y)+.026*sin(31*x-9*y)*sin(17*z+21*y);
   const cleft=.072*smooth(.79,.98,cos(9.8*plane+sin(5*x+z)*.31));
   const cut=min(s,.96/max(.15,abs(x+.21*z-.14*y)),.88/max(.15,abs(z-.23*x+.26*y)))-cleft;
   p.setXYZ(i,x*cut+.08*y,min(y*cut,.91-.31*x+.08*z,1.11+.47*x-.16*z),z*cut)
 }
 block.computeVertexNormals();
 const faces=new T.InstancedMesh(block,m,outcrops.length);
 faces.castShadow=faces.receiveShadow=true;
 for(const [i,[x,z,w,h,l,theta]] of outcrops.entries()){
   d.position.set(x,ground(x,z)-h*.17,z);d.rotation.set(.08*sin(i*3),theta,.23*cos(i));
   d.scale.set(w,h,l);d.updateMatrix();faces.setMatrixAt(i,d.matrix);
   faces.setColorAt(i,c.set(0xbab8b4).multiplyScalar(.6+.17*sin(theta)));
   if(hypot(x,z)<27)solids.push([x,z,max(w,l)+.12])
 }
 scene.add(faces);
 return gravel(T,ground,loose)
}

function delivery(T,scene,ground,noise,api){
 const base=ground(paper.x,paper.z);
 const stone=mineral(T,scene,noise,0x777579);
 function add(g,m,x,y,z){
   const o=new T.Mesh(g,m);o.position.set(x,base+y,z+paper.z);o.castShadow=o.receiveShadow=true;scene.add(o);return o
 }
 const shell=new T.IcosahedronGeometry(1,27);
 shell.deleteAttribute('uv');shell.deleteAttribute('normal');
 const block=mergeVertices(shell),p=block.attributes.position;
 shell.dispose();
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   // Split the exposed face along bedding planes, leaving a flat shelf
   // under the note and its weight. Facets continue below the dust line.
   const bed=y+.22*x-.12*z;
   const seam=.074*smooth(.76,.99,cos(14*bed+.51*sin(7*x+4*z)))*smooth(.31,.63,abs(z-.39*x));
   const shear=1.06+.054*sin(x*7.2+y*4+z*5)+.028*cos(19*x+13*z)-seam;
   const cut=min(shear,1.01/max(.1,abs(x+.25*z)+.17*y+.07),.96/max(.1,abs(z-.36*x)+.11*y+.06));
   const u=1.22*cut*x+.17*y,v=.88*cut*z;
   const free=smooth(.425,.81,hypot(u,v+.26));
   const fault=max(.0,u+.58*v-.48)*.47+max(.0,-u+.14*v-.59)*.38;
   const ledge=1.016+.25*v+.044*u+free*(.025*sin(9*u+5*v)+.013*cos(15*bed)-.052-fault);
   p.setXYZ(i,u,min(ledge,shear*y*1.49+.08),v)
 }
 const facets=block.toNonIndexed();block.dispose();
 facets.computeVertexNormals();add(facets,stone,0,0,0);
 // The front edge is folded up. The writing stays face-down until collection.
 const leaf=new T.PlaneGeometry(.64,.48,24,24),q=leaf.attributes.position;
 for(let i=0;i<q.count;i++){
   const x=q.getX(i),z=q.getY(i),fold=max(0,-.085-z);
   q.setXYZ(i,x,.284*z+.055*x+.057*abs(x)+.108*fold+.57*max(0,-x-z-.406),z+.09*fold)
 }
 leaf.computeVertexNormals();
 const c=document.createElement('canvas');c.width=480;c.height=400;
 const ink=c.getContext('2d');ink.fillStyle='#fff5dc';ink.fillRect(0,0,480,400);
 // Paper fibres and the shadow on the folded corner stay on the sheet.
 for(let i=0;i<2400;i++){
   const u=240+239*sin(i*11.669),v=(i*41.13)%400;
   ink.fillStyle=i%3?'#b9805017':'#fffdf6c0';
   ink.fillRect(u,v,1+i%5,1)
 }
 ink.save();ink.translate(480,0);ink.scale(-1,1);
 for(let i=0;i<56;i++){
   ink.fillStyle=i%2?'#26455f':'#ae3823';
   ink.save();
   if(i<24){
     ink.translate((i%12)*40,i<12?7:383);
     ink.transform(1,0,.65,1,0,0);ink.fillRect(5,0,18,10)
   }else{
     ink.translate(i<40?7:463,15+23*(i%16));
     ink.transform(1,-.66,0,1,0,0);ink.fillRect(0,10,10,13)
   }
   ink.restore()
 }
 ink.fillStyle='#344358';ink.textAlign='center';
 ink.font='bold 19px monospace';ink.fillText('ARRAKIS   /   POST',281,72);
 ink.fillStyle='#372a26';ink.textAlign='left';
 ink.font='italic 37px Georgia';ink.fillText(api.player||'Keith',42,267,230);
 ink.lineWidth=2;ink.strokeStyle='#958878';ink.beginPath();
 ink.moveTo(42,278);ink.lineTo(264,278);ink.moveTo(42,327);ink.lineTo(264,327);ink.stroke();
 ink.font='bold 21px monospace';ink.fillText('ALBA',42,315);
 ink.fillStyle='#75685c';ink.font='16px monospace';ink.fillText('8°19′ S   31°12′ E',42,357);
 ink.restore();
 ink.fillStyle='#ae3823';ink.strokeStyle='#ae3823';ink.lineWidth=4;
 ink.beginPath();ink.arc(83,304,41,0,PI*2);ink.stroke();
 for(let j=0;j<4;j++){
   const y=286+j*12;
   ink.beginPath();ink.moveTo(117,y);ink.bezierCurveTo(154,y-19,169,y+16,212,y-8);ink.stroke()
 }
 for(const [u,v] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]]){
   ink.beginPath();ink.arc(91-u*9,312-v*9,3.5,0,PI*2);ink.fill()
 }
 // From the pad we see the back of the sheet. Match the ink, artwork
 // and order of the four postmarks on the note when it turns over.
 api.post.stamps.forEach((id,i)=>{
   const {art,ink:colour}=routes.find(route=>route.id===id);
   const mark=new Path2D(api.icons[art].match(/ d="([^"]+)"/)[1]);
   ink.save();ink.translate(390-i*100,148+5*cos(2*i));ink.scale(-2,2);
   ink.rotate(.19*sin(3.9*i-.5));ink.strokeStyle=colour;ink.lineWidth=1.62;
   ink.lineCap=ink.lineJoin='round';
   ink.beginPath();ink.arc(0,0,19,0,2*PI);ink.stroke();
   ink.lineWidth=.65;ink.beginPath();ink.arc(0,0,16.8,0,2*PI);ink.stroke();ink.lineWidth=2.1;
   ink.translate(-12,-12);ink.stroke(mark);ink.restore()
 });
 for(let i=0;i<3;i++){
   ink.fillStyle=['#69533316','#422d1521','#fffdf2bc'][i];
   ink.fillRect(0,195+3*i,480,3);ink.fillRect(235+3*i,0,3,400)
 }
 const shadow=ink.createRadialGradient(379,56,29,379,56,109);
 shadow.addColorStop(0,'#361f11a9');shadow.addColorStop(1,'#57341100');
 ink.fillStyle=shadow;ink.fillRect(242,0,238,183);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const page=add(leaf,new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xfff6e1,emissiveIntensity:.29,roughness:.83,side:T.DoubleSide}),0,.959,-.325);
 page.rotation.y=.074;
 const chip=new T.IcosahedronGeometry(1,2).scale(.159,.087,.124);
 const peaks=chip.attributes.position;
 for(let i=0;i<peaks.count;i++){
   const x=peaks.getX(i),y=peaks.getY(i),z=peaks.getZ(i);
   peaks.setXYZ(i,x+.16*y,min(.058+.12*z-.15*x,y+.009*sin(48*x-63*z)),z+.06*x)
 }
 chip.computeVertexNormals();
 const weight=add(chip,stone,.19,1.112,-.155),point=new T.Vector3();
 // The long axis rolls across the sloping shelf. Use the lowest actual
 // corner at each angle so it never disappears into the basalt.
 let elapsed;
 return function reveal(dt,taken,reduced){
   const last=elapsed;
   if(elapsed===undefined||reduced)elapsed=taken?1:0;
   page.visible=!taken;
   elapsed=taken?min(1,elapsed+dt/.72):0;
   if(last===elapsed)return;
   const u=1-(1-elapsed)**2,roll=.485;
   if(elapsed*.72>=roll&&last*.72<roll)api.foley('stone',.34,-.19);
   weight.rotation.set(.22,.7+.19*u,-u*2.89);
   weight.position.x=.19+.31*u;
   weight.position.z=paper.z-.155+.027*u;
   let support=0;
   for(let i=0;i<peaks.count;i++){
     point.fromBufferAttribute(peaks,i).applyQuaternion(weight.quaternion);
     support=max(support,.25*point.z+.044*point.x-point.y)
   }
   const flight=elapsed*.72;
   const bounce=flight<roll?flight*(roll-flight):(flight-roll)*(.72-flight);
   weight.position.y=base+1.016+.044*weight.position.x+.25*(weight.position.z-paper.z)
     +support+.81*bounce+.042*(1-u)
 }
}

export function* lunarField(T,scene){
 let seed=90726;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const relief=basin(rand);
 yield;
 const noise=yield* noiseLayers(T,rand);
 const frame=landingFrame(T);
 const ground=yield* regolith(T,scene,relief,noise,frame.sun);
 yield;
 const solids=[[0,paper.z,1.36],[pad.x,pad.z,1.67]];
 const stones=basalt(T,scene,ground,rand,solids,noise);
 return {frame,noise,ground,solids,rand,stones}
}

export function* buildMoon(T,scene,camera,api){
 const {frame,noise,ground,solids,rand,stones}=yield* lunarField(T,scene);
 const dome=firmament(T,scene,noise,frame,api.arrival?.atlas);
 dome.space.value=1;
 const sun=new T.DirectionalLight(0xfff0d8,4.1);
 sun.castShadow=true;sun.position.copy(frame.sun).multiplyScalar(62);
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:15,bottom:-15,near:12,far:106});
 const shadowSize=scene.userData.touchAuto||scene.userData.lowPower?1024:2048;
 sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.bias=-.00009;sun.shadow.normalBias=.015;
 scene.add(sun,sun.target,new T.HemisphereLight(0x899cc2,0x776156,.38));
 yield;
 const page=delivery(T,scene,ground,noise,api),feet=tracks(T,scene,ground,rand,frame.sun,false,stones);
 const ship=makeSkiff(T,scene,keithHead,{dust:false,gold:!!api.keepsakes?.goldActive}),wings=glider(T,ship);
 const gear=landingGear(T,scene,ground,feet);
 plateHull(T,scene,ship.fairing,'skiff');
 plateHull(T,scene,wings.paint,'wing');
 const {rider,plumes}=ship;
 landingFlag(T,scene,ground);
 yield;
 const explorer=makeTraveller(T,ground,{lunar:true});scene.add(explorer.root);
 let follow=false,bearing=PI;
 const level=.022;
 const padY=ground(pad.x,pad.z)-.112;
 // Keep touchdown, compression and the walk on the same clock. A new
 // approach starts 3.2 seconds earlier without changing the handoff.
 const runIn=info=>api.reduced||!(info?.from==='dunes'?info.approach:api.motion.amount)?0:entry.seconds-1.86;
 let approach=runIn(api.arrival);
 let age=api.reduced?3:-approach,x=0,z=-6.2,y=ground(x,z),vy=0,air=false,yaw=PI,pitch=level;
 let stride=0,dip=0,compression=0,effort=0,breath=0;
 let vx=0,vz=0,walk=0,landed=false,looked=false,prompt='',nearPaper=false,nearPad=false,departure=0;
 const start=()=>{age=3;landed=true;effort=breath=stride=dip=compression=x=vx=vz=vy=walk=departure=0;z=-6.2;y=ground(x,z);yaw=PI;pitch=level;air=looked=nearPaper=nearPad=false;api.prompt('');prompt=''};
 function leave(){
   if(departure)return;
   if(!nearPad){api.exit();return}
   if(api.reduced||!api.motion.amount){api.cross('dunes',{ascent:true});return}
   startEye.copy(camera.position);startView.copy(camera.quaternion);
   departure=.001;api.prompt('');api.foley('windup')
 }
 function action(cmd){
   if(cmd==='view'){follow=!follow;bearing=yaw}
   if(cmd==='jump'&&!air&&age>=2.55){vy=2.18;air=true}
   if(cmd==='use'||cmd==='primary'){
     if(nearPaper)api.answer();
     else if(nearPad)leave()
   }
 }
 function update(dt,t,input){
   const {lookX,lookY}=input;
   age+=dt;dome.wind.value=api.reduced?0:t;
   if(departure){
     if(departure<.47&&departure+dt>=.47)feet.kick(pad.x,pad.z,15);
     departure+=dt;
     if(departure>=3.45){api.cross('dunes',{ascent:true});return}
   }
   const lift=clamp((departure-.36)/3.09),rise=lift*lift;
   const contact=age-1.86,land=1-smooth(0,1.86,age),drift=(1-smooth(.06,2.86,age))*api.motion.amount;
   const travel=max(0,-contact/(1.86+approach)),touch=contact>=0&&!landed;
   const spring=contact>=0?-.113*sin(contact*19)*exp(-contact*8):0;
   const descent=approach?travel*travel:land*land;
   const arc=approach?sin(travel*PI):0;
   const liftHeight=(approach?entry.y-1-padY:7.4)*travel*travel+travel;
   // Climb along local +Z towards Sirocco. The next camera takes over at
   // the same altitude and bearing in Alba's orbital frame.
   const altitude=liftHeight+118*rise*lift;
   dome.sky.material.uniforms.aMoon.value.w=altitude>46?bodies[0].r:0;
   const yawTurn=.91*(1-smooth(.14,.67,lift));
   ship.root.position.set(pad.x+(entry.x-pad.x)*land+arc*entry.curve+5.2*smooth(.06,.65,lift),padY+altitude+spring,pad.z-(approach?pad.z-entry.z:16)*descent+101*rise);
   ship.root.rotation.set((approach?entry.pitch*travel:.18*land)+.37*smooth(.1,.8,lift),PI+yawTurn+(entry.yaw-PI-.91)*land+.21*arc,entry.bank*land-.28*arc-.14*sin(lift*PI),'YXZ');
   const power=max(min(1,travel*1.46),lift);
   if(age<3.6||departure){
     ship.update(dt,api.reduced?0:departure?t:min(t,1.86),power*16,0,0,spring*2);
     wings(t,smooth(.08,8.2,altitude),power,ship.root.rotation.z,departure?.6:-.35*power);
     for(const glow of plumes)glow.scale.multiplyScalar(1.-smooth(1.72,2.34,age)+smooth(0,.47,departure));
     gear(ship.root,1-smooth(1.15,6.8,altitude),touch&&!api.reduced)
   }
   if(touch){
     landed=true;
     if(!api.reduced)api.foley('gear',.68)
   }
   if(age>1.71)for(const mesh of rider){
     mesh.visible=age<2.21||departure>.23;
     if(mesh.isGroup)mesh.position.y=1.105-.47*(smooth(1.72,2.22,age)-smooth(.21,.47,departure))
   }
   page(dt,api.has('answer'),api.reduced);
   if(departure){
     explorer.root.visible=false;
     const blend=smooth(0,.63,departure),join=smooth(.17,.75,lift);
     const pos=ship.root.position,dist=setback(camera.aspect<.84);
     exitEye.set(pad.x-4.6,padY+1.87,pad.z-4.7);
     exitEye.lerp(exitView.position.set(pos.x,pos.y+3.7+rise*1.38,pos.z-dist),join);
     camera.position.lerpVectors(startEye,exitEye,blend);
     exitView.position.copy(camera.position);
     exitView.lookAt(pos.x,pos.y+1.01+rise*2.4,pos.z);
     camera.quaternion.slerpQuaternions(startView,exitView.quaternion,blend);
     feet.update(dt);return
   }
   let step=0;
   if(age>=2.55){
     yaw-=lookX*.0039;pitch=clamp(pitch-lookY*.003,-1.47,1.42);
     if(lookY)looked=true;
     const speed=(input.boost?5.17:3.11)/max(1,hypot(input.x,input.z));
     const accel=1-exp(-dt*(air?1.24:9));
     vx+=((cos(yaw)*input.x-sin(yaw)*input.z)*speed-vx)*accel;
     vz+=((-sin(yaw)*input.x-cos(yaw)*input.z)*speed-vz)*accel;
     const oldX=x,oldZ=z;
     x+=vx*dt;z+=vz*dt;
     for(const [sx,sz,r] of solids){
       const dx=x-sx,dz=z-sz,d=Math.sqrt(dx*dx+dz*dz);
       if(d<r&&d>0){
         const nx=dx/d,nz=dz/d,impact=min(0,vx*nx+vz*nz);
         x=sx+nx*r;z=sz+nz*r;vx-=nx*impact;vz-=nz*impact
       }
     }
     const limit=max(1,hypot(x,z)/22);x/=limit;z/=limit;
     const h=ground(x,z);
     if(air){
       vy-=1.62*dt;y+=vy*dt;
       if(y<=h){
         compression=max(-3,vy);air=false;vy=0;y=h;
         if(!api.reduced)feet.kick(x,z,min(10,Math.round(3+abs(compression)*2.4)));
         api.foley('moonBoot',min(1,-compression/2.18))
       }
     }else{
       y+=(h-y)*(1-exp(-dt*17));
       const pace=hypot(x-oldX,z-oldZ);walk+=pace;
       step=min(1,pace/max(.001,dt*3.11));
     }
   }
   const d=hypot(x,z-paper.z),align=(-cos(yaw)*(paper.z-z)+sin(yaw)*x)/max(.01,d);
   if(!looked){
     const bias=align>.61?.411*(1-smooth(1.31,4.86,d)):0;
     pitch+=(level-bias-pitch)*(1-exp(-dt*5))
   }
   // Only the view settles after a jump. Short strides fade out when blocked.
   stride+=(step-stride)*(1-exp(-dt*16));
   effort+=(stride-effort)*(1-exp(-dt*(stride>effort?.76:.37)));
   breath-=dt;
   if(effort>.32&&breath<=0){
     api.foley('suitAir',effort*(follow?.29:1));
     breath=4.47-effort*1.84
   }
   compression-=(210*dip+21*compression)*dt;dip+=compression*dt;
   const bob=.037*stride*sin(walk*PI/.93)*api.motion.amount+dip*api.motion.impacts;
   camera.position.set(x+1.1*drift,y+1.66+bob+drift*drift*9.2,z-23*drift*drift);
   camera.rotation.set(pitch-.139*drift,yaw+.075*drift,.063*drift*api.motion.amount,'YXZ');
   if(approach&&age<1.86){
     const weight=1-smooth(.08,1.86,age);
     const pos=ship.root.position;
     const distance=setback(camera.aspect<.84);
     exitView.position.set(pos.x-arc*3.7,pos.y+4.1+3.7*travel,pos.z-distance);
     exitView.lookAt(pos.x,pos.y+1.03,pos.z);
     exitView.rotateZ(-.078*arc);
     camera.position.lerp(exitView.position,weight);
     camera.quaternion.slerp(exitView.quaternion,weight)
   }
   const lens=arrivalLens(camera.aspect<.84,drift*api.motion.speed);
   if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
   explorer.root.visible=follow&&age>=2.55;
   if(age>=2.55){
     const speed=hypot(vx,vz);
     if(speed>.15){
       const delta=Math.atan2(-vx,-vz)-bearing;
       bearing+=Math.atan2(sin(delta),cos(delta))*(1-exp(-dt*11))
     }
     explorer.root.position.set(x,y,z);explorer.root.rotation.y=bearing;
     explorer.update(dt,t,speed,air?max(.001,y-ground(x,z)):0,vy);
     for(const foot of explorer.contacts)if(foot.impact){
       feet.print(foot,api.reduced);api.foley('moonBoot',foot.weight*.64,foot.side*.21)
     }
   }
   if(explorer.root.visible){
     const r=3.92*cos(pitch*.69),cx=x+sin(yaw)*r,cz=z+cos(yaw)*r;
     camera.position.set(cx,max(ground(cx,cz)+.55,y+2.42-sin(pitch)*3.4+bob*.6),cz);
     camera.lookAt(x-.48*sin(yaw),y+1.09+.66*sin(pitch)+bob*.6,z-.48*cos(yaw))
   }
   feet.update(dt);
   nearPaper=!air&&age>=2.55&&d<2.47;
   nearPad=!air&&age>=2.55&&hypot(x-pad.x,z-pad.z)<3.18;
   const label=nearPaper?(!api.has('answer')?'Pick up the paper':'Read the note in your pocket'):nearPad?'Fly back to Arrakis':'';
   if(label!==prompt){api.prompt(label);prompt=label}
 }
 function items(){
   const list=[{id:'home',name:'Skiff',icon:'rocket',description:'You can fly straight back to Arrakis from here.',action:'Return home'}];
   if(api.has('answer'))list.unshift({id:'paper',name:'Folded note',icon:'mail',description:'You flew all the way to Alba for a two-digit answer.',action:'Read again'});
   return list
 }
 const exitEye=new T.Vector3(),exitView=new T.PerspectiveCamera(),startEye=new T.Vector3(),startView=new T.Quaternion();
 // A pilot can change motion settings while the landing site is prepared.
 function arrive(info){
   approach=runIn(info);age=api.reduced?3:-approach;
   landed=api.reduced
 }
 return {get approach(){return approach},arrive,setGold:on=>ship.setGold?.(on),portrait:explorer.root,update,action,items,recover:start,equip:id=>id==='paper'?api.answer():api.exit(),
   get soundArea(){return age<1.34||departure>.38?'orbit':'moon'},
   get motorSpeed(){return departure?11*smooth(.36,2.62,departure):age<1.86?8*(1-smooth(-2.31,1.34,age)):null},
   chart:()=>({x,z,yaw,hide:true,ground,points:api.has('answer')?[pad]:[paper,pad]})}
}
