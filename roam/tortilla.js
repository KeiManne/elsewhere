import {servingWare,seats} from './taqueriaRoom.js';
import {scenery} from './boardwalk.js';

const {PI,cos,sin,abs,min,max,sqrt}=Math;
const tau=2*PI;
const hash=i=>{const v=sin(i*19.87+283.911)*222.37;return v-Math.floor(v)};
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const leaf=0x4c781e,masa=0xffdb89,cream=0xfcebc8;
const top=1.068;

function tortilla(T,root,mat){
 // The two edges curl up around the filling when the diner lifts it.
 // Parameterise in strips, keeping each transverse arc the same length.
 const n=58,positions=[],colour=[],index=[],fold=[];
 const shade=new T.Color();
 for(let i=0;i<=n;i++){
   const a=PI*(i/n-.5),s=sin(a),u=.094*s;
   for(let j=0;j<=n;j++){
     const p=i*(n+1)+j,r=cos(a)*(j/n*2-1);
     const d=hash(p)*.00136,v=.088*r*(1+.017*sin(83*s)+.023*cos(43*s));
     const crumb=.002*sin(38*r+22*s)*r*r+.0013*sin(26*s+r*7)+d;
     positions.push(u,.003+crumb+.007*r*r,v);
     const bend=v*19.37;
     fold.push(u,.001+(1-cos(bend))*.05163+crumb,sin(bend)*.05163);
     const toast=sin(35*s+2*cos(17*r))*.21+.16*cos(23*r+2*sin(13*s))+.65*hash(p+53);
     shade.set(masa).lerp(new T.Color(0x742d14),ease((toast-.429)*2.24));
     shade.multiplyScalar(.61+hash(p+91)*.386);
     colour.push(shade.r,shade.g,shade.b);
     if(i<n&&j<n)index.push(p,p+1,p+n+1,p+1,p+n+2,p+n+1)
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.setIndex(index);g.computeVertexNormals();
 const bread=new T.Mesh(g,mat);root.add(bread);
 let previous=-1;
 return t=>{
   if(t===previous)return;previous=t;
   const pos=g.attributes.position;
   for(let j=0;j<positions.length;j++)pos.array[j]=mix(positions[j],fold[j],t);
   pos.needsUpdate=true;g.computeVertexNormals()
 }
}

function garnish(T,root,mat,pork){
 const m=servingWare(T,root,mat);
 if(pork){
   // Crisp ends, ribbons of pork, roasted pineapple.
   for(let i=0;i<114;i++){
     const x=(hash(i)-.5)*.118,z=(hash(i+212)-.5)*.057*(1-abs(x)*6);
     const y=.01+.015*hash(i+301)+(.017-.59*abs(z))*(1-abs(x)*8.18);
     m.at(x,y,z,hash(i+716)*tau);
     const red=[0xbb5023,0xa63716,0x692113,0xcc6327,0xaf370c,0xaa4923][i%6];
     const r=.0036+.0033*hash(i+32);
     m.turn(0,0,0,[[-.005,0],[-.0028,r],[.003,r*1.114],[.004,r*.74,0x742a0e],[.0045,0,red]],red,7,1.48)
   }
   for(let i=0;i<12;i++){
     m.at((i%5-2)*.021,.034+.007*hash(i),.034*(hash(782+i)-.5),i*2.8);
     m.box(0,0,0,.012,.009,.013,0xffb727);
     m.box(.003,.0047,.002,.005,.001,.008,0x94450e)
   }
 }else{
   for(let i=0;i<31;i++){
     const x=(hash(4+i)-.5)*.119,z=(hash(624+i)-.5)*.051;
     const r=.008+.005*hash(i+53);
     m.at(x,.012+.017*hash(717+i),z,4.134*i);
     m.turn(0,0,0,[[-.005,.004],[.002,.004],[.005,r,0x582313],[.008,r*.87,0x915027],[.012,r*.58,0xc6864d],[.013,0]],0xe5b173,11,.843)
   }
   // Fine arcs of grilled onion.
   for(let i=0;i<16;i++){
     m.at((hash(i+3)-.5)*.08,.041+.003*sin(i),.02*(hash(i+61)-.5),.53*sin(i*3.732));
     for(let j=0;j<7;j++)m.bar(-.022+.007*j,.006*sin(j*.471),.008*sin(j),-.015+.007*j,.006*sin(j*.471+.471),.008*sin(j+1),.0021,i%3?0xf6dea1:0xcf803d,5)
   }
 }
 for(let i=0;i<(pork?164:102);i++){
   const x=(hash(i+49)-.5)*.119,z=.044*(hash(875+i)-.5),y=.047-abs(z)*.492-abs(x)*.18+.008*hash(i+5);
   m.at(x,y,z,i*1.57);
   if(i%3===0)m.box(0,0,0,.005,.005,.006,cream);
   else{
     const c=[0x285916,0x76a429,0x496919,0x314a0e][i%4];
     m.turn(0,0,0,[[0,0],[.001,.0047],[.002,0]],c,5,.673)
   }
 }
 return m.finish()
}
function lime(T,root,mat){
 const m=servingWare(T,root,mat);
 m.turn(0,0,0,[[0,0],[.006,.018],[.014,.026],[.019,.025],[.02,.024,0xd0e074],[.02,0,0xc5d34a]],leaf,23,1.26);
 for(let i=0;i<10;i++)m.bar(0,.0204,0,.022*cos(i*.628),.0205,.028*sin(i*.628),.00071,0xf3f3aa,5);
 return m.finish()
}

// The cuff, palm and fingers are swept along curved centrelines. Adjacent
// sections share points at the joints, including the undersides of the nails.
function hand(T,parent,skin,side=1){
 const mesh=servingWare(T,parent,skin);
 const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1);
 const tan=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),offset=new T.Vector3(),center=new T.Vector3();
 function sweep(rows,dye=0xb16b46,sides=12){
   let previous;
   for(let j=0;j<rows.length;j++){
     const [u,v,w,a,b,tint]=rows[j];
     center.set(side*u,v,w);
     const start=rows[max(0,j-1)],end=rows[min(rows.length-1,j+1)];
     tan.set(side*(end[0]-start[0]),end[1]-start[1],end[2]-start[2]).normalize();
     x.crossVectors(abs(tan.y)>.934?axis:up,tan).normalize();
     y.crossVectors(tan,x).normalize();
     const ring=[];
     for(let k=0;k<sides;k++){
       const h=k*tau/sides;
       offset.copy(center).addScaledVector(x,a*cos(h)).addScaledVector(y,b*sin(h));
       ring.push(offset.toArray())
     }
     if(previous)for(let k=0;k<sides;k++){
       const q=(k+1)%sides;
       mesh.face(previous[k],previous[q],ring[q],ring[k],tint||dye)
     }
     previous=ring
   }
 }
 function wrist(u,v,w){
   sweep([[u+.367,v-.156,w+.449,.076,.083],[u+.122,v-.037,w+.103,.062,.056],[u+.109,v-.035,w+.09,.057,.055,0x473d31],
     [u+.105,v-.027,w+.089,.062,.053],[u+.076,v-.022,w+.068,.051,.048],[u+.062,v-.024,w+.051,.043,.039,0x4b4236]],0x2a2420,20);
   sweep([[u+.108,v-.026,w+.091,.046,.036],[u+.058,v-.018,w+.043,.036,.028],[u+.049,v-.014,w+.038,.033,.025,0x8a462e],
     [u+.026,v-.005,w+.022,.033,.021],[u+.011,v+.001,w+.009,.041,.023],[u,v,w,.045,.023],[u-.023,v+.007,w-.018,.044,.019],[u-.038,v+.006,w-.026,.032,.013],[u-.04,v+.005,w-.029,.002,.003]],0xb77651,18)
 }
 return {wrist,sweep,finish:mesh.finish}
}

