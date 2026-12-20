import {clubParts,finish} from './clubParts.js';

// A metre here is a metre on 47th Street. Positive Z points out over
// the counter. The light baker and the game build the same room.
export const officeSize={width:1024,height:1024};
export const windowPitch=1.31,glassZ=.117,sillTop=1.036,sillEdge=.487;
export const bill=(x,y,w,h)=>[(x+1)/1536,1-(y+h-1)/1024,(w-2)/1536,(h-2)/1024];
export const stock=night=>bill(768*night,0,768,292);
export const issue={x:.298,z:-.143,y:1.165};
const {steel,brass,paint,wood,lamp,screen,print,bulb,plaster,leather,record,lens}=finish;
const {PI,cos,sin}=Math;
const iron=0x24252a,bronze=0xb98854,rim=0xc4bfba,red=0xb02023,black=0x151417;
const front=d=>[[4,d]],top=d=>[[2,d]];
const show=(i,x=.215,y=0,w=.57,h=1)=>[(i%3+x)/3,(3-Math.floor(i/3)+y)/4,w/3,h/4];

// Channel letters. Counterforms in A and R stay open to the wet backing.
function marquee(T,{box,add,cyl,rod}){
 const glyphs={
   T:[[0,1],[.81,1],[.81,.81],[.525,.81],[.525,0],[.285,0],[.285,.81],[0,.81]],
   H:[[0,1],[.231,1],[.231,.617],[.605,.617],[.605,1],[.836,1],[.836,0],[.605,0],[.605,.423],[.231,.423],[.231,0],[0,0]],
   E:[[0,1],[.714,1],[.714,.811],[.231,.811],[.231,.604],[.65,.604],[.65,.417],[.231,.417],[.231,.19],[.726,.19],[.726,0],[0,0]],
   A:[[0,0],[.346,1],[.61,1],[.956,0],[.707,0],[.641,.193],[.306,.193],[.244,0]],
   R:[[0,1],[.446,1],[.603,1,.783,.933,.783,.678],[.783,.537,.715,.45,.595,.405],[.844,0],[.568,0],[.357,.364],[.231,.364],[.231,0],[0,0]],
   I:[[0,1],[.237,1],[.237,0],[0,0]],
   C:[[.859,.66],[.78,1.196,0,1.143,0,.5],[0,-.169,.788,-.143,.865,.354],[.633,.365],[.593,.126,.236,.095,.236,.5],[.236,.906,.585,.903,.63,.646]],
   K:[[0,1],[.23,1],[.23,.588],[.577,1],[.862,1],[.49,.565],[.893,0],[.609,0],[.333,.39],[.23,.267],[.23,0],[0,0]],
   S:[[.789,.697],[.79,1.103,.039,1.14,.039,.704],[.039,.36,.558,.462,.558,.273],[.558,.147,.23,.126,.218,.319],[0,.319],[.013,-.146,.81,-.114,.81,.292],[.81,.664,.266,.553,.266,.735],[.266,.866,.558,.862,.57,.697]]
 };
 const holes={A:[[.36,.377],[.591,.377],[.474,.759]],R:[[.231,.545],[.407,.545],[.591,.545,.59,.808,.408,.808],[.231,.808]]};
 const shapes={};
 function contour(rows,shape){
   shape.moveTo(...rows[0]);
   for(const point of rows.slice(1))if(point.length===2)shape.lineTo(...point);else shape.bezierCurveTo(...point);
   shape.closePath();return shape
 }
 const upright=.644;
 let length=0;
 const letters=[];
 for(const key of 'THEATRE TICKETS'){
   if(key===' '){length+=.49;continue}
   if(!shapes[key]){
     const shape=contour(glyphs[key],new T.Shape());
     if(holes[key])shape.holes.push(contour(holes[key],new T.Path()));
     const g=new T.ExtrudeGeometry(shape,{depth:.125,bevelThickness:.009,bevelSize:.008,bevelSegments:1,curveSegments:7});
     g.computeBoundingBox();shapes[key]=g
   }
   const g=shapes[key];
   letters.push([g,length]);length+=g.boundingBox.max.x+.128
 }
 for(const [g,x] of letters)add(g,(x-(length-.128)*.5)*upright,3.389,.343,upright,upright,upright,0xffebc5,bulb);
 for(const s of [-1,1]){
   for(let j=0;j<12;j++){
     const a=j*PI/6,r=j%3?.237:.37;
     rod(s*5.45+cos(a)*.095,3.71+sin(a)*.095,.367,s*5.45+cos(a)*r,3.71+sin(a)*r,.367,j%3?.011:.023,0xffb74e,lamp,8)
   }
   cyl(s*5.45,3.71,.388,.066,.077,0xffffdd,lamp,20,PI/2);
   for(let j=0;j<3;j++)box(s*(4.41+.106*j),3.71,.343,.032,.334+.108*j,.022,bronze,brass)
 }
}

