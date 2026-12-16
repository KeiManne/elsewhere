import {faceNormals} from './portFaces.js';

const {PI,cos,sin,abs,sqrt,exp,max,min,pow,sign}=Math;
const tau=PI*2;
const ramp=x=>max(0,min(1,x));
const square=x=>x*x;

// Width, length, chin taper, smile at rest and nose projection, in cast order.
// Carry the deformation through the lips, sockets and eyelids as a unit.
const fit=[
 [.987,.99,.05,.0021,.001],[.976,1.04,.025,.0004,.002],
 [.948,1.067,.084,.006,.001],[1.025,.96,.126,.003,.002],
 [1.003,1.061,.05,.001,.004],[.97,1.031,.047,.004,-.002],
 [.988,1.016,.114,.002,.001],[1.038,1,.03,.001,.004],
 [1.055,.979,.038,.002,-.002],[.949,1.083,-.03,.003,.005]
];
function profile(head,i){
 const [w,h,taper,smile,nose]=fit[i];
 head.scale.x*=w;head.scale.y*=h;
 const geo=head.children.find(o=>o.geometry?.attributes.muscle).geometry;
 const p=geo.attributes.position;
 for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   const front=ramp((-z-.026)*18);
   const up=smile*exp(-square((abs(x)-.039)/.023)-square((y-.043)/.024));
   const bridge=nose*exp(-square(x/.019)-square((y-.093)/.034));
   p.setXYZ(j,x*(1-taper*ramp((.096-y)*12)),y+front*up,z-front*bridge)
 }
 faceNormals(geo)
}

