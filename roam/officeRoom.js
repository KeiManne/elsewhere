import {screening} from './screening.js';
import {seaBreeze} from './officeGlass.js';
import {studioChart} from './officeChart.js';
import {sign} from './civic.js';
import {scenery} from './boardwalk.js';
import {workplace,storey,count,tread,rise,start,radius,bend,lip,landing,sill,annex,backWall} from './palms.js';
import {workbench} from './studioBench.js';
import {sunroom} from './sunroom.js';
import {studioLight} from './officeLight.js';
import {fastlaneSigns} from './palmsFront.js';
import {formula} from './formula.js';

const {PI}=Math;
const lime=0xede4d0,almond=0xd9c6ae,white=0xf7f2e5;
const ash=0xd09c6f,nut=0x935e40,deep=0x623831,iron=0x292a29,brass=0xc39153;
const shades=[ash,0xcf9967,0xc39368,0xbf8657,0xc58e5f];

// Screen print of the 31 upstairs, with a warm pool from the picture rail.
function thirtyOne(c,w,h){
 c.scale(w/600,h/366);
 c.fillStyle='#ead8ba';c.fillRect(0,0,600,366);
 c.fillStyle='#bd2b1d';c.beginPath();c.arc(321,174,145,0,2*PI);c.fill();
 c.fillStyle='#241e1f';c.fillRect(0,277,600,8);
 c.font='italic 900 95px Arial';c.fillText('31',19,102);
 c.font='bold 23px Arial';c.fillText('FASTLANE',23,331);
 c.font='17px monospace';c.fillText('SOUTH BEACH',462,330);
 c.save();c.translate(2,0);c.transform(1,0,-.35,1,76,0);
 c.fillRect(67,148,43,85);c.fillRect(63,145,60,11);
 c.restore();
 c.fillStyle='#491716';
 c.fill(new Path2D('M64 239 L245 114 L268 114 L290 188 L351 190 L502 229 L555 249 L524 267 L77 267 Z'));
 c.fillStyle='#f0dcc3';
 c.fill(new Path2D('M97 237 L253 125 L277 198 L332 202 L535 244 L350 221 L177 226 L177 253 L99 258Z'));
 c.fillRect(485,257,78,12);
 c.fillStyle='#ed5132';c.fillRect(167,231,220,9);
 for(const [x,r] of [[119,65],[453,57]]){
   for(const [k,colour] of [[1,'#231f21'],[.71,'#e3bd94'],[.63,'#231f21'],[.27,'#ad3023'],[.111,'#d9c2a4']]){
     c.fillStyle=colour;c.beginPath();c.arc(x,277-r,r*k,0,2*PI);c.fill()
   }
 }
 const wash=c.createRadialGradient(306,0,25,306,0,402);
 wash.addColorStop(0,'#ffde8c37');wash.addColorStop(1,'#140e0ac2');
 c.fillStyle=wash;c.fillRect(0,0,600,366)
}

