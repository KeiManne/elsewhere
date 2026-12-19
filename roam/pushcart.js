import {settle} from './cityPeople.js';
import {cityHero} from './cityHero.js';
import {lamp,glass} from './civic.js';

const {sin,cos,PI}=Math,steel=glass+0xb4b8b7,dark=0x191d20;
export const carts=[{x:30.52,z:190.496,name:'Rita'},{x:-12.3,z:-106.61,name:'Lou'}];

// A row of painted menu plates and a strip of bulbs around the counter.
function menu(ctx,w,h){
 ctx.fillStyle='#071929';ctx.fillRect(0,0,w,h);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffcc39';
 ctx.font='900 '+h*.63+'px Arial,sans-serif';
 ctx.fillText('PRETZELS   •   HOT DOGS',w*.5,h*.51,w*.943);
 for(const y of [h*.055,h*.946])for(let i=0;i<45;i++){
   ctx.beginPath();ctx.arc(w*(i+.5)/45,y,.031*h,0,2*PI);ctx.fillStyle='#faffde';ctx.fill()
 }
}

function umbrella(rig,x,high){
 const {face,bar,turn}=rig;
 bar(x,1.428,.018,x,high+.29,.018,.031,steel,7);
 const point=(a,r,y)=>[x+sin(a)*r,high+y,cos(a)*r];
 for(let i=0;i<8;i++){
   const a=i*PI/4,b=a+PI/4,c=i%2?0x175cb7:0xffba20;
   const A=point(a,1.107,-.023),B=point(b,1.107,-.023);
   const mid=point((a+b)*.5,1.051,-.074),peak=point(a,0,.347);
   face(peak,A,mid,null,c);face(peak,mid,B,null,c);
   face(A,point(a,1.112,-.156),point((a+b)*.5,1.064,-.213),mid,c);
   face(mid,point((a+b)*.5,1.064,-.213),point(b,1.112,-.156),B,c);
   bar(...peak,...A,.009,0x656877,4);
   bar(x,high-.053,.018,...point(a,.742,.096),.012,steel,4)
 }
 turn(x,high+.331,0,[[0,.063],[.034,.056],[.047,0]],dark,7)
}

// A continuous strand crosses twice. Its two ends tuck over the loop.
function bake(rig,x,z,j){
 const dough=[[-.114,.033],[-.094,.044],[-.032,-.001],[.045,-.067],[.101,-.061],
   [.133,-.014],[.096,.037],[0,.069],[-.094,.038],[-.137,-.013],[-.102,-.063],
   [-.045,-.064],[.029,-.004],[.099,.048],[.114,.03]];
 const visit=t=>{
   const index=Math.max(1,Math.min(12.9999,1+t*12));
   const k=Math.floor(index),a=index-k;
   const point=i=>{
     const p=dough[k-1][i],q=dough[k][i],r=dough[k+1][i],s=dough[k+2][i];
     return q+.5*a*(r-p+a*(2*p-5*q+4*r-s+a*(3*(q-r)+s-p)))
   };
   const lift=.043*Math.exp(-(((index-12.29)/1.08)**2))+.038*Math.exp(-(((index-1)/.52)**2));
   return [x+point(0)+.0023*sin(k+j)*sin(PI*a),1.046+lift+.002*sin(t*35+j),z+point(1)]
 };
 let last;
 for(let i=0;i<=52;i++){
   const t=i/52,[u,y,v]=visit(t);
   const [a,,b]=visit(t-.002),[c,,d]=visit(t+.002),angle=Math.atan2(d-b,c-a);
   const r=.02+.003*cos(8*t+j)+.002*sin(35*t);
   const row=[];
   for(let k=0;k<9;k++){
     const s=2*PI*k/9;
     const p=[u-r*sin(angle)*sin(s),y+r*cos(s),v+r*cos(angle)*sin(s)];
     row.push(p)
   }
   if(last)for(let k=0;k<9;k++){
     const m=(k+1)%9;
     const tone=k===0||k===8?i%12<5?0xa34a13:0xad5014:k===1||k===7?0xc57c32:k===2||k===6?0xd8944b:0x773508;
     rig.face(last[k],last[m],row[m],row[k],0x4000000+tone)
   }
   if(!i||i===52)for(let k=0;k<9;k++)rig.face(row[k],row[(k+1)%9],[u,y,v],null,0x994313);
   if(i%3!==0)rig.box(u+.012*sin(i+j),y+r-.002,v+.008*sin(12*i),.003+.001*sin(i),.004,.004,0xffebcf,i);
   last=row
 }
}