function shell(T,kit,lights){
 const {box,cyl,rod,card}=kit;
 const joint=0x393237;
 box(0,2,-3.425,12.3,4,.16,0x404047,plaster,front(21));
 box(0,2.976,-1.573,12.38,.104,3.528,0x786351,plaster,[[3,24]]);
 box(0,.455,-.38,12.156,1.022,1.208,0x382831,paint,front(36));
 box(0,4.4,.008,14.418,.7,.28,0x3c2025,paint,front(30));
 box(0,3.587,.022,14.428,1.362,.472,0x501015,paint,front(28));
 // Rolled bands, pilot lamps and the projecting drip edge.
 for(let i=-5;i<=5;i++){
   const x=i*1.297;
   box(x,3.695,.28,1.293,1.09,.095,0xad0c16,paint,front(61));
   for(const k of [-1,1])for(const t of [-1,1])
     cyl(x+k*.611,3.694+t*.495,.333,.012,.012,bronze,brass,8,PI/2)
 }
 for(const y of [3.128,4.27]){
   box(0,y,.232,14.422,.062,.394,iron,steel,front(31));
   box(0,y+.022,.425,14.412,.021,.033,bronze,brass);
   box(0,y-.024,.424,14.42,.016,.042,0xffbc62,lamp)
 }
 for(const y of [4.311,4.56,4.639,4.718])box(0,y,.172,14.416,.059,.109,0xa11b24,paint,front(30));
 box(0,2.977,.349,14.443,.194,1.205,0x383034,steel,[[3,43],[4,36]]);
 box(0,3.026,.944,14.472,.133,.122,0x810c17,paint,front(38));
 for(const y of [2.908,3.099])rod(-7.233,y,1.003,7.233,y,1.003,.021,bronze,brass,12);
 for(let j=-4;j<=4;j++){
   const x=j*windowPitch;
   box(x,2.874,.504,1.295,.023,.676,0x432e23,wood,[[3,37]]);
   for(let i=-3;i<=3;i++)box(x+.176*i,2.861,.51,.011,.021,.687,iron);
   cyl(x,2.851,.562,.127,.031,black,steel,26);
   cyl(x,2.84,.562,.091,.018,0xffd59a,lamp,24);
   lights.push([x,2.704,.574,1.19,.89,.64]);
   for(let i=-2;i<=2;i++){
     const a=x+.262*i;
     cyl(a,2.87,.911,.053,.041,joint,steel,12);
     cyl(a,2.835,.911,.041,.038,0xffc480,lamp,12)
   }
 }
 for(const s of [-1,1]){
   box(s*6.135,1.45,-1.578,.142,2.9,3.32,0x745548,plaster,[[s>0?1:0,25]]);
   box(s*6.592,1.423,.036,1.216,2.894,.383,0x3b151b,paint,front(37));
   for(let j=-4;j<=4;j++){
     box(s*(6.603+.119*j),1.497,.235,.1,2.738,.082,0x861118,paint,front(34));
     box(s*(6.635+.119*j),1.491,.277,.021,2.72,.023,bronze,brass)
   }
   box(s*6.602,1.772,.288,.925,1.406,.131,iron,steel,front(45));
   box(s*6.602,1.772,.353,.864,1.329,.018,bronze,brass);
   card(s*6.602,1.772,.364,.818,1.272,0xffffff,lens,0,0,0,show(s<0?0:11,.31,0,.367));
   for(let j=0;j<2;j++)box(s*6.602,1.212-.048*j,.367,.818,.044,.008,0x371622);
   card(s*6.602,1.187,.372,.812,.079,0xffffff,screen,0,0,0,bill(0,919,496,54))
 }
 marquee(T,kit)
}

