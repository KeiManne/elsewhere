import {pinned,fabric,bareWrist,armPose} from './houseShift.js';
import {portrait} from './housePortrait.js';

const {PI,sin,cos,abs,min,max}=Math;
const clamp=x=>min(1,max(0,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};
const linen=0x82acc9,sea=0x214449,seam=0xb4916d,strap=0x783e23,trim=0x533222,brass=0xd1934b;

// The straps run from the ties on the back over the shoulders. Sample
// the same pleats for the seams, pocket and brass snaps as for the bib.
function apron(T,body,{p,c,index},{cord,cut,oval,box}){
 const tint=new T.Color(),w=32,h=40;
 function depth(x,y){
   const tension=ease((.543-y)*7);
   return -.139-.047*tension+.011*ease((.367-y)*7)+1.587*x*x+
     (.0047*sin(81*x+2*sin(6*y)+.385)+.0027*sin(142*x+19*y)+.0021*cos(71*y+20*x))*(1.23-.79*tension)
 }
 const width=y=>.127+.082*ease((.339-y)*7)+.009*ease((.113-y)*8);
 function bib(u,v){
   const y=.491-.743*v-.019*(1-u*u)*ease((.45-v)*5);
   const x=width(y)*u;
   return [x,y,depth(x,y)]
 }
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const u=2*i/w-1,v=j/h,[x,y,z]=bib(u,v);
   const n=p.length/3;
   p.push(x,y,z);
   tint.set(!i||i===w||!j||j===h?0x385051:sea);
   const value=.94+.092*sin(54*y+67*x)-.46*ease((.232-y)*15)-.25*ease((y-.419)*19);
   c.push(tint.r*value,tint.g*value,tint.b*value);
   if(i&&j)index.push(n-w-2,n-w-1,n,n-w-2,n,n-1)
 }
 // Follow the hollow above her collarbone, including the T-shirt below
 // the ribbed band. A straight top edge would poke up inside the neck.
 const neck=p.length;
 for(let k=0;k<neck;k+=3){
   if(c[k+2]<=c[k]||p[k+1]<.553)continue;
   const drop=ease((p[k+1]-.553)*19)*ease((.151-abs(p[k]))/.089);
   p[k+1]-=drop*(.005+.017*ease(-p[k+2]*11.4))
 }
 cut(body,linen,[[.598,.044,.054,-.002,0,0x694834],[.612,.053,.067,-.002,0,0x4f6879],
   [.614,.059,.071,-.002],[.613,.063,.076,-.002],[.609,.072,.079,-.003],
   [.604,.082,.084,-.003],[.603,.082,.085,-.003,0,0x547788],[.601,.085,.086,-.003],
   [.6,.09,.087,-.003],[.596,.099,.092,-.003],[.59,.113,.099,-.002],[.578,.124,.1,-.002],[.564,.143,.093,-.002]],.002,54);
 for(let k=neck;k<p.length;k+=3){
   const fall=ease(-p[k+2]*11.4);
   const edge=ease((p[k+1]-.578)*40);
   p[k+2]-=.005*edge*fall;
   p[k+1]+=.004*edge;
   p[k+1]-=fall*(.016+.008*cos(24*p[k]));
   p[k+2]-=.015*fall
 }
 // Sun-bleached tapes secure the bib. The gap inside each eyelet
 // follows the shoulder rather than being printed on the fabric.
 for(const s of [-1,1]){
   const x=s*.101,y=.464,z=depth(x,y)-.003;
   const path=[[x,y,z],[s*.113,.499,-.143],[s*.12,.534,-.115],[s*.12,.556,-.101],
     [s*.119,.577,-.083],[s*.117,.59,-.054],[s*.115,.599,-.022],[s*.115,.60,.008],
     [s*.117,.595,.042],[s*.119,.583,.073],[s*.114,.55,.095],[s*.09,.489,.139],[-s*.104,.201,.137]];
   // Seat the tapes on the cloth, just above the shoulder seam. Remove
   // the small peaks of fabric that would cut through the stitching.
   for(let k=0;k<neck;k+=3){
     const [a,b,d]=[p[k],p[k+1],p[k+2]];
     if(b<.472||abs(a-s*.116)>.047||d>0)continue;
     const shore=path.findIndex(v=>v[1]>=b);
     if(shore<1)continue;
     const m=path[shore-1],n=path[shore],u=(b-m[1])/(n[1]-m[1]);
     const taut=m[2]+(n[2]-m[2])*u+.004;
     p[k+2]+=max(0,taut-d)*ease((.045-abs(a-(m[0]+u*(n[0]-m[0]))))/.022)
   }
   for(let j=-4;j<=4;j++){
     cord(body,abs(j)===4?trim:strap,.0032,path.map(([x,y,z])=>[x+j*.0037,y,z]))
   }
   for(const k of [-1,1])cord(body,seam,.00077,path.map(([x,y,z])=>[x+k*.012,y+.0029,z-.0028]));
   oval(body,trim,x,y,z,.019,.022,.006);
   oval(body,brass,x,y,z-.005,.011,.011,.004);
   oval(body,0x713e20,x,y,z-.008,.006,.006,.002);
   const hem=Array.from({length:32},(_,k)=>{
     const [x,y,z]=bib(.943*s,k/31);
     return [x,y,z-.002]
   });
   cord(body,0x7b8a7e,.00086,hem)
 }
 for(const v of [.009,.019,.394,.421]){
   const points=Array.from({length:25},(_,j)=>bib(j/12-1,v));
   cord(body,v===.394?0x0c292d:0x66817a,v===.394?.013:.001,points)
 }
 // Short folded pocket and the corner of a check pad.
 box(body,0xede1be,-.046,.378,-.183,.068,.038,.008,-.052);
 for(let k=0;k<12;k++){
   const x=-.093+.009*k;
   cord(body,sea,.0059,[[x,.382,depth(x,.382)-.013],[x,.279,depth(x,.279)-.01]])
 }
 for(const y of [.377,.37,.285])cord(body,0x95a499,.001,Array.from({length:20},(_,j)=>{
   const x=-.093+.0052*j;return [x,y,depth(x,y)-.019]
 }));
 for(let k=0;k<17;k++){
   const x=.052+k*.006;
   const colour=k===4||k===6||k===14?0x9b402c:0xe8e0c9;
   cord(body,colour,.0048,[[x,.206,depth(x,.21)-.003],[x,.186,depth(x,.186)-.029],
     [x-.006,.081,-.209+x*x*.829+.014*sin(k*.821)],[x+.011,-.139+.013*sin(k*.38),-.212+.85*x*x+.014*cos(k*.768)]])
 }
}