// Both carts face the walking avenue. Local X runs along the kerb.
export function pushcarts(street,rig,signs,light){
 const {at,box,turn,bar}=rig;
 for(const [index,{x,z}] of carts.entries()){
   at(x,0,z,-PI/2);street.box(x,z,1.686,2.726,1.02);rig.pad(x,z,1.586,2.614);
   box(0,.316,0,2.566,.171,1.363,dark);
   box(0,.627,.535,2.626,.556,.416,steel);
   box(0,.415,-.204,2.613,.043,1.016,dark);
   for(const edge of [-1,1])box(0,.964,.724+edge*.093,2.797,.026,.016,dark);
   box(0,.671,.745,2.563,.407,.032,0x761b14);
   const panel=index?'SALTED  •  CINNAMON':'FRESH  •  HOT';
   signs.word(panel,x-.766,.684,z,-PI/2,2.411,.351,{bg:'#871512',color:'#fff6bd',scale:.638,glow:0,track:4});
   box(0,.919,.588,2.779,.081,.525,glass+0x626575);
   box(0,.934,.264,2.492,.092,.339,0x323640);
   box(0,.918,-.707,2.641,1.021,.043,glass+0x656774);
   for(let j=0;j<6;j++)box(0,.963+j*.097,-.659,2.591,.03,.05,glass+0x777573);
   for(const b of [-1,1]){
     box(.971*b,1.446,-.662,.498,.053,.278,steel);
     for(let j=0;j<3;j++){
       const u=b*(.813+j*.147);
       turn(u,1.471,-.663,[[0,.059],[.163,.057],[.186,.028],[.234,.024],[.236,0]],j%2?0x244527:0x9a1a18,7)
     }
   }
   for(const s of [-1,1]){
     box(s*1.282,1.029,0,.063,1.456,1.41,glass+0x616265);
     box(s*1.077,1.331,.561,.27,.654,.149,0x152937);
     for(let i=0;i<4;i++)box(s*1.077,1.102+i*.151,.642,.174,.085,.015,i===1?0xe37146:0xe5cf95);
     for(const j of [-1,1]){
       box(s*1.286,1.419,j*.622,.087,1.913,.08,steel);
       const u=.877*s;
       bar(u,.267,j*.596,u,.267,j*.776,.263,0x141416,12);
       bar(u,.267,j*.771,u,.267,j*.797,.162,steel,12);
       bar(u,.267,j*.794,u,.267,j*.811,.086,0x22252a,8);
       bar(u,.267,j*.809,u,.267,j*.818,.073,steel,8);
       for(let k=0;k<6;k++){
         const dx=.112*cos(PI*k/3),dy=.112*sin(PI*k/3);
         bar(u+dx,.267+dy,j*.762,u+dx,.267+dy,j*.803,.025,0x292421,6)
       }
     }
     for(let k=0;k<13;k++)box(1.324*s,1.341-k*.047,-.19,.03,.021,.76,0x2d302f);
     umbrella(rig,1.135*s,2.691+.229*(s>0))
   }
   box(0,2.239,0,2.908,.473,1.614,steel);
   // Leave the metal rim visible around the lit face.
   box(0,1.018,.247,2.334,.051,.114,steel);
   box(0,.923,.848,2.757,.013,.024,lamp+0xffd788);
   for(const j of [-1,1]){
     signs.word('Hot dogs',x-.81*j,2.197,z,-j*PI/2,2.866,.489,{bg:'#071929',panel:menu});
     signs.word('OPEN LATE',x,2.196,z+j*1.459,j>0?0:PI,1.553,.481,{bg:'#011a29',color:'#fff9ad',scale:.46,track:4})
   }
   // A shaded head and two pools of light. One picks out salt and glass,
   // the other spills onto the paving and the customer at the window.
   for(const j of [-1,1]){
     box(0,1.933,j*.541,2.452,.043,.066,lamp+0xffedbb);
     light.source(x-.655*j,1.847,z,1.783,.634,[0,0,0],null,j>0?[5.283,4.157,3.061]:[1.27,1.536,1.773])
   }
   box(.071,.98,.518,1.051,.053,.557,0x222322);
   for(let i=0;i<23;i++)bar(-.44+i*.044,1.013,.251,-.44+i*.044,1.013,.784,.008,steel,6);
   // Laminated maple across the counter with a juice groove on each side.
   box(-.692,.979,.421,.363,.028,.386,0x62341f);
   for(let i=0;i<9;i++)box(-.852+i*.04,.996,.421,.0398,.006,.386,
     0x3000000+[0xc28653,0xae6e3b,0xd08d56,0xbd7a45][i%4]);
   for(const s of [-1,1])box(-.692+s*.156,.999,.421,.003,.001,.356,0x6b3720);
   for(const z of [.54,.557]){
     bar(-.817,.998,z,-.573,.998,z+.016,.0058,0x633c28,6,.0039);
     bar(-.815,1.004,z,-.573,1.003,z+.016,.0045,0xecbd84,7,.0023)
   }
   for(let k=0;k<3;k++){
     const x=.342*(k-1)+.079;
     bake(rig,x,.406,k);
     bake(rig,x,.657,k+3)
   }
   for(let j=0;j<4;j++){
     const x=-1.215+j*.142;
     turn(x,.961,.717,[[0,.05],[.01,.059],[.129,.059],[.149,.056],[.168,.049],[.177,.034],[.186,.028]],j%2?0x334b20:0x9a2316,18);
     turn(x,1.142,.717,[[0,.034],[.027,.034],[.031,.018],[.076,.007],[.078,.005],[.077,0]],j%2?0xf9bd56:0xedcaa4,16);
     for(let n=0;n<2;n++)turn(x,1.147+n*.011,.717,[[0,.034],[.002,.036],[.005,.034]],j%2?0xe7a434:0xaf7337,16);
     box(x,1.06,.774,.063,.068,.007,0xf0e9d3);
     box(x,1.06,.779,.05,.021,.005,j%2?0xb69756:0xb52e2b)
   }
   box(.799,.974,.578,.336,.081,.39,steel);
   turn(.797,1.011,.581,[[0,.167],[.02,.146],[.059,.065],[.079,.056],[.086,.0]],steel,10);
   for(let j=0;j<2;j++)turn(1.017+j*.129,.964,.75,[[0,.057],[.161,.055],[.177,.039],[.228,.013],[.242,.006]],j?0xd82913:0xe4af12,8)
 }
 at(0,0,0)
}

