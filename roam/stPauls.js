import {glass,masonry} from './civic.js';
import {floor} from './riverWalk.js';

const {sin,cos,PI}=Math;
const stone=0xb8976e,sand=0xd5b182,limestone=0xdebd91,oxide=0x88472b;
const band=0x83583d,fawn=0xa8835d,slate=0x373330,dark=0x342a24,pane=glass+0x252622;

function lancet(m,x,y,z,w,h,frame=stone,glass=pane){
 const {box,face,bar}=m;
 const r=w*.5,top=y+h-r*1.534;
 box(x,(top+y)*.5,z,w,top-y,.093,glass);
 const t=.045+w*.038;
 for(const s of [-1,1]){
   box(x+r*s,(top+y)*.5,z+.022,t,top-y,t*1.434,frame);
   let prev;
   for(let i=0;i<=5;i++){
     const a=1.115*i/5,b=1-Math.cos(a);
     const X=x+s*r*(1-b*1.786),Y=top+1.707*r*sin(a);
     if(i){
       const p=[X,Y,z+.072];
       face([x,top,z+.072],s>0?prev:p,s>0?p:prev,null,glass);
       bar(...prev,...p,t*.61,frame,4)
     }
     prev=[X,Y,z+.072]
   }
 }
 box(x,y,z,w+t,t,t*2,frame)
}

function spire(m,x,y,z,width,finish){
 const {turn,bar}=m,h=finish-y,r=width*.5;
 const shelves=[[0,1.047],[.041,1],[.069,1.024],[.079,.988],[.844,.138],[.946,.064],[.967,.019]];
 turn(x,y,z,shelves.map(([d,a])=>[d*h,r*a]),oxide,8,1,PI/8);
 for(let i=0;i<8;i++){
   const t=(i+.5)*PI/4;
   bar(x+sin(t)*r,y+.061*h,z+cos(t)*r,x+sin(t)*.068*r,y+.943*h,z+cos(t)*.068*r,.126,i%2?sand:stone,4,.051)
 }
 for(const a of [.074,.328,.637,.893]){
   const u=1.077-a*1.098;
   turn(x,y+a*h,z,[[0,r*u],[.271,r*u]],band,8,1,PI/8)
 }
 turn(x,y+h*.944,z,[[0,.201],[.413,.343],[.62,.269],[.702,.07],[h*.071,.012]],slate,6)
}

function turret(m,x,y,z,r){
 const {turn}=m;
 turn(x,y,z,[[0,r],[.51*r,r*1.076],[.73*r,.791*r],[r*2,.66*r],[r*2.379,.819*r],[r*5.845,.113*r],[r*6.378,.001]],sand,6)
}

function tower(m,x,z,central){
 const {box,turn,at}=m;
 const r=central?6.373:4.12,h=central?61.477:43.933,base=central?35.25:floor;
 at(x,0,z);
 box(0,(h+base)*.5,0,2*r,h-base,2*r,stone);
 for(let i=0;i<4;i++){
   const a=PI*i/2;
   at(x+r*sin(a),0,z+r*cos(a),a);
   box(0,h-2.121,0,2.04*r,3.868,.752,fawn);
   for(let j=-2;j<=2;j++){
     const u=j*r*.328;
     if(central||j%2===0)lancet(m,u,h-11.115,.422,.186*r,6.117,sand,dark);
     box(u,h-1.852,.4,.149*r,1.724,.062,dark);
     box(u,h-1.854,.422,.152,1.79,.138,limestone)
   }
   if(!central){
     lancet(m,0,15.075,.158,2.672,9.32,limestone);
     for(const k of [-1,1])lancet(m,k*1.285,27.91,.185,1.703,3.42,limestone);
     box(0,19.184,.258,.187,7.981,.167,stone);
     m.bar(0,33.278,.123,0,33.278,.338,1.338,sand,12);
     m.bar(0,33.278,.339,0,33.278,.371,.91,dark,12);
     for(let j=0;j<6;j++){
       const q=j*PI/3;
       m.bar(.947*cos(q),33.278+.947*sin(q),.444,.3*cos(q),33.278+.3*sin(q),.444,.095,limestone,4)
     }
   }
 }
 at(x,0,z);
 for(const d of [h-11.5,h-4.431,h-2.986,h-.292]){
   box(0,d,0,2*r+1.399,.57,2*r+1.399,limestone);
   box(0,d-.422,0,2*r+1.061,.266,2*r+1.061,band)
 }
 for(let i=0;i<4;i++){
   const X=(i<2?1:-1)*r*.893,Z=(i%2?1:-1)*r*.893;
   box(X,(base+h)*.5,Z,2.29,h-base,2.29,sand);
   for(let p=base+1;p<h-1.51;p+=2.62)box(X,p,Z,2.317,.357,2.317,band);
   turn(X,h-7.56,Z,[[0,1.31],[6.6,1.29],[7.71,1.54]],stone,8);
   turret(m,X,h,Z,central?1.449:.996)
 }
 spire(m,0,h,0,2*r,central?101.3:67.152)
}

export function* cathedral(T,scene,mat){
 const m=masonry(T,scene,mat),{at,face,box,bar}=m;
 at(40,0,-236.31);
 box(0,20.18,-41,12.461,21.502,82,stone);
 box(0,18.026,-33.201,21.718,15.443,45.03,fawn);
 face([-6.64,30.439,0],[6.64,30.439,0],[0,38.023,0],null,sand);
 for(const s of [-1,1]){
   const A=[6.638*s,30.29,.447],B=[0,38.028,.447];
   const D=[6.638*s,30.29,-80],E=[0,38.028,-80];
   if(s>0)face(A,D,E,B,slate);else face(B,E,D,A,slate);
   bar(...A,...B,.394,sand,5);
   box(6.38*s,30.289,-34,.424,.457,69,stone)
 }
 for(let j=0;j<15;j++)box(0,12.289+j*1.292,.081,13.45,.227,.139,band);
 for(const y of [12.082,16.995,18.092,20.14,30.826,31.539])
   box(.0,y,.217,14.056,.391,.714,sand);
 lancet(m,0,12.224,.658,5.19,7.338,sand,0x472f26);
 for(let k=-2;k<=2;k++){
   const x=k*1.823;
   lancet(m,x,20.594,.429,1.872,9.527-1.29*Math.abs(k),limestone);
   lancet(m,x*.757,32.13,.254,1.28,2.797-.59*Math.abs(k),stone,band)
 }
 for(const s of [-1,1]){
   box(s*4.811,18.128,.474,.647,11.686,1.31,limestone);
   turret(m,s*4.811,23.98,.46,.534)
 }
 box(0,38.393,.496,.282,3.19,.338,slate);box(0,39.076,.49,1.404,.318,.318,slate);
 for(let i=0;i<9;i++){
   at(29.229,0,-247.085-4.966*i,-PI/2);
   box(0,18.031,0,5.034,15.45,.137,fawn);
   lancet(m,0,15.731,.17,2.47,7.491,sand);
   for(let k=0;k<9;k++)box(2.39,13.162+k*1.389,.548,1.24,.293,1.754,band);
   box(2.384,18.115,.441,1.203,15.201,1.845,sand);
   bar(2.354,25.73,1.13,2.354,30.579,-4.283,.573,stone,5);
   turret(m,2.354,25.64,.874,.734)
 }
 m.finish();yield;
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const spires=masonry(T,scene,mat);
 for(const s of [-1,1])tower(spires,40+s*9.168,-240.518,false);
 tower(spires,40,-294.79,true);
 spires.finish(!compact);yield
}
