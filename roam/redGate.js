import {masonry,sign,lamp} from './civic.js';
import {floor} from './riverWalk.js';
import {gate,littleBourke} from './tramStreets.js';

const {PI,sin,cos}=Math;
const limestone=0xbba183,lintel=0xa79070,onyx=0x443430,ochre=0x954329;
const gold=0xfbc361,red=0xb62c1a,paint=0x8f2219,verdigris=0x07736c,indigo=0x1a3342;
const base=0x807365,blue=0x234861,white=0xe9d2a7,slate=0x352c2c;
const glow=lamp+0xff5221;

export function lanternSwing(time,index,reduced=false){
 if(reduced)return [0,0];
 const phase=index*1.37+.42;
 const gust=.72+.28*sin(time*.41+index*.53);
 return [
   (.052*sin(time*1.34+phase)+.021*sin(time*2.63+phase*1.7))*gust,
   (.041*cos(time*1.12+phase*1.2)+.016*sin(time*2.17+phase))*gust
 ]
}

function hangingLanterns(T,scene,mat){
 const form=masonry(T,new T.Group(),mat),{turn,bar}=form;
 // Pivot at the cord attachment so breeze sway swings like a pendulum.
 bar(0,0,0,0,-.46,0,.016,onyx,4);
 turn(0,-.84,0,[[-.38,.09],[-.34,.145],[-.29,.14],[-.23,.25,lamp+0xeb3710],[-.12,.33,lamp+0xff4b18],
   [0,.355,lamp+0xff3c12],[.13,.33,lamp+0xff541b],[.24,.23,lamp+0xd62b0c],[.3,.14,red],[.34,.155],[.38,.13]],gold,10);
 bar(0,-1.18,0,0,-1.31,0,.042,gold,5);
 for(const s of [-1,1])bar(s*.085,-1.21,0,s*.058,-1.56,0,.019,red,4,.041);
 const anchors=[
   ...[[-2.52,7.42],[-1.26,7.42],[0,7.42],[1.26,7.42],[2.52,7.42]].map(([z,y])=>[gate,floor+y,littleBourke+z]),
   [gate-.62,floor+6.94,littleBourke-3.741],[gate-.62,floor+6.94,littleBourke+3.741]
 ];
 const mesh=new T.InstancedMesh(form.finish(false).geometry,mat,anchors.length);
 mesh.castShadow=false;mesh.receiveShadow=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(mesh);
 const pivot=new T.Object3D();
 let swayed=true;
 function place(time,reduced){
   for(let i=0;i<anchors.length;i++){
     const [x,y,z]=anchors[i],[rx,rz]=lanternSwing(time,i,reduced);
     pivot.position.set(x,y,z);pivot.rotation.set(rx,0,rz,'XYZ');
     pivot.updateMatrix();mesh.setMatrixAt(i,pivot.matrix)
   }
   mesh.instanceMatrix.needsUpdate=true;
   swayed=!reduced
 }
 place(0,true);
 return (time,p,reduced=false)=>{
   if(reduced){if(swayed)place(0,true);return}
   if(p&&(p.x-gate)**2+(p.z-littleBourke)**2>110*110)return;
   place(time,false)
 }
}

function ridge(m){
 const {bar,box,face}=m;
 box(0,10.724,0,7.483,.312,2.014,paint);
 for(let i=-14;i<=14;i++){
   box(i*.256,10.931,0,.114,.198,2.445,indigo);
   for(const s of [-1,1])box(i*.256,10.936,s*1.228,.093,.116,.035,gold)
 }
 box(0,11.083,0,7.563,.192,2.573,onyx);
 for(const side of [-1,1]){
   const p=(x,f)=>[x,11.961-.839*f+.134*f*f+.168*(x/3.831)**4,f*side*1.435];
   for(let i=-17;i<17;i++){
     const x=i*.224;
     face(p(x,0),p(x,1),p(x+.224,1),p(x+.224,0),i%3?ochre:0xb95a28);
     bar(...p(x,0),...p(x,1),.091,i%3===0?0xee9333:0xca7327,6);
     bar(...p(x,.998),...p(x,1.031),.087,gold,6);
     bar(...p(x,1),...p(x+.224,1),.113,0xaf5522,4);
     bar(...p(x,0),...p(x+.224,0),.134,0xf19b3b,6)
   }
 }
}

