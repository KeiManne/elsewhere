import {masonry,lamp} from './civic.js';
import {quay,south} from './riverWalk.js';
import {post,handrail,edgeStone} from './trackBed.js';

const {PI,sin,cos,hypot,atan2}=Math;
const iron=post+0x334543,cap=handrail+0xa6977e,bronze=handrail+0xbc8754;
const gum=0x2f000000;

// Recess the tape just proud of the moulding and carry the grab line
// through the four clips. The front faces the promenade, local +Z.
function ring({box,bar,face}){
 const centre=.904,orange=0xf35110,white=0xf8e9c5;
 for(const side of [-1,1]){
   box(side*.151,centre,.016,.057,.717,.062,iron);
   for(const k of [-1,1]){
     box(side*.151,centre+k*.31,.113,.062,.041,.192,cap);
     bar(side*.151,centre+k*.31,.209,side*.151,centre+k*.31,.218,.012,iron,6)
   }
 }
 box(0,centre-.264,-.021,.473,.084,.127,iron);
 let prev,cord;
 for(let i=0;i<=48;i++){
   const a=i*PI/24,u=sin(a),v=cos(a);
   const tape=i%12>=4&&i%12<=8;
   const path=[],line=[];
   for(let j=0;j<=10;j++){
     const t=j*PI/5,w=.073+(tape?.002:0),r=.304+cos(t)*w;
     path.push([u*r,centre+v*r,.124+sin(t)*w]);
     if(i&&j){
       const colour=i%12>=5&&i%12<=8?white:j===8?0x9d3014:orange;
       face(prev[j-1],prev[j],path[j],path[j-1],colour)
     }
   }
   // A separate rope, loose at the sides and under the lower pair of clips.
   const slack=.5+.5*cos(a*4);
   for(let j=0;j<=5;j++){
     const b=j*.4*PI,r=.369+.061*slack+.009*cos(b);
     line.push([u*r,centre+v*r-.019*slack,.14+.024*slack+.009*sin(b)]);
     if(i&&j)face(cord[j-1],cord[j],line[j],line[j-1],j===1?0xc0a279:0xf5dba2)
   }
   if(i%12===6)bar(u*.31,centre+v*.31,.126,u*.369,centre+v*.369,.136,.022,white,8);
   prev=path;cord=line
 }
}

function mooring({box,turn,bar,face}){
 box(0,.022,0,.463,.044,.297,iron);
 for(const s of [-1,1]){
   for(const t of [-1,1])bar(.199*s,.044,.12*t,.199*s,.066,.12*t,.019,cap,6);
   turn(s*.087,.041,0,[[0,.101],[.028,.092],[.052,.065],[.179,.061],[.203,.072]],iron,10)
 }
 bar(-.277,.23,0,.277,.23,0,.059,iron,10);
 for(const s of [-1,1])bar(.277*s,.23,0,.291*s,.23,0,.059,cap,10,.044);
 // One continuous line around the horns, spiralling out onto the stone.
 let last;
 for(let i=0;i<=96;i++){
   const q=i/96,a=7*PI*q,r=.109+Math.min(1,q*3)*.102+Math.max(0,q-.4)*.277;
   const y=.016+.128*Math.max(0,1-q*1.96),k=Math.max(0,q-.907);
   const points=[];
   for(let j=0;j<=6;j++){
     const b=j*PI/3,u=r+.014*cos(b);
     points.push([sin(a)*u+k*7,y+.014*sin(b),cos(a)*u*.773+k*4.73]);
     if(i&&j)face(last[j],last[j-1],points[j-1],points[j],(i+j)%4?0xb39468:0x98764b)
   }
   last=points
 }
}

// Copy the bend of the Yarra exactly. All the uprights and fittings
// stay inside the existing river setback, including the life ring.
export function promenade(T,scene,mat){
 const m=masonry(T,scene,mat),{at,box,bar,turn,face}=m;
 function run(l,r,count){
   const yaw=-atan2(south(r)-south(l),r-l);
   const length=hypot(r-l,south(r)-south(l));
   at(l,quay,south(l),yaw);
   box(length/2,.005,.31,length,.02,.625,edgeStone);
   box(length/2,.012,.647,length,.012,.045,iron);
   for(let i=0;i<=count;i++){
     const x=i*length/count;
     if(i||l===-134){
       turn(x,.013,.16,[[0,.107],[.033,.107],[.059,.066],[.109,.054],[.125,.04],[.974,.039]],iron,8);
       bar(x,.883,.16,x,.917,.16,.048,bronze,8);
       if(i%3===1){
         bar(x,.948,.16,x,1.032,.16,.078,iron,10);
         bar(x,1.031,.16,x,1.109,.16,.058,lamp+0xf1af5e,10);
         bar(x,1.109,.16,x,1.14,.16,.073,iron,10,.056)
       }
     }
     if(i===0)continue;
     const a=(i-1)*length/count;
     box((a+x)*.5,.979,.16,x-a-.008,.067,.098,gum+0x926544);
     for(const h of [.322,.624]){
       const b=(a+x)*.5;
       for(const dz of [-1,1]){
         const u=dz<0?a:x;
         bar(u,h,.16,b,h-.048,.16,.01,cap,4);
         bar(u,h,.16,u-dz*.128,h-.004,.16,.018,bronze,6)
       }
     }
   }
 }
 run(-134,-109,9);run(-109,-84,9);run(-84,-15,20);
 for(const x of [-109.2,-89.61]){
   at(x,quay,south(x)+.317,-atan2(south(x+.1)-south(x),.1));
   ring(m)
 }
 for(const x of [-113.16,-99.34,-85.24]){
   at(x,quay+.015,south(x)+.38,-atan2(south(x+.1)-south(x),.1));
   mooring(m)
 }
 // A serrated run of pale caps along the dark wall just below paving.
 for(let x=-130;x< -82;x+=2.2){
   const l=x,r=x+2.19;
   at(0,0,0);
   face([r,quay-.21,south(r)-.061],[l,quay-.21,south(l)-.061],
     [l,quay-.012,south(l)-.061],[r,quay-.012,south(r)-.061],edgeStone)
 }
 return m.finish()
}

export {gum};