// The same little mustard pretzel on both uniforms. Stitch the names
// directly into the mesh so the letters turn in the light with the cook.
function uniform({body,head,cord,box,oval},name){
 const brass=0xf1a844,ivory=0xffefcf,navy=0x18202b;
 const knot=[[0,-6],[16,-7],[19,5],[12,11],[0,0],[-9,-7],[-17,-7],[-19,5],[-12,11],[0,0],[9,-7]];
 const patch=(node,x,y,z)=>{
   oval(node,navy,x,y,z,.033,.025,.005);
   cord(node,brass,.0029,knot.map(([u,v])=>[x+u*.001,y+v*.001,z-.006]));
   for(const s of [-1,1])oval(node,ivory,x+s*.015,y+.003,z-.009,.0014,.001,.0009)
 };
 patch(head,0,.219,-.132);
 patch(body,.056,.343,-.19);
 box(body,navy,-.045,.344,-.186,.091,.039,.008);
 box(body,ivory,-.045,.344,-.191,.086,.034,.002);
 const letters={
   R:[[0,2,0,0,1,0,1,1,0,1],[0,1,1,2]],I:[[.5,0,.5,2]],
   T:[[0,0,1,0],[.5,0,.5,2]],A:[[0,2,0,0,1,0,1,2],[0,1,1,1]],
   L:[[0,0,0,2,1,2]],O:[[0,0,0,2,1,2,1,0,0,0]],U:[[0,0,0,2,1,2,1,0]]
 };
 for(let i=0;i<name.length;i++){
   const x=-.045+((name.length-1)*.5-i)*.018+.005;
   for(const stroke of letters[name[i].toUpperCase()]){
     for(let j=2;j<stroke.length;j+=2){
       const a=stroke[j-2],b=stroke[j-1],dx=.01*(a-stroke[j]),dy=.0095*(b-stroke[j+1]);
       box(body,navy,x-.01*a+dx*.5,.353-b*.0095+dy*.5,-.193,Math.hypot(dx,dy)+.0032,.0032,.002,Math.atan2(dy,dx))
     }
   }
 }
 oval(body,ivory,0,.553,-.125,.005,.005,.0035);
 for(const s of [-1,1])cord(body,ivory,.00125,[[s*.116,.415,-.162],[s*.115,.318,-.168],[s*.164,.229,-.15]])
}

