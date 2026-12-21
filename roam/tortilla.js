import {servingWare,seats} from './taqueriaRoom.js';
import {pans,spoon} from './salsas.js';
import {icedTea} from './tumbler.js';
import {cradle,pinch} from './servingHands.js';
import {counterMesh} from './counterMesh.js';
import {tableLight} from './tableLight.js';
import {food,tortilla,filling,halfLime} from './masa.js';

const {PI,cos,sin,abs,min,max}=Math;
const tau=2*PI;
const hash=i=>{const v=sin(i*19.87+283.911)*222.37;return v-Math.floor(v)};
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
const leaf=0x4c781e;
const top=1.068;

export function supper(T,root,paint,served){
 const x=seats[3],plate=new T.Group(),meal=new T.Group();
 root.add(plate);plate.add(meal);
 const {material,hand:shadow,lift,curl,order:choice}=tableLight(T,paint(0));
 const tea=icedTea(T,root,paint(0).uniforms,shadow);
 // Pressed pulp board, just off square to the grout.
 const mat=counterMesh(T,root,material);
 mat.grid(64,4,(u,v,i,j)=>{
   const a=u*tau,dx=sin(a),dz=cos(a);
   const edge=1/(dx**16+dz**16)**(1/16);
   const w=[.073,.074,.0737,.073,.0][j]*edge;
   const sx=dx*w,sz=dz*w;
   mat.vertex(-.613+.989*sx+.147*sz,top+[0,.00038,.0021,.0024,.0024][j],
     -5.151-.147*sx+.989*sz,0xffffff,j<2?.437:1,food.coaster,.5+sx/.148,.5-sz/.148)
 },true);
 mat.build();
 const rim=counterMesh(T,plate,material);
 const white=0xffffff;
 rim.lathe(0,0,0,[[0,.078,white,.44],[.002,.093,white,.6],[.006,.111,white,.68],[.016,.128,white,.79],
   [.019,.135,white],[.02,.138,white],[.022,.139,white],[.023,.138,white],[.0234,.135,white],[.022,.131,white],
   [.019,.126,white],[.012,.116,white],[.008,.109,white],[.0065,.102,white],[.0055,.094,white],[.005,.075,white],[.005,0,white]],112,food.clay);
 rim.build();
 // Leave the liner in the dish as the tortilla folds. The corners follow
 // the inside of the flared rim and bend a little above it.
 const liner=counterMesh(T,plate,material);
 liner.grid(40,38,(u,v)=>{
   const s=(u-.5)*.206,t=(v-.5)*.19;
   const x=s*.983-t*.184,z=t*.983+s*.184;
   const r=Math.hypot(x,z),w=ease((r-.068)*12);
   const edge=ease((r-.096)*23);
   const ripple=(.002*sin(86*x-23*z)+.0018*sin(131*z)+.0025*cos(15*x+55*z))*w;
   const h=.00587+.0022*ease((r-.073)*31)+.0198*edge+max(-.0017,ripple);
   liner.vertex(x,h,z,white,.961+18*ripple,food.paper,u,1-v)
 });
 const paper=liner.build();
 const crumbs=servingWare(T,plate,paint(7));
 for(let i=0;i<46;i++){
   const a=hash(i+88)*tau,r=.069+.031*hash(52+i);
   crumbs.box(r*sin(a),.0073+.003*ease((r-.078)*46),r*cos(a),.001+.004*hash(104+i),.00089,.002*hash(i),i%2?0xbf4918:leaf,hash(i)*6)
 }
 crumbs.finish();
 const fold=tortilla(T,meal,material);
 const pork=filling(T,meal,material,true),mushroom=filling(T,meal,material,false);
 const green=halfLime(T,plate,material);
 // The spoon belongs to the salsa tray, even while the plate is in transit.
 const rack=new T.Group();
 root.add(rack);rack.position.set(x,top+.001,-5.093);rack.rotation.y=-.073;
 const dress=spoon(T,rack,meal,material,[pork,mushroom]);
 const hands=[-1,1].map(s=>cradle(T,meal,material,s));
 const limeGrip=pinch(T,plate,material,false),spoonGrip=pinch(T,plate,material,true);
 dress(0,spoonGrip,0);
 const drips=[];
 for(let j=0;j<7;j++){
   const c=0xbbd171;
   const drop=counterMesh(T,plate,material);
   drop.lathe(0,0,0,[[-.0031,0,c],[-.001,.0014,c],[.001,.0011,0xe2f6a1],[.006,0,c]],7,food.onion);
   drips.push(drop.build())
 }
 pans(T,root,material,x,top);
 plate.traverse(o=>{if(o.isMesh)o.castShadow=true});
 rack.traverse(o=>{if(o.isMesh)o.castShadow=true});
 function pose(order,passed,kind,season,bite,done,focalPoint,impact){
   tea(impact);
   plate.visible=!!order&&passed>0;
   if(!plate.visible){
     if(served.y)dress(0,spoonGrip,0);
     served.set(0,0,0);shadow.set(0,0,0);return
   }
   const u=ease((passed-.067)/.837);
   plate.position.set(x-.367*(1-u),top+.001+.142*sin(PI*u),-5.581+.488*u);
   served.copy(plate.position);
   plate.rotation.y=(1-u)*.477-.073;
   pork.mesh.visible=order==='pork';mushroom.mesh.visible=!pork.mesh.visible;choice.value=+mushroom.mesh.visible;
   paper.visible=pork.mesh.visible;
   const pick=ease((bite-.201)*3.06),up=ease((bite-.376)*2.138);
   meal.visible=!done;
   fold(pick);curl.value=pick;
   meal.position.set(.009*sin(pick*PI)-.014*sin(up*PI),.008+.046*pick*pick+.282*up,.032*pick+.486*up);
   focalPoint.copy(meal.position).applyQuaternion(plate.quaternion).add(plate.position);
   focalPoint.y+=.03;
   meal.rotation.set(-up*.212,.016+.177*up-.053*sin(pick*PI),-.047*pick+.123*sin(up*PI));
   for(let j=0;j<2;j++){
     const hand=hands[j];
     const arrive=ease((bite-(j?.041:0))*(j?6.31:4.86));
     hand.visible=bite>0;
     hand.rotation.z=(j?1:-1)*.27*(1-arrive);
     hand.rotation.y=(j?1:-1)*.145*(1-arrive);
     if(hand.visible)hand.place(pick,arrive)
   }
   // Lift from the tray, squeeze or tip, then put the fruit or spoon down.
   const f=ease(min((season-.133)*3.57,(.866-season)*3.57));
   const hold=ease(min(season*6.87,(1-season)*6.87));
   const hot=kind==='red',k=hot?0:f;
   material.uniforms.juice.value=hot?0:ease((season-.486)*7);
   const grip=ease(min((season-.356)*12,(.659-season)*12))*k;
   // Rotate about the lime's centre so the padded fingertips stay on
   // opposite sides of the rind as the two faces turn over the plate.
   const a=2.978*k+.078,px=.052*(1-k),py=.021+.117*k,pz=-.091*(1-k);
   green.position.set(px+.011*sin(a),py-.011*cos(a),pz);
   green.rotation.set(.151*(1-k),0,a);green.scale.z=1-.231*grip;
   const grasp=hot?spoonGrip:limeGrip;
   spoonGrip.visible=hot&&hold>0;limeGrip.visible=!hot&&hold>0;
   dress(hot?season:0,spoonGrip,choice.value);
   if(!hot){
     grasp.position.set(px-.002,py-.021,pz+.001);
     grasp.rotation.z=-.094*k;
     grasp.scale.z=1-.215*grip
   }
   grasp.position.x+=.327*(1-hold);grasp.position.y+=.086*(1-hold);grasp.position.z+=.312*(1-hold);
   for(let j=0;j<drips.length;j++){
     const v=(season-.395-.0273*j)*9.06,drop=drips[j];
     drop.visible=!hot&&v>0&&v<1;
     if(drop.visible)drop.position.set(.015*sin(j*8.302)*(1+v),.129-.096*v*v,.007*cos(j))
   }
   shadow.set(0,0,0);
   if(hold>0)shadow.set(.034,.034,.039).applyQuaternion(grasp.quaternion).add(grasp.position).applyQuaternion(plate.quaternion).add(plate.position);
   lift.value=done?1:meal.position.y-.008
 }
 return pose
}
