import {masonry,glass,lamp,sign} from './civic.js';
import {plate} from './swanston.js';
import {sideLane} from './tramStreets.js';
const {PI,sin,cos}=Math;
const floor=10.481,brick=0x20000000,setts=0x21000000;
const tin=0x555e5d,black=0x181a1a,steel=0x95938c,rust=0x81372b,stone=0x928679;
const smoke=glass+0x1e2221,paint=0xe1dbcd,warm=lamp+0xffdda1,ice=lamp+0xddf2fc;
const top=0x242023,wood=0x58362d,brown=0x67423c;
const gold=0xdeb378,scarlet=0xc54424;
const west=PI*.5,east=-PI*.5;
export const entrance={x:119.97,z:-827.35};
// One place advances each time the door opens. The tail runs round
// the corner into the short service lane. Time and positions are local
// to this one queue so a player who turns around sees the same people.
export function tableLine(){
 const guests=Array.from({length:12},(_,i)=>({place:i,x:0,z:0}));
 let elapsed=0;
 function update(dt,admitting=false){
   elapsed=admitting?Math.min(14.107,elapsed+dt):elapsed+dt;
   if(elapsed>=14.82){
     elapsed-=14.82;
     for(const n of guests)n.place=n.place===0?guests.length-1:n.place-1
   }
   for(const n of guests){
     const wait=n.place===0?12.54:admitting?15:12.63+.11*n.place;
     const t=Math.min(1,Math.max(0,(elapsed-wait)/(n.place?.765:1.379)));
     const q=n.place-t*t*(3-2*t)*(n.place?1:2.659);
     n.speed=6*t*(1-t);
     n.x=118.715+Math.max(0,-q)+Math.max(0,q-3.9)*.931+.195*sin(2.71*q);
     n.z=entrance.z+Math.max(0,Math.min(q,3.9))*.793-.099*cos(1.376*q)+Math.max(0,Math.min(1,q-4))*.19*sin(q*2.671);
     n.turn=q<0?-west:q>4.1?west:q>3.45?west*(q-3.45)/.65:q<.72?-west*(1-q/.72):0;
     n.hide=q< -2.19;
     n.tail=n.place===guests.length-1&&elapsed<4.544;
     if(n.tail)n.x+=6.908*Math.max(0,1-elapsed/4.544)
   }
   const a=Math.max(0,Math.min(1,(elapsed-12.38)*1.923,(14.73-elapsed)*2.114));
   return a*a*(3-2*a)
 }
 update(0);
 return {guests,update,admit(){elapsed=12.157}}
}

function pipe(m,x,height,y=0,ink=tin,d=.116){
 const {box,bar}=m;
 bar(x,y,d,x,y+height,d,.068,ink,8);
 for(let h=.54;h<height-.22;h+=2.4){
   box(x,y+h,.085,.23,.047,.163,black);
   bar(x,y+h-.014,d,x,y+h+.034,d,.081,steel,8)
 }
 bar(x,y+height,d,x+.277,y+height+.29,d,.07,ink,8)
}

