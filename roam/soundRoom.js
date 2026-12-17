// The listening room above Ocean Drive. The geometry in this file is also
// the input to the offline lighting pass. No camera-dependent branches.
import {clubParts,finish} from './clubParts.js';
const {wood,bar,brass,steel,leather,paint,bottle,shine,lamp,screen,sleeve,print,copper,bulb,cloth,record,plaster,porcelain,lens}=finish;
const {PI,cos,sin}=Math,half=PI/2,tau=PI*2;
const black=0x201a1b,ink=0x292427,walnut=0x77412a,trim=0x995b34,rim=0xe3aa5f,edge=0x925d32;
const silver=0xcfc5af,gilt=0xffcf86,cream=0xffe7bb,panel=0x47221b;
// One 2048 by 1024 print run. Bottle labels, letterpress, meters and tags
// all use the same sheet, with two pixels of bleed inside each cell.
const art=(x,y,w,h)=>[(x+2)/2048,1-(y+h-2)/1024,(w-4)/2048,(h-4)/1024];
const front=[[4,64]],top=[[2,72]],side=[[0,60]];
function panelledRoom(m,rand){
 const {box,card,rod,cyl,ring}=m;
 m.batch('shell');
 box(-1.98,1.83,-3.46,5.44,3.66,.16,0x98694d,plaster,[[4,42]]);
 box(-4.75,1.83,.22,.15,3.66,7.42,0x633a2c,wood,[[0,46]]);
 box(-4.679,1.83,3.86,.142,3.66,.14,0x9d714e,plaster);
 box(-4.014,3.04,3.86,1.188,1.24,.14,0x825740,plaster,[[5,39]]);
 box(.665,1.83,3.86,8.17,3.66,.14,0xb5906f,plaster,[[5,50]]);
 box(4.09,1.83,2.24,.18,3.66,3.2,0x85523d,wood,[[1,41]]);
 // Stagger the end joints by a third of a board. The shader shades the
 // bevel from the board UVs so a distant seam never opens a pixel-wide gap.
 box(-.33,-.066,.16,8.8,.11,7.34,black);
 const plank=[0x9f633e,0xaa6c43,0xae754c,0x965631,0xa6623e,0x9e5938];
 for(let i=0;i<42;i++){
   const z=-3.35+i*.174;
   let left=-4.73;
   for(let j=0;left<3.986;j++){
     const right=Math.min(4.013,left+(j?1.57+rand()*.71:.53+(i%3)*.51));
     box((left+right)/2,-.048,z,right-left,.094,.174,plank[Math.floor(rand()*6)],wood,[[2,60]]);
     left=right
   }
 }
 box(-.35,3.76,0,8.8,.2,8,0x41271d,wood,[[3,24]]);
 for(let i=0;i<18;i++){
   const z=-3.34+i*.427;
   box(-.35,3.57,z,8.8,.15,.11,0x693d29,wood,[[3,22],[4,22],[5,22]]);
   box(-.35,3.486,z,8.8,.019,.146,0x46261b,wood)
 }
 for(const z of [-3.253,3.617]){
   box(-.35,3.427,z,8.79,.15,.272,panel,wood);
   box(-.35,3.344,z,8.788,.024,.302,edge,brass)
 }
 const frame=(sideways,a,y,w,h,d,c=black,skin=wood)=>{
   if(sideways)box(4,y,a,d,h,w,c,skin,w>.23&&h>.12?[[1,38]]:null);
   else box(a,y,-3.4,w,h,d,c,skin,w>.23&&h>.12?front:null)
 };
 for(const side of [true,false]){
   const length=side?4.12:3.36,start=side?-3.4:.68,centre=start+length/2;
   frame(side,centre,.35,length,.7,.21,0x643722);
   frame(side,centre,.731,length,.109,.41,trim);
   frame(side,centre,.74,length,.008,.415,edge,brass);
   frame(side,centre,3.42,length,.48,.25,0x562d22);
   for(let i=0;i<=3;i++){
     const p=start+length*i/3;
     frame(side,p,1.96,i%3===0?.146:.054,2.56,.125);
     frame(side,p,1.96,.009,2.54,.131,edge,brass)
   }
   frame(side,centre,2.76,length,.047,.078);
   for(let i=0;i<(side?9:6);i++)frame(side,centre,3.16-i*.055,length,.023,.21,0x855330)
 }
 // A picture light over each jacket. The cutout receives warm spill from
 // the narrow reflector above it, rather than glowing uniformly.
 m.batch('jackets');
 for(let i=0;i<8;i++){
   const back=i<5,x=back?-2.81+i*1.19:3.935,z=back?3.73:1.22+(i-5)*.99;
   const y=2.085,w=back?.94:.8,angle=back?PI:-half;
   const slab=(d,width,h,level,c,mat,chart)=>box(x+sin(angle)*d,level,z+cos(angle)*d,width,h,.041,c,mat,chart,angle);
   slab(0,w+.079,w+.079,y,0x371f1b,wood);
   slab(.017,w+.05,w+.05,y,0xbe9158,brass);
   slab(.021,w+.045,w+.045,y,black,paint);
   if(back){
     for(const s of [-1,1])rod(x+.171*s,2.74,3.776,x+.171*s,2.832,3.429,.012,edge,brass);
     cyl(x,2.829,3.394,.046,.668,0x9d733c,brass,20,0,half);
     box(x,2.796,3.396,.62,.023,.076,0xffc575,lamp)
   }
 }
 // Square brass screws, handrails and fluted uprights on the cabinet.
 box(-.41,.51,3.494,6.056,1.021,.702,0x4a261a,wood);
 for(let j=0;j<3;j++){
   box(-.41,.05+.47*j,3.237,6.03,.047,.706,trim,wood,[[5,35]]);
   box(-.41,.052+.47*j,2.879,6.03,.004,.014,edge,brass)
 }
 for(let i=0;i<=8;i++){
   const x=-3.398+i*.747;
   box(x,.525,3.12,.049,.91,.498,walnut,wood);
   if(i===8)break;
   for(let row=0;row<2;row++){
     const y=.295+.47*row;
     card(x+.373,y,2.926,.705,.432,0xffffff,sleeve,PI,0,0,[rand()*.7,0,.284,1],36);
     for(let k=0;k<9;k++){
       const t=x+.056+.071*k+rand()*.031;
       box(t,y-.012,2.933,.011+rand()*.015,.381,.041+rand()*.058,[0x835435,0xede1b9,0x3e4341,0x79564f][k%4],paint,null,0,(rand()-.5)*.066)
     }
     box(x+.365,y-.218,2.871,.096,.027,.008,rim,brass);
     card(x+.365,y-.218,2.866,.079,.018,cream,print,PI,0,0,art(i*128,972,128,46))
   }
 }
 box(-.41,1.036,3.29,6.066,.066,.89,0x83492d,wood,[[2,42],[5,44]]);
 // A loose stack of records sits behind a pair of worn brass stops.
 // Each sleeve has its own thickness. Let a record peek out of the top one.
 for(let i=0;i<6;i++){
   const angle=.081*sin(i*4.7),y=1.074+i*.01;
   box(.218,y,3.249,.418,.01,.407,[black,0x733a23,cream,0x2a3b44][i%4],cloth,null,angle);
   const x=.218-sin(angle)*.205;
   box(x,y,3.249-cos(angle)*.205,.404,.002,.004,i===3?edge:0x38251a,paint,null,angle)
 }
 card(.218,1.13,3.249,.404,.4,cream,lens,PI-.081,-half,0,[.506,.508,.485,.482]);
 cyl(.341,1.121,3.224,.182,.003,0x201e1f,record,52);
 for(const x of [.001,.45]){
   rod(x,1.074,3.017,x,1.224,3.017,.005,rim,brass);
   rod(x,1.222,3.017,x,1.079,3.23,.005,edge,brass)
 }
}

