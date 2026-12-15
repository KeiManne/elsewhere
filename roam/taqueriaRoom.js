import {studioChart} from './officeChart.js';
import {scenery} from './boardwalk.js';
import {masonry} from './civic.js';
import {kitchenLight} from './taqueriaLight.js';

const {sin,cos,PI,abs,max,min}=Math;
const walnut=0x965432,night=0x202024,iron=0x322925,black=0x191718,satin=0xb7b8b8,cream=0xfff4d3,gold=0xbb7f39,brick=0x92412c;
export const seats=[-2.937,-2.24,-1.552,-.827,-.163,.721,1.419,2.119];
export const tables=[-6.86,-4.618,-2.438];
const hash=i=>{const a=sin(i*571.19+37.13)*2629.8;return a-Math.floor(a)};

// The render and the light bake use exactly the same crumbling wall.
// Several islands of old plaster sit proud of the exposed substrate.
function limewash(T,root,paint,s){
 const l=129,h=69;
 const geo=new T.PlaneGeometry(7.325,2.79,l-1,h-1),{position}=geo.attributes;
 const tone=[],c=new T.Color(),indent=x=>x*x*(3-2*x);
 const noise=(u,v)=>{
   const i=Math.floor(u),j=Math.floor(v),x=indent(u-i),y=indent(v-j),k=i+197*j;
   return (1-y)*((1-x)*hash(k)+x*hash(k+1))+y*((1-x)*hash(k+197)+x*hash(k+198))
 };
 for(let j=0;j<h;j++)for(let i=0;i<l;i++){
   const k=i+j*l,z=position.getX(k)*s-4.947,y=position.getY(k)+1.36;
   const p=1-s*6+z*1.007;
   const f=noise(p,y*1.41)+.37*noise(p*2.8,y*3.5)+.173*noise(p*7,y*8)+.25*hash(k);
   const mortar=min(1,max(0,(f-.762)*9));
   const deep=.011+.073*mortar+noise(p*2.4,y*1.39)*.025+hash(k+7)*(.009+.031*(1-mortar));
   position.setXYZ(k,(s>0?5.148:-4.479)-s*deep,y,z);
   c.set(0x695349).lerp(new T.Color(0xb6a591),mortar).multiplyScalar(.84+.314*hash(k));
   tone.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tone,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,paint(3));mesh.userData.soft=true;root.add(mesh)
}