function windowBay(m,x,y,w,h,lit=false,guard=false){
 const {box}=m;
 box(x,y,.031,w+.16,h+.19,.16,top);
 box(x,y,.134,w,h,.067,lit?lamp+0xfdb477:smoke);
 box(x,y+h*.21,.182,w,.061,.054,wood);
 box(x,y-h*.5-.096,.113,w+.316,.121,.364,brown);
 if(guard){
   for(let i=0;i<8;i++)box(x+(i-3.5)*w*.124,y,.224,.027,h,.042,black);
   for(const k of [-1,1])box(x,y+h*.294*k,.204,w+.054,.03,.05,black)
 }
}
function utility(m,x,y,s=1){
 const {box,bar}=m;
 box(x,y,.236,1.12*s,.757*s,.547,tin);
 box(x,y,.508,1.055*s,.69*s,.061,0xb3aea1);
 box(x-.176*s,y,.552,.591*s,.591*s,.034,black);
 for(const i of [-1,1])box(x+.408*s*i,y-.392*s,.251,.049,.076,.677,black);
 for(let i=-5;i<6;i++)box(x-.176*s,y+i*.051*s,.577,.589*s,.021*s,.03,steel);
 box(x+.286*s,y+.177*s,.554,.176,.057,.037,rust);
 bar(x+.429*s,y+.384*s,.13,x+.487*s,y+1.04,.13,.037,paint,5)
}
function shutters(m,x,width,high,ink=0x5d6667){
 const {box}=m;
 box(x,high*.5,.035,width+.15,high+.08,.115,black);
 box(x,high*.5,.107,width-.11,high-.04,.068,ink);
 for(let i=.103;i<high;i+=.124)box(x,i,.152,width-.156,.022,.054,ink);
 box(x,high+.117,.177,width+.34,.269,.342,tin);
 for(const s of [-1,1])box(x+.5*width*s,high*.5,.172,.138,high,.235,ink)
}
function flood(m,x,y,emitter=warm){
 const {bar,box}=m;
 bar(x,y+.157,.102,x,y+.157,.671,.027,tin);
 bar(x,y,.668,x,y+.177,.668,.03,tin);
 box(x,y,.634,.545,.179,.238,black);
 box(x,y-.1,.634,.51,.063,.224,emitter)
}
function bins(m,x,z,angle){
 const {at,box,bar}=m;
 at(x,floor+.018,z,angle);
 box(0,.567,0,1.22,.904,.852,0x29403c);
 box(0,1.075,-.039,1.332,.139,.968,0x38685b);
 box(0,.809,.429,.417,.172,.019,0xbeaa76);
 for(const s of [-1,1]){
   bar(.487*s,.112,.271,.593*s,.112,.271,.102,black);
   box(s*.536,.613,.424,.045,.826,.041,0x3c5351)
 }
}
function wire(m,x,y,z,u,v,w,dip=.249,r=.014){
 let a=x,b=y,c=z;
 for(let i=1;i<=6;i++){
   const t=i/6,f=x+t*(u-x),g=y+t*(v-y)-4*dip*t*(1-t),h=z+t*(w-z);
   m.bar(a,b,c,f,g,h,r,black,4);a=f;b=g;c=h
 }
}
function serviceLane(T,parent,mat){
 const m=masonry(T,parent,mat),{at,box}=m;
 // The first west wall steps back 1.25 m to reveal the restaurant opposite.
 at(115.851,floor,-809.52,west);
 box(0,5.897,-.16,20.592,11.862,.34,brick+0x944d37);
 box(0,1.478,.014,20.572,2.949,.082,brick+0x484343);
 for(let x=-8.718;x<10;x+=2.827){
   windowBay(m,x,5.17,1.173,1.957,x>4&&x<8);
   windowBay(m,x,8.618,1.173,1.956)
 }
 shutters(m,-6.421,4.312,3.301,0x2a3836);
 windowBay(m,-1.232,1.971,2.219,1.163,false,true);
 pipe(m,-3.571,10.14);pipe(m,1.136,10.014,0,paint);
 utility(m,-5.352,4.062);utility(m,-4.003,4.163,.762);
 for(let j=0;j<3;j++){
   box(2.207+j*.393,1.315,.164,.35,.734,.229,0x8e9084);
   box(2.207+j*.393,1.531,.291,.179,.084,.039,top);
   box(2.222+j*.393,2.663,.16,.037,2.074,.048,0x756454)
 }
 for(let i=0;i<3;i++)box(1.494,3.639+i*.084,.11,16.452,.048,.113,0x201d1f);
 shutters(m,6.493,4.102,3.219,0x8b2d25);
 flood(m,6.391,3.898,ice);pipe(m,9.216,10.144);
 at(114.74,floor,-819.72,0);box(.466,4.69,-.07,1.44,9.597,.139,brick+0x79564b);
 at(114.626,floor,-825.171,west);
 box(0,3.13,-.08,10.829,6.382,.337,brick+0x543734);
 for(let i=0;i<48;i++)box(-5.287+.224*i,1.763,.121,.168,3.519,.064,i%2?0x4e5353:0x565959);
 box(.072,3.607,.128,11.07,.141,.248,tin);
 bins(m,115.331,-821.716,1.377);
 bins(m,115.361,-823.094,1.763);
 at(120.139,floor,-810.349,east);
 box(0,5.422,-.16,23.034,10.88,.339,brick+0x9d8371);
 box(0,1.743,.067,23.034,3.478,.133,brick+0xd3b293);
 box(0,.209,.17,23.014,.413,.123,brick+0x67453e);
 for(let x=-9.944;x<11;x+=3.257){
   windowBay(m,x,5.363,1.025,1.703,x< -5||x>8,true);
   windowBay(m,x,8.869,1.095,1.868)
 }
 shutters(m,1.681,4.141,3.036,0x6f6557);
 // The roller and pasted paper are applied to two wall bays only.
 box(1.681,1.524,.208,3.957,2.978,.021,0x22000000+0x614839);

 pipe(m,7.34,9.627,0,tin,.211);
 pipe(m,-3.814,9.292,0,steel,.187);
 utility(m,5.412,3.733);
 windowBay(m,5.312,1.892,1.581,1.651,true,true);
 for(const i of [-9.44,-6.117])windowBay(m,i,2.018,1.97,1.457,false,true);
 flood(m,-2.415,4.173);
 m.finish()
}


