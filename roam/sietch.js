import {waterWindow} from './waterWindow.js';
import {lockWall,laySill} from './airlock.js';
import {buildNow} from './construct.js';
import {steps,well} from './terrain.js';
import {sandstone} from './sandstone.js';
import {reliefMap,weather} from './relief.js';
import bluff from './surfaces/bluff.jpg';
import lime from './surfaces/lime.jpg';
import steel from './surfaces/steel.jpg';
import {villager} from './desertPeople.js';

const {sin,cos,min,max,abs,hypot,atan2,PI}=Math,tau=2*PI;
const bottle={x:86.6,z:41.6,name:'Blue flask',icon:'stash'};

export function sietches(...args){return buildNow(buildSietches(...args))}
export function* buildSietches(T,scene,api,area,camera,cast){
 const {ground,surfaceY=ground}=area;
 let seed=3537,near=null;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const V=(...v)=>new T.Vector3(...v),c=new T.Color(),v=V(),d=new T.Object3D();
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),globe=new T.SphereGeometry(1,10,7);
 const arc=new T.TorusGeometry(1,.062,6,32),wire=new T.CylinderGeometry(1,1,1,6);
 const shades=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94});
 const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const soil=0x753b27,iron=0x282026,bronze=0x9c5931,sun=0xffc364,pale=0xf3c891,shade=0x241317;
 const limestone=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 const strata=weather(limestone.clone(),reliefMap(T,scene,bluff),6.4,2.26,2.18,true);
 weather(limestone,reliefMap(T,scene,lime),4.53,1.48,1.38);
 const dark=0x251a1b;
 const copper=new T.MeshStandardMaterial({vertexColors:true,roughness:.256,metalness:.78});
 copper.userData.reflection='steps';
 copper.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 brass;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbrass=position;');
   s.fragmentShader='varying vec3 brass;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float around=atan(brass.x,brass.z+.0001);
     float dent=sin(brass.y*286.+.44*sin(around*26.))*cos(38.*around+brass.y*140.);
     float lap=smoothstep(.78,1.,cos(brass.y*356.));
     float tarnish=(.5+.5*sin(around*7.+sin(brass.z*94.)))*smoothstep(.05,.18,abs(brass.y));
     diffuseColor.rgb*=.967+.075*dent-.063*lap-.37*tarnish;
     roughnessFactor+=.089*dent+.052*lap+.14*tarnish;
   `)
 };
 const worn=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.658,metalness:.23,side:T.DoubleSide}),reliefMap(T,scene,steel),2.36,1.09,.83);
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 // Merge static fittings and stonework separately, keeping draw count
 // independent of the number of seams, vents, lanterns and roof ribs.
 function batch(parent,mat=shades){
   const pos=[],rgb=[],idx=[];
   function add(geo,tint){
     const base=pos.length/3,p=geo.attributes.position,tone=geo.attributes.color;
     c.set(tint);
     for(let i=0;i<p.count;i++){
       v.fromBufferAttribute(p,i).applyMatrix4(d.matrix);
       pos.push(v.x,v.y,v.z);
       if(tone)rgb.push(c.r*tone.getX(i),c.g*tone.getY(i),c.b*tone.getZ(i));
       else rgb.push(c.r,c.g,c.b)
     }
     for(const n of geo.index.array)idx.push(base+n)
   }
   function part(geo,tint,x,y,z,w,h,b,roll=0,pitch=0,yaw=0){
     d.position.set(x,y,z);d.rotation.set(pitch,yaw,roll,'YXZ');d.scale.set(w,h,b);d.updateMatrix();
     add(geo,tint)
   }
   const box=(...a)=>part(cube,...a),pot=(...a)=>part(tube,...a),orb=(...a)=>part(globe,...a);
   function line(tint,x,y,z,a,b,f,r){
     v.set(a-x,b-y,f-z);
     d.position.set((x+a)*.5,(y+b)*.5,(z+f)*.5);d.scale.set(r,v.length(),r);
     d.quaternion.setFromUnitVectors(d.up,v.normalize());d.updateMatrix();add(wire,tint)
   }
   function sheet(vertices,colour){
     const base=pos.length/3;c.set(colour);
     for(const p of vertices){pos.push(...p);rgb.push(c.r,c.g,c.b)}
     idx.push(base,base+1,base+2,base,base+2,base+3)
   }
   function finish(){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
     g.setIndex(idx);g.computeVertexNormals();
     const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=mat!==light;
     parent.add(mesh);return mesh
   }
   return {part,add,box,pot,orb,line,sheet,finish}
 }
 const bounds=[],people=[],turbines=[],banners=[],canopies=[];
 // A soft contact patch follows each person's actual triangle of sand,
 // including the parts of the courtyard that never see direct sunlight.
 const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
 function footprint(){
   const geometry=new T.CircleGeometry(.41,12).rotateX(-PI/2);
   const pos=geometry.attributes.position,rgba=new Float32Array(pos.count*4);
   rgba.set([.011,.003,.002,.64]);
   geometry.setAttribute('color',new T.BufferAttribute(rgba,4));
   const disc=new T.Mesh(geometry,shadow);scene.add(disc);
   return disc
 }
 const mint={name:'Mint',bed:true,x:steps.x,y:steps.y,z:steps.z-4.916,height:1.531};
 let garden,cistern,watch=0,watering=false,bloom=api.has('mint-watered');
 let flask,tea,stream,handle,level,fill=0,serving=0;
 const pump=V(bottle.x,surfaceY(bottle.x,bottle.z),bottle.z);
 // The changing water level and the valve use the same clock. The kettle
 // stays here after the errand, including when a saved game is loaded.
 function teaStand(parent,u,w,y){
   const board=group(parent,u,y,w),tray=batch(board,worn);
   tray.pot(soil,.472,-.31,.537,.382,1.958,.382);
   for(const h of [.14,.214,.618,.67])tray.pot(bronze,.472,h,.537,.397,.026,.397);
   tray.pot(iron,.472,.699,.537,.476,.05,.476);
   tray.pot(0x704731,.472,.727,.537,.464,.012,.464);
   for(let j=0;j<12;j++){
     const r=.463-j*.013;
     tray.part(arc,j%3?0x754630:0xb48852,.472,.735,.537,r,r,.046,0,PI/2)
   }
   for(const h of [.573,.62,.647,.684])tray.pot(h===.62?0xb8874b:0x513928,.472,h,.537,.405,.018,.405);
   tray.part(arc,bronze,.472,.733,.537,.459,.459,.183,0,PI/2);
   const returned=group(board);
   bottleGlass(returned,.179,.74,.779,.28);
   // Ama's own cup is full when Keith arrives. Only his fills.
   const amber=batch(board);
   const clay=new T.LatheGeometry([[.039,.003],[.046,.008],[.042,.014],[.055,.027],
     [.068,.062],[.073,.108],[.076,.114],[.075,.118],[.07,.119],[.069,.11],
     [.059,.055],[.041,.029],[0,.027]].map(([r,y])=>new T.Vector2(r,y)),32);
   for(const [x,z,guest] of [[.791,.405,true],[.627,.738,false]]){
     tray.part(clay,guest?0xdfa566:0x9b5432,x,.735,z,1,1,1);
     tray.pot(0x37241d,x,.737,z,.058,.003,.058);
     for(const [dy,r] of [[.113,.075],[.083,.072],[.074,.07],[.03,.058]]){
       tray.part(arc,dy>.1?pale:0x593322,x,.735+dy,z,r,r,.036,0,PI/2)
     }
     const drink=guest?amber:tray;
     drink.pot(0x733016,x,.841,z,.067,.003,.067);
     drink.part(arc,0xd99443,x,.843,z,.064,.064,.012,0,PI/2);
     for(let j=0;j<4;j++)drink.orb(j%2?0x87964a:0x4f682d,x+.041*sin(3*j),.842+.002*j,z+.034*cos(j),.018,.004,.011,j)
   }
   clay.dispose();
   const surface=amber.finish();
   const vapour=new T.Mesh(new T.PlaneGeometry(.215,.342),new T.ShaderMaterial({
     uniforms:{age:{value:0}},transparent:true,depthWrite:false,
     vertexShader:`
       varying vec2 st;
       void main(){
         st=uv;
         vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
         eye.xy+=position.xy;
         gl_Position=projectionMatrix*eye;
       }`,
     fragmentShader:`
       varying vec2 st;
       uniform float age;
       void main(){
         float y=st.y,x=st.x-.5,t=age*3.54;
         float drift=y*(.15*sin(t-y*7.)+.094*cos(11.*y-t*1.78));
         float a=(x-drift+.083*sin(y*8.-t))/max(.042,.14*y);
         float b=(x-drift-.109*cos(y*9.-t*.46))/max(.052,.089*y);
         float veil=(exp(-a*a)+.7*exp(-b*b))*(.59+.34*sin(t-12.*y));
         float strength=smoothstep(0.,.32,age)*(1.-smoothstep(7.,16.,age));
         gl_FragColor=vec4(.98,.909,.815,.31*veil*smoothstep(.0,.15,y)*(1.-y)*strength);
         #include <colorspace_fragment>
       }`
   }));
   vapour.position.set(.791,1.012,.405);vapour.visible=false;board.add(vapour);
   const kettle=group(board,.364,.906,.405),p=batch(kettle,copper);
   const globe=new T.SphereGeometry(1,32,18);
   p.part(globe,0x98562f,0,0,0,.194,.164,.181);
   globe.dispose();
   for(let i=0;i<4;i++){
     const r=1.012-i*.001;
     p.part(arc,i===2?0xd5a569:0x513220,0,.029-i*.015,0,r*.194,r*.181,.047,0,PI/2)
   }
   p.pot(iron,0,-.149,0,.112,.043,.107);
   p.pot(bronze,0,.141,0,.113,.024,.112);
   p.orb(0xe4ad67,0,.158,0,.114,.034,.11);
   p.orb(iron,0,.196,0,.031,.034,.031);
   p.part(arc,iron,0,.131,0,.189,.172,.197);
   p.line(0x4f2821,-.088,.297,0,.088,.297,0,.021);
   p.line(bronze,.126,-.017,0,.251,.063,0,.043);
   p.line(0xd9944d,.251,.063,0,.327,.134,0,.027);
   p.line(iron,.314,.122,0,.329,.136,0,.031);
   p.part(arc,0xd89145,0,.059,0,.184,.173,.073,0,PI/2);
   p.finish();tray.finish();
   const water=batch(board,light);
   water.pot(0xe89f42,0,-.5,0,.009,1,.009);
   water.pot(0xffe6a2,-.005,-.5,.006,.002,1,.002);
   const fall=water.finish(),grip=V();
   const ramp=(x,a,b)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)};
   function sound(kind){
     const offset=board.getWorldPosition(grip);
     const dx=offset.x+.791-camera.position.x,dz=offset.z+.405-camera.position.z;
     const r=camera.matrixWorld.elements,range=max(1,hypot(dx,dz));
     api.foley(kind,min(1,5/range),.87*(r[0]*dx+r[2]*dz)/range)
   }
   let last=-1,poured=-20;
   function pose(elapsed,complete,now=0){
     if(last>0&&last<1.45&&elapsed>=1.45)poured=now;
     vapour.visible=now-poured<16;
     if(vapour.visible)vapour.material.uniforms.age.value=now-poured;
     if(!elapsed&&last===0&&returned.visible===complete)return;
     returned.visible=complete;
     const lift=ramp(elapsed,.53,1.07)-ramp(elapsed,2.39,2.92);
     const tilt=ramp(elapsed,.96,1.37)-ramp(elapsed,2.21,2.54);
     const flow=ramp(elapsed,1.29,1.4)-ramp(elapsed,2.25,2.39);
     const a=-tilt*.766;
     kettle.rotation.z=a;
     // Track the spout in the horizontal plane so the liquid lands
     // inside the cup even as the handle tips forwards.
     kettle.position.set(.364+lift*(.427-.327*cos(a)+.134*sin(a)),.906+.162*lift,.405);
     fall.visible=flow>0;
     fall.position.set(.791,kettle.position.y+.327*sin(a)+.134*cos(a),.405);
     const filled=elapsed?ramp(elapsed,1.37,2.38):1;
     const level=.77+.071*filled;
     fall.scale.set(flow,fall.position.y-level,flow);
     surface.visible=complete&&filled>0;
     surface.position.y=level-.841;
     surface.scale.y=1+.0016*flow*sin(31*now);
     if(last>0&&last<1.29&&elapsed>=1.29)sound('mint');
     if(last>0&&last<2.89&&elapsed>=2.89)sound('tea');
     last=elapsed
   }
   function hand(woman){
     const reach=ramp(serving,.15,.56)-ramp(serving,2.95,3.36);
     if(reach)woman.hold(kettle.localToWorld(grip.set(0,.297,0)),reach)
   }
   pose(0,api.has('water-run'));
   return {pose,hand,sound}
 }
 // Rafi completes the walk while the courtyard is out of sight.
 let visiting=api.has('water-run');
 function bottleGlass(parent,x,y,z,size){
   const stand=group(parent,x,y,z),blue=batch(stand);
   stand.scale.setScalar(size);
   blue.pot(0x12385b,0,.058,0,.251,.116,.251);
   blue.orb(0x185094,0,.477,0,.334,.501,.329);
   blue.pot(0x3289d7,0,.929,0,.132,.295,.132);
   blue.pot(bronze,0,1.086,0,.165,.067,.165);
   blue.pot(0x0c2736,0,1.12,0,.121,.007,.121);
   for(const v of [.352,.637])blue.pot(0x83d4da,0,v,0,.331,.049,.325);
   blue.part(arc,bronze,.279,.831,0,.208,.231,.183);
   blue.box(iron,0,.475,.317,.081,.526,.033);
   blue.finish();
   return stand
 }
 // Walk on the same split plates we put in the rubble fan. Round the
 // outer lip over the width of a sole so a single pebble cannot snap a
 // knee sideways. The skiff still rides the moving sand beneath it.
 const plates=[],counters=[];
 const planes=Array.from({length:12},(_,i)=>({x:cos(i*PI/6),z:sin(i*PI/6)}));
 function rockTop(x,z){
   const site=x<0?steps:well;
   if(abs(z-site.z)>10||abs(x-site.x)>34||abs(x-site.x)<2.8)return -Infinity;
   let top=-Infinity;
   for(const chip of plates){
     const dx=x-chip.x,dz=z-chip.z;
     if(abs(dx)>chip.r||abs(dz)>chip.r)continue;
     const u=dx*chip.c-dz*chip.s,w=dx*chip.s+dz*chip.c;
     const lip=(u*chip.a)**2+(w*chip.b)**2;
     if(lip<1)top=max(top,chip.y+chip.roll*u-chip.pitch*w-chip.h*lip*lip)
   }
   return top
 }
 function* refuge(origin,east){
   const {x,z}=origin,side=east?-1:1,base=ground(x,z);
   const root=group(scene,x,base,z);root.name=origin.name;if(east)root.rotation.y=PI;
   const land=(u,w)=>surfaceY(x+u*side,z+w*side)-base;
   const block=(u,w,a,b)=>bounds.push([x+u*side,z+w*side,a+.23,b+.23]);
   const counter=(u,w,a,b,h)=>counters.push([x+u*side,z+w*side,a+.23,b+.23,base+h]);
   const face=batch(root,strata),rock=batch(root,limestone),work=batch(root,worn),lamps=batch(root,light);
   const {part,box,pot,orb,line}=work;
   const stone=east?0x886f5f:0x9f7f66,plaster=east?0xbd9571:0xad8166;
   const cloth=east?0x485d50:0x843720,edge=east?0xb3aa82:0xc9874a;
   // The skyline breaks into spurs on the way down to the dune. Use
   // metres for the vertical profile so the buried edge can follow the
   // actual sand even on the steep, downhill side of Red Steps.
   function crag(u,w,a,b,high,cut=0,tilt=0){
     const n=a>3?38:a>1.6?22:15;
     const crag=sandstone(T,u*.89+w*1.02,n,a>3?8:a>1.6?5:3,cut,true);
     const p=crag.attributes.position,angle=.25*sin(u),cs=cos(angle),sn=sin(angle);
     const length=high+6,tone=crag.attributes.color,foot=[];
     // Take the outline from the exposed ledges themselves. Each of the
     // twelve planes is tangent to the rock, plus space for a shoulder.
     const hull=planes.map(()=>-Infinity);
     for(let i=0;i<p.count;i++){
       const X=p.getX(i)*a,Z=p.getZ(i)*b;
       const dx=cs*X+sn*Z,dz=cs*Z-sn*X;
       if(i<n)foot.push(land(u+dx,w+dz));
       const ground=foot[i%n];
       let h=high+length*(p.getY(i)-.5)-tilt*dx;
       if(i<n)h=min(h,ground-.83);
       if(h>ground-.58&&h<ground+3.54){
         for(let j=0;j<planes.length;j++){
           const normal=planes[j];
           hull[j]=max(hull[j],side*(dx*normal.x+dz*normal.z)+.24)
         }
       }
       p.setXYZ(i,dx,h,dz);
       const t=T.MathUtils.smoothstep(h,1,high)*.48;
       const light=.48+.52*T.MathUtils.smoothstep(h-ground,-.37,1.12);
       tone.setXYZ(i,tone.getX(i)*light*(1+t),tone.getY(i)*light*(1+1.14*t),tone.getZ(i)*light*(1+1.28*t))
     }
     face.part(crag,stone,u,0,w,1,1,1);
     crag.dispose();
     if(hull[0]>-Infinity)bounds.push([x+u*side,z+w*side,max(hull[0],hull[6]),max(hull[3],hull[9]),hull])
   }
   for(const s of [-1,1]){
     crag(10.2*s,-9.6,7.2,5.7,east?(s<0?12:23):(s<0?21:13),.16,.16*s);
     crag(15.7*s,-5.1,3.91,4.42,10+rand()*7,.26,.49*s);
     crag(18.2*s,-.7,2.98,2.79,4+rand()*5,.11,.35*s);
     for(let i=0;i<4;i++)crag((13.2+i*1.23)*s,-1.55-i*1.34,1.18,1.51,4+rand()*5,.22,.34*s);
     const exposed=east?s<0:s>0;
     for(const [k,l,a,b,rise] of exposed?
         [[20.5,-6.3,4.62,4.1,7.8],[22.75,-2.5,3.45,2.77,4.5],[25.78,-4.36,3.3,2.7,3.42],[28.63,-4.87,2.38,1.97,1.73],[30.84,-4.52,1.51,1.16,.88]]:
         [[18.65,-7.51,3.92,3.48,7.2],[21.73,-7.34,2.67,2.22,4.8],[22.08,-5.17,1.79,1.91,1.87]]){
       crag(k*s,l,a,b,max(land(k*s,l),-4)+rise,.32,.43*s)
     }
   }
   crag(1,-12.3,11.9,6.9,east?11.4:18.4,.18,.21);
   crag(-4,-14,7.9,5.4,east?17.8:24.4,.23,-.19);
   // The lower buttress is cut into the rubble fan at the market door.
   const split=sandstone(T,3.13,8,0);
   function flake(col,u,w,a,h,b,roll,pitch,yaw,y){
     // Put the underside in the slope, including on the steep shoulders
     // at Saltwell. The same inclined plane supports a planted foot.
     const cs=cos(yaw),sn=sin(yaw),r=max(.12,a*.88);
     const du=(land(u+r,w)-land(u-r,w))/(2*r);
     const dw=(land(u,w+r)-land(u,w-r))/(2*r);
     roll+=cs*du-sn*dw;
     pitch-=sn*du+cs*dw;
     d.matrix.set(a*cs,0,b*sn,u,
                  a*roll,h,-b*pitch,y,
                  -a*sn,0,b*cs,w,
                  0,0,0,1);
     face.add(split,col);
     if(h<.075)return;
     plates.push({x:x+u*side,z:z+w*side,y:base+y+h*.54,r:max(a,b)+.084,
       c:side*cs,s:side*sn,a:1/(a+.081),b:1/(b+.081),h:h*.48,roll:roll+.071*h/a,pitch})
   }
   for(const s of [-1,1]){
     for(let j=0;j<72;j++){
       const a=j*2.3989,u=s*(14.68+sin(a)*2.52+.029*j),w=cos(a)*1.68+j*.038;
       const size=(1-j/79)*(.14+.31*(.5+.5*cos(a*3)));
       flake(j%2?stone:0x735846,u,w,size*1.27,size*.99,size*.89,.19*sin(a),.21,a,land(u,w)-size*.089)
     }
     // A scatter of tilted spalls, with smaller fragments farther from the joint.
     const extended=east?s<0:s>0;
     const spills=extended?[[18,2.26,1.85],[21.4,1.14,1.66],[24.32,.06,2.36],[28.7,-2.74,1.67],[31,-3.42,1.25]]:
       [[16.43,1.88,2.15],[19.2,2.19,1.66],[21.03,-.16,1.2],[22.35,-3.85,1.79]];
     for(const [U,W,R] of spills)for(let j=0;j<19;j++){
       const a=2.4*j+s*U,reach=R*Math.sqrt(j/19)*(.8+.26*sin(U+12.1*j));
       const u=s*(U+reach*sin(a)),w=W+reach*(.51+cos(a));
       const size=(.066+.47*(.5+.5*sin(a*3.15))**2)*(1-j*.04);
       flake(j%3?stone:0x795d51,u,w,1.44*size,.89*size,size*.77,.19*sin(a),.13,a,land(u,w)-.112*size)
     }
   }
   // A vaulted passage flanked by inhabited terraces. The first bay is
   // walkable, with an open view through to a recessed sealed door.
   yield;
   const lintel=east?6.8:9.84;
   box(shade,0,1,-6.1,8.1,11.7,1.32);block(0,-5.65,3.9,.65);
   // Two shutter tracks leave a common opening above the sill.
   for(const s of [-1,1]){
     const x=.84*s;
     for(const [lo,hi] of [[-1.68,.875],[2.303,3.846]]){
       const centre=(lo+hi)/2;
       box(iron,x,centre,-5.12,1.662,hi-lo,.21);
       box(0x584331,x,centre,-4.988,1.542,hi-lo,.066);
       for(let k=0;k<(lo<0?2:3);k++){
         const y=lo<0?.2+k*.438:lo+.26+k*.439;
         box(k%3?0x473933:0x514136,x,y,-4.945,1.424,.399,.05);
         box(iron,x,y+.167,-4.89,1.466,.028,.083);
         for(const j of [-1,1])pot(bronze,x+j*.563,y,-4.88,.034,.061,.034,0,PI/2)
       }
     }
     for(const j of [1.751,2.085,2.351]){
       pot(j===2.085?bronze:iron,j*s,1.355,-5.014,.122,5.72,.122);
       for(let n=0;n<5;n++)pot(0x6b5240,j*s,n*.793,-5.014,.156,.092,.156)
     }
     box(0x704d37,1.74*s,1.8,-4.718,.519,.803,.342);
     for(let n=0;n<4;n++)lamps.box(n===2?0xffd697:0xaf592d,s*1.74,2.01-.109*n,-4.537,.234,.029,.021);
     const u=s*7.92;
     const roof=east?(s<0?6.8:9.97):(s<0?10.91:7.045);
     rock.box(plaster,u,(roof-8)*.5,-5.95,10.14,8+roof,6.11);
     block(u,-5.95,5.07,3.05);
     // Clay chimneys and exposed condenser pipes along the outer wall.
     for(const k of [-1,1]){
       const a=u+k*2.46;
       pot(stone,a,roof+.51,-4.58,.43,1.31,.43);
       pot(iron,a,roof+1.188,-4.58,.48,.095,.48);
       pot(bronze,a,roof+1.384,-4.58,.359,.324,.359);
       pot(dark,a,roof+1.551,-4.58,.268,.057,.268)
     }
     const pipe=11.92*s;
     for(const k of [-1,1]){
       const a=pipe+k*.217;
       pot(k<0?bronze:iron,a,roof*.5-1.2,-2.236,.147,roof+2.8,.147);
       for(let j=0;j<6;j++)pot(plaster,a,roof-.21-1.486*j,-2.236,.179,.123,.179)
     }
     for(let storey=0;storey<3;storey++){
       const y=roof-1.37-2.59*storey;
       if(y<1.13)break;
       const span=storey?8.25:7.36;
       box(dark,u,y,-2.838,span,1.28,.28);
       for(let k=-4;k<=4;k++){
         const a=u+k*span/9;
         box(soil,a,y,-2.57,.091,1.32,.53);
         if(rand()<.65)lamps.box(k%3?0xfca760:0xffda94,a+.313,y,-2.671,.495,.67,.084);
       }
       for(let k=0;k<4;k++)box(iron,u,y+.36-k*.156,-2.525,span,.052,.161);
       rock.box(stone,u,y+.78,-2.34,span+.74,.29,1.42);
       if(storey===1){
         rock.box(plaster,u,y-.89,-1.99,span+.7,.36,2.05);
         line(bronze,u-span*.5,y-.173,-1.14,u+span*.5,y-.173,-1.14,.047);
         for(let k=-4;k<=4;k++)box(iron,u+k*span*.12,y-.482,-1.14,.061,.72,.061)
       }
     }
     for(let i=0;i<3;i++){
       const j=s*(3.32+i*.72),h=lintel-.21*i;
       rock.box(i===1?stone:plaster,j,.5*(h-6),-2.18,1.12,6+h,3.968-.61*i,0,0,-s*.053)
     }
     block(3.9*s,-2,1.22,1.84);
     lamps.box(sun,2.656*s,1.96,-.149,.132,1.634,.116);
     box(iron,s*2.656,1.97,-.211,.257,2.206,.164);
     for(let j=0;j<8;j++)box(iron,s*2.656,1.276+j*.198,-.075,.231,.032,.158);
   }
   for(let i=0;i<3;i++){
     const y=3.77+i*.29,w=-.37-i*1.21;
     box(iron,0,y,w,5.88,.31,.26);
     for(const side of [-1,1])box(iron,side*2.66,y*.5-1.75,w,.264,y+3.5,.26);
     lamps.box(sun,0,y-.164,w,3.48,.041,.19)
   }
   for(const h of [.389,3.076])lamps.box(0xaf6932,0,h,-4.975,.016,h<1?.863:1.378,.025);
   for(let i=0;i<9;i++){
     const x=(i-4)*.529;
     box(i%3?0x69503a:0x795c43,x,3.76,-2.596,.494,.09,4.214);
     for(const w of [-.76,-2.3,-3.86])pot(bronze,x,3.69,w,.047,.077,.047)
   }
   for(const s of [-1,1]){
     for(let k=0;k<14;k++){
       const y=.48+.242*k;
       box(k%3?0x614535:0x503d34,s*2.522,y,-2.79,.081,.211,4.545)
     }
     for(const w of [-.64,-1.82,-3.04,-4.27]){
       pot(iron,s*2.45,1.25,w,.072,5.08,.072);
       box(bronze,s*2.432,2.12,w,.227,.454,.266);
       lamps.box(sun,s*2.311,2.12,w,.031,.289,.158)
     }
   }
   rock.box(stone,0,4.88,-3.32,6.44,2,5.77);
   rock.box(plaster,0,lintel*.5+2.31,-3.9,7.8,lintel-4.53,5.21);
   laySill(T,rock,work,iron,bronze,east);
   for(const s of [-1,1]){
     // Stagger the buttress stones and bevel the exposed corners.
     for(let k=0;k<10;k++){
       const y=k*.493+.148,span=.773+.127*cos(k*9.3+s);
       const dye=k%4===0?0x815035:k%3===0?0x986140:0xaf7950;
       rock.box(dye,s*(2.864+span*.5),y,-.093,span,.483,.526+.08*cos(k));
       rock.box(k%3===1?stone:dye,s*(3.744+span*.5),y,-.476,span+.544,.483,.62);
       rock.box(dye,s*(2.927+span),y,-.017,.254,.482,.346,0,0,-s*.523)
     }
     for(const w of [-.613,-2.094,-3.58]){
       box(0x483322,s*2.335,2.71,w,.228,1.654,.17);
       line(bronze,s*2.318,2.463,w,s*1.381,3.574,w,.087);
       line(iron,s*2.388,2.151,w,s*1.152,3.637,w,.063)
     }
     // Salvaged pipes run around the salt basin. The brackets are seated
     // in the pillars rather than floating off the plaster.
     for(let k=0;k<2;k++){
       const x=s*(4.431+.189*k),r=k?.087:.059;
       pot(k?0x774127:0x5c5247,x,1.879,-.095,r,4.627,r);
       for(let b=0;b<4;b++)pot(iron,x,.33+1.164*b,-.095,r+.021,.084,r+.021)
     }
   }
   // Dust catches on the lee side of the terrace in broken spits.
   for(let j=0;j<176;j++){
     const s=j%2?1:-1,u=s*(3.13+9.71*((j*.618)%1));
     const w=(abs(u)>4.8?-2.12:.19)+.88*(.5+.5*cos(j*121.12))**3;
     const r=.034+.183*(.5+.5*cos(8.48*j))**3;
     flake(j%5?0x985638:0xc79365,u,w,r*1.412,r*1.09,r*.87,.285*cos(j),.104,j,land(u,w)-.01)
   }
   split.dispose();
   // The two towns have different skyline silhouettes and a common sun seal.
   box(dark,0,lintel-.72,-1.19,5.45,.31,.33);
   for(let i=-4;i<=4;i++)lamps.box(sun,i*.546,lintel-.72,-.982,.28,.097,.103);
   part(arc,bronze,0,5.666,-.218,1.101,1.101,1.101);
   part(tube,iron,0,5.666,-.322,1.048,.19,1.048,0,PI*.5);
   for(let i=0;i<7;i++)lamps.box(sun,(i-3)*.157,5.666,-.198,.084,1.395-.119*abs(i-3),.088);
   // A double layer of stitched cloth, sagging between cables at the eaves.
   function awning(u,w,width,length,roof){
     const a=u-width*.5,b=u+width*.5;
     for(const x of [a,b]){
       pot(iron,x,roof*.5-2,w,.064,roof+4.42,.064);
       block(x,w,.064,.064);
       pot(trim,x,roof+.213,w,.091,.119,.091);
       line(iron,x,roof,w,x,roof+1.01,w-length,.037)
     }
     const fabric=batch(root);
     function sail(p,q){
       return [a+p*width,roof+q-.79*p*(1-p)-.34*sin(PI*q)+.054*cos(p*PI*16),w-q*length]
     }
     for(let i=0;i<24;i++)for(let j=0;j<5;j++){
       const p=i/24,q=j/5;
       const dye=c.set(i===1||i===22?edge:cloth).multiplyScalar(.911+.126*sin(9*i)+.049*sin(i+5*j));
       fabric.sheet([sail(p,q),sail(p+1/24,q),sail(p+1/24,q+.2),sail(p,q+.2)],dye);
       if(!j){
         const r=sail(p,0),s=sail(p+1/24,0);
         const h=.231+.047*cos(i*2);
         const l=[r[0],r[1]-h,w-.04],k=[s[0],s[1]-h,w-.026];
         fabric.sheet([r,s,k,l],i%6?cloth:edge);
         fabric.line(edge,...l,...k,.009);
         if(i%3===0){
           fabric.line(bronze,...k,k[0],k[1]-.174,k[2],.008);
           fabric.orb(pale,k[0],k[1]-.148,k[2],.018,.024,.018)
         }
       }
     }
     for(const side of [a,b]){
       for(let j=0;j<5;j++)pot(j===3?bronze:0x825c3a,side,roof-.13-.041*j,w,.079,.046,.079);
       const direction=side===a?1:-1;
       line(0xb18759,side,roof-.49,w,side+direction*.47,roof-.015,w,.018)
     }
     const sailcloth=fabric.finish();
     canopies.push({origin,u,w,roof,side,width,length,g:sailcloth.geometry,rest:sailcloth.geometry.attributes.position.array.slice()})
   }
   const trim=0xe6a358;
   if(!east)awning(.043,2.26,6.84,3.79,4.09);
   awning(east?-6.9:7.9,2.88,5.79,5.1,east?4.19:4.6);
   // Pottery fermenters, copper tap and a crowded counter under the awning.
   const stall=east?-6.69:7.986,floor=land(stall,1.02);
   box(soil,stall,floor-.12,1.02,3.81,2.1,1.18);counter(stall,1.02,1.94,.61,floor+1.95);
   for(let k=0;k<5;k++)box(k===1?bronze:iron,stall,floor+.97,.542+k*.226,3.956,.13,.218);
   for(let i=0;i<7;i++){
     const x=stall-1.58+i*.515,r=.121+.09*rand(),dy=.164+.24*rand();
     orb(i%2?soil:plaster,x,floor+1.018+dy,.99,r,dy,r);
     pot(iron,x,floor+1.018+1.9*dy,.99,r*.62,.071,r*.62)
   }
   // A cord of warm lights also leads the eye in from the dark side of the ridge.
   let end;
   for(let i=0;i<=29;i++){
     const f=i/29,x=-11.4+22.6*f,y=6.153-2.022*sin(f*PI),z=2.8*sin(f*PI)-.66;
     if(end)line(iron,...end,x,y,z,.016);end=[x,y,z];
     if(i%2){
       line(iron,x,y,z,x,y-.267,z,.017);lamps.orb(i%4===1?0xff9f46:0xffe4a2,x,y-.337,z,.084,.127,.084)
     }
   }
   function pennant(u,h,w,length=4.13){
     pot(iron,u,h-3.7,w,.069,7.62,.069);
     pot(trim,u,h+.13,w,.103,.223,.103);
     const g=new T.PlaneGeometry(length,1.17,19,6);
     g.translate(-length*.5,-.67,0);
     const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:cloth,side:T.DoubleSide,roughness:.91}));
     mesh.position.set(u,h,w);mesh.castShadow=true;root.add(mesh);
     banners.push({mesh,original:g.attributes.position.array.slice(),side,origin})
   }
   pennant(-3.35,lintel+3.05,-2.22);
   pennant(-5.04,lintel+2.21,-2.19,3.31);
   if(east){
     // The collector faces the trade wind. Its shaft and twelve vanes
     // turn together, separate from the frame and the fixed intake pipe.
     const u=6.4,w=2.4,y=land(u,w),hub=y+6.38;
     for(const s of [-1,1]){
       line(iron,u+1.12*s,y-1,w-.68,u,hub,w-.68,.118);
       line(bronze,u+1.12*s,y-1,w-1.53,u,hub,w-.68,.107)
     }
     for(let i=0;i<7;i++)box(iron,u,y+1.16+i*.558,w-.77,1.8-.181*i,.06,.16);
     pot(bronze,u,y-.268,w,.95,2.39,.95);
     for(const j of [-.02,.35,.91])pot(iron,u,y+j,w,.977,.107,.977);
     block(u,w-.45,1.1,1.34);
     const wheel=group(root,u,hub,w),sails=batch(wheel);
     sails.part(arc,bronze,0,0,0,2.38,2.38,1.42);
     sails.part(arc,iron,0,0,0,1.27,1.27,1.11);
     for(let i=0;i<12;i++){
       const a=tau*i/12;
       sails.line(iron,0,0,0,2.4*cos(a),2.4*sin(a),0,.04);
       sails.sheet([[.66*cos(a),.66*sin(a),.02],[2.32*cos(a),2.32*sin(a),.03],[2.28*cos(a+.33),2.28*sin(a+.33),.27],[.75*cos(a+.25),.75*sin(a+.25),.11]],i%2?pale:plaster);
     }
     sails.orb(iron,0,0,0,.483,.483,.391);sails.orb(sun,0,0,.26,.248,.248,.184);
     sails.finish();turbines.push(wheel);
     // The collector feeds a downpipe, tap and sight glass. The stream
     // starts at the spout and reaches the neck before the level rises.
     const sill=y+.94;
     // A slotted drain returns spills to the cistern. Seat the flask
     // on the inner cast ring rather than a perfectly flat black disc.
     pot(iron,u,sill-.02,w,.418,.073,.418);
     for(const radius of [.264,.414,.623,.84])part(arc,bronze,u,sill+.009,w,radius,.142,radius,0,PI/2);
     for(let i=0;i<38;i++){
       const angle=i*tau/38;
       box(i%3?0x433c38:0x716259,u+.642*sin(angle),sill-.004,w+.642*cos(angle),.057,.018,.388,0,0,angle);
       if(i%3===0)pot(bronze,u+.898*sin(angle),sill,w+.898*cos(angle),.024,.029,.024)
     }
     line(bronze,u-.52,sill-.16,w-.29,u-.52,hub-.53,w-.29,.067);
     line(bronze,u-.52,sill+1.83,w-.29,u,sill+1.83,w,.066);
     pot(bronze,u,sill+1.734,w,.075,.219,.075);
     for(const a of [1.64,1.82])pot(iron,u,sill+a,w,.086,.044,.086);
     handle=group(root,u-.21,sill+1.83,w-.12);
     const valve=batch(handle);
     valve.pot(bronze,0,.089,0,.046,.178,.046);
     valve.box(0xa52812,0,.193,0,.39,.064,.102);valve.finish();
     flask=bottleGlass(root,u,sill+.014,w,.599);
     const glass=batch(root,light);glass.pot(0x8ee5fc,0,.134,0,.017,.266,.013);
     level=glass.finish();level.position.set(u,sill+.168,w+.204);
     const waterLight=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.64,depthWrite:false});
     const pour=batch(root,waterLight);
     const water=new T.CylinderGeometry(.018,.007,.952,12);
     pour.part(water,0x5898a7,0,-.476,0,1,1,1);
     pour.part(water,0xffe5b4,-.011,-.476,.009,.47,1,.54);
     pour.part(water,0xb0f4fd,.005,-.479,.009,.51,1,.56);
     water.dispose();
     for(let i=0;i<8;i++)pour.orb(i%3?0xc8fff9:0x8cd1d9,.031*sin(4*i),-.925+.017*sin(7*i),.026*cos(4*i),.006,.009,.006);
     stream=pour.finish();stream.position.set(u,sill+1.62,w)
   }else{
     tea=teaStand(root,-.8,.91,land(-.8,.91));counter(-.328,1.447,.417,.417,land(-.8,.91)+1.65);
   }
   yield;
   const display=waterWindow({T,root,east,batch,group,work,rock,lamps,worn,light,arc});
   if(east)cistern=display;else garden=display;
   face.finish().name='Outcrop';rock.finish();work.finish();lamps.finish();
   area.court?.light(root);
   yield;
   function person(id,name,u,w,walk=0){
     const rig=villager(T,id,false,false,cast),worldX=x+side*u,worldZ=z+side*w;
     if(id===2){
       const strap=group(rig.body,.16,.069,-.164),cord=batch(strap);
       const flask=bottleGlass(strap,.036,-.27,-.049,.192);
       flask.rotation.z=.113;
       cord.line(0xa66a3b,-.019,.02,.017,.018,-.077,-.047,.007);
       cord.line(0x66351c,.074,-.02,.038,.024,-.078,-.041,.008);
       cord.orb(bronze,.025,-.079,-.04,.031,.018,.029);
       cord.finish();strap.visible=false;rig.strap=strap
     }
     scene.add(rig.root);area.court?.light(rig.root);
     people.push({...rig,name,id,side,worldX,worldZ,walk,clock:id*1.97,site:origin,shadow:footprint()})
   }
   if(east){
     person(2,'Rafi',1.32,.46);
     person(4,'Nim',-7.12,6.63,4.46)
   }else{
     person(0,'Ama',-.8,.91);
     yield;
     person(1,'Stilgar',-3.99,1.231);
     person(3,'Tali',7.75,6.1,4.58)
   }
 }
 yield* refuge(steps,false);
 yield;
 yield* refuge(well,true);
 for(const g of [cube,tube,globe,arc,wire])g.dispose();
 function blocked(x,z,physical=true){
   if(abs(x-steps.x)>34&&abs(x-well.x)>34)return false;
   if(lockWall(x,z))return true;
   outer:for(const [u,w,a,b,hull] of bounds){
     const dx=x-u,dz=z-w;
     if(abs(dx)>=a||abs(dz)>=b)continue;
     if(hull)for(let i=0;i<hull.length;i++){
       if(dx*planes[i].x+dz*planes[i].z>hull[i])continue outer
     }
     return true
   }
   if(!physical)return false;
   for(const [u,w,a,b] of counters)if(abs(x-u)<a&&abs(z-w)<b)return true;
   return people.some(n=>n.started&&(n.root.position.x-x)**2+(n.root.position.z-z)**2<.17)
 }
 // Pull the lens up over a nearby shoulder instead of treating everyone
 // along the sightline as a wall that reaches above the camera.
 function shoulder(x,z){
   let level=-Infinity;
   for(const [u,w,a,b,top] of counters){
     const d=max(0,abs(x-u)-a,abs(z-w)-b);
     if(d<1.5)level=max(level,top-d*d*.56)
   }
   for(const person of people){
     if(!person.started)continue;
     const p=person.root.position;
     const d=(x-p.x)**2+(z-p.z)**2;
     if(d<4)level=max(level,p.y+2.06-.31*d)
   }
   return level
 }
 function update(dt,t,player,ride,carrier,tremor){
   near=null;
   const time=api.reduced?0:t,complete=api.has('water-run'),held=api.has('water-flask');
   if(complete&&hypot(player.x-steps.x,player.z-steps.z)>46&&hypot(player.x-well.x,player.z-well.z)>46)visiting=true;
   level.visible=!held;
   flask.visible=!complete;
   if(held&&!complete&&flask.parent!==carrier){
     carrier.add(flask);flask.scale.setScalar(.37);
     if(ride)flask.position.set(.328,1.061,.963);
     else flask.position.set(.236,.823,.224);
     flask.rotation.z=-.156
   }
   if(serving>0){serving+=dt;if(serving>3.46)serving=0}
   // The pour and its sound are the payoff even with camera motion off.
   tea.pose(serving,complete,t);
   if(fill>0&&fill<1)fill=min(1,fill+dt/1.51);
   const flow=Math.min(1,fill*9,(1-fill)*7);
   handle.rotation.y=flow*PI*.49;
   level.scale.y=max(.001,(fill-.09)/.91);
   stream.visible=flow>0&&!held;
   if(stream.visible){
     stream.scale.set(flow*(.89+.11*sin(time*39)),min(1,fill*13),flow);
     stream.rotation.y=.85*sin(time*19)+.411*cos(time*37)
   }
   if(watch&&(ride||abs(player.x-steps.x)>2.06||player.z>steps.z-2.83))watch=0;
   if(watch){
     const before=watch;
     watch+=dt;
     if(watering&&before<.67&&watch>=.67){
       api.remember('mint-watered');
       api.foley('drip')
     }
     if(watch>3.48)watch=0
   }
   const wet=api.has('mint-watered');
   if(wet&&hypot(player.x-steps.x,player.z-steps.z)>46)bloom=true;
   garden(time,watering?watch:0,wet,api.reduced,bloom);
   cistern(time,held?1:fill);
   const reach=ride?4.9:3.49;
   let limit=reach;
   if(!held&&hypot(player.x-bottle.x,player.z-bottle.z)<limit){near=bottle;limit=0}
   for(const fan of turbines)fan.rotation.z=-.48*time;
   if(!api.reduced)for(const {origin,u,w,roof,side,width,length,g,rest} of canopies){
     if(hypot(player.x-origin.x,player.z-origin.z)>31)continue;
     const pos=g.attributes.position;
     for(let i=0,j=0;i<pos.count;i++,j+=3){
       const x=rest[j],y=rest[j+1],z=rest[j+2];
       const slack=max(0,1-4*((x-u)/width)**2)*(1-(w-z)/length);
       const flap=max(0,roof-y-.17);
       const wave=time*3.51+side*(1.42*x-3.1*z);
       const gust=sin(wave)*.081+.039*cos(2.37*wave)+.021*cos(4*x-3*time);
       pos.setXYZ(i,x,y+gust*slack,z+flap*slack*(.213+gust*1.16)*side)
     }
     pos.needsUpdate=true;g.computeVertexNormals()
   }
   for(const {mesh,original,side,origin} of banners){
     if((api.reduced&&mesh.userData.ready)||hypot(player.x-origin.x,player.z-origin.z)>128)continue;
     mesh.userData.ready=true;
     const pos=mesh.geometry.attributes.position;
     for(let i=0;i<pos.count;i++){
       const u=original[i*3],v=original[i*3+1],a=u*2.11+time*3.4+v*.57;
       pos.setXYZ(i,u*side,v+u*(.091+.048*sin(a)),u*(.128*sin(a+.5)+.041*sin(a*2.53)))
     }
     pos.needsUpdate=true;mesh.geometry.computeVertexNormals()
   }
   for(const n of people){
     if(visiting&&n.id===2&&n.site===well){
       n.worldX=steps.x+3.43;n.worldZ=steps.z+3.91;n.strap.visible=true;
       n.side=1;n.started=false;n.site=steps
     }
     const {root,worldX,worldZ,side,walk,id}=n,p=root.position;
     root.visible=n.shadow.visible=hypot(player.x-worldX,player.z-worldZ)<45;
     if(!root.visible)continue;
     const old=n.clock;
     if(!api.reduced&&walk&&api.speaker!==n.name&&(!n.started||hypot(player.x-p.x,player.z-p.z)>max(4.41,reach)))n.clock+=dt*.26;
     const u=n.clock,tx=worldX+walk*sin(u),tz=worldZ+walk*.33*sin(u*2);
     const speed=n.started&&dt&&old!==u?hypot(tx-p.x,tz-p.z)/dt:0;
     if(!n.started||speed){
       p.set(tx,surfaceY(tx,tz),tz);n.started=true;
       const pos=n.shadow.geometry.attributes.position;
       n.shadow.position.copy(p);
       for(let i=0;i<pos.count;i++)pos.setY(i,.024+surfaceY(tx+pos.getX(i),tz+pos.getZ(i))-p.y);
       pos.needsUpdate=true
     }
     const dx=tx-player.x,dz=tz-player.z,range=hypot(dx,dz);
     const home=walk?atan2(-cos(u),-.66*cos(2*u)):id===2&&visiting?-1.85:side>0?PI:0;
     const direction=!id&&serving?-2.76:range<6.46&&!speed?atan2(dx,dz):home;
     const voice=api.mouth(n.name);
     n.pose(dt,time+id,speed,direction,range<5?.67:0,voice);
     if(range<13){
       const quake=tremor?max(0,1-hypot(tx-tremor.x,tz-tremor.z)/89)*tremor.power:0;
       n.perform(dt,api.spokenTime?.(n.name)??-1,api.spokenLine,voice,quake,api.reduced)
     }
     if(!id&&serving)tea.hand(n);
     if(n.drape&&range<13)n.drape(dt,time);
     if(n.strap)n.strap.rotation.z=.07*sin(time*1.84)+.062*n.root.rotation.z;
     if(range<limit){near=n;limit=range}
   }
   if(!ride&&abs(player.x-steps.x)<2.06&&player.z<steps.z-2.83&&player.z>steps.z-4.38)near=mint;
   if(!near||serving||api.speaking||watch)return '';
   if(near===mint)return complete&&!wet?'Water the mint':'Check the mint';
   if(near===bottle)return !fill?'Fill the blue flask':fill<1?'':'Take the blue flask';
   if(near.id===0&&held&&!complete)return 'Give Ama her flask';
   return 'Talk to '+near.name
 }
 function use(){
   if(!near)return false;
   if(serving||api.speaking||watch)return true;
   if(near===mint){
     watering=api.has('water-run')&&!api.has('mint-watered');
     watch=.001;
     if(watering){
       api.foley('spigot');
       if(api.reduced){api.remember('mint-watered');api.foley('drip');watch=.67}
     }else if(!api.has('water-run'))api.note('The leaves are dry. Ama needs her flask.',2.98);
     return true
   }
   if(near===bottle){
     if(fill<1){
       if(!fill){fill=.001;api.foley('fillFlask')}
       return true
     }
     api.foley('stopper');
     api.discover('water-flask','You picked up Ama’s flask.');
     api.read({title:'A blue flask',kicker:'Saltwell',body:'Someone’s scratched a note into the lid. “If you’re reading this, Rafi, I still want my flask back. Ama, Red Steps.”',button:'Find Ama',run:()=>api.route(steps.name)});
     return true
   }
   const {id,name,site}=near,done=api.has('water-run'),held=api.has('water-flask');
   const say=(body,button,run)=>api.speak(name,body,button,run,false,'',button?.19:0);
   if(!id&&held&&!done){
     say('He filled it up. I might forgive him after all. How do you take your tea?','Strong, thanks',()=>{
       serving=.001;tea.sound('tea');
       api.discover('water-run','Ama poured you a cup of mint tea. The kettle’s always on at Red Steps.')
     })
   }else if((id===0||id===2)&&!held){
     const line=id===0?'Rafi borrowed my blue flask for a ten-minute walk. That was last winter. Can you fetch it from the windmill at Saltwell?':'You know that blue flask under the windmill? I’ve been meaning to take it back to Ama. If she asks, I left yesterday.';
     say(line,'Mark the flask',()=>{
       if(!api.has('water-errand'))api.discover('water-errand','Look for the blue flask at Saltwell.');
       api.route(bottle.name)
     })
   }else if(id===2&&!done)say('Ten minutes, I said. In fairness, I didn’t say which ten.','Find Ama',()=>api.route(steps.name));
   else say([
     visiting?'Strong, wasn’t it? I left the leaves in.':'There’s mint tea on the table. Pull up a seat.',
     'Stand here at dawn and you can hear the sand sing. I come in an hour early for it.',
     'She made you tea? I got a lecture.',
     'I carry the post to Saltwell. Rafi’s asked me to take one small parcel back for him every day since winter.',
     'One turn of that wheel gives us a drop of water. On a windy day we do the washing.'
   ][id]);
   return true
 }
 return {blocked,update,use,rockTop,shoulder,
   get checking(){return watch>0},
   leave(){watch=0;serving=0;near=null;if(fill<1)fill=0},
   figure:people[0].root,
   get host(){return people[0].root.position},
   get pouring(){return min(1,serving*1.86)},
   speaker:name=>people.find(n=>n.name===name)?.root.position,
   get filling(){return near===bottle&&fill>0&&!api.has('water-flask')},
   get focus(){
     if(near===mint)return mint;
     if(!near||near===bottle)return this.filling?{name:bottle.name,pump:true,x:pump.x,y:pump.y,z:pump.z}:null;
     const {name,root}=near;
     return {name,x:root.position.x,y:root.position.y,z:root.position.z,height:1.677*root.scale.y}
   },
   get points(){
   return api.has('water-errand')&&!api.has('water-flask')?[steps,well,bottle]:[steps,well]
 }}
}