// A twist pinned low behind the crown, a part breaking off-centre
// and a few lighter hairs escaping the tie in front of the ears.
function twist(T,head){
 const p=[],c=[],index=[],tint=new T.Color();
 const n=52;
 for(let j=0;j<=26;j++)for(let k=0;k<=n;k++){
   const a=k/n*2*PI+j*.118,u=j/26*PI,b=Math.sin(a*7+u);
   const r=sin(u)*(.071+.0049*b+.0024*cos(11*a-1.28*u));
   const v=p.length/3;
   p.push(.014+sin(a)*r,.222+.062*cos(u),.121+r*cos(a));
   tint.set(0x261d1b).multiplyScalar(.772+.121*b+.205*sin(a*19+u*8.13));
   c.push(tint.r,tint.g,tint.b);
   if(j&&k)index.push(v-n-2,v-1,v,v-n-2,v,v-n-1)
 }
 const V=(...p)=>new T.Vector3(...p);
 function strand(path,width,dye){
   const curve=new T.CatmullRomCurve3(path);
   const wire=new T.TubeGeometry(curve,16,width,4);
   const first=p.length/3;
   for(const val of wire.index.array)index.push(first+val);
   p.push(...wire.attributes.position.array);
   tint.set(dye);
   for(let i=0;i<wire.attributes.position.count;i++)c.push(tint.r,tint.g,tint.b);
   wire.dispose()
 }
 for(const s of [-1,1]){
   for(let k=0;k<48;k++){
     const v=k/48,f=sin(17.591*k),h=sin(47.145*k),t=v*.5+.5;
     const col=k%5?0x211814:k%2?0x41302b:0x342728;
     const xs=s*(.016+.08*v),offset=s*((k%5?.0008:.004)*f);
     strand([V(xs,.221-.074*v*v,-.099+.031*v),V(s*(.037+.065*v)+.002*h,.244-.088*v*v+.003*f,-.054+.017*v),
       V(s*(.06+.045*v)+offset,.246-.081*v*v+.004*f,.024+.005*h),
       V(s*(.049+.054*v)+offset,.238-.079*v*v+.003*h,.087),
       V(s*.013*t,.216+.004*f,.139)],.00035+.00024*(1+h),col)
   }
   // Tapered locks tucked back above the lobe. Keep the cheek clear
   // when she leans across the pass and turns into profile.
   for(let k=0;k<24;k++){
     const v=k/23,a=k*9.113+s,z=-.039+v*.021,fall=.008*cos(a)+.012*sin(a*.59);
     const xx=.104+.0023*cos(a*.64)+.006*sin(PI*v);
     strand([V(.091*s,.182,z-.041),V(.103*s,.161+fall*.23,z-.017),
       V(s*xx,.141,z-.009+.003*cos(a)),V(s*(xx+.0017),.114+fall,z+.006),
       V(s*(xx-.012),.097+fall+.009*v,z+.006)],.00024+.000119*sin(a),k%4?0x241814:0x483227)
   }
   const hoop=Array.from({length:23},(_,i)=>{
     const a=i*PI/11;
     return V(s*(.114+.0073*sin(a)),.056+.0145*cos(a),-.005+.011*sin(a))
   });
   strand(hoop,.00165,0xe4b97d)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.setIndex(index);g.computeVertexNormals();
 const hair=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48}));
 hair.castShadow=true;head.add(hair)
}