function supperInn(T,parent,mat){
 const m=masonry(T,parent,mat),{at,box,bar}=m;
 // No. 15 is a useful landmark coming back out of the side lane.
 const x=114.548,z=-834.728;
 at(x,floor,z,west);
 box(0,4.47,-.202,8.344,9.052,.433,brick+paint);
 box(0,.445,.074,8.344,.948,.165,brick+0x74432d);
 box(0,8.931,.218,8.473,.192,.527,tin);
 for(const u of [-2.673,.012,2.81])windowBay(m,u,6.388,1.06,2.228);
 for(const u of [-1.436,1.164]){
   box(u,1.943,.084,2.282,2.397,.284,wood);
   box(u,1.925,.233,2.11,2.162,.082,u<0?lamp+0xd79a45:glass+0x553d23);
   box(u,2.573,.301,2.135,.093,.069,wood);
   box(u+.137,1.952,.303,.098,2.278,.079,wood);
   box(u,.652,.211,2.394,.18,.34,brown)
 }
 for(const d of [-.928,2.959]){
   box(d,1.221,.24,.94,2.482,.113,top);
   box(d,1.262,.307,.818,2.292,.117,d>0?wood:glass+0x86765b);
   box(d,.079,.41,.911,.16,.436,stone)
 }
 for(let i=0;i<6;i++)box(.59+i*.239,1.343+(i%3)*.154,.349,.213,.294,.036,i%2?paint:gold);
 pipe(m,-3.633,7.857);
 bar(-3.366,4.671,.173,-3.24,4.645,1.077,.036,black);
 box(-3.247,4.622,1.067,.526,.106,.432,tin);
 box(-3.247,4.541,1.067,.474,.104,.382,warm);
 for(const y of [4.443,7.209])box(4.016,y,.788,.117,.096,1.571,black);
 box(4.016,5.89,1.014,.226,2.711,1.346,scarlet);
 box(4.016,5.89,1.014,.291,2.63,1.256,warm);
 for(const s of [1,-1])sign(T,parent,x+1.014,floor+5.89,z-4.016+s*.154,1.258,2.635,s>0?0:PI,(c,w,h)=>{
   c.font='bold 38px sans-serif';c.textAlign='center';c.fillStyle='#aa2917';
   for(const [i,a] of [...'SUPPER'].entries())c.fillText(a,w*.275,36+i*43);
   for(const [i,a] of [...'宵夜店INN'].entries()){
     c.fillStyle=i<3?'#254466':'#aa2917';c.fillText(a,w*.718,36+i*43)
   }
 },128);
 sign(T,parent,x+.211,floor+3.903,z-.568,6.077,1.245,west,(c,w,h)=>{
   c.textAlign='center';c.fillStyle='#be3115';
   c.font='bold 54px sans-serif';c.fillText('宵    夜    店',w*.5,52);
   c.font='bold 31px serif';c.fillText('SUPPER INN  CHINESE RESTAURANT',w*.5,h-9,w-9)
 });
 at(114.321,floor,-828.622,west);
 box(.44,3.027,-.072,2.833,6.04,.166,brick+0x7e5344);
 at(114.29,floor,-848.86,west);
 box(0,1.943,-.106,19.926,3.941,.24,brick+0x423932);
 box(0,3.944,.112,19.962,.148,.619,black);
 bins(m,115.228,-846.39,west);
 m.finish()
}