// Merge shaped locks, clothes and glasses into the same vertex batches as
// the skeleton. Nothing here needs its own material, texture or draw call.
export function wardrobe(T,parts,i,hair,top){
 const {head,body,batches,box,oval,cut,cord,limbs,drape}=parts;
 profile(head,i);
 const {p,c,index}=batches.get(head);
 const shade=new T.Color(hair),shine=new T.Color(i===9?0xbd8854:0xa07865);
 const dye=new T.Color(),along=new T.Vector3(),normal=new T.Vector3(),side=new T.Vector3();
 const v0=new T.Vector3(),v1=new T.Vector3(),point=new T.Vector3();
 function strand(at,r,d,lit=0,n=8,mount=head){
   const {p,c,index}=batches.get(mount);
   dye.copy(shade).lerp(shine,lit);
   v1.fromArray(at(0));
   for(let j=0;j<=n;j++){
     const t=j/n,ring=p.length/3;
     v0.copy(v1);v1.fromArray(at(min(1,t+1/n)));
     along.subVectors(v1,j<n?v0:point).normalize();
     point.copy(v0);
     if(!j)normal.set(0,0,1);
     side.crossVectors(normal,along).normalize();normal.crossVectors(along,side);
     const width=(.19+.81*(1-t*t))*(.76+.24*sin(t*PI));
     for(let q=0;q<5;q++){
       const a=q*tau/5,u=width*r*cos(a),v=width*d*sin(a);
       p.push(point.x+side.x*u+normal.x*v,point.y+side.y*u+normal.y*v,point.z+side.z*u+normal.z*v);
       const light=(.94+.23*cos(a))*(.72+.28*sin(t*PI));
       c.push(dye.r*light,dye.g*light,dye.b*light);
       const k=ring+q,l=ring+(q+1)%5;
       if(j)index.push(k-5,l-5,l,k-5,l,k)
     }
   }
 }
 // Arced fringe. Different roots and ends give a side sweep, a centre
 // part over the spectacle bridge, or a short downturned fringe.
 function fringe(s,root,reach,high,drop,bend){
   const parted=i===5,cols=48;
   const at=(t,u,k)=>{
     const a=u*1.641,f=sin(a),wave=sin(k*2.071)+.51*cos(k*1.31);
     const x=root+s*reach*t;
     const y=drop+(parted?.057:.032)*(1-t)**3-.031*t**4+.0026*wave+.009*cos(t*6+s);
     const cut=high-.036*t**2-(parted?.019:.009)*(1-t)**3+.0035*sin(k*.51);
     const strand=.0012*sin(k*1.05+u*1.64)+.0007*wave;
     return [x*(.61+.39*f)+s*bend*sin(2*a)*(1-t*t)+strand,
       y+(cut-y)*cos(a)+strand,.018-(.154-5.92*x*x)*f+strand+.036*u**6]
   };
   for(let j=0;j<=10;j++)for(let k=0;k<=cols;k++){
     const q=p.length/3,b=q-cols-1;
     p.push(...at(k/cols,j/10,k));
     dye.copy(shade).lerp(shine,.012+.054*sin(k*2.11+j*.151)**2);
     c.push(dye.r,dye.g,dye.b);
     if(j&&k)s<0?index.push(b-1,q-1,q,b-1,q,b):index.push(b-1,q,q-1,b-1,b,q)
   }
   for(let k=2;k<cols;k+=5)strand(t=>{
     const [x,y,z]=at(k/cols,t,k);
     return [x+.003*sin(8*t+k),y+.001-.016*t**7,z-.004-.006*t**4]
   },.003,.002,.051)
 }
 if(i===1){
   // Anish's high taper and tightly curled, low fringe.
   for(let k=0;k<59;k++){
     const f=(k+.5)/59,a=k*2.4,r=sqrt(f),x=.121*r*cos(a),z=.133*r*sin(a)-.018;
     const y=.282-.051*f+.008*sin(a*2);
     strand(t=>{
       const h=a+t*9.8;
       return [x*(.77+.31*t)+.014*sin(h),y+.015*cos(h)-.049*t*t,
        z*(.62+.46*t)+.012*cos(h*.8)]
     },.019-.006*f,.016,.006+.039*sin(a)**2,11)
   }
   for(let j=0;j<15;j++){
     const t=(j-7)/7;
     strand(u=>[.098*t+.009*sin(11*u+3*j),.23+.023*t*t-.071*u+.007*cos(11*u+j),
       -.106-.031*sin(2*u)+.054*t*t+.009*sin(j+u*13)],.012,.009,.023,10)
   }
 }
 if(i===3||i===5||i===8){
   const [root,high,drop,bend]=({3:[.043,.278,.174,.036],5:[0,.28,.185,.022],8:[-.046,.268,.178,.029]})[i];
   for(const s of [-1,1]){
     fringe(s,root,.113-s*root,high,drop,bend);
     for(let j=0;j<9;j++){
       const a=j*.286-.75;
       const length=i===8?.111:.151;
       strand(t=>[s*((.093+.029*sin(2*t))*cos(a)+.011*t+.006*sin(t*7+j)),
         .218-.014*sin(j*5)-length*t,.127*sin(a)+.053*t+.009*cos(8*t+j)],.014,.009,.018)
     }
   }
 }
 if(i===4){
   // Short sides with an uneven, swept-up crown and two loose curls.
   for(let j=0;j<34;j++){
     const h=.5+.5*sin(j*2.48),u=(j%17-8)/8;
     strand(t=>[u*(.053+.045*t)+.011*sin(4*t+j),.221+.037*sin(3.12*t)+.015*h-.027*t*u*u,
       -.044-.084*t+.063*u*u+.044*(j%2)],.017,.012,.013+.012*h)
   }
   for(const s of [-1,1])for(let k=0;k<3;k++)
     strand(t=>[s*(.021*k+.009*sin(t*7.3)+.016),.255-.077*t+.003*k,
       -.069-.054*sin(t*2.1)+.007*k],.009,.007,.022)
 }
 if(i===6){
   // Sweep the front locks out of the face. The lower waves move with
   // the shoulders so the ends stay on the blouse as Bahar turns.
   for(const s of [-1,1]){
     for(let j=0;j<15;j++){
       const f=j/14,a=.319+j*.193;
       strand(t=>{
         const arc=.083+1.41*ramp(t*2.41),r=.122+.007*sin(t*11+j);
         return [s*(r*sin(arc)*sin(a+.693)+.008*sin(8*t+j*.61)),.119+.148*cos(arc)-.159*max(0,t-.38),
           -.132*cos(a-.011)*sin(arc)-.025*(1-t)+.01*sin(t*6+j)]
       },.028,.019,.013+.027*f,12)
     }
     for(let k=0;k<6;k++){
       const f=k/5;
       strand(t=>[s*(.008+.105*sin(1.547*t)+.009*f),
         .233+.024*sin(PI*t)+.024*f-.097*t*t,-.109-.015*sin(t*4.7)+.058*t**3+.029*f],
         .014,.011,.015+.024*f)
     }
     for(let j=0;j<12;j++){
       const q=j/11;
       strand(t=>[s*(.087+.077*sin(t*2.1)+.016*sin(14*t+j*.53)+.017*q),
         .733-.371*t-.08*t*q+.018*cos(j),-.022-.155*sin(t*1.96)+.061*q+.014*sin(11*t+j*.51)],
         .023,.016,.015+.026*q,12,body)
     }
   }
   oval(body,0xada787,0,.421,-.18,.015,.016,.004);
   oval(body,0x759188,0,.421,-.183,.012,.013,.003)
 }
 if(i===7||i===9){
   const fair=i===9;
   fringe(fair?-1:1,fair?.072:-.077,.181,fair?.281:.278,fair?.191:.192,.038);
   // The wave rolls sideways out of the part, then falls at the temple.
   for(let j=0;j<18;j++){
     const layer=j/17;
     strand(t=>{
       const x=(fair?1:-1)*(.065-.172*t+.014*layer+.006*cos(j*2+t*5));
       return [x,.212+.043*layer+(.029+.008*cos(j*2))*sin(t*PI)-(.048+.029*layer)*t*t,
         -.099+.065*layer+.062*(x/.117)**2-(fair?.027:.022)*sin(PI*t)+.005*cos(t*7+j)]
     },.012,.009,(fair?.029:.016)+.039*sin(j*7)**2,11)
   }
   for(const s of [-1,1])for(let j=0;j<7;j++){
     const a=.089*j;
     strand(t=>[s*(.085+.036*sin(2*t)+a*.022),.229-.117*t,-.088+a*.144+.13*t],.012,.014,fair?.086:.021)
   }
   if(!fair)for(let j=0;j<9;j++){
     const s=(j-4)*.026;
     strand(t=>[s+.018*cos(4*t+j),.241-.053*t+.011*sin(j+8*t),-.074-.046*t+5*s*s],.014,.011,.025)
   }
 }
 if(i===0){
   for(let k=0;k<25;k++){
     const a=tau*k/25;
     strand(t=>[.119*cos(a)*(1-.58*t),.19+.077*sin(PI*t)-.173*t*t+.014*cos(a),
       .006+.189*t+.054*sin(a)],.019,.017,.037*sin(3*a)**2)
   }
   for(const s of [-1,1]){
     oval(head,0xffebcb,.125*s,.069,-.018,.007,.008,.008);
     cord(head,hair,.002,[[.077*s,.192,-.079],[.11*s,.158,-.068],[.114*s,.114,-.043],[.108*s,.071,-.041]])
   }
 }

 if(i===2){
   // Ryan's flecked five-panel cap. The peak curves down at each temple.
   const cap=0x191c29;
   cut(head,cap,[[.286,.001,.001],[.277,.067,.088],[.258,.104,.117],[.212,.123,.14],
     [.184,.124,.142],[.178,.124,.142,0,0,0x30303f],[.172,.119,.138]],.006,28);
   for(let j=0;j<3;j++){
     const r=j*.003;
     cord(head,0xe4e2df,.002,[[-.023+r,.196+r,-.141],[-.017+r,.219,-.14],[.018,.209,-.141],[.022,.196+r,-.141],[-.023+r,.196+r,-.141]])
   }
   for(let j=0;j<26;j++){
     const x=.097*sin(j*8.39),y=.193+.05*(.5+.5*sin(j*2.97));
     const z=-.141*sqrt(1-square(x/.123))+.008*ramp((y-.218)*40);
     box(head,j%2?0xbcb1a5:0xad664e,x,y,z,.0025,.003,.003,j*4)
   }
   for(let j=0;j<=4;j++)for(let k=0;k<=20;k++){
     const a=(k-10)/10,t=j/4,u=p.length/3;
     p.push(.12*a,.191+.034*t-.019*a*a,-.062-t*.127+.056*a*a*t);
     const v=.009+.006*(j===4);c.push(v,v*1.09,v*1.44);
     if(j&&k)index.push(u-22,u-21,u,u-22,u,u-1)
   }
   oval(head,hair,0,.181,-.107,.095,.023,.032,.09);
   for(let k=0;k<15;k++){
     const u=(k-7)/7;
     strand(t=>[u*.103-.028*(1-t)+.007*sin(8*t+k),.202-.037*t+.007*cos(k),-.104-.027*sin(2*t)+.061*u*u],.012,.01,.014)
   }
   for(const s of [-1,1])for(let k=0;k<7;k++){
     const a=k/6;
     strand(t=>[s*(.102+.021*sin(2*t)+.006*sin(t*6+k)),.206-.088*t-.021*a,
       -.065+.114*a+.022*t],.011,.009,.019)
   }
 }
 if(i===2||i===5||i===8){
   const wire=i===2?0x595457:i===8?0x15111b:0x241b17;
   const radius=i===2?.002:i===8?.0039:.0034;
   const lens=i===2?.022:i===8?.031:.028;
   const power=i===2?.5:i===8?.94:.71;
   const curve=v=>sign(v)*pow(abs(v),power);
   for(const s of [-1,1]){
     const path=[];
     for(let j=0;j<=20;j++){
       const a=tau*j/20,x=.051+.041*curve(cos(a));
       path.push([s*x,.132+lens*curve(sin(a))+.026*x,-.128+.017*x/.092])
     }
     cord(head,wire,radius,path);
     cord(head,wire,radius,[[s*.091,.141,-.111],[s*.101,.141,-.108],[s*.123,.126,-.032],[s*.122,.119,.008],[s*.12,.105,.023]]);
     box(head,0xbb9f83,.095*s,.14,-.114,.006,.003,.003)
   }
   cord(head,wire,radius,[[.01,.141,-.127],[0,.146,-.128],[-.01,.141,-.127]])
 }
 if(i===2){
   oval(body,0x273535,-.086,.438,-.155,.041,.051,.009,-.16,.13,.27);
   for(const s of [-1,1])oval(body,0xcff691,-.086+.014*s,.443,-.165+s*.004,.007,.01,.004)
 }
 if(i===1||i===4||i===8){
   // The small embroidered mark clears the shirt fold.
   const floss=i===1?0xffa1b2:i===8?0xc494ff:0x306350;
   for(let j=0;j<2;j++)cord(body,floss,.0035,[[.063+.01*j,.437+j*.012,-.168],
     [.086,.438+j*.012,-.164],[.095,.447+j*.012,-.161],[.118,.448+j*.012,-.154]]);
 }
 if(i===1||i===3||i===9){
   const arm=limbs[0].elbow;
   cut(arm,0x23232a,[[-.217,.052,.047],[-.218,.055,.051],[-.249,.051,.047],[-.251,.048,.046]]);
   oval(arm,0xac9980,-.051,-.231,.003,.006,.025,.023);
   oval(arm,0x19191f,-.055,-.231,.003,.003,.022,.02)
 }
 if(i===5||i===7||i===8||i===9){
   const hood=i===5||i===7;
   const facing=i===9?0x33475c:i===8?0x392944:0x35343b;
   const shirt=i===9?0xe5d8c2:i===7?0xeae3da:0x292932;
   const cloth=batches.get(body);
   const rows=[[.598,.061,-.103],[.554,.084,-.128],[.493,.091,-.158],
     [.451,.095,-.176],[.401,.094,-.183],[.353,.088,-.179],[.321,.084,-.153],
     [.282,.08,-.142],[.179,.071,-.142],[.066,.068,-.151]];
   const stripe=[];
   for(const [k,[y,w,z]] of rows.entries()){
     const x=w*(hood?max(.014,1-(k-1)*.221):1);
     stripe.push([x,y,z+x*x]);
     for(let j=-4;j<=4;j++){
       const u=cloth.p.length/3,f=j/4,xx=x*f;
       const light=.92+.046*cos(7*f+4*k)-.21*f*f;
       cloth.p.push(xx,y,z+xx*xx-.001*sin(j*1.7));
       dye.set(shirt);cloth.c.push(dye.r*light,dye.g*light,dye.b*light);
       if(k&&j>-4)cloth.index.push(u-10,u-9,u,u-10,u,u-1)
     }
   }
   if(hood)oval(body,top,0,.567,.079,.188,.103,.116);
   for(const {s,arm,elbow} of limbs){
     cord(body,facing,.008,stripe.map(([x,y,z])=>[s*x,y,z]));
     cord(body,i===8?0x9462bc:0x918679,.0018,stripe.map(([x,y,z])=>[s*x,y,z-.008]));
     oval(body,facing,s*.102,.551,-.079,.042,.108,.047,s*.33,.47);
     drape(arm,s,top,[[-.102,.088,.094],[-.147,.089,.093],[-.211,.084,.084],[-.253,.079,.076],
       [-.264,.086,.083,0,0,.01,facing],[-.301,.079,.078],[-.322,.071,.065]],.018);
     if(hood||i===8)drape(elbow,s,top,[[.042,.063,.061],[-.021,.074,.079],[-.063,.078,.081],[-.13,.067,.068],
       [-.18,.061,.067],[-.207,.066,.062],[-.219,.053,.055],[-.244,.052,.051,0,0,-.008,facing],[-.248,.044,.04]],.018)
   }
 }
}