// At counter distance the vendors need independent hands and eyes. Share
// the commuters' portrait sheet and only pose a cook within the block.
export function* keepers(T,scene,cast,api){
 const reduced=api.reduced;
 const cooks=[];
 const bulb=new T.PointLight(0xffebd2,0,3.47,2);
 scene.add(bulb);
 for(const [i,{x,z}] of carts.entries()){
   const cook=cityHero(T,reduced,{local:'counter',face:i?2:4,cast,hands:true,articulated:true,workshirt:true,
     tailor:parts=>uniform(parts,carts[i].name),
     skin:i?0x724333:0xb77458,hair:i?0x1a1010:0x38201b,
     top:i?0x9d472d:0x24547b,trim:0x847760,jean:0x31313e,fit:'apron',
     style:'cap',slim:!i});
   cook.root.position.set(x+.235,.031,z+.084);cook.root.rotation.y=PI/2;
   cook.index=i;cook.name=carts[i].name;
   scene.add(cook.root);cooks.push(cook);yield
 }
 const attention=[0,0];
 function step(dt,time,p,facing){
   let range=20*20;
   for(const [i,cook] of cooks.entries()){
     const {x,z}=cook.root.position,dx=x-p.x,dz=z-p.z,r=dx*dx+dz*dz;
     cook.root.visible=r<58*58;if(!cook.root.visible)continue;
     if(cook.down){
       if(settle(cook,dt,()=>false,()=>.031)){
         cook.update(dt,cook.down.fall,0,0,0,0,0,0,cook.down);
         continue
       }
       cook.down=null
     }
     if(cook.fright>0){cook.fright-=dt;cook.flight=null}
     if(r<range){range=r;bulb.position.set(x-.862,1.942,z-.227)}
     const {name}=carts[i],speaking=api.speaker===name;
     attention[i]+=((speaking?1:0)-attention[i])*(1-Math.exp(-dt*9));
     const greet=Math.max(attention[i],1-r*.043);
     const t=reduced?0:time+6.72*i;
     const lift=(.5+.5*sin(t*1.729))*(1-greet);
     const offAxis=Math.max(-.93,Math.min(.93,Math.atan2(dz,Math.max(.218,dx))));
     const across=offAxis+(.137-offAxis)*facing*attention[i];
     cook.update(dt,t,0,0,0,-greet*across);
     if(cook.fright>0){
       const duck=Math.min(1,cook.fright*3);
       cook.body.rotation.x-=.91*duck;cook.body.position.y-=.21*duck;
       for(const l of cook.limbs){l.arm.rotation.x+=.7*duck;l.elbow.rotation.x+=1.98*duck}
       continue
     }
     cook.head.rotation.y+=.127*sin(t*.974)*(1-greet);
     cook.head.rotation.x+=-.388*(1-greet)+.059*cos(3.42*t);
     cook.head.express(dt,api.spokenLine,api.spokenTime(name),api.mouth(name),greet*.38+.36*attention[i],-across);
     const beat=reduced?0:Math.max(0,api.spokenTime(name));
     const gesture=attention[i]*Math.sin(beat*4.33)*Math.sin(beat*2.13);
     cook.head.rotation.x+=gesture*.089;
     for(const {s,arm,elbow} of cook.limbs){
       const carry=s===1?lift:.42+.211*sin(t*1.72);
       arm.rotation.x=.548+.331*carry+.198*gesture;
       arm.rotation.y=s*(.143+.316*carry);
       elbow.rotation.x=.669+.569*carry+.21*attention[i]+.173*gesture
     }
   }
   bulb.intensity=2.85*Math.min(1,(400-range)/213)
 }
 return {step,cooks}
}