function fingers(T,parent,mat,side){
 const h=hand(T,parent,mat,side);
 h.wrist(.115,.003,.013);
 for(let i=0;i<4;i++){
   const x=.062+.0174*i,z=-.011-.011*i,y=.016-.002*i;
   h.sweep([[x+.016,y-.015,z+.018,.012,.012],[x+.008,y,z,.011,.013],[x+.003,y+.002,z-.027,.009,.01],
     [x-.002,y+.011,z-.037,.01,.01,0xca8761],[x-.018,y+.023,z-.035,.009,.009],
     [x-.024,y+.03,z-.022,.008,.008],[x-.025,y+.03,z-.016,.001,.002]])
 }
 h.sweep([[.137,-.009,.016,.024,.019],[.112,.004,.039,.018,.017],[.077,.019,.063,.014,.014],
   [.059,.028,.059,.013,.012,0xcb8865],[.043,.032,.048,.011,.011],[.036,.033,.042,.003,.003]]);
 h.sweep([[.064,.036,.065,.005,.002],[.055,.041,.059,.007,.003],[.046,.044,.053,.005,.002]],0xda9f85);
 return h.finish()
}

function pinch(T,parent,mat,small){
 const h=hand(T,parent,mat);
 h.wrist(.073,.064,.038);
 for(let i=0;i<4;i++){
   const x=.009+.017*i,z=-.027-.005*i,y=.024-.002*i;
   const first=i===0;
   h.sweep([[x+.054,.063,.038-.013*i,.014,.014],[x+.032,.067,z+.027,.012,.012],
     [x+.008,.056,z,.011,.012],[x,.037,z-.003,.009,.011,0xc27e57],
     [x-.004,y,small?-.013:z,.01,.009],[x-.003,y-.007,small?.003:z+.015,.009,.009],
     [x-.001,y-.009,small?.005:z+.021,.002,.002]]);
   if(first)h.sweep([[.041,.076,.004,.005,.001],[.027,.073,-.009,.005,.002]],0xb36b4c)
 }
 h.sweep([[.087,.042,.057,.024,.021],[.053,.03,.049,.019,.016],[.029,.026,.041,.014,.015],
   [.011,.025,small?.017:.034,.012,.012,0xcf8667],[-.002,.02,small?.009:.028,.009,.009],[-.008,.019,small?.007:.026,.002,.003]]);
 h.sweep([[.015,.036,small?.021:.038,.005,.002],[.007,.034,small?.019:.036,.006,.003],[-.001,.029,small?.015:.035,.005,.002]],0xe5a083);
 return h.finish()
}
export function supper(T,root,paint,served){
 const x=seats[3],plate=new T.Group(),meal=new T.Group();
 root.add(plate);plate.add(meal);
 const clay=servingWare(T,plate,paint(7));
 clay.turn(0,0,0,[[0,.1],[.001,.112],[.017,.138],[.021,.137,0xf54b25],[.022,.133],[.006,.112],[.005,0]],0xda280e,64);
 clay.box(0,.006,0,.185,.001,.161,0xf1dcc0,.184);
 for(let i=0;i<28;i++)clay.box(.117*(hash(i)-.5),.0075,.11*(hash(i+72)-.5),.003,.002,.003,i%2?0xbf4918:leaf,hash(i));
 clay.finish();
 const fold=tortilla(T,meal,paint(8));
 const pork=garnish(T,meal,paint(0),true),mushroom=garnish(T,meal,paint(0),false);
 const green=lime(T,plate,paint(7)),salsa=servingWare(T,meal,paint(7));
 for(let i=0;i<24;i++)salsa.turn(.099*(hash(i)-.5),.036+.009*hash(i+22),.024*(hash(i+13)-.5),[[0,.005],[.009,.006],[.016,.002],[.017,0]],0xa92c10,7);
 const red=salsa.finish();
 const hands=[-1,1].map(s=>fingers(T,meal,paint(0),s));
 const limeGrip=pinch(T,plate,paint(0),false),spoonGrip=pinch(T,plate,paint(0),true);
 const drops=scenery(T,plate,paint(7)),spoon=scenery(T,plate,paint(2));
 const drips=new T.Group();
 for(let j=0;j<9;j++)drops.oval(.021*sin(j*6.79),-.018*j,.011*cos(j),.002,.006,.002,0xdbeb98);
 spoon.oval(0,0,0,.025,.004,.019,0xc7c8bd);
 spoon.tube(0,0,0,.145,.042,.035,.007,0xccccc9);
 let n=plate.children.length;spoon.finish();
 const ladle=new T.Group();ladle.add(...plate.children.slice(n));plate.add(ladle);
 n=plate.children.length;drops.finish();drips.add(...plate.children.slice(n));plate.add(drips);

 const spices=servingWare(T,root,paint(2)),sauces=servingWare(T,root,paint(7));
 for(const s of [-1,1])for(const j of [0,1]){
   const x0=x+s*.077,z=-5.582+j*.095;
   spices.box(x0,top+.039,z,.15,.078,.094,0xa3a397);
   sauces.box(x0,top+.079,z,.132,.003,.081,j?s>0?0xa51d10:0x48712c:s>0?0xb05b15:0x2b4617);
   for(let k=0;k<25;k++)sauces.box(x0+.118*(hash(k)-.5),top+.081,z+.062*(hash(k+31)-.5),.004,.004,.004,k%2?0xf9c96f:0x8f6516)
 }
 spices.finish();sauces.finish();
 function pose(order,passed,kind,season,bite,done){
   plate.visible=!!order&&passed>0;
   if(!plate.visible){served.set(0,0,0);return}
   const u=ease((passed-.067)/.837);
   plate.position.set(x-.367*(1-u),top+.001+.142*sin(PI*u),-5.581+.488*u);
   served.copy(plate.position);
   plate.rotation.y=(1-u)*.477-.073;
   pork.visible=order==='pork';mushroom.visible=!pork.visible;
   const pick=ease(bite*1.76),up=ease((bite-.182)*1.476);
   meal.visible=!done;
   fold(pick);
   meal.position.set(.006*sin(pick*PI),.008+.046*pick+.282*up,.032*pick+.486*up);
   meal.rotation.set(-up*.212,.016+.19*up,.062*sin(up*PI));
   for(let j=0;j<2;j++){
     const hand=hands[j];
     hand.visible=bite>0;hand.position.set((j?1:-1)*.207*(1-ease(bite*6)),-.257*(1-ease(bite*6)),.062*(1-pick))
   }
   // Lift from the tray, squeeze or tip, then put the fruit or spoon down.
   const f=ease(min((season-.133)*3.57,(.866-season)*3.57));
   const hold=ease(min(season*6.87,(1-season)*6.87));
   const hot=kind==='red',salt=season>.518;
   const k=hot?0:f;
   green.position.set(.041*(1-k), .012+.124*k,-.094*(1-k));
   green.rotation.z=2.932*k;green.rotation.y=.351*k;
   green.scale.z=1-.28*ease(min((season-.39)*12,(.646-season)*12))*(hot?0:1);
   ladle.visible=hot&&hold>0;
   ladle.position.set(.078*(1-f)-.068*f,.078+.026*f,-.382*(1-f)+.027*f);
   ladle.rotation.x=-ease(min((season-.38)*7.93,(.711-season)*7.93))*1.433;
   const grasp=hot?spoonGrip:limeGrip;
   spoonGrip.visible=hot&&hold>0;limeGrip.visible=!hot&&hold>0;
   if(hot){
     grasp.position.set(.094,.027,.023).applyQuaternion(ladle.quaternion).add(ladle.position);
     grasp.rotation.x=ladle.rotation.x*.368
   }else grasp.position.copy(green.position);
   grasp.position.x+=.354*(1-hold);grasp.position.y+=.024*(1-hold);grasp.position.z+=.269*(1-hold);
   drips.visible=!hot&&season>.426&&season<.628;
   drips.position.set(hot?-.021:0,.129-(season-.49)*.389,0);
   drips.scale.y=hot?.68:1;
   red.visible=hot&&salt
 }
 return pose
}
