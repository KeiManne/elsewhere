import {grasp} from './grasp.js';

// The camera, card and fork all turn with the wrist. Specify pad positions
// in millimetres relative to the heel of the palm. Mirroring the two card
// grips keeps both thumbs on the blank side as the writing turns over.
const card=[
 [[-49,21,-63],[-.64,-.64,-.43],[-29,83,-28]],
 [[-56,36,-85],[-.93,.19,.31],[-6,37,-117]],
 [[-65,9,-85],[-.88,.03,.41],[-11,17,-127]],
 [[-56,-14,-85],[-.91,-.1,.37],[-16,-18,-119]],
 [[-42,-34,-84],[-.82,-.17,.52],[-12,-39,-103]]
];
const shutter=[
 [[-48,14,37],[-.77,-.39,.41],[-18,61,5]],
 [[-39,51,-79],[-.93,-.23,.29],[-8,50,-111]],
 [[-49,21,-85],[-.85,-.04,.52],[-16,22,-116]],
 [[-44,-7,-85],[-.87,.08,.48],[-17,-14,-111]],
 [[-33,-29,-84],[-.74,.24,.62],[-9,-39,-102]]
];
const focus=[
 [[-51,75,-36],[-.796,.39,-.399],[-6,83,-13]],
 [[-24,45,-134],[-.633,.76,.121],[14,36,-127]],
 [[-24,36,-139],[-.69,.72,.075],[17,6,-129]],
 [[-23,18,-133],[-.78,.62,.08],[14,-16,-117]],
 [[-24,-3,-119],[-.869,.47,.152],[15,-37,-101]]
];
const fork=[
 [[-41,33,-61],[-.19,-.794,-.56],[-51,71,-23]],
 [[-44,38,-94],[-.358,.239,.9],[-9,33,-113]],
 [[-49,16,-74],[-.168,.118,.97],[-17,8,-109]],
 [[-46,-7,-59],[-.221,.11,.97],[-19,-12,-101]],
 [[-41,-29,-55],[-.326,.214,.91],[-15,-39,-91]]
];
const rest=[
 [[-45,46,-83],[-.33,-.211,-.92],[-23,71,-43]],
 [[-22,33,-158],[-.546,.1,-.831],[19,33,-122]],
 [[-26,6,-168],[-.609,-.02,-.786],[22,1,-123]],
 [[-31,-21,-156],[-.686,-.12,-.713],[17,-23,-116]],
 [[-38,-49,-131],[-.706,-.188,-.681],[9,-45,-98]]
];

export function propHand(T,actor,side,skin,wrist){
 const contact=actor===9?card:actor===8?side===-1?shutter:focus:actor===0&&side===1?fork:null;
 if(!contact)return;
 function form(targets){
   const g=grasp(T,[0,0,0],0,0,targets,side,0);
   g.deleteAttribute('finish');
   const {position:p,color:c,normal:n}=g.attributes;
   const dye=new T.Color(skin);
   for(let k=0;k<p.count;k++){
     const back=.5+.5*n.getX(k)*side;
     const touch=T.MathUtils.smoothstep(-p.getZ(k),.024,.103);
     const v=.79+.169*back-.14*(1-back)*touch;
     c.setXYZ(k,dye.r*v,dye.g*v*(1-.074*touch),dye.b*v*(1-.067*touch))
   }
   return g.rotateX(-Math.PI/2)
 }
 const g=form(contact);
 if(contact===focus||contact===fork){
   const open=form(rest);
   const motion=['position','normal'].map(name=>{
     const attr=g.attributes[name];
     attr.setUsage(T.DynamicDrawUsage);
     return {attr,start:open.attributes[name].array,end:attr.array.slice()}
   });
   open.dispose();
   let last=1;
   wrist.userData.close=t=>{
     if(t===last)return;
     for(const {attr,start,end} of motion){
       for(let i=0;i<start.length;i++)attr.array[i]=start[i]+t*(end[i]-start[i]);
       attr.needsUpdate=true
     }
     last=t
   }
 }
 return g
}
