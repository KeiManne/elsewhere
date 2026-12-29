import {port,north,south,quay} from './riverWalk.js';
import {passageFrame} from './passage.js';
import {masonry,lamp,glass} from './civic.js';
import {plate} from './swanston.js';
import {gum} from './southbank.js';

const {PI,sin,cos,atan2,abs}=Math;
const hull=0xdad8ca,steel=0xa1a59f,ink=0x243536,tint=0x225267;
const glasshouse=glass+0x1a333a;
function waterbus(T,parent,mat){
 const m=masonry(T,parent,mat),{box,bar,face}=m;
 const ribs=[[-10.178,.078],[-9.64,1.01],[-8.627,1.929],[-6.42,2.164],[6.46,2.155],[10.223,2.066]];
 for(const s of [-1,1]){
   for(let j=1;j<ribs.length;j++){
     const [z,a]=ribs[j-(s<0?0:1)],[w,b]=ribs[j-(s<0?1:0)];
     const band=(y,h,d,e,c)=>face([s*a*d,y,z],[s*a*e,h,z],[s*b*e,h,w],[s*b*d,y,w],c);
     band(-1.137,.17,.695,.919,tint);
     band(.17,.94,.919,1,hull);
     band(.941,1.127,1,1.034,ink);
     band(1.127,1.235,1.034,1,hull);
     if(s===1)face([-a,1.235,z],[-b,1.235,w],[b,1.235,w],[a,1.235,z],hull);
     bar(s*a,1.81,z,s*b,1.81,w,.026,steel);
     bar(s*a,1.806,z,s*a,1.239,z,.027,ink)
   }
   for(let i=0;i<11;i++){
     const z=i*1.204-5.231;
     box(s*2.113,1.986,z,.056,1.014,1.094,glasshouse);
     box(s*2.128,1.945,z-.58,.095,1.186,.1,ink);
     box(s*1.863,2.549,z,.309,.117,1.015,glasshouse);
     box(s*2.06,2.547,z,.112,.136,.084,steel)
   }
   for(const z of [-6.31,4.31,7.643])bar(s*2.219,1.236,z,s*2.23,.453,z+.197,.106,ink);
   box(s*2.126,1.335,.722,.142,.264,13.334,hull);
   box(s*2.116,1.58,.728,.064,.13,13.345,ink);
   box(s*2.013,2.525,.663,.189,.117,13.561,ink);
   bar(s*1.731,2.581,7.246,s*1.708,1.21,8.424,.055,hull)
 }
 box(0,.523,10.217,4.039,1.414,.092,hull);
 box(0,1.802,.854,4.164,1.051,12.828,0x273635);
 box(0,2.128,-5.97,4.077,1.209,1.32,glasshouse);
 box(0,1.536,-6.23,4.124,.722,1.228,hull);
 box(0,2.911,-5.962,4.258,.216,1.931,hull);
 box(0,2.65,.963,3.413,.16,12.479,hull);
 for(let j=0;j<9;j++)box(0,2.773,-4.311+1.284*j,3.07,.114,1.019,0x64767f);
 box(0,2.034,7.356,3.981,1.54,.195,glasshouse);
 for(const x of [-1.921,-.678,.678,1.921])box(x,2.359,-6.667,.087,1.01,.086,hull);
 box(0,2.404,-6.72,.339,.168,.115,lamp+0xffccb6);
 bar(0,2.737,-4.74,0,4.148,-4.74,.048,hull);
 bar(-.482,3.531,-4.74,.47,3.531,-4.74,.066,hull);
 m.finish()
}
function jetty(m,x,z,yaw,width,span,y){
 const {at,box,bar}=m;
 at(x,0,z,yaw);
 box(0,y-.392,0,span,.79,width,0x4e3728);
 for(let j=0;j<span/.314;j++)box(-span*.5+j*.314,y+.03,0,.304,.084,width,gum+0x8c6447);
 for(let i=-1;i<=1;i+=2){
   const side=(width*.5-.173)*i;
   for(let j=-span/2;j<span/2+.02;j+=span/5){
     bar(j,-.51,side,j,y+.852,side,.134,ink,8);
     bar(j,y+.726,side,j,y+.885,side,.136,steel,8);
     if(i<0)bar(j-.123,.197,side-.166,j-.122,y-.107,side-.166,.198,ink,8)
   }
   box(0,y-.281,i*width*.5,span,.145,.08,steel)
 }
}