function kitchenDoor(T,parent,mat){
 const m=masonry(T,parent,mat),{at,box,bar}=m;
 // Finish the blind side lane behind the queue. The low roof gives
 // way to the second floor just past the kitchen door.
 const centre=(sideLane.north+sideLane.south)*.5;
 at(129.423,floor,centre,0);
 box(0,3.442,-1.892,18.52,7.127,.657,brick+0x9c6751);
 box(0,3.496,1.647,18.515,7.211,.671,brick+0x786459);
 box(9.22,2.267,.043,.363,4.613,3.484,brick+0x332d29);
 at(129.423,floor,sideLane.south-.199,PI);
 for(const d of [-3.629,1.146,4.29]){
   utility(m,d,3.282,.809);
   flood(m,d,2.87,ice)
 }
 at(129.457,floor,sideLane.north,0);
 pipe(m,-5.564,6.836);
 shutters(m,-2.279,4.138,2.833,0x475353);
 for(const d of [1.223,3.442,5.696])windowBay(m,d,2.74,1.217,1.542,d===1.223,true);
 bins(m,137.68,centre-.156,-1.642);
 at(entrance.x,floor,-828.914,east);
 box(-1.586,2.021,-.138,4.758,4.079,.282,brick+0x534b40);
 box(3.141,2.021,-.138,1.648,4.079,.282,brick+0x534b40);
 box(1.564,3.231,-.138,1.531,1.66,.282,brick+0x534b40);
 box(0,4.18,-5.159,7.923,.431,10.511,brick+0x584c40);
 box(0,5.945,-.247,7.923,3.497,.461,brick+0x934d34);
 for(const j of [-2.471,.177,2.792])windowBay(m,j,6.018,1.119,1.964,j>2);
 box(0,4.014,.074,8.143,.133,.399,black);
 box(-1.85,1.802,.034,3.281,1.892,.065,0x23000000+0x814532);
 pipe(m,3.402,3.759,0,tin,.092);
 for(const s of [-1,1])box(1.564+s*.748,1.224,.056,.104,2.465,.219,black);
 box(1.564,2.399,.053,1.636,.127,.217,black);
 // A shallow return hides the long room when the entrance opens.
 box(1.564,1.273,-2.266,4.421,2.869,.17,brick+0xac5639);
 box(1.564,.088,-1.019,4.214,.192,2.621,0x49332c);
 box(1.564,2.391,-.981,3.841,.125,2.597,top);
 for(const x of [.338,2.79])box(x,1.213,-1.044,.15,2.334,2.418,0x512c1d);
 // Behind the entrance, a collection of stoneware and open bottles.
 // Offset the labels and shelf lips so they read at arm's length.
 for(const x of [.479,1.458,2.632])box(x,1.337,-2.146,.047,2.076,.194,wood);
 for(let j=0;j<4;j++){
   const y=.343+.579*j;
   box(1.562,y,-2.022,2.664,.045,.282,wood);
   box(1.562,y+.014,-1.878,2.657,.015,.012,0x896147);
   box(1.562,y-.035,-2.077,2.103,.016,.042,warm);
   if(j===3)continue;
   for(let i=0;i<11;i++){
     const k=i+11*j,x=.627+i*.184+.042*sin(k*31.61),z=-2.024+.025*sin(i*23.81);
     if(x>1.347&&x<1.547)continue;
     const c=[0x55270e,0x69442a,0x1e281a,0x83441b,0x37251a,0xb16f29][(i*11+j*5)%6];
     const w=.044+.01*cos(k*2.114),h=.327+.058*cos(k*1.39);
     const foil=[0xdbc099,0x9b3322,0x723816,0xbd883c,0xb29b64][k%5];
     if(i===0||j===2&&i>=9){
       const a=i===0?.076:.069;
       for(let q=0;q<=k%3;q++)m.turn(x,y+.026+.067*q,z,[[0,a*.613],[.014,a*.784],[.071,a],[.076,a,k%3?0xcfa76e:paint],[.077,a*.93],[.039,a*.559],[.03,0]],i===0?0x6e3b28:0x98714b,13);
       continue
     }
     m.turn(x,y+.023,z,[[0,.039],[.015,w],[h*.119,w],[h*.454,w,foil],[h*.538,w],[h*.642,w*.49],[h*.672,w*.411],[h*.922,w*.416],[h*.925,w*.501],[h,w*.49,foil],[h,0]],c,10);
     box(x,y+h*.326,z+w,.056,.012,.013,k%2?0x312119:0xffdeb2);
     box(x-.017,y+h*.62,z+w*.336,.005,.071,.009,0xd39774)
   }
 }
 const hinge=new T.Group();
 hinge.position.set(entrance.x-.148,floor+.138,entrance.z+.694);
 hinge.rotation.y=east;
 parent.add(hinge);
 const leaf=masonry(T,hinge,mat);
 leaf.box(-.695,1.087,0,1.39,2.199,.057,0x2d302c);
 for(let j=0;j<9;j++)leaf.box(-.695,.21+.219*j,.032,1.354,.01,.023,0x1f2221);
 leaf.bar(-1.223,.802,.106,-1.223,1.298,.106,.021,steel,12);
 for(const y of [.82,1.28]){
   leaf.bar(-1.223,y,.028,-1.223,y,.106,.017,steel);
   leaf.bar(-1.223,y,.028,-1.223,y,.052,.036,black)
 }
 leaf.box(-.69,.087,.034,1.349,.15,.012,0x5c4833);
 leaf.finish();
 box(1.563,.094,.372,1.497,.17,.438,0x634e3c);
 box(1.563,.196,.204,1.361,.041,.053,warm);
 box(2.256,1.308,.194,.021,2.206,.035,warm);
 box(1.543,2.633,.364,2.156,.073,.899,black);
 box(1.617,2.585,.422,.841,.052,.114,warm);
 box(2.626,1.624,.161,.377,.326,.074,black);
 plate(T,parent,'12-14',entrance.x-.21,12.137,entrance.z+1.062,east,.346,.152,'#141615','#ffe7aa');
 sign(T,hinge,-.994,1.54,.05,.296,.407,0,(c,w,h)=>{
   c.fillStyle='#ffebc3';c.fillRect(0,0,w,h);c.fillStyle='#281514';
   c.font='bold 18px sans-serif';c.textAlign='center';
   c.fillText('TAQUERÍA',w/2,46);c.fillText('SIN NOMBRE',w/2,71,w-9);
   c.font='italic 16px serif';c.fillText('Pase, por favor',w/2,127,w-12)
 },128);
 at(120.12,floor,-845.431,east);
 box(0,5.369,-.213,25.206,10.767,.49,brick+0x724738);
 for(let i=-2;i<=2;i++){
   windowBay(m,i*4.32,6.297,1.72,1.951,i===2);
   if(i)windowBay(m,i*4.33,2.289,2.474,2.063,i===1,true)
 }
 shutters(m,0,3.177,3.684,0x37302d);
 pipe(m,7.088,7.991);pipe(m,-8.327,7.903);
 at(117.292,floor,-857.999,0);
 box(0,4.722,-.149,6.15,9.486,.351,brick+0x4b302a);
 shutters(m,-.173,3.891,3.162,0x514035);
 flood(m,-.283,3.917);
 m.finish();return t=>hinge.rotation.y=east-1.375*t
}

export function* celestial(T,parent,mat){
 const m=masonry(T,parent,mat),{box}=m;
 box(117.404,floor-.071,-828.277,6.14,.14,58.885,setts+0x646064);
 box(129.823,floor-.079,-823.456,18.812,.152,3.326,setts+0x515057);
 for(const x of [115.974,119.771])box(x,floor-.033,-828.34,.202,.08,58.826,stone);
 for(const z of [-804.52,-816.578,-830.216,-841.76,-854.78]){
   wire(m,115.459,17.221,z,120.231,16.661,z-.886,.474);
   box(117.624,floor,z,.373,.025,.489,tin);
   for(let i=0;i<7;i++)box(117.623,floor+.015,z+i*.057-.175,.329,.012,.022,black)
 }
 m.finish(false);
 serviceLane(T,parent,mat);yield;
 supperInn(T,parent,mat);yield;
 return kitchenDoor(T,parent,mat)
}