function shell(T,root,paint,sources){
 const clay=scenery(T,root,paint(6)),wood=scenery(T,root,paint(1));
 const slab=scenery(T,root,paint(4)),soffit=scenery(T,root,paint(5));
 const body=scenery(T,root,paint(0)),signal=scenery(T,root,paint(9));
 const {box,tube}=body;
 // Low acoustic ceiling on the dining side. A steel canopy spans the other.
 slab.box(.38,-.058,-4.94,9.978,.116,7.277,0x4a4745);
 soffit.box(.38,2.706,-3.136,9.978,.116,3.747,0x785e4a);
 box(.38,2.706,-6.799,9.978,.116,3.595,0xbaa58b);
 box(.38,2.533,-4.898,9.97,.246,.248,0x251b16);
 box(.38,1.34,-8.562,9.968,2.708,.082,0xb6aaa1);
 box(.391,1.362,-1.343,9.96,2.794,.078,0x4b3831);
 for(const s of [-1,1])limewash(T,root,paint,s);
 // Door to the lane, its jamb and the little brass latch.
 wood.box(1.706,1.228,-1.401,1.284,2.455,.069,0x673626);
 wood.box(1.706,1.175,-1.453,1.103,2.35,.053,0x9b603e);
 for(let i=0;i<11;i++)wood.box(1.201+i*.101,1.179,-1.485,.098,2.337,.028,i%3?walnut:0x8f502f);
 for(const x of [1.084,2.327])box(x,1.203,-1.479,.059,2.406,.067,night);
 box(1.706,2.423,-1.467,1.304,.103,.097,night);
 box(1.699,.078,-1.51,1.125,.156,.036,iron);
 box(1.334,1.068,-1.521,.091,.281,.041,gold);
 tube(1.334,1.062,-1.543,1.334,1.062,-1.612,.047,gold);
 tube(1.334,1.062,-1.612,1.541,1.062,-1.612,.038,gold);
 signal.box(1.712,.009,-1.509,1.087,.01,.015,0xa8cbff);
 // Dense slatted curtain and coat rail along the entrance, clear aisle to the pass.
 for(let i=0;i<49;i++){
   const x=-4.289+i*.108;
   box(x,1.31,-1.454-.048*sin(i*1.774),.135,2.54,.092,i%3?0x302623:0x483330,0,.437*cos(i*1.71))
 }
 tube(-3.968,1.84,-1.79,-1.507,1.84,-1.79,.034,gold);
 for(const x of [-3.966,-2.836,-1.509])tube(x,1.84,-1.79,x,1.84,-1.424,.038,gold);
 for(let i=0;i<11;i++){
   const x=-3.83+.201*i,z=-1.794,c=[0x45392c,0x4a5463,0x17161b,0x8c7056,0x362a24][i%5];
   tube(x,1.717,z,x,1.855,z,.018,iron);
   body.oval(x,1.612,z,.119,.139,.252,c);
   box(x,1.225,z,.154,.762+hash(i)*.395,.426,c,.055*sin(i),-.23);
   for(const j of [-1,1])body.oval(x+.067,1.256,z+j*.21,.09,.368,.095,c)
 }
 // Counter, return, service end and central upright. Front has two
 // low open shelves for the stacks of folded napkins in Keith's photo.
 clay.box(-.035,1.009,-5.304,6.615,.116,.846,brick);
 clay.box(-.403,.47,-5.361,5.874,.94,.622,0xa4472f);
 clay.box(-4.067,.49,-3.789,.54,.98,3.732,0x99452e);
 clay.box(-4.049,1.01,-3.789,.643,.115,3.732,brick);
 wood.box(.234,1.838,-5.197,.331,1.526,.359,0x985235);
 wood.box(.234,1.085,-5.197,.36,.036,.401,0x713e2b);
 wood.box(.234,2.541,-5.197,.357,.217,.398,0x592e21);
 wood.box(2.887,.51,-5.617,.762,.936,.065,0x462518);
 for(const y of [.137,.493,.917])wood.box(2.895,y,-5.24,.779,.035,.701,walnut);
 for(const x of [2.547,3.241])wood.box(x,.49,-5.213,.038,.893,.678,0x633b22);
 for(let i=0;i<5;i++)for(let j=0;j<7+(i%2)*2;j++){
   const x=2.687+i%2*.31,z=i===4?-5.354:-5.045,y=(i<2?.169:.534)+j*.021;
   box(x+.012*sin(j*9+i),y,z,.249+hash(j+i)*.042,.02,.259,i===3?0x958678:0xe2d5b5,0,.081*sin(i+j))
 }
 // A low fill behind every stool rail and a row of warm practicals.
 tube(-3.25,.294,-4.93,2.47,.294,-4.93,.032,gold);
 for(let i=0;i<5;i++)tube(-3.21+i*1.406,.294,-5.068,-3.21+i*1.406,.294,-4.93,.026,iron);
 for(const x of [-2.83,.173,3.11])for(const z of [-2.358,-4.06]){
   tube(x,2.64,z,x,2.65,z,.144,black);
   signal.tube(x,2.636,z,x,2.643,z,.087,0xcca48b);
   sources.push(x,2.528,z,.139,.093,.058)
 }
 for(const q of [clay,wood,slab,soffit,body,signal])q.finish()
}