// A pair of timber flights bypasses the display cases. The first ends
// directly under the balustrade and the second opens to the water.
function stair(T,root,paint){
 const shell=scenery(T,root,paint(0)),oak=scenery(T,root,paint(1));
 const lamps=scenery(T,root),hardware=scenery(T,root,paint(2));
 const {box,rod}=shell;
 const first=sill-storey,mid=-count*rise;
 box(0,first+.021,-1.25,1.5,.025,2.594,0xc6ada1);
 box(-.845,mid,-4,.089,-first,6.31,lime);
 box(.844,mid,-2.971,.116,-first,4.83,lime);
 box(.865,mid*.5+first*.5-.075,-6.246,3.36,-mid-.02,1.572,iron);
 box(1.882,mid,-7.033,5.437,-first, .108,almond);
 box(2.52,mid,-5.384,3.39,-first,.111,lime);
 box(0,-.223,-2.779,1.69,.099,4.29,lime);
 for(const s of [-1,1]){
   for(let i=0;i<19;i++){
     const z=-(1.061+i*.203);
     const h=i%3?nut:deep;
     oak.box(s*.787,first+.542,z,.028,1.077,.197,h)
   }
   oak.box(s*.766,first+1.087,-2.896,.074,.05,3.882,nut)
 }
 function treadAt(i,k,y,w,d,h,c,step){
   const outside=start+(i+k)*tread;
   const along=radius+(i+k)*tread;
   oak.box(0,first+(i+1)*rise+y,-outside,w,h,d,c);
   oak.box(along,mid+(i+1)*rise+y,-landing,d,h,w,c);
   if(step){
     for(const s of [-1,1]){
       const l=s*.746;
       box(l,first+(i+1)*rise+.441,-outside,.028,.922,.028,iron);
       box(along,mid+(i+1)*rise+.441,-landing+l,.028,.922,.028,iron);
       const base=first+(i+1)*rise,top=mid+(i+1)*rise;
       for(const [offset,size] of [[.006,.093],[.025,.057],[.848,.045]]){
         hardware.box(l,base+offset,-outside,size,.017,size,brass);
         hardware.box(along,top+offset,-landing+l,size,.017,size,brass)
       }
       if(i%3===0){
         box(l,base+.149,-outside,.044,.088,.16,deep);
         box(along,top+.149,-landing+l,.16,.088,.044,deep);
         lamps.box(l,first+(i+1)*rise+.149,-outside,.046,.037,.104,0xffdd92);
         lamps.box(along,mid+(i+1)*rise+.149,-landing+l,.104,.037,.046,0xffdd92)
       }
     }
   }
 }
 for(let i=0;i<count;i++){
   treadAt(i,.49,-.028,1.557,tread+.024,.052,shades[i%5],true);
   treadAt(i,.093,-rise*.54,1.551,.062,rise-.019,nut,false);
   treadAt(i,.025,-.002,1.476,.011,.008,brass,false);
   treadAt(i,.187,.001,1.401,.008,.004,deep,false);
   treadAt(i,.251,.001,1.401,.008,.004,deep,false)
 }
 for(const s of [-1,1]){
   const x=s*.746;
   oak.rod(x,first+.985,-start,x,mid+.985,-bend,.082,nut);
   oak.rod(radius,mid+.985,-landing+x,lip,.985,-landing+x,.082,nut)
 }
 oak.box(0,mid-.054,-landing,1.591,.099,1.581,deep);
 for(let j=0;j<10;j++)oak.box(0,mid-.012,-landing-.702+.156*j,1.536,.026,.153,shades[(j*3)%5]);
 for(const s of [-1,1]){
   for(const t of [1,-1]){
     oak.box(s*.774,first+2.652,-3.972+t*.581,.041,.766,.042,deep);
     oak.box(s*.774,first+2.652+t*.367,-3.972,.041,.034,1.177,deep)
   }
   hardware.tube(s*.686,first+3.069,-4.23,s*.686,first+3.069,-3.72,.035,brass);
   for(const z of [-4.142,-3.812])hardware.rod(s*.79,first+3.008,z,s*.686,first+3.069,z,.021,brass);
   lamps.box(s*.686,first+3.052,-3.975,.024,.007,.433,0xffefbd);
   sign(T,root,s*.768,first+2.652,-3.972,1.14,.704,-s*PI/2,thirtyOne,384,'31');
 }
 box(-.683,mid+1.314,-6.525,.276,.077,.31,brass);
 lamps.box(-.675,mid+1.347,-6.525,.266,.043,.298,0xffedc2);
 for(const [x,z] of [[-.78,-5.06],[-.78,-7.032],[lip,-7.032],[lip,-5.06]]){
   box(x,.516,z,.067,1.084,.067,iron)
 }
 for(const z of [-5.065,-7.029]){
   oak.box(1.472,1.031,z,4.603,.076,.085,nut);
   box(1.472,.104,z,4.601,.054,.043,iron);
   for(let j=0;j<28;j++)box(-.654+j*.159,.546,z,.019,.933,.019,iron)
 }
 oak.box(-.78,1.031,-6.047,.085,.076,2.041,nut);
 box(-.78,.104,-6.047,.043,.054,2.041,iron);
 for(let i=0;i<12;i++)box(-.78,.537,-6.913+.157*i,.019,.929,.019,iron);
 // The brass rail wraps a wall of spaced walnut battens. Recess the
 // backing to leave a thin luminous return behind the lifted wordmark.
 box(1.37,mid+.973,-6.972,4.28,1.963,.039,0x251b19);
 for(let i=0;i<59;i++){
   const x=-.726+i*.072;
   oak.box(x,mid+.972,-6.934,.051,1.939,.074,[deep,nut,0x674337,0x805143,0x754636][i%5]);
   if(i%6===0)hardware.box(x+.032,mid+.973,-6.906,.006,1.881,.011,brass)
 }
 for(const y of [.063,.884,1.925]){
   hardware.box(1.288,mid+y,-6.881,4.062,.036,.049,brass);
   box(1.288,mid+y-.032,-6.889,4.062,.021,.044,iron)
 }
 for(const [w,h,z,c] of [[1.391,.578,-6.891,deep],[1.324,.491,-6.845,brass],[1.302,.472,-6.826,0x1b1a20]])
   box(.034,mid+1.536,z,w,h,.037,c);
 for(const s of [-1,1]){
   lamps.box(.034,mid+1.536+s*.256,-6.864,1.309,.011,.025,0xffda95);
   for(const t of [-1,1])hardware.dot(.034+s*.613,mid+1.536+t*.19,-6.799,.012,brass);
   lamps.rod(.526,mid+1.536+s*.059,-6.794,.588,mid+1.536,-6.794,.014,white)
 }
 lamps.box(.529,mid+1.536,-6.794,.123,.014,.012,white);
 fastlaneSigns(T,root,mid);
 for(const s of [-1,1]){
   const x=s*.722;
   hardware.tube(x,first+.917,-start,x,mid+.917,-bend,.021,brass);
   hardware.tube(radius,mid+.917,-landing+x,lip,.917,-landing+x,.021,brass);
   if(s<0){
     oak.box(x,mid+.456,-landing,.038,.913,1.48,deep);
     hardware.box(x,mid+.937,-landing,.052,.023,1.48,brass)
   }
 }
 lamps.sign(-.757,mid+1.091,-6.144,.901,.239,'Street →','#302c25','#f0dbbd',PI/2);
 oak.finish();shell.finish();hardware.finish();lamps.finish()
}