export const uniform={workshirt:true,top:linen,style:'pinned',fit:'shirt',portrait:true,articulated:true,
 waistcoat:apron,crown:pinned,iris:0x452c1b,retouch:.294,
 // Rings above the wrist, following the continuous skin into the cuff.
 forearm:[[.479,.042,.044],[.442,.058,.065],[.415,.06,.066],[.385,.058,.063],
   [.353,.051,.056],[.325,.046,.051],[.302,.043,.047],[.285,.042,.046],
   [.269,.043,.045],[.251,.046,.046],[.228,.05,.048],[.21,.051,.049],
   [.181,.049,.048],[.14,.044,.043],[.105,.038,.04],[.07,.033,.036],
   [.042,.03,.034],[.026,.029,.033],[.01,.027,.033]]};

export function cook(T,a,light){
 const {body,head,limbs}=a;
 head.position.set(0,.66,-.031);head.scale.set(.846,.867,.868);
 fabric(T,a,light.paint(0).uniforms.studioVolume);
 for(const limb of limbs)limb.flex=bareWrist(T,limb.wrist,limb.s,limb.elbow);
 twist(T,head);
 const express=portrait(T,head),place=armPose(T);
 const vec=new T.Vector3(),turn=new T.Quaternion(),level=new T.Quaternion(),tip=new T.Quaternion(),around=new T.Quaternion(),up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1);
 level.setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
 function palm(side,x,y,z,angle,bend,carry=0){
   const limb=limbs[side>0?1:0];
   // Match the orientation and distance in the space of the chest.
   vec.set(x,y,z).sub(body.position).applyQuaternion(turn.copy(body.quaternion).invert()).divide(body.scale);
   place(limb,vec,turn.multiply(around.setFromAxisAngle(up,.502*carry)).multiply(tip.setFromAxisAngle(axis,angle)).multiply(level));
   limb.flex();
   limb.fingers.rotation.z=-side*bend;
   limb.thumb.rotation.z=-side*(.11+.084*bend+.038*carry)
 }
 return {express,palm}
}
