import {routes} from './post.js';
import {tracks,landingGear} from './landing.js';
import {makeTraveller} from './rover.js';
import {keithHead} from './keith.js';
import {landingFlag} from './placements.js';
import {firmament,landingFrame} from './sky.js';
import {noiseMap} from '../src/sand.js';
import {makeSkiff} from '../sun/skiff.js';
import {glider} from './wings.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

const {PI,hypot,sin,cos,exp,min,max,abs,floor}=Math;
const clamp=(n,a=0,b=1)=>min(b,max(a,n));
function smooth(a,b,n){const t=clamp((n-a)/(b-a));return t*t*(3-2*t)}
const paper={x:0,z:5.6,name:'Delivery',icon:'mail'},pad={x:3.4,z:-2.8,name:'Skiff',icon:'rocket'};

// A shallow, heavily pitted landing site inside a much larger impact basin.
// The survey, player and landing gear all use this same field.
function basin(random){
 const field=Float32Array.from({length:65536},()=>random()-.5);
 function noise(x,z){
   const i=floor(x),j=floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
   const x0=i&255,x1=(i+1)&255,z0=(j&255)<<8,z1=((j+1)&255)<<8;
   return (field[x0+z0]*(1-a)+field[x1+z0]*a)*(1-b)+(field[x0+z1]*(1-a)+field[x1+z1]*a)*b
 }
 const craters=[[-5.7,.4,3.1],[3.1,3.6,1.83],[1.3,-3.1,.69],[-1.7,-1.4,.96],[8,15,7],[-12,12,4],[-16,-7,6.8],[6,-9,4.6],[0,41,18]];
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
     h+=far*rim*(4+33*crag+8*a+4*b+2*c)
   }
   return h
 }
}

function* regolith(T,scene,ground,noise,sun){
 const cells=326,n=cells+1,g=new T.PlaneGeometry(2,2,cells,cells);g.rotateX(-PI/2);
 const p=g.attributes.position;
 const warp=v=>v*(18+243*v**6+354*v**16);
 for(let i=0;i<p.count;i++){
   if(i%8192===0)yield;
   const x=warp(p.getX(i)),z=warp(p.getZ(i));p.setXYZ(i,x,ground(x,z)-.00077*max(0,hypot(x,z)-130)**2,z)
 }
 g.computeVertexNormals();
 const mat=new T.ShaderMaterial({
   lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),soil:{value:noise},sun:{value:sun}},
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
     uniform sampler2D soil;
     uniform vec3 sun;
     varying vec3 point,face;
     void main(){
       vec2 q=point.xz;
       vec3 wide=texture2D(soil,q*.014).rgb;
       vec3 mid=texture2D(soil,q*.151+wide.r*.093).rgb;
       vec3 fine=texture2D(soil,q*.61).rgb;
       float grain=texture2D(soil,q*.068).b-.5;
       float r=distance(cameraPosition,point);
       float scale=1.-smoothstep(20.,168.,r);
       vec3 n=normalize(face);
       // Powder is brightest looking back towards the light. The broken
       // mineral underneath shows through on the steeper crater walls.
       vec3 v=normalize(cameraPosition-point);
       float grit=(fine.g-.5)+.63*(mid.g-.5);
       float direct=dot(n,sun)+.126*grain+.137*grit;
       float shadow=getShadowMask();
       float light=sqrt(clamp(direct*1.35,0.,1.))*shadow;
       float veins=.685+.41*wide.r+.20*mid.r+.236*grain+.14*(fine.b-.5)+.13*(wide.g-.5);
       float shelf=smoothstep(.03,.43,1.-n.y);
       float band=sin(point.y*13.+3.*wide.r+mid.g+.34*grit);
       veins*=1.-shelf*(.136+.084*band);
       float back=pow(max(.0,dot(v,sun)),9.);
       float horizon=pow(1.-clamp(dot(n,v),0.,1.),3.);
       vec3 ink=vec3(.083,.102,.162)*(.68+.37*n.y);
       vec3 lit=mix(vec3(.79,.78,.766),vec3(.68,.626,.578),shelf);
       vec3 stone=mix(ink,lit,light)*veins;
       stone+=vec3(.15,.14,.122)*light*back+.046*vec3(.62,.73,1.)*horizon*(.5+light);
       float pad=length((q-vec2(3.4,-2.8))*vec2(.76,.88));
       float seat=length((q-vec2(0.,5.6))*vec2(.86,1.13));
       stone*=1.-.52*exp(-seat*seat*1.36)-.18*exp(-pad*pad*1.21);
       stone=mix(stone,vec3(.204,.211,.267),.37*(1.-scale));
       gl_FragColor=vec4(stone,1.);
      gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      #include <colorspace_fragment>

     }`
 });
 const terrain=new T.Mesh(g,mat);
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
function mineral(T,noise,color){
 const material=new T.MeshStandardMaterial({color,roughness:.97});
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
   `)
 };
 return material
}