// The deep return under the little metal lip darkens the pass-through.
function counter(kit,x,j){
 const {box,cyl,card,rod}=kit;
 box(x,.57,.233,1.304,.876,.048,0x792124,paint,front(64));
 for(let i=-3;i<=3;i++){
   const a=x+i*.1822;
   box(a,.544,.264,.17,.798,.043,0x82141c,paint,front(55));
   box(a+.068,.544,.284,.019,.781,.015,0x62181a,paint)
 }
 box(x,.11,.252,1.309,.198,.095,0x39383a,steel,front(54));
 box(x,.184,.302,1.308,.017,.012,rim,steel);
 for(const side of [-1,1])cyl(x+.598*side,.101,.299,.019,.007,rim,steel,10,PI/2);
 box(x,.954,.318,1.31,.082,.195,iron,steel,front(47));
 box(x,.962,.415,1.308,.01,.016,bronze,brass);
 // Split around the cast tray, with a shadow under both cheeks.
 box(x,1.005,-.252,1.31,.062,.644,0xab7844,wood,top(96));
 for(const k of [-1,1]){
   box(x+.429*k,1.003,.278,.451,.066,.414,0xa59b90,steel,[[2,j===0?158:79],[4,76]]);
   box(x+.429*k,1.028,.486,.451,.013,.006,rim,steel);
   box(x+.213*k,1.037,.284,.023,.031,.401,0xbec1bb,steel,top(63));
   box(x+.427*k,1.104,.122,.413,.104,.08,0x383b42,steel,front(77));
 }
 box(x,1.014,.278,.403,.037,.413,0x545250,steel,top(j===0?186:87));
 box(x,1.021,.278,.37,.021,.412,0x393637,leather,top(101));
 box(x,.992,.478,.421,.048,.022,rim,steel,front(80));
 rod(x-.212,1.015,sillEdge,x+.212,1.015,sillEdge,.011,bronze,brass);
 // Rubber frame, lip and sill that the sliding panel seats into.
 box(x,1.142,.12,1.219,.032,.044,iron,steel,front(54));
 box(x,1.157,.141,1.204,.007,.009,rim,steel);
 for(const s of [-1,1]){
   box(x+s*.63,1.919,.043,.058,1.894,.339,iron,steel,front(46));
   box(x+s*.626,1.921,.209,.035,1.899,.023,0xa59279,steel,front(42));
   box(x+s*.59,1.956,.129,.017,1.813,.038,black,leather);
   for(let j=0;j<3;j++)cyl(x+s*.626,1.266+j*.73,.223,.009,.008,bronze,brass,8,PI/2)
 }
 const on=j===0;
 box(x,2.611,.125,1.193,.501,.21,0x1f1919,steel,front(58));
 box(x,2.37,.183,1.183,.019,.12,bronze,brass);
 box(x,2.804,.225,1.179,.017,.032,bronze,brass);
 for(const s of [-1,1])for(const y of [2.571,2.683])box(x+.399*s,y,.239,.274,.009,.019,bronze,brass);
 card(x,2.613,.233,.456,.344,0xffffff,screen,0,0,0,bill(16+(j+4)*168,298,160,122));
 if(on){
   box(x,2.324,.216,.577,.151,.083,0x10181b,steel,front(93));
   card(x,2.326,.259,.524,.127,0xffffff,screen,0,0,0,bill(0,436,372,88));
   box(x-.413,1.102,.169,.293,.059,.004,bronze,brass);
   card(x-.413,1.102,.172,.282,.045,0xffffff,print,0,0,0,bill(895,920,621,97));
 }else{
   for(let i=-1;i<=1;i++)box(x+i*.042,2.414,.234,.023,.014,.015,0x604041,leather)
 }
 if(j===-4||j===3){
   box(x,2.299,.158,.478,.133,.041,black,steel,front(54));
   card(x,2.299,.18,.445,.116,0xffffff,print,0,0,0,bill(1210,570,307,91))
 }
}

function shutter({box,cyl,rod,card},x,j,rows){
 const y=2.366-rows*.053;
 box(x,2.361-rows*.0265,-.032,1.204,rows*.053,.039,black,steel,front(38));
 for(let k=0;k<rows;k++){
   const h=2.343-k*.053;
   box(x,h,-.006,1.207,.053,.017,k%6===j+2?0x686664:0x7c7975,steel,front(31),0,0,.206);
   box(x,h-.022,.002,1.208,.008,.013,0x545451,steel)
 }
 box(x,y,-.001,1.204,.042,.044,0xb0a9a0,steel,front(39));
 if(rows<18)return;
 box(x,1.188,.006,.233,.076,.053,iron,steel);
 cyl(x,1.19,.035,.022,.015,rim,steel,12,PI/2);
 box(x,1.19,.044,.004,.026,.003,black);
 // Thin chain to the screw through the glass. The board hangs inside.
 const cant=sin(11*j)*.054;
 for(const s of [-1,1])rod(x+.231*s,1.822+s*cant*.23,.071,x,2.103,.076,.0023,bronze,brass,6);
 cyl(x,2.102,.074,.012,.024,bronze,brass,10,PI/2);
 box(x,1.746,.068,.518,.205,.011,0x8e754b,brass,null,0,cant);
 card(x,1.746,.075,.504,.19,0xffffff,print,0,0,cant,bill(396,436,285,106),76)
}