// The picture and its books break up the two rows of bottles. The short
// square shoulders and heavy bottom are different from the tall gin bottles.
function backBar(m,rand){
 const {box,card,cyl,turn,rod}=m;
 const casework=0x5c3222;
 m.batch('cabinet');
 box(-4.593,1.625,-.081,.094,2.594,4.824,casework,wood,[[0,52]]);
 for(const z of [-2.459,-1.30,-.066,1.195,2.311]){
   box(-4.333,1.656,z,.504,2.42,.058,0x774328,wood,[[0,42],[4,36],[5,36]]);
   box(-4.072,1.654,z,.017,2.404,.012,0xa5773d,brass)
 }
 box(-4.323,.329,-.074,.538,.639,4.804,0x5a322a,wood,side);
 for(let k=0;k<6;k++){
   box(-4.034,.338,-2.071+k*.799,.042,.558,.784,walnut,wood,side);
   cyl(-4.001,.495,-1.84+k*.799,.021,.034,rim,brass,12,0,half)
 }
 for(let j=0;j<5;j++){
   const y=.645+j*.555;
   box(-4.34,y,-.074,.547,.069,4.862,0x79432b,wood,[[0,66],[2,83],[3,37]]);
   box(-4.054,y+.004,-.074,.024,.008,4.866,rim,brass);
   if(j===4)break;
   box(-4.428,y+.037,-.074,.073,.008,4.707,0xf0863e,lamp);
   box(-4.361,y+.503,-.074,.021,.014,4.719,0xfeac61,lamp);
   box(-4.227,y+.493,-.074,.021,.055,4.725,casework,wood);
   rod(-4.093,y+.088,-2.462,-4.093,y+.088,2.306,.0044,0xb98042,brass);
   for(let i=0;i<11;i++)cyl(-4.093,y+.062,-2.429+i*.47,.007,.057,0xb88044,brass,9);
   for(const [lo,hi] of [[-2.417,-1.343],[-1.252,-.123],[.011,1.137],[1.236,2.259]]){
     // At shoulder height keep a space for the picture from the last set.
     if(j===2&&lo===-1.252){
       const y0=y+.046;
       for(let i=0;i<8;i++){
         box(-4.239,y0+.168,-.541+i*.043,.36,.344,.035,[0xa9533a,0x3b4036,0x904537,cream][i%4],cloth,null,0,0,-.034);
         box(-4.054,y0+.202,-.545+i*.043,.006,.185,.016,i%2?0xedd0a4:black,paint)
       }
       box(-4.26,y0+.178,-.854,.057,.384,.376,0x4e2617,wood,null,0,.097);
       box(-4.226,y0+.186,-.854,.017,.349,.341,cream,paint,null,0,.097);
       card(-4.211,y0+.197,-.854,.291,.291,0xfff4e5,lens,half,-.097,0,[.507,.007,.486,.486],72);
       continue
     }
     // Second rank of taller flasks in the shadow of the shelf above.
     for(let k=0;k<4;k++){
       const z=lo+.134+(hi-lo-.268)*k/3,x=-4.371,h=.313+.037*Math.cos(z*11+j);
       const tone=[0x35352a,0x54271d,0x34373a,0x6f3618][(j+k)%4];
       turn(x,y+.036,z,[[.059,0],[.059,h-.119],[.038,h-.07],[.021,h-.042],[.021,h]],tone,bottle,12);
       cyl(x,y+h+.044,z,.024,.051,k%2?rim:0x421f1b,k%2?copper:paint,12)
     }
     let z=lo+.109;
     while(z<hi-.074){
       const design=Math.floor(rand()*12);
       const thin=design%3===1;
       const r=(thin?.053:.068)+rand()*.012;
       const h=.239+(thin?.061:0)+.123*rand();
       const tint=[0xb75717,0x27574b,0x622c18,0x893c16,0x4f6350,0x31211f,0x375339,0x573429,0x56271d,0x6d3920,0x1d3733,0x976a34][design];
       const yaw=half+(rand()-.5)*1.321,x=-4.239+(rand()-.5)*.081,v=y+.035;
       const neck=h*(thin?.57:.668);
       const cap=design%2?.36:.408;
       turn(x,v,z,[[.002,0],[.93*r,0],[r,.008],[r,neck-.011],[.95*r,neck],[.72*r,neck+.016],[.39*r,neck+(thin?.064:.033)],[.321*r,h-.042],[cap*r,h-.022]],tint,bottle,16);
       if(design===1||design===5||design===8)cyl(x,v+h-.061,z,.027,.069,design===1?0x671823:0x8d5d33,copper,16);
       const tintCap=[0x30221b,0x76221e,0xd5a256,0x2f3735,0xe0c69b,0x451e20][design%6];
       cyl(x,v+h-.019,z,cap*r,.044,tintCap,design%4===1?paint:brass,14);
       cyl(x,v+h-.034,z,(cap+.023)*r,.0035,gilt,brass,14);
       const foot=.036+.008*(design%3),lip=neck-.019;
       turn(x,v,z,[[r+.0007,foot],[r+.0007,lip]],0xffffff,print,14,0,yaw,0,art((design%6)*256,Math.floor(design/6)*192,256,192),3.72);
       if(design%2)cyl(x,v+neck+.013,z,.774*r,.006,gilt,brass,18);
       z+=r*2+.026+.037*rand();
       if(rand()<.19)z+=.068
     }
   }
 }
 box(-4.29,2.926,-.074,.568,.087,4.912,trim,wood,side);
 box(-4.252,3.027,-.074,.677,.118,4.952,walnut,wood);
 // Shelf inventory cards on the brass lip.
 for(const [z,k] of [[-1.83,2],[-.712,4],[.237,5],[.849,1],[1.84,6],[1.47,3]]){
   const y=k%2?1.21:1.756;
   box(-4.031,y,z,.028,.049,.18,edge,brass);
   card(-4.015,y,z,.157,.033,cream,print,half,0,0,art(1280+(k%4)*181,789+Math.floor(k/4)*43,181,43))
 }
}
// The old photographs share one sheet with the frames on the stairs.
// The ticket stubs are pinned individually just above the record bins.
function gallery(m){
 const {box,rod,cyl,card}=m;
 m.batch('jackets');
 const tile=(u,v)=>[u*.5+.006,v*.5+.006,.488,.488];
 box(-4.619,1.717,3.01,.076,1.273,.943,0x412419,wood,side);
 box(-4.574,1.717,3.01,.025,1.208,.878,0xcc9862,brass);
 box(-4.558,1.717,3.01,.017,1.181,.844,0xf0dfbf,paint,side);
 card(-4.548,1.778,3.01,.722,.722,cream,lens,half,0,0,tile(0,1),113);
 card(-4.547,1.318,3.01,.477,.081,cream,print,half,0,0,art(1386,936,612,87));
 for(const z of [2.836,3.175])rod(-4.66,2.503,z,-4.248,2.47,z,.009,edge,brass);
 cyl(-4.237,2.47,3.01,.047,.591,0x472927,brass,22,half);
 box(-4.232,2.435,3.01,.062,.025,.536,0xffc377,lamp);
 for(const [i,x,y,t] of [[0,.23,1.399,.024],[1,.477,1.379,-.091],[2,.728,1.46,.064],[3,.848,1.29,-.273]]){
   box(x,y,3.777,.229,.231,.015,0xf2dcb2,paint,null,0,t);
   card(x,y,3.766,.209,.199,cream,i===0||i===3?lens:print,PI,0,-t,
     i===0?tile(0,0):i===3?tile(1,1):art((i-1)*236,799,236,164),58);
   cyl(x+.01,y+.086,3.76,.009,.022,i%2?0x931a0d:rim,brass,7,half)
 }
 // The short wood rail keeps the last few loose sleeves upright.
 for(const [x,amount] of [[-1.98,8],[-1.48,5],[1.928,10]])for(let i=0;i<amount;i++){
   const color=[0x7c3922,0x46332b,0xa4936d,0x534032,0x954327,0x274344][i%6];
   box(x+.041*i,1.282,3.331,.035,.425,.423,color,wood,null,0,-.027);
   box(x+.041*i,1.311,3.117,.021,.215,.007,i%4===2?black:cream,paint);
   box(x+.041*i,1.164,3.116,.031,.013,.008,cream,paint)
 }
 for(const x of [-1.929,1.985])box(x,1.088,3.067,.433,.026,.034,edge,brass);
 // A partly pulled sleeve in the front of the flip bin.
 for(const sign of [-1,1]){
   const x=sign===1?1.36:-.767;
   box(x,1.085,3.307,.51,.031,.482,walnut,wood);
   for(let j=0;j<13;j++){
     const y=1.281+sin(j*8.3)*.016,z=3.478-.026*j;
     box(x+.015*cos(j*1.78),y,z,.421,.371,.012,
         [0x5c2b22,0xc3935b,0xab946f,0x554945,0x753835][j%5],paint,null,0,.041*sin(j*2),.05+.03*sin(j*.51))
   }
   box(x,1.312,3.137,.417,.413,.014,0xeadabf,cloth,null,0,0,.14);
   card(x,1.313,3.127,.391,.387,cream,lens,PI,-.14,0,sign===1?tile(0,1):tile(1,0));
   for(const side of [-1,1]){
     box(x+side*.235,1.154,3.292,.038,.162,.455,0x653421,wood);
     rod(x+side*.227,1.116,3.093,x+side*.227,1.242,3.093,.006,edge,brass)
   }
   rod(x-.227,1.242,3.093,x+.227,1.242,3.093,.006,rim,brass);
   box(x,1.159,3.066,.507,.128,.039,trim,wood,[[5,66]]);
   box(x,1.163,3.043,.143,.069,.012,0xb08753,brass);
   card(x,1.163,3.036,.124,.048,cream,print,PI,0,0,art(sign===1?768:384,972,128,46))
 }
}
function monitor(m,x,z){
 const {box,turn,ring,cyl,card}=m;
 const frame=0x93542d;
 box(x,.206,z,1,.403,.73,0x3a251e,wood,front);
 box(x,.422,z,1.048,.068,.751,black,paint);
 box(x,1.379,z,1.027,1.89,.691,frame,wood,[[0,42],[1,42],[4,46],[2,32]]);
 box(x,1.38,z+.351,.951,1.793,.026,0x302423,cloth,[[4,90]]);
 for(const a of [-1,1]){
   box(x+a*.49,1.378,z+.365,.039,1.864,.021,0x864828,wood);
   box(x+a*.466,1.378,z+.369,.006,1.851,.011,rim,brass);
   box(x,1.379+a*.907,z+.364,1.006,.043,.016,trim,wood)
 }
 for(const [y,r] of [[1.012,.407],[1.677,.208]]){
   // Deep paper cone, dust dome, rubber roll and spun aluminium bezel.
   cyl(x,y,z+.382,r,.043,0x1b1918,paint,52,half);
   ring(x,y,z+.407,r*.97,.009,0xc29962,brass,56,0);
   ring(x,y,z+.41,r*.888,.026,0x141315,paint,56,0);
   turn(x,y,z+.407,[[r*.821,.034],[r*.783,.033],[r*.29,.008],[.001,.001]],0x413734,cloth,56,half);
   for(let j=0;j<4;j++)ring(x,y,z+.427+.003*j,r*(.561+.062*j),.0027,0x2c2321,paint,52,0);
   turn(x,y,z+.408,[[r*.303,0],[r*.293,.017],[r*.223,.028],[r*.133,.037],[.001,.042]],0x2d2624,shine,36,half);
   for(let j=0;j<8;j++){
     const a=j*PI/4+.37;
     cyl(x+sin(a)*r*.929,y+cos(a)*r*.929,z+.413,.0075,.009,silver,steel,9,half)
   }
 }
 box(x,2.079,z+.391,.758,.261,.052,edge,brass,front);
 box(x,2.079,z+.414,.722,.229,.014,0x100f12,paint,front);
 for(let i=0;i<12;i++)box(x-.344+i*.06255,2.078,z+.445,.009,.198,.081,0xa56a36,brass,null,(i-5.5)*.086);
 card(x+.291,.588,z+.368,.23,.058,cream,print,0,0,0,art(1024,938,320,86))
}
function riser(m,rand){
 const {box,card,cyl,rod}=m;
 m.batch('stage');
 monitor(m,-3.99,-2.98);monitor(m,-.025,-2.98);
 // Curtain proscenium, recessed paper and a brass name on the lintel.
 box(-2.03,3.211,-3.135,2.919,.389,.23,0x743720,wood,front);
 for(const s of [-1,1]){
   box(-2.03,3.221+s*.119,-2.981,2.827,.009,.033,rim,brass);
   box(-2.03+1.382*s,2.067,-3.16,.136,2.31,.184,trim,wood,front);
   for(let j=0;j<4;j++)box(-2.03+1.382*s+(j-1.5)*.031,2.067,-3.058,.011,2.312,.019,edge,brass)
 }
 card(-2.03,3.224,-3.012,.884,.202,0xffc876,screen,0,0,0,art(0,384,720,161));
 box(-2.03,.897,-2.853,2.9,.097,1.068,0x964c2b,wood,[[2,99],[4,64]]);
 box(-2.03,.898,-2.318,2.86,.016,.015,rim,brass);
 for(let i=0;i<3;i++){
   const x=-2.03+(i-1)*.952;
   box(x,.441,-2.943,.942,.81,.696,0x482821,wood);
   box(x,.48,-2.59,.902,.676,.012,0x312823,paint);
   card(x,.306,-2.56,.863,.43,0xefe4d1,sleeve,0,0,0,[rand()*.4,0,.49,1],43);
   box(x,.545,-2.733,.931,.026,.52,trim,wood,front);
   box(x,.703,-2.722,.887,.279,.409,silver,steel);
   card(x,.704,-2.514,.878,.26,cream,print,0,0,0,art(0,548,704,213));
   for(const s of [-1,1]){
     const a=x+s*.346,angle=i*.89+s*.51;
     cyl(a,.695,-2.494,.069,.077,silver,steel,26,half);
     m.ring(a,.695,-2.454,.058,.0026,0x60513b,brass,26,0);
     rod(a+.024*sin(angle),.695+.024*cos(angle),-2.453,a+.052*sin(angle),.695+.052*cos(angle),-2.453,.002,black,paint);
     for(const y of [.588,.817])cyl(x+s*.42,y,-2.512,.006,.011,black,steel,9,half)
   }
   for(let k=0;k<7;k++){
     const a=x-.203+k*.068;
     cyl(a,.638,-2.49,.018,.05,black,shine,11,half);
     cyl(a,.638,-2.464,.014,.004,silver,steel,11,half)
   }
   cyl(x-.251,.65,-2.503,.009,.033,i===1?0x85d081:0xe47b44,lamp,9,half)
 }
 // The microphone lead makes one loose turn before leaving the stage.
 const points=[[-1.305,-2.5],[-1.165,-2.53],[-1.026,-2.515]];
 for(let i=0;i<=34;i++){
   const a=.55+i*.207;
   points.push([-.991+.186*sin(a),-2.613+.103*cos(a)])
 }
 points.push([-.754,-2.634],[-.672,-2.829],[-.691,-2.991],[-.747,-3.136]);
 for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i];
   const at=k=>.95+.009*Math.exp(-((k-32)**2)/14);
   rod(x,at(i-1),z,u,at(i),v,.0041,ink,paint,7)
 }
 for(const y of [2.99,3.033])rod(-3.407,y,-3.111,-.653,y,-3.111,.014,rim,brass)
}