// Basalt chips, scree and fractured blocks in a handful of instanced draws.
function basalt(T,scene,ground,rand,solids,noise){
 const m=mineral(T,noise,0xffffff);
 const d=new T.Object3D(),c=new T.Color();
 for(let k=0;k<5;k++){
   const g=new T.IcosahedronGeometry(1,k<2?0:2),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     const w=1+.14*sin(x*7+z*15+6*y+k)+.074*cos(4*z-13*y);
     p.setXYZ(i,w*x+.23*y,min(.78,w*y),w*z-.11*x)
   }
   g.computeVertexNormals();
   const rocks=new T.InstancedMesh(g,m,k<2?1510:310);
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
}

function delivery(T,scene,ground,noise,api){
 const base=ground(paper.x,paper.z);
 const stone=mineral(T,noise,0x777579);
 function add(g,m,x,y,z){
   const o=new T.Mesh(g,m);o.position.set(x,base+y,z+paper.z);o.castShadow=o.receiveShadow=true;scene.add(o);return o
 }
 const shell=new T.IcosahedronGeometry(1,19);
 shell.deleteAttribute('uv');shell.deleteAttribute('normal');
 const block=mergeVertices(shell),p=block.attributes.position;
 shell.dispose();
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const s=1+.069*sin(x*7.2+y*4+z*5)+.038*cos(12*y+z*7)+.021*cos(19*x+13*z);
   const ledge=1.016+.25*z+.044*x+.042*sin(18*x+3*z)*smooth(.24,.7,abs(x));
   p.setXYZ(i,1.22*s*x+.17*y,min(ledge,s*y*1.43+.08),.88*s*z)
 }
 block.computeVertexNormals();add(block,stone,0,0,0);
 // The front edge is folded up. The writing stays face-down until collection.
 const leaf=new T.PlaneGeometry(.64,.48,24,24),q=leaf.attributes.position;
 for(let i=0;i<q.count;i++){
   const x=q.getX(i),z=q.getY(i),fold=max(0,-.085-z);
   q.setXYZ(i,x,.32*z+.04*x+.064*abs(x)+.108*fold+.57*max(0,-x-z-.406),z+.09*fold)
 }
 leaf.computeVertexNormals();
 const c=document.createElement('canvas');c.width=480;c.height=400;
 const ink=c.getContext('2d');ink.fillStyle='#fff5dc';ink.fillRect(0,0,480,400);
 ink.fillStyle='#b63319';ink.strokeStyle='#b63319';ink.lineWidth=4;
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
   ink.translate(-12,-12);ink.stroke(mark);ink.restore()
 });
 ink.fillStyle='#c5bda8';ink.fillRect(0,199,480,2);ink.fillRect(239,0,2,400);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const page=add(leaf,new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xfff6e1,emissiveIntensity:.48,roughness:.73,side:T.DoubleSide}),0,.97,-.325);
 page.rotation.y=.074;
 const weight=add(new T.IcosahedronGeometry(1,2),stone,.19,1.112,-.155);
 weight.scale.set(.16,.095,.125);
 // Picking up the note leaves its paperweight beside it on future visits.
 let elapsed;
 return function reveal(dt,taken,reduced){
   if(elapsed===undefined||reduced)elapsed=taken?1:0;
   page.visible=!taken;
   elapsed=taken?min(1,elapsed+dt*2):0;
   const u=smooth(0,1,elapsed);
   weight.rotation.set(.22,.7+.19*u,-u*2.63);
   weight.position.x=.19+.36*u;
   weight.position.y=base+1.112+.118*4*u*(1-u)-.031*u;
   weight.position.z=paper.z-.155+.074*u
 }
}

