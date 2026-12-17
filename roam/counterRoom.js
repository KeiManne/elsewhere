import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clubParts,finish as f} from './clubParts.js';

const {PI,sin,cos}=Math;
export const counterSize={width:768,height:384};
export const top=1.079,slot=-3.137,tapeZ=2.758;
// Coordinates on one 512px sheet, including the display's three states.
export const decals={
 cash:[0,0,316,72],open:[0,76,316,72],copy:[0,152,316,72],
 name:[0,228,316,80],keys:[0,312,248,192],badge:[252,314,180,40],
 price:[252,360,252,100],tin:[324,0,184,116],cup:[324,120,184,184],
 code:[252,466,252,42]
};
function tile([x,y,w,h]){
 return [(x+1)/512,1-(y+h-1)/512,(w-2)/512,(h-2)/512]
}

// The short end faces the customer. The open till and the keys face
// the clerk. Positive X is across the worktop towards Keith.
export function counterRoom(T,visit){
 const m=clubParts(T,counterSize),{box,add,card,rod,turn,ring,cyl}=m;
 const red=0x932519,ox=0x531b16,cream=0xf9e5bb,ivory=0xd9c89c,jet=0x201b20;
 const steel=0xc6b6a1,gold=0xd99a42,coal=0x352932;
 const edge=new RoundedBoxGeometry(1,1,1,1,.094);
 const mold=(x,y,z,w,h,d,c,kind=f.paint,rx=0,ry=0)=>add(edge,x,y,z,w,h,d,c,kind,rx,ry);
 const label=(name,x,y,z,w,h,ry,rx=0,kind=f.print)=>card(x,y,z,w,h,0xffffff,kind,ry,rx,0,tile(decals[name]));
 const left=-4.224;
 box(left,.504,3.132,3.224,.987,1.148,red,f.paint,[[0,136],[4,87],[5,42]]);
 box(left,.067,3.132,3.23,.134,1.156,jet,f.steel);
 for(const y of [.133,.934]){
   box(-2.599,y,3.132,.029,.027,1.163,gold,f.brass);
   box(left,y,3.712,3.24,.027,.022,gold,f.brass)
 }
 // Pressed red flutes below an old sign, with a recessed toe kick.
 for(let j=-7;j<=7;j++)box(-2.602,.534,3.132+.074*j,.015,.773,.038,0xad3921,f.paint,[[0,62]]);
 box(-2.577,.535,3.132,.045,.281,.886,ox,f.paint,[[0,105]]);
 for(const y of [.399,.67])box(-2.554,y,3.132,.009,.009,.883,gold,f.brass);
 label('name',-2.553,.534,3.132,.838,.212,PI/2);
 box(left,top-.041,3.132,3.31,.082,1.244,0x5c3130,f.bar,[[2,175],[0,90],[4,48]]);
 for(const y of [top-.069,top-.016]){
   box(-2.568,y,3.132,.009,.014,1.245,steel,f.steel);
   box(left,y,3.754,3.311,.014,.009,steel,f.steel)
 }
 // Scratched worktop with a flush steel change tray. The little lip
 // stops coins. The paper path on the clerk's side of it is clear.
 box(-2.793,top+.002,3.167,.327,.004,.383,0x352526,f.leather,[[2,198]]);
 for(const z of [2.978,3.356])box(-2.792,top+.006,z,.331,.009,.006,steel,f.steel);
 for(const x of [-2.955,-2.629])box(x,top+.006,3.167,.006,.009,.38,steel,f.steel);
 for(const [x,z,r,n] of [[-2.742,3.17,.015,1],[-2.87,3.242,.019,3],[-2.804,3.287,.018,1],[-2.832,3.197,.014,2]]){
   for(let i=0;i<n;i++)cyl(x+.001*i,top+.0055+.003*i,z,r,.003,r>.017?gold:steel,f.brass,16);
   ring(x,top+.004+.003*n,z,r-.002,.00075,gold,f.brass,14)
 }
 // The drawer, moulding seams, vents and cylinder lock.
 const x=-3.652;
 box(x,1.091,2.949,.595,.024,.536,jet,f.paint);
 mold(x,1.146,2.949,.625,.101,.562,0x726155,f.steel);
 box(x,1.196,2.949,.588,.011,.506,jet,f.paint);
 mold(x,1.239,2.949,.583,.083,.502,ivory);
 mold(x,1.319,3.052,.575,.104,.296,cream);
 box(x,1.365,3.057,.496,.018,.129,jet,f.steel,[[2,162]]);
 for(let i=0;i<17;i++)box(-3.357,1.243,3.121-i*.012,.006,.036,.005,0x4b382c,f.paint);
 label('badge',-3.356,1.238,2.804,.158,.035,PI/2);
 label('code',x,1.32,3.202,.314,.052,0);
 cyl(-3.335,1.145,2.798,.028,.015,steel,f.steel,20,0,PI/2);
 box(-3.326,1.145,2.798,.006,.004,.025,jet);
 // Twelve-hour shift. The total and zero keys have worn through to cream.
 const slope=-.296;
 box(x,1.294,2.797,.563,.046,.26,coal,f.paint,[[2,160]],0,0,slope);
 for(let j=0;j<5;j++)for(let i=0;i<10;i++){
   const u=(i-4.5)*.053,v=(j-2)*.048;
   box(x+u,1.325-v*sin(slope),2.79+v*cos(slope),.048,.022,.044,
     i===9?red:i<2?0x4e6260:j===4?ivory:cream,f.paint,undefined,0,0,slope)
 }
 label('keys',x,1.3379,2.786,.53,.24,PI,-slope-PI/2);
 // A separate thermal printer feeds the tape across the counter.
 mold(-3.235,1.138,tapeZ,.198,.114,.176,0x382f32);
 box(-3.14,1.097,tapeZ,.012,.024,.135,jet,f.paint);
 box(-3.134,1.112,tapeZ,.006,.006,.119,steel,f.steel);
 // A customer display with a spring collar and a smoked bezel.
 const px=-3.582,pz=3.132,rot=1.786;
 cyl(px,1.391,pz,.058,.043,jet,f.steel);
 cyl(px,1.501,pz,.024,.244,steel,f.steel);
 for(let i=0;i<5;i++)cyl(px,1.436+i*.013,pz,.031,.009,coal,f.paint);
 function panel(depth,w,h,d,c,kind){
   mold(px+sin(rot)*depth,1.648,pz+cos(rot)*depth,w,h,d,c,kind,0,rot)
 }
 panel(0,.512,.165,.09,0x4c3d36,f.steel);
 panel(.031,.502,.154,.054,jet);
 panel(.057,.468,.122,.01,0x15221e,f.lens);
 label('cash',px+sin(rot)*.064,1.648,pz+cos(rot)*.064,.444,.101,rot,0,f.screen);
 // Pick up a takeaway coffee and watch the lid catch the shop window.
 const a=-4.047,b=2.672;
 turn(a,top,b,[[.041,0],[.046,.006],[.047,.023],[.061,.155],[.062,.161]],cream,f.porcelain);
 turn(a,top,b,[[.049,.027],[.059,.137]],cream,f.print,28,0,PI/2,0,tile(decals.cup),2.71);
 turn(a,top,b,[[.063,.152],[.065,.154],[.065,.162],[.06,.166],[.058,.174],[.051,.175],[.048,.168],[0,.168]],jet,f.shine);
 ring(a,top+.169,b,.039,.0018,coal,f.shine);
 // A wire rack of peppermints, the last pack missing in the front row.
 for(let j=0;j<3;j++){
   const z=3.47+.093*j;
   for(let i=0;i<4-j;i++){
     const x=-2.774-.074*i-.017*j;
     cyl(x,top+.044,z,.034,.088,jet,f.steel,20);
     turn(x,top,z,[[.035,.003],[.035,.082]],0xffffff,f.print,16,0,1.87+.45*sin(i*41+j),0,tile(decals.tin));
     cyl(x,top+.086,z,.036,.009,gold,f.brass,20)
   }
 }
 for(const h of [.014,.067]){
   rod(-2.69,top+h,3.412,-2.69,top+h,3.719,.004,steel,f.steel);
   for(const z of [3.412,3.719])rod(-2.69,top+h,z,-3.054,top+h,z,.004,steel,f.steel)
 }
 for(const z of [3.413,3.719])cyl(-2.69,top+.041,z,.004,.076,steel,f.steel,8);
 box(-2.679,1.122,3.56,.015,.085,.224,ivory);
 label('price',-2.67,1.122,3.56,.201,.08,PI/2);
 // Include the actual window dividers and the shadow of the shop canopy
 // in the bake. Runtime geometry for these belongs to martFront.
 if(visit){
   box(-3,.007,0,9,.028,11,0x9a7d56);
   box(-3,3.708,0,9,.11,11,cream);
   box(-5.55,1.71,0,.28,3.47,9,0x72412b);
   box(-2.61,1.36,-3.72,6,2.72,.223,coal);
   for(const y of [.271,2.96])box(-3.4,y,4.862,7,y<1?.54:1.68,.122,0x784134);
   for(const x of [-1.45,-3.88,-6.31])box(x,1.41,4.862,.116,2.78,.105,coal);
   box(-3.44,1.536,4.862,6.886,.12,.092,coal);
   box(-3.44,2.622,5.58,6.886,.122,1.46,0xffca86);
   box(-1.826,.792,0,1.462,1.584,3.24,ox)
 }
 const lights=[[-3.21,3.364,2.98,1.24,1.13,.872],[-3.21,3.364,1.723,1.08,1.1,1.22],
   [-1.02,3.22,2.781,1.31,1.34,1.268],[-3.46,1.72,-3.369,1.1,1.88,3.7]];
 return {...m.finishRoom(visit),lights}
}
