import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {scenery} from './boardwalk.js';
import {floor,start,tread,riser,steps,top,consignment,tables,racks,packers} from './packingFloor.js';
import {packingPaint} from './packingLight.js';

const {PI,cos,sin}=Math;
const wine=0x6e2525,brick=0xb06b4e,white=0xe5dcc7,peach=0xf6bd79,oak=0x9e654a;
const teal=0x396464,dark=0x20242a,iron=0x525253,aluminium=0x97a1a2;
const colours=[0xc19165,0x91654c,0xb7865a,0xb89268,0x8e664e];

// Work in floor metres, including the opening through the concrete slab.
export function packingRoom(T,room,lights,steel){
 const basement=new T.Group();room.add(basement);basement.position.y=floor;
 const paint=packingPaint(T,lights,steel);
 const {box,rod,oval,sign,finish,tube}=scenery(T,basement,paint);
 const bulbs=scenery(T,basement);
 const tilt=top-floor;

 // Split landing. The left rack stays where it was in the shop.
 box(-.42,tilt-.072,-6,2.47,.144,2.082,0x738188);
 box(3.03,tilt+2.98,-6,9.79,.16,2.16,iron);
 box(7.912,3.48,-5.997,.123,7.2,2.38,teal);
 box(3.113,3.45,-7.164,9.69,7.14,.148,brick);
 box(3.113,tilt+2.676,-7.027,9.69,.062,.085,iron);
 // Clear the doorways at the top and bottom by splitting the inner wall.
 box(-.435,1.675,-4.998,12.178,3.486,.094,brick);
 box(3.384,5.31,-4.998,4.314,3.72,.094,brick);
 box(-1.55,5.31,-4.998,.628,3.72,.094,brick);
 box(6.681,5.127,-4.998,2.44,4.118,.094,brick);
 box(.015,6.909,-4.998,2.632,.562,.094,iron);
 const stepHeight=x=>tilt-Math.max(0,Math.min(steps,(x-start)/tread))*riser;
 for(let i=0;i<steps;i++){
   const x=start+tread*(.5+i),y=tilt-riser*(i+1);
   box(x,y-.164,-6,tread+.002,.327,2.058,0x837777);
   box(x-tread*.5+.026,y-.007,-6,.056,.015,2.02,i%7===0?peach:aluminium);
   box(x-tread*.5+.054,y+.002,-6,.022,.004,2.02,dark);
   for(const side of [-1,1])box(x,y-.101,-6+side*.957,tread,.294,.071,teal);
 }
 // The soffit drops with the flight. Riveted covers protect the conduits
 // where the run passes under the back wall of the café.
 for(let i=0;i<steps;i+=3){
   const x=start+tread*(1.5+i),y=stepHeight(x)+2.832;
   box(x,y,-6,.956,.113,2.204,0x515252,-.642);
   box(x-.343,y+.187,-6,.073,.093,2.16,iron,-.642);
   for(const z of [-5.23,-6.76])box(x-.343,y+.126,z,.043,.047,.046,aluminium)
 }
 box(7.04,2.826,-6,1.94,.148,2.184,0x515252);
 for(const z of [-6.934,-5.064]){
   const tint=z< -6?peach:iron;
   for(const x of [1.16,2.57,4.02,5.65]){
     const y=stepHeight(x);
     rod(x,y+.84,z,x,y+.84,z+(z< -6?-.131:.111),.047,dark);
     box(x,y+.84,z,.084,.083,.099,iron)
   }
   rod(.79,tilt+.84,z,6.17,.84,z,.06,tint);
   rod(.79,tilt+.84,z,.56,tilt+.84,z,.064,tint);
   rod(6.17,.84,z,6.4,.84,z,.064,tint)
 }
 for(let j=0;j<4;j++){
   const y=6.64-.081*j;
   box(3.067,y,-6.891,9.51,.051,.045,j===1?wine:iron);
   box(7.447,(y+1.65)/2,-6.89+j*.076,.057,y-1.65,.047,j===1?wine:iron)
 }
 for(let i=0;i<10;i++){
   const x=-1.07+.904*i;
   box(x,6.53,-6.891,.027,.354,.074,aluminium)
 }
 for(const [x,y] of [[2.81,4.64],[6.76,2.46]]){
   box(x,y,-7.031,.397,.529,.112,iron);
   bulbs.oval(x,y,-6.933,.126,.206,.099,0xffb56f);
   for(const k of [-1,0,1]){
     box(x+.071*k,y,-6.831,.009,.445,.012,dark);
     box(x,y+.116*k,-6.829,.343,.01,.012,dark)
   }
 }
 box(.012,tilt+1.85,-7.05,1.392,.527,.076,iron);
 sign(.012,tilt+1.85,-6.994,1.342,.466,'PACKING  →','#401a20','#ffdba3');
 sign(-.858,tilt+.932,-7.052,.633,.374,'B1','#172228','#9ad2ce');
 for(let i=-1;i<=1;i++)box(.038+i*.072,tilt+.58,-7.032,.037,1.16,.052,iron);

 // A low warehouse ceiling with double beams, chilled lines and valves.
 box(.649,-.103,-1.12,14.59,.206,12.03,0x8a8480);
 box(.667,3.45,-.039,14.69,.16,9.92,0x665c52);
 box(.667,1.7,4.931,14.62,3.6,.18,0x875443);
 box(7.951,1.68,-.141,.19,3.63,10.14,0x785b50);
 box(-6.596,1.7,0,.18,3.61,10.12,brick);
 for(const x of [-6.49,7.83]){
   box(x,.581,-.034,.048,1.163,9.899,teal);
   box(x,1.182,-.034,.064,.067,9.899,white);
   box(x,.109,-.034,.135,.216,9.899,dark)
 }
 for(const z of [-4.88,4.78]){
   const left=z<0?-.438:.681;
   box(left,.556,z,z<0?12.06:14.36,1.112,.07,teal);
   box(left,1.174,z,z<0?12.06:14.36,.057,.075,white);
   box(left,.121,z,z<0?12.06:14.36,.221,.127,dark)
 }
 for(let j=0;j<19;j++){
   const z=-4.663+j*.51;
   box(.63,3.326,z,14.58,.141,.079,0x5e4936);
   if(j%6===3)box(.647,3.154,z,14.58,.22,.181,iron);
 }
 for(const x of [-5.846,-5.719,1.333,1.503,1.881,5.58]){
   const size=x===1.881?.21:x===1.503?.079:.057;
   box(x,2.889,.03,size,size,9.789,x>1.5?aluminium:wine);
   for(let i=-4;i<5;i++)box(x,2.889,i,size+.028,size+.024,.042,dark);
   box(x,1.564,4.442,size,2.65,size,iron)
 }
 for(const z of [-3.86,-.88,1.929,4.44]){
   box(1.614,2.713,z,1.012,.034,.051,dark);
   for(const x of [1.128,2.098])box(x,2.945,z,.023,.454,.026,iron)
 }
 // Afternoon light down through the three pavement grilles.
 for(const z of [-3.22,0,3.22]){
   box(-6.423,2.72,z,.16,1.024,2.544,dark);
   bulbs.box(-6.328,2.723,z,.04,.832,2.337,0xffdaa3);
   for(const j of [-1,0,1])box(-6.26,2.702+.426*j,z,.084,.059,2.412,iron);
   for(const j of [-1.17,-.51,.51,1.17])box(-6.26,2.72,z+j,.124,.957,.065,dark);
   box(-6.268,2.227,z,.423,.093,2.591,aluminium)
 }
 // Conduit, fuse cabinet and the old trolley marks on the opposite wall.
 for(const x of [-3.378,-.284,3.483]){
   box(x,1.716,-4.788,.243,3.418,.222,0x726859);
   box(x,.52,-4.65,.321,1.04,.102,teal);
   box(x,1.047,-4.638,.341,.049,.132,peach);
   box(x,2.945,-4.751,.335,.071,.316,iron)
 }
 for(const x of [-.907,-.761,-.617]){
   box(x,2.638,-4.756,.053,1.574,.061,iron);
   for(const y of [2.292,2.927])box(x,y,-4.756,.09,.041,.095,aluminium)
 }
 box(-.786,1.579,-4.736,.678,.855,.161,iron);
 box(-.796,1.579,-4.635,.615,.786,.058,0x878774);
 for(let i=0;i<7;i++)box(-.918,1.671+.034*i,-4.6,.226,.012,.026,dark);
 box(-.595,1.492,-4.585,.052,.193,.065,dark);
 bulbs.box(-.68,1.674,-4.58,.042,.047,.024,0xf89234);
 for(const x of [5.546,7.726]){
   box(x,1.367,-4.905,.17,2.744,.197,iron);
   box(x,.494,-4.755,.192,.978,.12,peach);
   for(let i=0;i<5;i++)box(x,.093+.192*i,-4.686,.242,.079,.028,dark,-.46)
 }
 box(6.629,2.783,-4.898,2.344,.205,.204,dark);
 box(6.671,2.637,-4.59,.791,.127,.281,iron);
 bulbs.box(6.671,2.546,-4.59,.753,.071,.237,0xff8054);
 sign(7.801,1.71,-3.255,1.497,.518,'←  SHOP','#2e2827','#f7e2a2',-PI/2);
 for(const s of [-1,1]){
   box(4.265+s*.609,2.902,-.663,.026,.58,.034,iron);
   box(4.265,2.647,-.663+.094*s,1.701,.058,.059,iron)
 }
 box(4.265,2.695,-.663,1.773,.086,.316,dark);
 bulbs.box(4.265,2.642,-.663,1.592,.065,.139,0xffdab4);
 // Shelves, returned crates and packing slips.
 let seed=349;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stock=[];
 function carton(x,y,z,w,h,d,a,colour){
   stock.push({x,y,z,w,h,d,a,colour})
 }
 for(const [x,z,w,l] of racks){
   const side=l>w,n=Math.floor(Math.max(w,l)/.886),span=Math.max(w,l)/n;
   for(const s of [-1,1])for(const g of [-1,1])
     box(x+s*(w/2-.055),1.104,z+g*(l/2-.044),.068,2.193,.068,teal);
   for(let i=0;i<4;i++){
     const y=.129+i*.586;
     box(x,y,z,w,.053,l,iron);
     box(x,y+.005,z,w+.014,.046,l+.03,0xab4921);
     for(let k=-1;k<=1;k++){
       const offset=k*(side?l:w)*.351;
       box(x+(side?0:offset),y,z+(side?offset:0),.044,.088,.044,dark);
       box(x+(side?Math.sign(-x)*w*.5:offset),y,z+(side?offset:-l*.5),side?.026:.242,.041,side?.242:.044,white)
     }
     for(let j=0;j<n;j++){
       const p=(j-(n-1)*.5)*span;
       if(rand()<.136)continue;
       const h=.184+rand()*.32;
       const size=span*(.62+.196*rand());
       carton(x+(side?0:p),y+.032,z+(side?p:0),size,h,.64,(side?Math.sign(-x)*PI/2:PI)+.163*(rand()-.5),colours[(i+j)%5])
     }
   }
 }

 // An old door, still bolted from this side, opposite the foot of the stair.
 box(5.91,1.16,4.777,1.51,2.32,.12,dark);
 box(5.91,1.116,4.676,1.37,2.22,.093,wine);
 for(const z of [4.546,4.59])box(5.91,1.08,z,1.215,.064,.063,aluminium);
 for(const x of [5.405,6.411])box(x,1.118,4.624,.057,.226,.217,iron);
 bulbs.box(5.923,2.491,4.69,.634,.096,.126,0xff613d);
 for(const [i,[x,z,w,d]] of tables.entries()){
   box(x,.864,z,w,.094,d,0xadb4ae);
   box(x,.797,z,w+.024,.082,d+.024,iron);
   for(const side of [-1,1]){
     box(x,.87,z+side*d*.5,w+.014,.048,.029,aluminium);
     for(let b=-w*.5+.11;b<w*.5;b+=.506)oval(x+b,.871,z+side*(d*.5+.016),.013,.013,.006,iron)
   }
   box(x,.331,z,w-.16,.07,d-.196,iron);
   for(const s of [-1,1])for(const j of [-1,1]){
     const a=x+s*(w*.5-.093),b=z+j*(d*.5-.088);
     box(a,.423,b,.073,.802,.073,aluminium);
     box(a,.042,b,.138,.084,.138,dark)
   }
   for(let j=0;j<Math.floor(w/.59);j++){
     const a=x+j*.577-w/2+.322;
     if(j%4!==1)carton(a,.373,z,.493,.342,.64,.081*(rand()-.5),colours[(j+2)%5]);
     for(let k=0;k<1+Math.floor(rand()*3);k++){
       if(Math.abs(a-packers[i][0])<.61)break;
       carton(a,.912+k*.106,z-.31,.417,.106,.338,rand()*.097,0xba6575)
     }
     if(j%3===1)box(a,.923,z+.349,.289,.008,.38,white,0,.24*rand())
   }
   for(const s of [-1,1]){
     box(x+s*.809,2.81,z,.022,.671,.022,iron);
     box(x,2.54,z+s*.081,1.816,.152,.069,dark)
   }
   box(x,2.602,z,1.938,.092,.394,0x6c6a66);
   bulbs.box(x,2.506,z,1.823,.048,.274,i===2?0xff7940:0xdcfffc)
 }
 freight(T,basement,stock,lights,steel);
 const {x,z}=consignment;
 box(x,.353,z,1.267,.692,1.1,wine);
 box(x,.728,z,1.306,.084,1.14,dark);
 for(const s of [-1,1]){
   box(x+s*.62,.406,z,.074,.071,1.131,peach);
   box(x,.408,z+s*.542,1.284,.078,.067,peach)
 }
 sign(x+.642,.388,z,.868,.289,'DAYDREAM','#612633','#f7d399',PI/2);
 for(const s of [-1,1]){
   for(const j of [-1,1]){
     box(x+j*.614,.364,z+s*.538,.086,.712,.072,iron);
     box(x+j*.616,.728,z+s*.546,.094,.105,.097,aluminium);
     for(const y of [.103,.593])oval(x+j*.662,y,z+s*.536,.011,.021,.022,aluminium)
   }
   box(x,.703,z+s*.561,.243,.143,.036,aluminium);
   box(x,.685,z+s*.583,.159,.064,.026,iron);
   tube(x-.073,.675,z+s*.601,x+.073,.675,z+s*.601,.027,peach)
 }
 box(x,3.31,z,.412,.101,.343,iron);
 finish();bulbs.finish();
 const pendant=fixture(T,basement,paint,lights.pendant.value);
 return {basement,pendant}
}