function grille({box,cyl,turn,card},x){
 const y=1.47;
 turn(x,y,.12,[[.062,-.009],[.095,-.009],[.095,.017],[.088,.032],[.082,.034],[.069,.029],[.064,.023],[.064,0]],rim,steel,32,PI/2);
 cyl(x,y,.134,.071,.014,0x1e1f24,record,40,PI/2);
 for(const s of [-1,1]){
   cyl(x+s*.08,y,.151,.005,.005,0xbebdb3,brass,10,PI/2);
   box(x+s*.08,y,.154,.006,.0015,.001,iron,steel,null,0,s*.58)
 }
 card(x,y-.124,.142,.154,.029,0xffffff,print,0,0,0,bill(20,980,219,42))
}

function desk(kit,lights,x,j){
 const {box,cyl,turn,card,rod,oval}=kit;
 const open=j===0;
 // A gooseneck microphone and the back of a till, with a case seam,
 // VESA tilt bracket, ventilation, power and the thermal printer.
 const a=x-.379,h=open?1.335:1.414;
 box(a,1.051,-.19,.309,.023,.185,iron,steel,top(85));
 box(a,h-.163,-.194,.059,.298,.066,black,steel);
 const twist=.242;
 box(a,h,-.266,.445,.284,.038,0x292733,paint,front(83),twist);
 box(a,h,-.243,.427,.266,.017,0x393436,paint,front(65),twist);
 for(let k=-5;k<=5;k++)box(a+k*.023,h+.099,-.218-k*.0056,.013,.024,.012,black,leather,null,twist);
 box(a,h,-.21,.162,.092,.056,0x312e2f,steel,front(74),twist);
 cyl(a,h,-.17,.03,.023,iron,steel,13,PI/2);
 rod(a+.127,h-.091,-.23,a+.126,1.072,-.069,.005,black,leather);
 rod(a+.126,1.072,-.069,a+.057,1.045,-.012,.005,black,leather);
 cyl(x+.512,1.05,-.369,.061,.018,iron,steel,16);
 rod(x+.512,1.05,-.369,x+.437,1.318,-.402,.007,black,steel);
 rod(x+.437,1.318,-.402,x+.224,1.39,-.414,.007,black,steel);
 oval(x+.224,1.39,-.414,.032,.017,.021,black,leather);
 lights.push([a,1.437,-.448,.062,.187,.257]);
 box(x-.17,1.045,-.482,.257,.012,.143,0x393732,leather,top(78));
 for(let n=0;n<5;n++){
   const a=x-.267+n*.05;
   box(a,1.062,-.484,.043,.021,.108,n===4?0x76222b:0x232126);
   card(a,1.073,-.485,.04,.057,0xffffff,print,PI,-PI/2,0,bill(516+n*74,924,67,91))
 }
 if(open){
   card(a+.151,h-.019,-.263,.11,.089,0xffffff,print,twist,-.093,.083,bill(0,757,177,143),89);
   box(a+.148,h+.023,-.265,.058,.012,.007,0xe3cb96,plaster,null,twist,.082);
 }
 const px=x+issue.x,pz=issue.z;
 box(px+.131,1.117,pz,.227,.154,.204,0x343238,paint,[[2,84],[4,114]]);
 box(px+.013,1.154,pz,.016,.075,.204,0x181918,leather);
 box(px+.005,issue.y,pz,.011,.018,.186,black);
 box(px+.038,1.193,pz,.049,.012,.186,0x746d5d,steel);
 for(let k=-1;k<=1;k++)box(px+.033,1.2,pz+.04*k,.007,.004,.023,k===1&&open?0x78e0b7:0x333230,k===1&&open?lamp:paint);
 for(let k=0;k<7;k++)box(px+.15+.011*k,1.132,pz+.102,.005,.044,.003,black);
 box(px+.111,1.176,pz+.102,.187,.003,.003,black);
 box(px+.145,1.179,pz,.14,.033,.217,0x28242b,leather);
 card(px+.064,1.111,pz+.103,.068,.052,0xffffff,print,0,0,.052,bill(677,757,181,146));
 const u=x-.461;
 cyl(u,1.069,-.423,.088,.04,0x173a31,paint,22);
 rod(u,1.079,-.423,u,1.78,-.423,.015,bronze,brass);
 rod(u,1.766,-.423,u+.088,1.93,-.52,.013,bronze,brass);
 cyl(u,1.766,-.422,.038,.042,bronze,brass,18,PI/2);
 const k=u+.087;
 turn(k,1.886,-.524,[[.155,-.052],[.152,-.036],[.09,.049],[.037,.071],[.03,.104],[0,.104]],0x145145,paint,24);
 cyl(k,1.833,-.524,.134,.009,0xffc06c,lamp,22);
 lights.push([k,1.742,-.524,...(open?[.328,.215,.096]:[.104,.068,.028])]);
 if(!open){
   card(x+.03,1.35,.08,.443,.182,0xffffff,print,0,0,-.04,bill(j>0?1018:711,436,288,119),77)
 }
}