// Map access and a fast landing can finish the same build immediately.
export function moon(...args){
 const build=buildMoon(...args);
 let result;
 do{result=build.next()}while(!result.done);
 return result.value
}
export function* buildMoon(T,scene,camera,api){
 let seed=90726;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const relief=basin(rand),noise=noiseMap(T,rand);
 const frame=landingFrame(T),dome=firmament(T,scene,noise,frame);
 dome.space.value=1;
 const sun=new T.DirectionalLight(0xfff0d8,4.1);
 sun.castShadow=true;sun.position.copy(frame.sun).multiplyScalar(62);
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:15,bottom:-15,near:12,far:106});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00009;sun.shadow.normalBias=.015;
 scene.add(sun,sun.target,new T.HemisphereLight(0x899cc2,0x776156,.38));
 const ground=yield* regolith(T,scene,relief,noise,frame.sun);
 yield;
 const solids=[[0,paper.z,1.36],[pad.x,pad.z,1.67]];
 basalt(T,scene,ground,rand,solids,noise);
 yield;
 const page=delivery(T,scene,ground,noise,api),feet=tracks(T,scene,ground,rand);
 const ship=makeSkiff(T,scene,keithHead),wings=glider(T,ship),body=ship.root.children[0];
 const gear=landingGear(T,scene,ground,feet);
 const plumes=body.children.filter(o=>o.material?.uniforms?.force);
 const sand=body.children.find(o=>o.isPoints);
 landingFlag(T,scene,ground);
 yield;
 const explorer=makeTraveller(T,ground);scene.add(explorer.root);
 let follow=false,bearing=PI;
 const level=.022;
 const padY=ground(pad.x,pad.z)-.112;
 // Hide the rider after touchdown, including the trouser mesh on the saddle.
 const rider=body.children.filter(o=>o.isGroup&&o.position.y>1||o.isMesh&&o.material.roughness===.94);
 // Keep touchdown, compression and the walk on the same clock. A new
 // approach starts 3.2 seconds earlier without changing the handoff.
 const approach=api.reduced||!api.motion.amount?0:3.2;
 let age=api.reduced?3:-approach,x=0,z=-6.2,y=ground(x,z),vy=0,air=false,yaw=PI,pitch=level;
 let stride=0,dip=0,compression=0;
 let vx=0,vz=0,walk=0,landed=false,looked=false,prompt='',nearPaper=false,nearPad=false,departure=0;
 const start=()=>{age=3;landed=true;stride=dip=compression=x=vx=vz=vy=walk=departure=0;z=-6.2;y=ground(x,z);yaw=PI;pitch=level;air=looked=nearPaper=nearPad=false;api.prompt('');prompt=''};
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
   const liftHeight=(approach?113:7.4)*travel*travel+travel;
   // Climb along local +Z towards Sirocco. The next camera takes over at
   // the same altitude and bearing in Alba's orbital frame.
   const altitude=liftHeight+118*rise*lift;
   const yawTurn=.91*(1-smooth(.14,.67,lift));
   ship.root.position.set(pad.x-2.44*land+arc*12+5.2*smooth(.06,.65,lift),padY+altitude+spring,pad.z-(approach?142:16)*descent+101*rise);
   ship.root.rotation.set((approach?-.27*travel:.18*land)+.37*smooth(.1,.8,lift),PI+yawTurn-.92*land+.21*arc,.19*land-.28*arc-.14*sin(lift*PI),'YXZ');
   const power=max(min(1,travel*1.46),lift);
   if(age<3.6||departure){
     ship.update(dt,api.reduced?0:departure?t:min(t,1.86),power*16,0,0,spring*2);
     sand.visible=false;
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
     const pos=ship.root.position,dist=camera.aspect<.84?14:9.7;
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
         if(!api.reduced)feet.kick(x,z,4);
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
   compression-=(210*dip+21*compression)*dt;dip+=compression*dt;
   const bob=.037*stride*sin(walk*PI/.93)*api.motion.amount+dip*api.motion.impacts;
   camera.position.set(x+1.1*drift,y+1.66+bob+drift*drift*9.2,z-23*drift*drift);
   camera.rotation.set(pitch-.139*drift,yaw+.075*drift,.063*drift*api.motion.amount,'YXZ');
   if(approach&&age<1.86){
     const weight=1-smooth(.08,1.86,age);
     const pos=ship.root.position;
     const distance=camera.aspect<.84?14:9.7;
     exitView.position.set(pos.x-arc*3.7,pos.y+4.1+3.7*travel,pos.z-distance);
     exitView.lookAt(pos.x,pos.y+1.03,pos.z);
     exitView.rotateZ(-.078*arc);
     camera.position.lerp(exitView.position,weight);
     camera.quaternion.slerp(exitView.quaternion,weight)
   }
   const lens=(camera.aspect<.84?71:60)+drift*5*api.motion.speed;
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
       feet.print(foot,api.reduced);api.foley('stone',foot.weight*.48,foot.side*.21)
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
   const label=nearPaper?(!api.has('answer')?'Pick up the paper':'Read the note in your pocket'):nearPad?'Fly back to Sirocco':'';
   if(label!==prompt){api.prompt(label);prompt=label}
 }
 function items(){
   const list=[{id:'home',name:'Skiff',icon:'rocket',description:'You can fly straight back to the dunes from here.',action:'Return home'}];
   if(api.has('answer'))list.unshift({id:'paper',name:'Folded note',icon:'mail',description:'You flew all the way to Alba for a two-digit answer.',action:'Read again'});
   return list
 }
 const exitEye=new T.Vector3(),exitView=new T.PerspectiveCamera(),startEye=new T.Vector3(),startView=new T.Quaternion();
 return {approach,portrait:explorer.root,update,action,items,recover:start,equip:id=>id==='paper'?api.answer():api.exit(),
   chart:()=>({x,z,yaw,hide:true,ground,points:api.has('answer')?[pad]:[paper,pad]})}
}