function freight(T,room,stock,lights,steel){
 const canvas=document.createElement('canvas');canvas.width=192;canvas.height=104;
 const c=canvas.getContext('2d');
 c.fillStyle='#f4edd3';c.fillRect(0,0,192,104);c.fillStyle='#402c24';
 c.font='900 23px sans-serif';c.fillText('AFTERGLOW',7,26);
 c.font='bold 14px monospace';c.fillText('OCEAN DR   /   B1',9,47);
 c.fillRect(8,55,173,2);
 for(let i=9;i<179;i+=7)c.fillRect(i,63,1+(i*13%5),31);
 const label=new T.CanvasTexture(canvas);label.colorSpace=T.SRGBColorSpace;
 const boxes=new T.InstancedMesh(new RoundedBoxGeometry(1,1,1,1,.045),packingPaint(T,lights,steel,label),stock.length);
 const ink=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x140c08});
 ink.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 parcelShade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     parcelShade=uv-.5;
     #include <begin_vertex>`);
   shader.fragmentShader='varying vec2 parcelShade;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     vec2 d=max(abs(parcelShade)-.336,0.);
     diffuseColor.a=.71*(1.-smoothstep(.023,.16,length(d)));
   `)
 };
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(),ink,stock.length);
 const item=new T.Object3D(),tone=new T.Color();
 stock.forEach(({x,y,z,w,h,d,a,colour},i)=>{
   item.position.set(x,y+h*.5,z);item.rotation.set(0,a,0,'YXZ');
   item.scale.set(w,h,d);item.updateMatrix();boxes.setMatrixAt(i,item.matrix);boxes.setColorAt(i,tone.setHex(colour));
   item.position.set(x+.008,y-.001,z);item.rotation.x=-PI/2;
   item.scale.set(w*1.204,d*1.231,1);item.updateMatrix();shadow.setMatrixAt(i,item.matrix)
 });
 room.add(boxes,shadow)
}

function fixture(T,parent,paint,bulb){
 const {x,z}=consignment;
 const joint=new T.Group();joint.position.set(x,3.294,z);parent.add(joint);
 const steel=scenery(T,joint,paint),glass=scenery(T,joint);
 steel.tube(0,0,0,0,-1.113,0,.027,dark);
 for(const [y,r,h,c] of [[-.873,.051,.192,iron],[-.968,.101,.048,aluminium],[-1.026,.157,.091,wine],[-1.146,.393,.053,iron],[-1.173,.391,.017,peach]])
   steel.tube(0,y-h*.5,0,0,y+h*.5,0,r*2,c);
 for(let j=0;j<28;j++){
   const a=j*2*PI/28;
   steel.box(Math.sin(a)*.259,-1.077,Math.cos(a)*.259,.089,.021,.299,wine,0,a,.384)
 }
 glass.oval(0,-1.181,0,.307,.072,.307,0xffe2a4);
 steel.finish();glass.finish();
 let swing=0,velocity=0;
 function pendant(dt,still,impulse=0){
   velocity+=impulse;
   const h=Math.min(dt,.05);
   velocity-=(8.23*swing+1.42*velocity)*h;swing+=velocity*h;
   if(still||Math.abs(velocity)+Math.abs(swing)<.0001)swing=velocity=0;
   joint.rotation.set(swing*.41,0,swing);
   bulb.set(0,-1.282,0).applyQuaternion(joint.quaternion).add(joint.position)
 }
 pendant(0,false);
 return pendant
}