function backstage(kit,lights){
 const {box,cyl,card,rod,turn}=kit;
 for(const x of [-4.6,.16,2.33]){
   box(x,2.867,-1.764,1.39,.065,.321,iron,steel);
   for(const k of [-.067,.067])rod(x-.629,2.82,-1.764+k,x+.629,2.82,-1.764+k,.023,0xffdba3,lamp,12);
   lights.push([x,2.663,-1.76,1.416,1.091,.713])
 }
 for(const x of [-4.4,-2.06,.5,2.83]){
   box(x,1.767,-3.289,2.188,1.881,.091,0x3b261a,wood,front(22));
   box(x,1.757,-3.21,2.112,1.813,.039,0x605549,plaster,front(29));
   for(let i=0;i<3;i++){
     const y=1.174+i*.538;
     box(x,y,-3.045,2.113,.039,.45,0x844123,wood,[[2,27],[4,28]]);
     for(let j=-2;j<3;j++){
       const u=x+.389*j;
       box(u,y+.17,-3.044,.373,.301,.36,[0x644a38,0xa58158,0x2a4342,0x92412d][(j+2+i*3)%4],paint,front(25));
       box(u,y+.315,-3.036,.373,.033,.401,0x574536,wood);
       card(u,y+.176,-2.86,.206,.077,0xffffff,print,0,0,.024*j,bill(((j+2+i*4)%10)*151,683,146,60));
       box(u,y+.112,-2.852,.105,.013,.036,bronze,brass)
     }
   }
 }
 // A crooked stack of handbills, a corkboard and a paper cup in each bay.
 for(const [x,n] of [[-3.93,4],[0,11],[1.31,0]]){
   const z=-1.933,centre=x?x+.541:.714;
   box(centre,1.931,z,1.019,1.381,.079,0x76402e,wood,front(42),-.12);
   card(centre+.002,1.931,z+.05,.918,1.272,0xffffff,lens,-.12,0,0,show(n,.192,.01,.594,.98));
   card(centre+.005,1.391,z+.06,.927,.166,0xffffff,print,-.12,0,0,bill(0,573,515,94),69);
   for(let i=0;i<4;i++)box(x-.495,1.047+i*.021,-.061,.163,.021,.194,i%2?0xe6cca4:0xb19a79,plaster,top(47),.085*i);
   card(x-.495,1.121,-.061,.156,.184,0xffffff,lens,.255,-PI/2,0,show(n,.17,.17,.66,.66));
   if(!x){
     const u=x-.511;
     turn(u,1.122,-.042,[[.038,0],[.042,.005],[.044,.016],[.057,.145],[.057,.15]],0xf0e6d2,plaster,24);
     turn(u,1.122,-.042,[[.045,.016],[.057,.138]],0xffffff,print,24,0,1.14,0,bill(186,757,481,149));
     turn(u,1.122,-.042,[[.056,.146],[.062,.146],[.062,.151],[.06,.153],[.057,.162],[.051,.165],[.046,.157],[0,.157]],0x352022,leather,24);
     box(u+.015,1.288,-.006,.023,.003,.008,black,leather);
     card(x-.502,1.397,-.191,.146,.086,0xffffff,print,.242,-.036,-.028,bill(868,757,247,145))
   }
 }
}

export function* boxOffice(T,visit){
 const lights=[],kit=clubParts(T,officeSize);
 shell(T,kit,lights);yield;
 kit.batch('windows');
 for(let j=-4;j<=4;j++){
   const x=j*windowPitch;
   counter(kit,x,j);
   const open=j===-3||j===0||j===1;
   // Reuse window 03's rolling stock at the working counter. Keep the
   // open bay clear while baking the light on the inside of the room.
   if(j===-2)kit.batch('roller');
   if(j)shutter(kit,x,j,open?j===-3?9:6:22);
   if(j===-2)kit.batch('windows');
   if(open){
     grille(kit,x+.382);desk(kit,lights,x,j)
   }
   if(j%3===0)yield
 }
 kit.batch('auditorium');
 backstage(kit,lights);
 return {lights,...kit.finishRoom(visit)}
}
