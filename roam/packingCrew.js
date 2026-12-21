import {cityHero} from './cityHero.js';
import {actorsBelow} from './packingLight.js';
import {approach,packers} from './packingFloor.js';

const {PI,sin,cos,exp,min,max,atan2,hypot}=Math;
const blend=(a,b,k)=>a+(b-a)*k;
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;

// The two floor guards wear the same jacket. Packers each work one bench.
const uniforms=[
 [2,0x75412d,0x17131b,0x31333d,'crop',1.076,1.16],
 [11,0xa36342,0x958074,0x532f31,'crop',1.04,1.12],
 [6,0xd99569,0x7a4e28,0x216263,'crop',1.01,1.02],
 [4,0xb26744,0x281a24,0x257574,'bun',.96,.91],
 [8,0xd48c5d,0x49322a,0x2c6666,'cap',.99,1.02]
];


export function crew(T,set,faces,lights,api){
 const shoes=lights.shoes.value;
 const company=[],hands=[];
 const parcel=new T.BoxGeometry(1,1,1);
 const all=new T.Group();set.add(all);
 function recruit(){
   if(company.length===uniforms.length)return;
   const i=company.length,[face,skin,hair,top,style,h,w]=uniforms[i];
   const actor=cityHero(T,api.reduced,{local:'shift',fit:i<2?'suit':'polo',cast:faces,face,skin,hair,top,style,jean:0x21242b,trim:0xffc37b,slim:w<.95});
   actor.root.scale.set(w,h,h);
   actorsBelow(actor.root,lights);
   if(i<2)actor.root.position.set(i?-.89:2.39,0,i?-.59:.55);
   else{
     const [x,z,yaw]=packers[i-2];
     actor.root.position.set(x,0,z);actor.root.rotation.y=yaw;
     const stack=new T.Group();
     stack.position.set(x,.966,z-cos(yaw)*.719);stack.rotation.y=yaw;
     const paper=new T.Mesh(parcel,new T.MeshStandardMaterial({color:0xcd7081,roughness:.69}));
     const seal=new T.Mesh(parcel,new T.MeshStandardMaterial({color:0xf0ba87,roughness:.52}));
     paper.scale.set(.37,.104,.28);seal.scale.set(.086,.109,.288);
     stack.add(paper,seal);all.add(stack);actorsBelow(stack,lights);
     hands.push({x,z,yaw,fold:0,wait:0,stack,cycle:i*1.731})
   }
   all.add(actor.root);company.push(actor)
 }
 function place(dt,t,fight){
   let i=0;
   for(const g of fight.guards){
     const actor=company[i++];
     actor.root.position.set(g.x,0,g.z);
     actor.root.rotation.y=g.yaw;
     actor.update(dt,t,g.down?0:g.speed,0,0,0,0,0,g.down);
     stance(actor,g,dt,fight.engaged&&!fight.lost);
     const reach=g.down?min(1,g.down.time*2.9)*g.down.toward*.41:0;
     shoes[i].set(g.x+sin(g.yaw)*reach,0,g.z+cos(g.yaw)*reach)
   }
 }
 function work(dt,t,alert){
   for(const [i,p] of hands.entries()){
     const actor=company[i+2],[x,z,yaw,u,v]=packers[i];
     const oldX=p.x,oldZ=p.z;
     p.wait=alert?p.wait+dt:0;
     const duck=alert&&p.wait>.32+i*.143;
     const range=approach(p,duck?u:x,duck?v:z,dt*2.86);
     const speed=hypot(p.x-oldX,p.z-oldZ)/max(.001,dt);
     const face=range>.08?atan2(oldX-p.x,oldZ-p.z):yaw;
     p.yaw=turn(p.yaw,face,1-exp(-10*dt));
     p.fold+=((duck&&range<.12?1:0)-p.fold)*(1-exp(-9*dt));
     actor.root.position.set(p.x,0,p.z);actor.root.rotation.y=p.yaw;
     actor.update(dt,t,speed,0,0,alert&&!duck?-.56:0,0,p.fold);
     const atBench=1-min(1,hypot(x-p.x,z-p.z)*3);
     if(!alert&&!api.reduced)p.cycle+=dt*(2.24+.29*i);
     const cycle=p.cycle;
     const pass=sin(cycle+.24);
     p.stack.position.x=x+.178*pass;
     p.stack.rotation.y=yaw+.16*cos(cycle);
     p.stack.rotation.z=.054*sin(2*cycle);
     p.stack.position.y=.966+.012*Math.abs(sin(2*cycle));
     actor.body.rotation.x-=(.29+.086*cos(cycle))*atBench+.56*p.fold;
     actor.head.rotation.x-=.207*atBench*(alert?-1:1);
     actor.head.rotation.y+=.227*sin(cycle+.089)*atBench;
     for(const {s,arm,elbow} of actor.limbs){
       const reach=.5+.5*sin(cycle+s*1.35);
       arm.rotation.x=blend(arm.rotation.x,.4+.29*reach,atBench);
       arm.rotation.z=blend(arm.rotation.z,s*(.224-.08*reach),atBench);
       elbow.rotation.x=blend(elbow.rotation.x,1.05-.544*reach,atBench);
       elbow.rotation.z=(-s*(.49+.24*reach)+.31*cos(yaw)*pass)*atBench;
       arm.rotation.x+=p.fold*.87;elbow.rotation.x+=p.fold*1.57
     }
     shoes[i+3].set(p.x,0,p.z)
   }
 }
 return {recruit,place,work,get ready(){return company.length===uniforms.length}}
}

// The shoulder starts the movement. Let the glove settle before returning
// the weight to the back foot. Each guard draws breath before committing.
export function stance(actor,w,dt,ready){
 if(w.down)return;
 w.poise=(w.poise||0)+((ready?1:0)-(w.poise||0))*(1-exp(-dt*11));
 if(w.poise<.001)return;
 const draw=w.wind?sin(PI*min(1,w.wind/(w.player?.143:.51))):0;
 const drive=w.follow?sin(PI*.5*min(1,w.follow/.251))**2:w.wind?max(0,1-w.wind/.11):0;
 const struck=sin(PI*min(1,w.hurt/.36)),cover=w.guard;
 actor.body.rotation.x+=w.poise*(.21*struck-.104*drive-.074*cover);
 actor.body.rotation.y+=w.side*w.poise*(.48*drive-.36*draw-.26*struck);
 actor.head.rotation.y+=w.side*w.poise*(.09*draw-.41*drive-.29*struck);
 actor.head.rotation.x+=w.poise*(.292*struck-.127*cover);
 for(const {arm,elbow,s} of actor.limbs){
   const extend=s===w.side?drive:0,load=s===w.side?draw:0;
   arm.rotation.set(blend(arm.rotation.x,.39+.528*cover+1.097*extend-.35*load-.211*struck,w.poise),s*.072*w.poise,
     blend(arm.rotation.z,s*(.26+load*.42-.152*cover-.2*extend),w.poise),'YXZ');
   elbow.rotation.set(blend(elbow.rotation.x,1.984+.17*cover-1.84*extend-.387*struck,w.poise),0,
     blend(elbow.rotation.z,-s*(.358+.085*cover-.267*extend),w.poise))
 }
}