// All heights refer to the serving surface at 1.075 m. Leave a clear
// lane from the back mat to the customer's coaster for the moving glass.
function counter(m,rand){
 const {box,card,cyl,turn,ring,rod}=m;
 m.batch('bar');
 box(-2.62,.489,-.89,4.11,.974,.83,0x421e16,wood,front);
 box(-2.62,.081,-.894,4.14,.157,.902,0x36221d,wood,front);
 for(let i=0;i<63;i++){
   const x=-4.613+i*.0645;
   box(x,.545,-.446,.051,.807,.069,i%5===1?0x8b472d:0x9c5031,wood,[[4,40]]);
   box(x+.025,.545,-.411,.008,.807,.01,0x985d3a,wood,null,.6)
 }
 for(const y of [.14,.908]){
   box(-2.614,y,-.424,4.115,.052,.079,walnut,wood,front);
   box(-2.611,y,-.384,4.11,.007,.01,edge,brass)
 }
 for(const s of [-1,1]){
   box(-2.616+s*2.043,.513,-.872,.084,.914,.963,0x894524,wood,[[0,51],[1,51]]);
   box(-2.616+s*2.069,.506,-.815,.043,.788,.779,panel,wood,side)
 }
 box(-2.56,.965,-.809,4.151,.07,1.018,panel,wood,[[4,72]]);
 // Eased edge, with the return of the brass strip around the short end.
 box(-2.56,.975,-.814,4.202,.017,1.091,0xb87e47,brass);
 box(-2.56,1.021,-.814,4.211,.079,1.096,0xbb7444,wood,[[4,156],[0,124],[5,65]]);
 box(-2.56,1.063,-.814,4.208,.014,1.092,0xb47647,wood,[[4,96]]);
 box(-2.56,1.0725,-.814,4.203,.005,1.083,0xbd8256,bar,[[2,272]]);
 rod(-4.655,1.065,-.274,-.461,1.065,-.274,.01,0xc4885d,wood,16);
 rod(-.463,1.065,-1.349,-.463,1.065,-.272,.009,0xb87951,wood,14);
 rod(-4.55,.213,-.209,-.57,.213,-.209,.024,rim,brass,26);
 for(let j=0;j<4;j++){
   const x=-4.435+j*1.237;
   rod(x,.213,-.376,x,.213,-.207,.017,edge,brass);
   cyl(x,.213,-.378,.044,.023,rim,brass,20,half);
   cyl(x,.213,-.209,.028,.058,edge,brass,22,0,half)
 }
 for(const x of [-3.72,-2.65,-1.49]){
   const z=.21;
   turn(x,0,z,[[.28,.001],[.28,.015],[.269,.026],[.142,.047],[.086,.076],[.072,.095],[.058,.138],[.057,.541],[.075,.577],[.151,.613],[.225,.62],[.225,.658]],0x2b2521,shine,36);
   for(const y of [.125,.553])cyl(x,y,z,.067,.027,edge,brass);
   ring(x,.025,z,.266,.004,rim,brass);
   ring(x,.346,z,.223,.012,0xc78e51,brass,44);
   for(let i=0;i<3;i++)rod(x,.305,z,x+.222*sin(i*tau/3),.346,z+.222*cos(i*tau/3),.01,rim,brass);
   turn(x,.635,z,[[.194,0],[.231,0],[.246,.011],[.249,.043],[.246,.053],[.204,.054]],0x8d542d,wood,40);
   ring(x,.67,z,.25,.006,rim,brass,44);
   ring(x,.709,z,.242,.0034,0xcb8058,leather,46);
   ring(x,.776,z,.245,.004,0xb05a38,leather,48);
   turn(x,.68,z,[[.202,0],[.227,.003],[.239,.011],[.245,.032],[.245,.083],[.239,.108],[.224,.123],[.199,.132],[.144,.136],[.076,.137],[0,.136]],0x873027,leather,50)
 }
 // Water ring, squares of board and a marked paper coaster.
 for(const x of [-3.512,-.591]){
   const z=x<-3?-.561:-.506;
   cyl(x,1.079,z,.076,.007,0x723919,wood,38);
   turn(x,1.082,z,[[.036,0],[.041,.004],[.041,.012],[.046,.019],[.048,.082],[.047,.093],[.044,.095],[.042,.093],[.04,.067]],0x17221e,porcelain,36);
   ring(x,1.171,z,.047,.0018,gilt,brass);
   cyl(x,1.157,z,.043,.005,0x401e0e,shine,32)
 }
 for(let i=0;i<6;i++)box(-2.367,1.081+i*.012,-.733,.329,.011,.329,[black,0xb0956c,0x842914][i%3],paint,null,.18*rand()-.09);
 for(let i=0;i<3;i++){
   const q=.12+i*.056;
   box(-2.619,1.079+.008*i,-.431,.136,.007,.081,0xe1c493,paint,null,q);
   card(-2.619,1.083+.008*i,-.431,.135,.08,0xfff3d3,print,q,-half,0,art(1280,562,255,151))
 }
 // Brass pocket for the wooden matches, left of the order lane.
 box(-3.707,1.089,-.465,.11,.027,.059,0x954024,wood,null,-.26);
 card(-3.707,1.103,-.465,.111,.059,cream,print,-.26,-half,0,art(1280,409,256,146));
 box(-3.125,1.077,-.464,.19,.003,.19,0x65402c,leather,null,.059);
 card(-3.125,1.0788,-.464,.187,.187,0xffedc6,print,.059,-half,0,art(1664,384,384,384),210);
 box(-3.153,1.076,-1.224,.878,.002,.194,0x322922,cloth,[[2,162]]);
 for(const s of [-1,1]){
   box(-3.153,1.077,-1.224+s*.096,.878,.0024,.002,0x1d1511,paint);
   box(-3.153+s*.438,1.077,-1.224,.003,.0024,.194,0x1d1511,paint)
 }
}
function turntable(m){
 const {box,cyl,ring,rod,turn,card}=m;
 m.batch('deck');
 const x=-1.423,z=-.76;
 for(const dx of [-.502,.502])for(const dz of [-.312,.312])cyl(-1.298+dx,1.095,z+dz,.052,.04,0x312a25,paint);
 box(-1.298,1.158,z,1.217,.105,.818,0xa46536,wood,[[4,158],[0,114],[1,114],[2,111]]);
 box(-1.298,1.197,z,1.221,.007,.82,rim,brass);
 box(-1.298,1.217,z,1.147,.023,.796,0x343230,steel,[[2,159]]);
 box(-1.298,1.227,z,1.133,.008,.781,ink,shine,[[2,180]]);
 cyl(x,1.25,z,.36,.056,0xa5a29b,steel,94);
 for(let i=0;i<3;i++)ring(x,1.232+.017*i,z,.36,.003,black,paint,92);
 cyl(x,1.279,z,.351,.012,black,leather,90);
 turn(x,1.282,z,[[.345,0],[.347,.002],[.346,.011],[.341,.014],[.328,.013],[.127,.013],[.119,.016],[.001,.016]],0x18171b,record,116);
 cyl(x,1.301,z,.008,.042,silver,steel,24);
 for(const [y,r,h,c] of [[1.265,.089,.069,0x352b26],[1.311,.086,.043,0x685943],[1.338,.069,.022,0xc1b197],[1.35,.064,.017,0x2b2624]])cyl(-.869,y,-.99,r,h,c,steel,38);
 box(-.813,1.233,-.581,.038,.013,.267,0x0d0d0e,paint);
 box(-.813,1.247,-.572,.044,.016,.027,silver,steel);
 cyl(-.865,1.262,-.547,.013,.061,0x76503b,copper);
 for(const [xx,r] of [[-1.796,.044],[-1.713,.019],[-1.657,.019]]){
   cyl(xx,1.247,-.45,r,.031,silver,steel,30);
   ring(xx,1.263,-.45,r*.81,.0012,black,paint,29)
 }
 cyl(-1.789,1.262,-.54,.013,.061,0xfa420b,lamp);
 card(-.912,1.2314,-.741,.111,.301,0xe5dcc4,print,0,-half,0,art(1536,390,122,330));
 for(let i=0;i<8;i++)rod(-.77,1.234,-.451-i*.033,-.75,1.234,-.451-i*.033,.0016,cream,steel,6)
}

