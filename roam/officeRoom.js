import {screening} from './screening.js';
import {seaBreeze} from './officeGlass.js';
import {studioChart} from './officeChart.js';
import {scenery} from './boardwalk.js';
import {workplace,storey,count,tread,rise,start,radius,bend,lip,landing,sill} from './palms.js';
import {workbench} from './studioBench.js';
import {sunroom} from './sunroom.js';
import {studioLight} from './officeLight.js';

const {PI}=Math;
const lime=0xede4d0,almond=0xd9c6ae,white=0xf7f2e5;
const ash=0xd09c6f,nut=0x935e40,deep=0x623831,iron=0x292a29,brass=0xc39153;
const shades=[ash,0xcf9967,0xc39368,0xbf8657,0xc58e5f];

// A pair of timber flights bypasses the display cases. The first ends
// directly under the balustrade and the second opens to the water.
function stair(T,root,paint){
 const shell=scenery(T,root,paint(0)),oak=scenery(T,root,paint(1));
 const lamps=scenery(T,root);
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
       if(i%3===0){
         lamps.box(l,first+(i+1)*rise+.149,-outside,.046,.037,.104,0xffdd92);
         lamps.box(along,mid+(i+1)*rise+.149,-landing+l,.104,.037,.046,0xffdd92)
       }
     }
   }
 }
 for(let i=0;i<count;i++){
   treadAt(i,.49,-.028,1.557,tread+.024,.052,shades[i%5],true);
   treadAt(i,.093,-rise*.54,1.551,.062,rise-.019,nut,false);
   treadAt(i,.025,-.002,1.476,.011,.008,brass,false)
 }
 for(const s of [-1,1]){
   const x=s*.746;
   oak.rod(x,first+.985,-start,x,mid+.985,-bend,.082,nut);
   oak.rod(radius,mid+.985,-landing+x,lip,.985,-landing+x,.082,nut)
 }
 oak.box(0,mid-.051,-landing,1.591,.099,1.581,ash);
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
 lamps.sign(.09,mid+1.633,-6.956,1.245,.332,'Fastlane →','#612427','#ffe2ba',0,true);
 lamps.sign(-.757,mid+1.091,-6.144,.901,.239,'Street →','#302c25','#f0dbbd',PI/2);
 oak.finish();shell.finish();lamps.finish()
}

function loft(T,root,paint){
 const wall=scenery(T,root,paint(0)),frame=scenery(T,root,paint(1));
 const steel=scenery(T,root,paint(2)),brick=scenery(T,root,paint(3));
 const boards=scenery(T,root,paint(4)),light=scenery(T,root);
 const {box}=wall,ironBar=steel.box;
 function floor(a,b,c,d){boards.box((a+b)/2,-.021,-(c+d)/2,b-a,.042,d-c,0xd4a36c)}
 floor(-6.4,6.4,.02,bend-.42);floor(-6.4,6.4,landing+radius+.08,9.27);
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
 box(6.312,2.417,-5.164,.142,4.913,8.177,white);
 box(-6.34,1.024,-5.14,.118,2.06,8.16,almond);
 brick.box(-3.09,2.41,-9.156,6.379,4.878,.09,0xaf6950);
 brick.box(-6.252,.879,-5.125,.071,1.77,8.169,0xb67152);
 for(let i=0;i<4;i++){
   const a=-2.074-i*2.02;
   ironBar(-6.264,3.304,a-1.017,.111,3.173,.088,iron);
   for(const dz of [-.5,0,.5])ironBar(-6.246,3.317,a+dz,.045,3.144,.031,iron);
   for(let j=0;j<4;j++)ironBar(-6.234,1.812+.757*j,a,.059,.048,2.048,iron);
   frame.box(-6.203,1.772,a,.314,.113,2.04,nut)
 }
 box(3.093,2.436,-9.141,6.336,4.88,.1,lime);
 box(0,4.864,-5.08,12.836,.144,8.094,white);
 for(let i=-2;i<=2;i++){
   const x=i*2.58;
   for(const s of [-1,1])box(x+s*1.126,2.451,-1.164,.198,4.931,.214,white);
   frame.box(x,.12,-1.141,2.158,.18,.289,ash)
 }
 for(let j=0;j<=24;j++)frame.box(-3.16,4.692,-1.279-.32*j,6.23,.167,.096,shades[j%5]);
 for(let i=0;i<=3;i++){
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