function cookLine(T,root,paint,sources){
 const rack=scenery(T,root,paint(2)),wood=scenery(T,root,paint(1));
 const pots=scenery(T,root,paint(7)),cook=scenery(T,root,paint(0)),fire=scenery(T,root,paint(9));
 const {box,tube}=rack;
 // Folded stainless hood, a strip of light recessed beneath it and a
 // splashback with the same vertical seams as the hood.
 for(let j=0;j<5;j++){
   const x=-1.886+j*1.143;
   box(x,2.319,-7.904,1.14,.647,1.081,0xc8b6a7);
   box(x,1.512,-8.481,1.14,1.256,.064,0xacb2b7);
   box(x,2.107,-7.341,1.139,.074,.073,0xccbca8);
   box(x,1.948,-7.332,1.139,.065,.07,0xe6d6bf);
   box(x,2.339,-7.33,1.137,.39,.064,0xb3a695,0,0,-.025);
   fire.box(x,1.941,-7.358,1.142,.009,.041,0xfff2ce);
   sources.push(x,1.865,-7.568,1.134,.937,.696)
 }
 box(.408,.442,-7.976,5.724,.878,.846,0x81817c);
 box(.408,.927,-8.075,5.724,.131,.914,satin);
 for(let i=0;i<7;i++){
   box(-1.983+.807*i,.539,-7.537,.79,.683,.03,0x909191);
   tube(-2.275+.807*i,.792,-7.473,-1.716+.807*i,.792,-7.473,.019,0x838384)
 }
 for(const [x,w] of [[-2.157,1.09],[1.48,3.312]]){
   box(x,.492,-6.042,w,.962,.611,0x776d5a);
   box(x,.988,-6.043,w,.043,.607,0xb6bab3)
 }
 for(let j=0;j<3;j++){
   const x=-2.104+1.552*j;
   cook.box(x,2.465,-6.202,.592,.014,.217,night);
   fire.box(x,2.456,-6.202,.568,.016,.197,cream);
   sources.push(x,2.309,-6.195,.798,.668,.52)
 }
 // Grill, sheet pans, squeeze bottles, roasted pineapple spit.
 cook.box(.849,1.031,-7.95,1.843,.081,.754,black);
 for(let i=0;i<45;i++)box(-.001+i*.039,1.074,-7.949,.014,.015,.7,0x5b5147);
 for(let j=0;j<6;j++){
   const x=-2.202+.263*j;
   box(x,1.078,-7.911,.244,.18,.512,satin);
   cook.box(x,1.174,-7.911,.208,.02,.477,[0xa94822,0x94a53b,0x993324,0xbcb879,0xe88522,0x5a713b][j])
 }
 for(let i=0;i<8;i++){
   const x=-2.586+i*.118;
   pots.tube(x,1.01,-6.134,x,1.165,-6.134,.085,[0xd5b880,0xe19959,0xb8511b,0xf9edcc][i%4]);
   pots.tube(x,1.164,-6.134,x,1.184,-6.134,.073,night);
   pots.tube(x,1.184,-6.134,x,1.23,-6.134,.023,cream)
 }
 box(2.59,1.125,-8.006,.93,.25,.713,satin);
 box(2.59,1.547,-8.234,.939,.853,.097,satin);
 for(const dx of [-1,1])fire.box(2.59+dx*.259,1.519,-8.159,.136,.56,.042,0xff6230);
 tube(2.58,1.197,-7.835,2.58,1.958,-7.835,.028,night);
 for(let i=0;i<28;i++){
   const r=.157+.125*sin(.12+i*.093);
   cook.oval(2.58+.011*sin(i*21),1.223+.0192*i,-7.839,r*.69,.028,r*.533,i%4?0xb64b22:0x7a2816,0,i*.341)
 }
 cook.oval(2.58,1.79,-7.839,.102,.078,.091,0xcc791c);
 sources.push(2.414,1.541,-7.691,.337,.069,.014);
 // Recessed blue curtain between bottle shelves and the walled return.
 for(let j=0;j<16;j++)cook.box(-4.335+j*.078,1.313,-7.422+.034*sin(j*1.861),.103,2.608,.124,0x233445,0,.312*sin(j));
 sources.push(-3.862,2.193,-7.127,.137,.292,.515);
 wood.box(-2.942,1.315,-7.279,1.041,2.627,.053,0x582a22);
 for(const x of [-3.446,-2.712,-2.422])wood.box(x,1.38,-7.052,.037,2.526,.428,0xa45735);
 for(const y of [1.065,1.422,1.805,2.159,2.559])wood.box(-2.943,y,-7.057,1.027,.03,.436,walnut);
 for(const y of [1.636,2.028]){
   sources.push(-3.067,y,-6.784,.197,.084,.032);
   fire.box(-3.081,y+.098,-6.881,.575,.024,.023,0xffaa59)
 }
 for(let i=0;i<14;i++)cook.box(-2.682+.016*i,2.352,-6.959,.015,.257+hash(i)*.045,.211,[0x903e25,0xd69245,0x756456,0x423128][i%4],-.01*i);
 // Ticket rail below the canopy, exhaust filters, cables and well-used sauce pans.
 tube(-2.407,1.767,-8.327,2.011,1.767,-8.327,.027,night);
 for(let i=0;i<6;i++){
   const x=.166*i-.123;
   box(x,1.769,-8.286,.039,.049,.038,gold);
   cook.box(x,1.671,-8.264,.132,.179,.003,0xeee3be,.049*sin(i));
   for(let k=0;k<4;k++)cook.box(x-.013,1.692-k*.018,-8.26,.082*hash(k+i)+.028,.004,.003,iron)
 }
 for(let i=0;i<5;i++){
   const x=-2.204+1.113*i;
   for(let j=0;j<17;j++)box(x+j*.045,2.022,-7.984,.021,.104,.706,0x534535,0,0,.077);
   box(x+.343,2.454,-7.291,.147,.046,.016,0x765f47);
   for(let j=-1;j<=1;j++)fire.tube(x+.34+j*.035,2.454,-7.28,x+.34+j*.035,2.454,-7.276,.012,j?0x642416:0xff9c51)
 }
 // Two little pots on the left and one pan on the grill.
 for(const [j,x] of [-1.982,-1.591,.709].entries()){
   const y=j===2?1.08:1.188,z=j===2?-7.816:-8.067,h=j===2?.049:.172,r=j===2?.176:.113;
   tube(x,y,z,x,y+h,z,r*2,satin);
   tube(x,y+h,z,x,y+h+.009,z,r*2.065,0x504039);
   cook.tube(x,y+h+.008,z,x,y+h+.011,z,r*1.914,j===1?0xc36c26:0x6b311b);
   tube(x,y+h*.775,z+.044,x+.046,y+h+.065,z+r+.164,.019,black);
   for(let i=0;i<9;i++)cook.oval(x+.055*cos(i*7.74),y+h+.013,z+.081*sin(i*4.783),.023,.012,.018,i%3?0xa75814:0xbc782e)
 }
 // A small stack of coloured trays on the prep shelf.
 for(let j=0;j<5;j++){
   const x=1.932,y=1.016+j*.024;
   pots.tube(x,y,-6.027,x,y+.023,-6.027,.316,j%2?0xeba616:0xde2912);
   pots.tube(x,y+.023,-6.027,x,y+.028,-6.027,.318,0x8d230b)
 }
 for(const q of [wood,rack,cook,pots,fire])q.finish()
}