function loft(T,root,paint){
 const wall=scenery(T,root,paint(0)),frame=scenery(T,root,paint(1));
 const steel=scenery(T,root,paint(2)),brick=scenery(T,root,paint(3));
 const boards=scenery(T,root,paint(4)),light=scenery(T,root);
 const {box}=wall,ironBar=steel.box;
 function floor(a,b,c,d){boards.box((a+b)/2,-.021,-(c+d)/2,b-a,.042,d-c,0xd4a36c)}
 floor(-6.4,6.4,.02,bend-.42);floor(-6.4,6.4,landing+radius+.08,9.27+annex);
 floor(-6.4,-.82,bend-.42,landing+radius+.08);
 floor(lip,6.4,bend-.42,landing+radius+.08);
 // The main arch carries the old party wall between the front rooms.
 const x=.086,z=-3.06,r=1.87,h=1.939;
 const shape=new T.Shape();shape.moveTo(-2.04,0);shape.lineTo(-r,0);
 shape.lineTo(-r,h);shape.absarc(0,h,r,PI,0,true);
 shape.lineTo(r,0);shape.lineTo(2.03,0);shape.lineTo(2.03,4.849);
 shape.lineTo(-2.04,4.849);shape.closePath();
 const plaster=new T.ExtrudeGeometry(shape,{depth:.236,bevelSize:.021,bevelThickness:.018,bevelSegments:3,curveSegments:26});
 const arch=new T.Mesh(plaster,paint(0));
 arch.position.set(x-.118,0,z);arch.rotation.y=PI/2;root.add(arch);
 box(6.312,2.417,-5.164-annex/2,.142,4.913,8.177+annex,white);
 box(-6.34,1.024,-5.14,.118,2.06,8.16,almond);
 brick.box(0,2.41,backWall-.045,12.58,4.878,.09,0x984d38);
 brick.box(-6.252,2.41,-9.128-annex/2,.071,4.878,annex+.072,0xb67152);
 brick.box(-6.252,.879,-5.125,.071,1.77,8.169,0xb67152);
 for(let i=0;i<4;i++){
   const a=-2.074-i*2.02;
   ironBar(-6.264,3.304,a-1.017,.111,3.173,.088,iron);
   for(const dz of [-.5,0,.5])ironBar(-6.246,3.317,a+dz,.045,3.144,.031,iron);
   for(let j=0;j<4;j++)ironBar(-6.234,1.812+.757*j,a,.059,.048,2.048,iron);
   frame.box(-6.203,1.772,a,.314,.113,2.04,nut)
 }
 box(0,4.864,-5.08-annex/2,12.836,.144,8.094+annex,white);
 for(let i=-2;i<=2;i++){
   const x=i*2.58;
   for(const s of [-1,1])box(x+s*1.126,2.451,-1.164,.198,4.931,.214,white);
   frame.box(x,.12,-1.141,2.158,.18,.289,ash)
 }
 for(let j=0;j<=35;j++)frame.box(-3.16,4.692,-1.279-.32*j,6.23,.167,.096,shades[j%5]);
 for(let i=0;i<=4;i++){
   const z=-1.337-2.528*i;
   frame.box(-3.11,4.435,z,6.349,.411,.24,nut);
   box(3.137,4.52,z,6.461,.279,.25,lime);
   ironBar(-3.145,4.162,z,5.946,.057,.069,iron);
   for(let j=0;j<3;j++){
     const x=-4.99+1.779*j;
     ironBar(x,4.031,z,.129,.264,.131,iron);
     light.box(x,3.894,z,.102,.01,.109,0xffd79b)
   }
 }
 // A pair of strip lights follows the car. Their long reflections travel
 // over the body as you walk round the end of the workbench.
 for(const z of [-8.81,-11.54]){
   for(const x of [-2.87,2.87])ironBar(x,4.378,z,.014,.827,.014,iron);
   ironBar(0,3.962,z,6.82,.071,.184,iron);
   light.box(0,3.924,z,6.744,.012,.149,0xfff6df)
 }
 // The pit screen is set off the brick on a black steel rail.
 ironBar(0,2.689,backWall+.078,4.822,2.34,.154,iron);
 ironBar(0,2.689,backWall+.177,5.37,3.05,.078,0x111319);
 for(const s of [-1,1]){
   ironBar(3.508*s,2.42,backWall+.072,.16,4.86,.136,iron);
   frame.box(4.842*s,.47,backWall+.29,2.358,.87,.579,deep);
   frame.box(4.842*s,.934,backWall+.29,2.461,.065,.602,ash);
   for(let j=0;j<4;j++){
     const x=s*(3.964+.586*j);
     frame.box(x,.469,backWall+.587,.576,.846,.028,nut);
     ironBar(x,.805,backWall+.618,.22,.015,.048,iron)
   }
   // The old tool cabinets now carry the team's silverware and helmets.
   for(let j=0;j<2;j++){
     const u=s*(4.084+j*.66),v=backWall+.297;
     const h=.287+.053*j;
     ironBar(u,.99,v,.171,.054,.15,iron);
     steel.tube(u,1.005,v,u,1.01+h,v,.034,brass);
     steel.oval(u,1.012+h,v,.073,.081,.073,brass);
     steel.tube(u,1.018+h,v,u,1.092+h,v,.144,brass);
     for(const k of [-1,1]){
       steel.rod(u+.055*k,1.065+h,v,u+.117*k,1.062+h,v,.013,brass);
       steel.rod(u+.117*k,1.062+h,v,u+.093*k,.993+h,v,.011,brass);
       steel.rod(u+.093*k,.993+h,v,u+.044*k,.975+h,v,.013,brass)
     }
   }
   const x=s*5.462,z=backWall+.315,colour=s>0?0xbc1721:0xede0bd;
   steel.oval(x,1.145,z,.149,.174,.175,colour);
   steel.oval(x,1.133,z+.045,.154,.091,.168,0x191d2c);
   steel.oval(x,1.048,z+.048,.143,.073,.174,colour);
   steel.oval(x,1.007,z,.145,.048,.157,iron);
   for(const k of [-1,1])steel.tube(x+k*.149,1.127,z,x+k*.158,1.127,z,.039,brass)
 }
 // An illuminated team sign faces the nose of the car.
 ironBar(6.157,1.824,-9.514,.165,1.34,3.844,iron);
 light.box(6.069,1.824,-9.514,.023,1.309,3.815,0xb90f2a);
 for(const y of [.142,3.676])ironBar(6.184,y,-9.914,.113,.047,4.946,iron);
 for(let i=0;i<14;i++)frame.box(6.183,1.883,-11.948+.314*i,.104,3.48,.109,nut);
 for(const z of [-4.18,-8.39]){
   for(const s of [-1,1])ironBar(-3.41+s*1.68,3.374,z,.011,1.71,.011,iron);
   ironBar(-3.41,2.5,z,4.412,.079,.117,iron);
   light.box(-3.41,2.453,z,4.31,.024,.082,0xffeed4)
 }
 for(const side of [wall,frame,steel,brick,boards,light])side.finish()
}

export function* furnish(T){
 const root=workplace(T);root.name='Fastlane';
 const light=studioLight(T);
 stair(T,root,light.paint);yield;
 loft(T,root,light.paint);yield;
 sunroom(T,root,light.paint);yield;
 workbench(T,root,light.paint);yield;
 yield* formula(T,root,light);yield;
 const breeze=seaBreeze(T,root);yield;
 studioChart(T,root);
 return {root,light,breeze}
}

export function* officeRoom(T,scene){
 const {root,light,breeze}=yield* furnish(T);
 root.visible=false;
 const projector=screening(T,root,light);
 scene.add(root);
 return {root,light,breeze,projector}
}