// The bolster is folded over the top of the seat. On either side of a
// button the leather pulls in towards the frame in four diagonal creases.
function upholstery(T,m){
 const pad=new T.PlaneGeometry(1,1,20,24),{uv,position}=pad.attributes;
 for(let i=0;i<position.count;i++){
   const u=uv.getX(i)*2-1,v=uv.getY(i)*2-1;
   const edge=Math.sqrt(Math.max(0,1-u*u));
   const roll=.012*Math.abs(u)**8;
   const y=.968+.48*Math.sin(v*1.557)-roll*Math.sign(v);
   const z=u*.124;
   const d=Math.hypot(z,y-.979);
   const tuft=.045*Math.exp(-d*d*443);
   const seam=Math.abs(Math.abs(y-.979)-Math.abs(z)*1.822);
   const crease=.014*edge*Math.exp(-seam*86-d*6.9);
   const depth=.112*edge**.72*Math.cos(1.46*v)**.6+.027*(1.-v);
   position.setXYZ(i,3.789-depth+tuft+crease,y,z)
 }
 pad.computeVertexNormals();
 for(let i=0;i<27;i++){
   const z=-3.06+i*.248;
   m.add(pad,0,0,z,1,1,1,i%2?0x315049:0x344e44,leather);
   m.oval(3.692,.979,z,.012,.02,.02,0x263a30,leather)
 }
 pad.dispose();
 for(const y of [1.386,1.411])m.rod(3.811,y,-3.19,3.811,y,3.516,.015,0x2a3e34,leather)
}
function tables(T,m){
 const {box,turn,cyl,rod,card,ring}=m;
 m.batch('window');
 box(3.576,.237,.17,.781,.46,6.72,0x583225,wood,[[1,42]]);
 box(3.157,.127,.17,.058,.014,6.702,rim,brass);
 box(3.862,.913,.17,.175,.998,6.72,0x182f2a,leather);
 upholstery(T,m);
 for(let i=0;i<8;i++){
   const z=-2.777+i*.83;
   box(3.557,.468,z,.784,.139,.813,0x2b493e,leather,[[2,49],[1,45]]);
   rod(3.165,.512,z-.399,3.165,.512,z+.399,.007,0x837257,leather)
 }
 for(const z of [-.79,1.90]){
   const x=2.506;
   turn(x,0,z,[[.375,.002],[.372,.019],[.302,.048],[.123,.061],[.07,.097],[.069,.594],[.094,.644],[.204,.673]],0x2e2725,shine,38);
   ring(x,.019,z,.368,.005,rim,brass,44);
   turn(x,0,z,[[.645,.654],[.683,.655],[.696,.668],[.698,.715],[.692,.731],[.681,.738]],0x814226,wood,74);
   m.disc(x,.738,z,.683,0x9b5834,wood,128);
   ring(x,.694,z,.697,.0056,rim,brass,78);
   readingLamp(m,2.793,.739,z-.273);
   const cx=2.292,cz=z-.19;
   turn(cx,.739,cz,[[.055,0],[.083,.003],[.117,.014],[.127,.02],[.126,.024],[.111,.026],[.069,.012],[.001,.009]],0xffe5c5,porcelain,42);
   turn(cx,.749,cz,[[.049,0],[.05,.014],[.064,.021],[.076,.041],[.081,.108],[.08,.118],[.078,.12],[.074,.117],[.072,.055]],0xfbe9cb,porcelain,46);
   ring(cx,.857,cz,.08,.0018,rim,brass,40);
   cyl(cx,.854,cz,.075,.004,0x3c1b0e,shine,36);
   ring(cx+.078,.817,cz,.041,.008,0xf3d7b3,porcelain,22,0);
   // The cup handle and teaspoon catch the light when you stand up.
   m.oval(cx-.051,.769,cz+.088,.022,.005,.032,silver,steel,0,-.64);
   rod(cx-.035,.769,cz+.092,cx+.112,.767,cz+.13,.004,silver,steel);
   m.oval(cx+.109,.767,cz+.129,.026,.004,.008,silver,steel,0,-.24);
 }
 box(2.432,.746,-.548,.469,.012,.351,0xf6d6b4,paint,[[2,109]],-.27);
 card(2.432,.7526,-.548,.469,.351,0xfff6dd,print,-.27,-half,0,art(704,384,564,411));
 rod(2.153,.745,-.416,2.21,.745,-.589,.008,black,shine);
 rod(2.169,.745,-.467,2.168,.745,-.461,.009,rim,brass)
}
function readingLamp(m,x,y,z){
 const {ring,turn,cyl}=m;
 turn(x,y,z,[[.116,.002],[.116,.013],[.111,.018],[.085,.024],[.067,.035],[.034,.041],[.026,.053],[.017,.093],[.011,.102],[.011,.342],[.052,.351]],0xae7438,brass,38);
 for(const h of [.052,.066,.274,.292,.302])cyl(x,y+h,z,.019,.009,rim,brass,26);
 ring(x,y+.018,z,.109,.003,gilt,brass);
 turn(x,y,z,[[0,.323],[.074,.328],[.132,.346],[.171,.376],[.188,.397],[.188,.412],[.174,.447],[.151,.471],[.117,.489],[.086,.497],[.046,.502],[0,.502]],0xffbb73,bulb,54);
 ring(x,y+.398,z,.188,.005,0x90602d,brass,56);
 cyl(x,y+.508,z,.043,.012,rim,brass);
 cyl(x,y+.522,z,.014,.022,rim,brass)
}
function pendants(m){
 m.batch('lamps');
 readingLamp(m,-3.922,1.075,-.92);
 for(const [x,y,z,r] of [[-3.48,2.642,-.74,.238],[-2.33,2.861,-.74,.24],[-3.17,2.642,1.68,.249]]){
   m.cyl(x,(3.64+y)/2,z,.006,3.64-y,black,paint,10);
   m.cyl(x,y+.266,z,.055,.092,black,shine,22);
   const shape=[];
   for(let i=0;i<27;i++){
     const a=PI*(.085+i*.83/26);
     shape.push([r*sin(a),-r*1.124*cos(a)])
   }
   m.turn(x,y,z,shape,0xffce94,lamp,42);
   for(const s of [-1,1]){
     m.ring(x,y+s*r*1.083,z,r*.274,.007,black,paint,32);
     m.cyl(x,y+s*r*1.071,z,r*.273,.013,black,paint,32)
   }
 }
}
function throws(){
 // Warm paper, opal reading lamps, light inside the shelves, the stage
 // spill and the cooler light arriving from the two rainy windows.
 const lights=[
   [-3.48,2.637,-.739,1.71,1.15,.61],[-2.33,2.862,-.74,1.451,.98,.53],
   [-3.17,2.639,1.68,.974,.564,.311],[-3.92,1.447,-.92,1.03,.61,.261],
   [2.793,1.109,-1.063,.931,.514,.23],[2.793,1.109,1.627,.717,.371,.185],
   [-2.12,2.736,-2.48,1.62,.609,.226],[-1.512,1.202,-2.841,1.02,.272,.091],
   [2.345,2.611,-3.82,.442,1.379,2.368],[4.31,2.131,-1.94,.467,.811,1.405],
   [4.286,2.46,.01,1.086,.323,.248],[-4.176,2.432,2.962,.632,.451,.26],[-3.619,2.022,3.168,.216,.139,.068]
 ];
 for(let i=0;i<5;i++)lights.push([-2.81+i*1.19,2.754,3.347,.411,.306,.183]);
 for(let j=0;j<4;j++)for(const z of [-1.921,-.688,.58,1.734])lights.push([-4.454,1.019+j*.555,z,.312,.156,.057]);
 return lights
}
export function* soundRoom(T,visit){
 let seed=7114;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const m=clubParts(T);
 panelledRoom(m,rand);yield;
 backBar(m,rand);yield;
 gallery(m);yield;
 riser(m,rand);yield;
 counter(m,rand);turntable(m);yield;
 tables(T,m);pendants(m);yield;
 return {...m.finishRoom(visit),lights:throws()}
}