export function servingWare(T,root,mat){
 const batch=masonry(T,root,mat);
 return {...batch,finish(){
   const mesh=batch.finish(false),geometry=mesh.geometry;
   geometry.setAttribute('color',geometry.getAttribute('dye'));geometry.deleteAttribute('dye');
   mesh.userData.loose=true;
   return mesh
 }}
}

function tablesAndLights(T,root,paint,sources){
 const room=scenery(T,root,paint(0)),warm=scenery(T,root,paint(9));
 const chairs=servingWare(T,root,paint(7)),ironwork=servingWare(T,root,paint(0));
 const stock=servingWare(T,root,paint(7)),crates=servingWare(T,root,paint(8));
 const red=0xd42a18,dark=0x7c100d;
 function stool(x,z,yaw,small){
   chairs.at(x,0,z,yaw);
   const y=small?.464:.796,w=small?.141:.156,c=small?red:night;
   chairs.box(0,y,0,2*w,.039,2*w,c);
   for(const s of [-1,1]){
     for(const j of [-1,1]){
       const a=j*w,b=s*w;
       chairs.bar(a*.798,y,b*.8,a*1.17,.018,b*1.17,.023,c,7,.017);
       chairs.bar(a*1.17,.015,b*1.17,a*1.17,0,b*1.17,.023,night)
     }
     chairs.bar(w,y*.356,s*w,-w,y*.356,s*w,.009,c);
     chairs.bar(s*w,y*.356,w,s*w,y*.356,-w,.009,c);
     chairs.box(s*(w-.012),y-.027,0,.024,.051,w*2,c);
     chairs.box(0,y-.027,s*(w-.012),w*2,.051,.024,c)
   }
 }
 for(let i=0;i<seats.length;i++)stool(seats[i],i===3?-4.34:-4.491,.085*sin(i*26),false);
 for(let i=0;i<3;i++){
   const z=tables[i];
   // A second crate inverted over the first. Thick ribs, bottle slots and hand holds.
   crates.at(4.196,0,z,.065*sin(i*41));
   room.box(4.196,.635,z,.672,.066,.451,0xc32315,0,.065*sin(i*41));
   for(const k of [0,1]){
     const y=.318*k;
     crates.box(0,y+.139,0,.624,.256,.398,dark);
     for(const h of [.041,.236,.293])crates.box(0,y+h,0,.66,.033,.438,red);
     for(const s of [-1,1]){
       for(let j=0;j<11;j++)crates.box((j-5)*.063,y+.159,s*.21,.018,.273,.025,red);
       for(let j=0;j<7;j++)crates.box(s*.324,y+.159,(j-3)*.064,.027,.268,.021,red);
       crates.box(s*.331,y+.203,0,.016,.04,.13,0x4f100f)
     }
   }
   for(const s of [-1,1])stool(4.201+.124*s,z+s*.593,-.19*s,true)
 }
 function glass(x,y,z,c,w=.04){
   stock.turn(x,y,z,[[0,w*.926], [.003,w*.962,0x8a6545],[.007,w*.987,0xf8deb5],[.008,w,0xd1c9b4],[.089,w,c],[.095,w*1.105,0xd8a359],[.13,w*1.16,0xb39974],[.132,w*1.12,cream],[.132,w,0xf9e6b6],[.118,w*.973,0x624130],[.097,w*.945,0x513720],[.095,0,c]],c,24);
   for(let k=0;k<12;k++){
     const u=cos(k*PI/6)*w,v=sin(k*PI/6)*w;
     stock.bar(x+u*.994,y+.01,z+v*.994,x+u,y+.085,z+v,.0017,k%3?0xe7d3b0:0x875323,4)
   }
 }
 function bottle(x,y,z,i,h=.289){
   const c=[0x362719,0x916432,0x172a1c,0x29180d,0xb67332,0x654119][i%6],r=.034+hash(i*14)*.011;
   stock.turn(x,y,z,[[0,r*.96],[.013,r],[h*.174,r],[h*.53,r,[0xac713d,0xd8cfb0,0x852e19,0xe4c895][i%4]],[h*.602,r],[h*.69,r*.478],[h*.922,r*.419],[h*.927,r*.496],[h,r*.496,i%2?0xc58b48:night],[h,0]],c,10)
 }
 for(let j=0;j<6;j++){
   bottle(-3.373+j*.117,1.088,-6.917,j,.246+.053*hash(j));
   bottle(-3.379+j*.117,1.825,-6.958,7+j,.211+.076*hash(j));
   bottle(-4.186+j*.124,1.069,-5.548,4+j,.266+.064*hash(j))
 }
 for(let i=0;i<8;i++){
   glass(-3.352+.077*i,1.445,-6.967,0xcf7334,.03);
   bottle(2.26+i*.104,1.009,-6.112,i+3,.232+hash(i)*.072)
 }
 // Three little painted skulls and stumpy wall-mounted speakers.
 for(let i=0;i<3;i++){
   const x=-3.326+i*.209;
   room.oval(x,2.262,-6.961,.078,.091,.079,i===1?0xc65e35:cream);
   room.box(x,2.205,-6.901,.097,.061,.046,0xdab780);
   for(const s of [-1,1]){
     room.oval(x+s*.031,2.253,-6.891,.024,.025,.014,iron);
     room.oval(x+s*.031,2.253,-6.876,.013,.015,.006,i===2?red:gold)
   }
   for(let j=-2;j<3;j++)room.box(x+.019*j,2.204,-6.87,.013,.018,.009,black)
 }
 for(const s of [-1,1]){
   const x=s<0?-4.097:4.778;
   room.box(x,2.191,-6.86,.334,.389,.292,0xcc9c63,0,-s*.61);
   room.tube(x,2.17,-6.86,x-s*.096,2.17,-6.711,.224,black);
   room.tube(x-s*.082,2.17,-6.737,x-s*.109,2.17,-6.695,.107,0x36312d)
 }
 for(let j=0;j<5;j++){
   const x=-3.012+j*1.192,z=-5.249;
   ironwork.bar(x,2.618,z,x,2.052,z,.005,black);
   ironwork.turn(x,1.887,z,[[0,.173],[.037,.169],[.081,.126],[.111,.069],[.172,.068],[.193,.042],[.196,0]],black,24);
   ironwork.turn(x,1.887,z,[[.008,0],[.009,.171],[.016,.162]],gold,24);
   warm.tube(x,1.887,z,x,1.894,z,.279,cream);
   sources.push(x,1.778,z,.552,.322,.155)
 }
 function lit(x,y,z){
   stock.turn(x,y,z,[[0,.054],[.012,.061],[.098,.062],[.103,.057,cream],[.087,0,0xffb764]],0xb67536);
   warm.oval(x,y+.111,z,.011,.036,.011,0xffb65b);
   sources.push(x,y+.149,z,.158,.065,.019)
 }
 for(let i=0;i<3;i++){
   const z=tables[i];
   lit(4.459,.67,z);
   glass(3.997,.669,z+.146,i?0xc6ac74:0xa8703b);
   for(const s of [-1,1]){
     stock.turn(4.196,.669,z+s*.112,[[.003,.083],[.017,.108],[.02,.101],[.009,0]],red,16);
     stock.turn(4.196,.678,z+s*.112,[[.001,.073],[.003,.072],[.004,0]],0xf3cb86);
     stock.box(4.123,.702,z+s*.081,.037,.037,.021,0x659049)
   }
   sources.push(4.801,2.197,z,.664,.316,.128);
   room.box(4.917,2.061,z,.302,.089,.307,0x87562e);
   room.box(5.015,1.997,z,.097,.162,.179,0x624534);
   warm.box(4.892,2.109,z,.208,.013,.256,0xffad4e)
 }
 for(let i=0;i<2;i++){
   const z=-3.157-1.961*i;
   room.box(-4.24,1.963,z,.252,.081,.277,0x986438);
   room.rod(-4.293,1.947,z,-4.403,1.712,z,.043,0x56342a);
   warm.tube(-4.245,2.001,z,-4.245,2.016,z,.164,cream);
   sources.push(-4.19,2.081,z,.247,.104,.04)
 }
 for(let i=0;i<4;i++){
   const z=-2.083-i*.759;
   lit(-4.214,1.071,z);
   stock.box(-3.943,1.077,z-.164,.234,.014,.144,0xe1c698,.063);
   glass(-4.133,1.069,z-.173,0xbd9660)
 }
 for(let i=0;i<seats.length;i++){
   const x=seats[i];
   if(i!==3)glass(x+.184,1.07,-5.109+.123*sin(i*5.11),0xb7904c);
   else glass(x+.209,1.068,-5.166,0x975610,.039);
   if(i===3)continue;
   stock.box(x,1.07,-5.055,.307,.004,.247,0xeed39f,.037*sin(i));
   stock.turn(x,1.076,-5.067,[[0,.108],[.018,.147],[.022,.144],[.007,0]],0xd33418,24);
   stock.turn(x,1.086,-5.05,[[.002,.086],[.004,.086],[.009,0]],0xf4cf94);
   for(let j=0;j<22;j++)stock.box(x+.117*(hash(j)-.5),1.097+.016*hash(j+1),-5.037+.098*(hash(j+3)-.5),.019,.014,.022,j%2?0x854523:0x738336,j)
 }
 for(let j=0;j<3;j++){
   const x=-2.511+j*2.121;
   for(let i=0;i<2;i++)bottle(x+i*.111,1.068,-5.532,i,.221);
   for(let i=0;i<4;i++)glass(x+i*.107,1.067,-5.382,0xc08044,.032)
 }
 room.finish();warm.finish();
 chairs.finish();ironwork.finish();stock.finish();crates.finish()
}

// Seated guests lean and turn in place. Only their low, stable silhouettes
// participate in the offline shadow solve. Keep the player's stool empty.
function occluders(T,root){
 const still=scenery(T,root);
 function body(x,z,hip){
   still.oval(x,hip+.264,z,.201,.349,.147,0x483a33);
   still.oval(x,hip-.079,z,.196,.114,.191,0x382e29);
   for(const s of [-1,1])still.tube(x+s*.142,.021,z,x+s*.125,hip-.101,z,.043,0x201d1e)
 }
 for(let j=0;j<seats.length;j++)if(j!==3)body(seats[j],-4.643,.914);
 for(const z of tables)for(const s of [-1,1])body(4.201+.123*s,z+.535*s,.565);
 still.finish()
}

export function* furnish(T){
 const sources=[],root=new T.Group(),light=kitchenLight(T);
 root.name='Taqueria Sin Nombre';
 shell(T,root,light.paint,sources);yield;
 cookLine(T,root,light.paint,sources);yield;
 tablesAndLights(T,root,light.paint,sources);yield;
 studioChart(T,root);
 return {root,light,sources,occluders}
}