function braces(m){
 const {box}=m;
 for(let j=-2;j<=2;j++){
   const x=1.486*j;
   for(let i=0;i<4;i++){
     const y=9.662+.254*i;
     box(x,y,0,.285+.319*i,.144,.59+.252*i,0xc48738);
     for(let k=0;k<i+1;k++){
       const a=x+(k-i*.5)*.359;
       box(a,y+.127,0,.167,.187,.658+.263*i,red);
       for(const side of [-1,1])box(a,y+.116,side*(.342+.132*i),.178,.152,.161,gold)
     }
   }
 }
}
function mosaic(m,y,h,z){
 const {box,bar}=m;
 box(0,y,z,7.109,h,.383,indigo);
 for(const side of [-1,1]){
   box(0,y+side*h*.454,z,7.138,.073,.447,0x097568);
   box(0,y+side*h*.39,z,7.124,.051,.46,white)
 }
 for(let j=-4;j<=4;j++){
   const x=j*.762;
   if(j===0)box(0,y,z+.19,1.991,.367,.139,verdigris);
   if(Math.abs(j)<2)continue;
   box(x,y,z+.177,.609,h*.619,.069,blue);
   for(let s=0;s<4;s++){
     const A=s*PI*.5;
     bar(x+.286*cos(A),y+h*.31*sin(A),z+.245,x-.286*sin(A),y+h*.31*cos(A),z+.245,.037,white,4);
     bar(x+.178*cos(A),y+h*.216*sin(A),z+.249,x-.178*sin(A),y+h*.216*cos(A),z+.249,.056,verdigris,4)
   }
 }
}

function marker(T,scene,side){
 const x=gate-.479,z=littleBourke+side*3.741;
 sign(T,scene,x,15.182,z,.635,4.513,-PI/2,(c,w,h)=>{
   c.fillStyle='#b72821';c.fillRect(0,0,w,h);
   c.strokeStyle='#e59e45';c.lineWidth=3;c.strokeRect(5,4,w-10,h-8);
   c.font='bold 58px "PingFang TC",serif';c.textAlign='center';c.fillStyle='#ffdf73';
   Array.from('墨爾本').forEach((v,i)=>c.fillText(v,w/2,68+68*i));
   c.save();c.translate(w/2,h*.657);c.rotate(PI*.5);
   c.font='bold 44px Georgia';c.fillText('Melbourne',0,14);c.restore();
   for(let i=0;i<8;i++){
     c.translate(w/2,h*.896);c.rotate(i*PI/4);
     c.beginPath();c.moveTo(0,0);c.lineTo(-5,-18);c.lineTo(0,-34);c.lineTo(5,-18);c.fill();
     c.setTransform(1,0,0,1,0,0)
   }
 },72)
}
export function redGate(T,scene,mat){
 const m=masonry(T,scene,mat),{box,turn,bar,at}=m;
 at(gate,floor,littleBourke,-PI*.5);
 for(const s of [-1,1]){
   const x=s*3.741;
   box(x,5.937,0,.831,11.874,.831,limestone);
   box(x,4.397,.265,.862,6.721,.37,red);
   box(x,3.936,0,1.099,7.883,.524,red);
   for(const [y,h,d,ink] of [[.152,.337,1.721,base],[.393,.203,1.426,lintel],
     [.817,.673,1.203,limestone],[1.166,.133,1.294,lintel],[1.423,.327,1.017,base],
     [11.731,.348,1.03,lintel],[12.031,.318,.873,base],[12.247,.137,1.016,limestone]]){
     box(x,y,0,d,h,d,ink)
   }
   for(const k of [-1,1]){
     const u=x+.385*k;
     box(u,6.59,.416,.046,10.05,.035,lintel);
     box(x,5.143,.391*k,.774,7.023,.116,paint)
   }
   marker(T,scene,s);
   // A seated stone guardian faces along the street.
   turn(x,12.31,0,[[0,.333],[.169,.408],[.372,.379],[.549,.233],[.794,.268]],base,10,.79);
   turn(x,12.873,.16,[[0,.241],[.206,.302],[.341,.273],[.412,.117],[.426,0]],lintel,9);
   for(const k of [-1,1]){
     bar(x+k*.152,12.328,.256,x+k*.147,12.894,.177,.089,base,6,.12);
     box(x+k*.094,13.094,.381,.05,.065,.087,onyx)
   }
   // Short iron brackets beside the outer pillars for the flanking lanterns.
   bar(x,6.94,.41,x,6.94,.66,.024,onyx,5);
   bar(x,6.74,.41,x,6.94,.62,.019,gold,4)
 }
 box(0,7.809,0,7.038,.797,.676,paint);
 box(0,9.067,0,7.186,.973,.759,paint);
 braces(m);ridge(m);
 for(const side of [-1,1]){
   const yaw=PI*.5*side;
   at(gate,floor,littleBourke,yaw);
   mosaic(m,7.823,.673,.311);
   mosaic(m,9.027,.913,.381);
   for(let k=-3;k<=3;k++){
     box(k*1.046,8.429,0,.149,.477,.586,red);
     box(k*1.046,7.366,.303,.11,.088,.114,glow)
   }
   sign(T,scene,gate+.727*side,19.512,littleBourke,2.466,.618,yaw,(c,w,h)=>{
     c.fillStyle='#15333c';c.fillRect(0,0,w,h);c.strokeStyle='#d9b05e';c.lineWidth=3;
     c.strokeRect(4,4,w-8,h-8);c.fillStyle='#ffd788';c.font='bold 40px "PingFang TC",serif';c.textAlign='center';
     c.fillText('唐  人  街',w/2,h*.71)
   },256)
 }
 m.finish();
 return hangingLanterns(T,scene,mat)
}