export function* ferries(T,scene,mat,water){
 const m=masonry(T,scene,mat),{box,bar,at,turn}=m;
 const slope=-atan2(23,109);
 at(port.x-1.31,quay,port.z,PI/2);
 passageFrame({box,light:(x,y,z,w,h,d,ink)=>box(x,y,z,w,h,d,lamp+ink),
   label:(x,y,z,w,h,text,bg,col)=>plate(T,scene,text,port.x-1.31+z,quay+y,port.z-x,PI/2,w,h,bg,col)},'South Beach');
 for(const x of [-233,-192,-146.12,-104.26]){
   jetty(m,x,south(x)-3.393,slope,7.742,28.168,1.06);
   box(0,1.193,3.097,4.148,.168,1.37,0x948878);
   for(const s of [-1,1])bar(s*1.219,2.783,3.934,s*1.219,2.011,2.228,.044,steel,6)
 }
 at(-122,0,south(-122)+2.7,slope);
 for(const x of [-2.551,2.551])bar(x,quay,0,x,5.487,0,.098,ink);
 box(0,5.086,.0,5.511,.944,.188,ink);
 at(0,0,0);
 plate(T,scene,'Yarra River     /     Southbank',-122.023,5.091,south(-122)+2.812,slope,5.387,.816,'#1a323d');
 for(const h of [-319.27,-588.71]){
   const a=south(h),b=north(h),centre=(a+b)*.5;
   box(h,7.031,centre,19.63,1.169,a-b+27,0x5b574e);
   box(h,7.624,centre,19.91,.335,a-b+28,0xa99a8a);
   for(let s=0;s<=3;s++){
     const z=b+(a-b)*s/3;
     turn(h,-.571,z,[[0,2.1],[3.77,1.961],[5.247,2.523],[7.243,5.089]],0x686359,8,1.19);
     bar(h+7.5,7.561,z,h+7.5,12.172,z,.086,ink,5);
     box(h+7.5,12.14,z,.44,.191,2.216,lamp+0xffd699)
   }
   for(const y of [7.992,8.725])box(h+9.915,y,centre,.078,.091,a-b+31,0x403b36);
   for(let z=b-9;z<a+11;z+=2.14)box(h+9.94,8.118,z,.11,1.184,.093,steel)
 }
 // Brick vaults beyond the river path below the tracks. Each arch has
 // depth, a sill and a strip of warm light below the soffit.
 for(let i=0;i<34;i++){
   const x=-42.116-i*8.107,z=north(x)-10.6;
   at(x,2.58,z,slope);
   const brick=i%3?0x8d4835:0x9c5945;
   box(.0,3.444,-1.748,8.332,6.921,3.615,brick);
   box(.0,1.718,.11,6.144,3.201,.167,glasshouse);
   box(.0,3.073,.208,6.082,.137,.221,ink);
   box(.0,3.187,.233,3.272,.093,.137,lamp+0xffcc90);
   for(let j=0;j<9;j++){
     const a=j*PI/9,b=(j+1)*PI/9;
     const pt=t=>[3.07*cos(t),3.259+2.413*sin(t),.217];
     m.face([0,3.267,.244],pt(a),pt(b),null,0x45302a);
     bar(...pt(a),...pt(b),.208,j%2?0xb4865f:0xd0a377,4)
   }
   box(0,6.917,.0,8.336,.394,1.051,0xc1af8f);
   box(.0,7.901,-.225,8.326,1.621,.524,brick);
   box(.0,8.774,-.203,8.312,.263,.805,0xe1c79b);
   for(const s of [-1,1])box(3.579*s,3.518,.208,.599,6.932,.587,0xc4865e)
 }
 m.finish();yield;
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const root=new T.Group();scene.add(root);waterbus(T,root,mat);
 const noMobileShadow=b=>{if(compact)b.traverse(o=>{if(o.isMesh)o.castShadow=false})};
 const parked=root.clone();
 parked.position.set(-171.3,.016,south(-171.3)-8.618);
 parked.rotation.y=PI*.5+slope;
 noMobileShadow(parked);
 scene.add(parked);
 for(const x of [-80.43,-147.342,-222.568]){
   const moored=root.clone();moored.position.set(x,.04,north(x)+5.498);moored.rotation.y=PI*.5+slope;
   noMobileShadow(moored);
   scene.add(moored)
 }
 root.rotation.y=PI*.5+slope;
 let x=100.1,s=-1;
 function step(time,dt){
   x+=s*4.08*dt;
   if(abs(x)>481){s*=-1;root.rotation.y+=PI}
   root.position.set(x,.067+.056*sin(time*1.73),10.08+.21*x);
   root.rotation.z=.027*sin(1.637*time+.817);
   root.rotation.x=.011*cos(1.744*time);
   water.wake.set(x-s*6.861,root.position.z-s*1.411,s)
 }
 return {step,pos:root.position}
}
