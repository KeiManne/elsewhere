import {grasp} from './grasp.js';
import {counterMesh} from './counterMesh.js';
import {surfaceNormals} from './surfaceNormals.js';

const {PI,min,max,hypot,cos,sin}=Math;

// In the resting pose the forearm points down. While pouring, the palm
// points along +Z, the fingers curl around the back of the wooden grip.
export function kettleGrip(T,cloth){
 const g=grasp(T,[0,0,0],PI,-PI/2,[
   [[-28,-45,54],[.51,-.69,.35],[-60,-18,46]],
   [[-29,-65,71],[.04,.27,-1],[-30,-40,140]],
   [[-8,-65,64],[.01,.37,-1],[-7,-38,142]],
   [[14,-65,68],[.04,.39,-1],[17,-41,137]],
   [[33,-63,81],[.03,.19,-1],[37,-37,132]]
 ]);
 const p=g.attributes.position,c=g.attributes.color,base=new T.Color(0x503025);
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)+.039,z=p.getZ(i)-.075;
   const r=hypot(y,z),radius=.0185+min(.002,Math.abs(x)*.03);
   if(r<radius&&r>.00001)p.setXYZ(i,x,y*radius/r-.039,z*radius/r+.075);
   const shade=.54+.55*min(1,max(0,(r-radius)*72));
   c.setXYZ(i,base.r*shade,base.g*shade,base.b*shade)
 }
 const hand=new T.Mesh(g,cloth);
 hand.castShadow=hand.receiveShadow=true;
 return hand
}

export function cupGrip(T,cup,material){
 const hand=new T.Group();cup.add(hand);
 const wrist=[146,67,69],angle=1.128;
 const g=grasp(T,wrist,angle,.062,[
   [[11,86,75],[-.91,-.082,-.23],[74,81,88]],
   [[-10,87,-74],[-1,-.04,.36],[37,94,-91]],
   [[-10,65,-71],[-1,-.055,.33],[39,61,-84]],
   [[-2,45,-65],[-.92,.19,.32],[51,39,-76]],
   [[16,28,-54],[-.87,.22,.27],[56,23,-67]]
 ]);
 const p=g.attributes.position,c=g.attributes.color,uv=g.attributes.finish,hide=new T.Color(0x593425);
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=hypot(x,z);
   const radius=.045+.029*Math.sqrt(min(1,max(0,(y-.013)/.11)));
   if(y>0&&y<.12&&r<radius)p.setXYZ(i,x*radius/r,y,z*radius/r);
   const t=max(0,min(1,(r-radius)*73)),shade=.52+.51*t+.05*sin(305*y)*cos(286*z);
   c.setXYZ(i,hide.r*shade,hide.g*shade,hide.b*shade);uv.setZ(i,7)
 }
 surfaceNormals(T,g);
 const glove=new T.Mesh(g,material);glove.receiveShadow=true;hand.add(glove);
 const sleeve=counterMesh(T,hand,material);
 const rings=[[7,26],[17,31],[22,36],[23,41],[26,42],[29,42],[30,41],[46,41],[48,43],
   [51,42],[55,40],[57,46],[61,47],[64,50],[73,49],[81,50],[89,54],[112,53],[135,56],[175,62],[245,66],[316,68],[485,76]];
 sleeve.grid(32,rings.length-1,(u,v,i,j)=>{
   const [t,r]=rings[j],a=2*PI*u,fold=j<12?.15:1.9;
   const right=r*cos(a)+fold*sin(6*a+3*v),h=r*sin(a)+fold*sin(8*a-7*v);
   const length=t+fold*cos(5*a+.78);
   const dye=j===5?0xd2a965:j<11?0x47251b:j<14?0x723723:0x231f23;
   const yaw=angle-.00184*t;
   sleeve.vertex((wrist[0]+sin(yaw)*length+cos(yaw)*right)*.001,
     (wrist[1]+h-.318*t)*.001,(wrist[2]+cos(yaw)*length-sin(yaw)*right)*.001,
     dye,.94+.067*cos(9*a+34*v),7)
 },true);
 sleeve.build().receiveShadow=true;
 hand.visible=false;
 return hand
}
