import {clubParts,finish} from './clubParts.js';
const {PI,sin,cos}=Math;
export const stairSize={width:960,height:768};

// In the landing drawing the top step is the origin and the sea is
// down the negative Z axis. Both door assemblies pivot independently.
export function stairRoom(T,visit){
 const m=clubParts(T,stairSize);
 m.batch('landing');
 const brass=0xf3ab45,bronze=0xad6836,oak=0x763b26,edge=0x532923,blue=0x2c5858,wine=0x871f2b;
 function grain(c){
   if(c===bronze||c===brass||c===0xd18844)return finish.brass;
   if(c===wine||c===0x9f2e33||c===0x611724)return finish.cloth;
   if(c===blue||c===0x827673)return finish.plaster;
   return finish.wood
 }
 function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const charts=[];
   // Only allocate a chart where it can catch a moving highlight or
   // the shadow of the nosing, balusters or handrail.
   if(h*d>.072)charts.push([x<0?0:1,56]);
   if(w*d>.033)charts.push([y<2?2:3,w>3?26:61]);
   if(w*h>.063)charts.push([4,45]);
   m.box(x,y,z,w,h,d,c,grain(c),charts,ry,rz,rx)
 }
 const peg=(c,x,y,z,d,h)=>m.cyl(x,y,z,d/2,h,c,grain(c),16);
 const strip=(c,x,y,z,w,h,d)=>m.box(x,y,z,w,h,d,c,finish.lamp);
 const globe=(x,y,z,d)=>m.oval(x,y,z,d/2,d/2,d/2,0xffe1a4,finish.lamp);
 const rail=(x,y,z,len,slope)=>{
   const dz=.5*len*cos(slope),dy=.5*len*sin(slope);
   // The long run needs separate samples along its length. The bounces
   // under the rail change as each globe comes into view.
   const n=Math.ceil(len/.092);
   for(let k=0;k<n;k++){
     const a=2*k/n-1,b=2*(k+1)/n-1;
     m.rod(x,y+dy*a,z+dz*a,x,y+dy*b,z+dz*b,.029,0xc78c4b,finish.brass,20)
   }
 };
 const lights=[
   [.39,2.357,-.55,1.87,1.03,.437],[-.87,2.27,1.69,2.48,1.31,.663],
   [-1.098,1.014,-3.358,1.061,.61,.278],[1.098,1.014,-3.358,1.061,.61,.278],
   [1.23,1.27,-5.41,1.74,2.49,3.53],[-1.03,.94,-4.61,1.426,1.879,2.939],
   [0,1.83,-1.73,.163,.24,.371]
 ];
 for(const s of [-1,1]){
   box(edge,.638*s,1.209,0,.106,2.418,.465);
   box(oak,.657*s,1.212,.083,.152,2.424,.064);
   box(bronze,.589*s,1.194,.119,.008,2.388,.008);
   if(s>0)for(const y of [.178,1.17,2.186])box(bronze,.621,y,-.033,.079,.145,.018);
   // The folded velvet on each side lies just outside the swing.
   for(let i=0;i<7;i++){
     const x=(.79+i*.084)*s;
     box(i%2?0x9f2e33:0x611724,x,1.21,-.285,.117,2.461,.126,0,(i%2?1:-1)*.53)
   }
   box(blue,s*1.439,.58,-2.01,.15,4.134,3.85);
   // Two signed prints on each side of the stair. Their mats, brass
   // slip and timber frame all stand clear of the photograph.
   for(let i=0;i<2;i++){
     const x=s*1.318,y=1.491-i*.583,z=-1.295-1.175*i;
     box(edge,x,y,z,.094,.773,.924);
     box(bronze,s*1.274,y,z,.028,.721,.876);
     box(0xdec69d,s*1.252,y,z,.019,.704,.857);
     const u=i*.5+.011,v=s>0?.013:.513;
     m.card(s*1.239,y,z,.721,.531,0xfff6de,finish.lens,-s*PI/2,0,0,[u,v,.478,.476],66);
     box(bronze,s*1.238,y-.307,z,.006,.017,.131);
     const high=y+.506;
     m.rod(s*1.293,high-.061,z,s*1.123,high,z,.012,bronze,finish.brass);
     m.cyl(s*1.114,high,z,.033,.46,0xc79753,finish.brass,18,PI/2);
     strip(0xffe5a4,s*1.122,high-.029,z,.023,.02,.393);
     lights.push([s*1.103,high-.061,z,.257,.161,.079])
   }
   const slope=Math.atan2(.142,.244);
   for(let j=0;j<2;j++){
     const dip=j?.61:0,angle=j?slope:0,len=j?2.827:1.037,run=j?-2.31:-.573;
     box(edge,s*1.331,.479-dip,run,.067,1.099,len, -angle);
     for(const y of [.074,.798,.933])box(y<.9?oak:brass,s*1.285,y-(j?.708:0),run,.045,.037,len,-angle);
     rail(s*1.197,1.02-(j?.708:0),run,len,angle)
   }
   peg(brass,s*1.197,.502,-1.091,.064,1.03);
   m.oval(s*1.197,1.015,-1.091,.056,.056,.056,brass,finish.brass);
   peg(0x321f20,s*1.197,.035,-1.091,.16,.07);
   for(let i=1;i<10;i+=2){
     peg(bronze,s*1.197,.449-i*.142,-1.103-i*.244,.033,1.09);
     peg(brass,s*1.197,.056-i*.142,-1.103-i*.244,.076,.106)
   }
   // The covers point down the stair. Light the edges of the runner,
   // leaving the middle of the flight in the shadow of the lintel.
   for(const i of [1,4,7]){
     const y=.278-.142*i,z=-1.195-.244*i;
     box(bronze,s*1.285,y,z,.037,.131,.205);
     box(edge,s*1.263,y,z,.017,.113,.182);
     strip(0xffc481,s*1.253,y-.022,z,.008,.039,.143);
     box(brass,s*1.237,y+.008,z,.051,.017,.198);
     lights.push([s*1.137,y-.105,z,.257,.112,.041])
   }
   box(edge,s*1.267,.13,-3.615,.21,3.1,.277);
   for(let i=0;i<4;i++)box(i===2?brass:blue,s*(1.143+.067*i),.004,-3.438,.04,2.85,.135);
   globe(s*1.104,1.007,-3.391,.255);
   peg(bronze,s*1.104,.847,-3.391,.17,.104);
   for(const y of [.941,1.068])peg(0x321f20,s*1.104,y,-3.391,.239,.009);
   box(blue,s*1.209,.824,-3.61,.18,1.58,.19);
 }
 box(edge,0,2.457,0,1.464,.117,.445);
 box(bronze,0,.008,-.03,1.174,.016,.286);
 for(let k=0;k<6;k++)box(edge,0,.018,-.146+k*.036,1.156,.005,.009);
 box(0x49332a,0,-.067,-.619,2.731,.121,.941);
 for(let i=-5;i<=5;i++)box(0x673934,i*.241,-.012,-.62,.237,.024,.939);
 box(wine,0,.005,-.63,1.57,.012,.917);
 for(let j=0;j<10;j++){
   const y=-(j+1)*.142,z=-1.212-j*.244;
   box(edge,0,y-.078,z,2.721,.156,.246);
   box(0x68312a,0,y-.014,z+.009,2.697,.034,.254);
   box(wine,0,y+.01,z,1.57,.022,.245);
   for(const s of [-1,1]){
     box(0xd18844,s*.741,y+.022,z,.015,.006,.242);
     box(bronze,s*.705,y+.022,z,.005,.006,.242)
   }
   box(bronze,0,y+.016,z-.119,2.534,.034,.028);
   strip(0xffbf70,0,y+.024,z-.126,2.29,.017,.008);
   for(let i=0;i<3;i++)box(edge,0,y+.023,z-.092+i*.013,1.516,.003,.006)
 }
 box(edge,0,-1.49,-3.686,2.78,.136,.322);
 box(0x827673,0,-1.53,-5.05,8,.171,2.47);
 for(let i=-4;i<=4;i++)box(0x2b292c,i*.785,-1.444,-5.05,.007,.004,2.36);
 box(blue,0,2.616,-2.02,2.94,.216,4.08);
 box(edge,0,2.06,-3.786,2.868,1.3,.272);
 for(let j=0;j<4;j++)box(edge,0,2.583-.29*j,-1.022-j*.85,2.83,.122,.165);
 box(edge,0,1.462,-3.674,2.882,.213,.358);
 box(0x462224,0,1.319,-3.568,2.549,.082,.174);
 box(bronze,0,1.285,-3.477,2.472,.03,.026);
 for(let i=-16;i<=16;i++){
   const a=i*PI/34;
   box(bronze,1.238*sin(a),.725+.607*cos(a),-3.442,.135,.048,.071,0,0,-Math.atan2(.607*sin(a),1.238*cos(a)))
 }
 // Pendant lamp and cage. The sconce above the window draws an arc
 // across the rail as the player steps under the arch.
 peg(edge,.39,2.595,-.55,.17,.058);
 globe(.39,2.483,-.55,.228);
 for(let i=0;i<6;i++)peg(bronze,.39+.117*sin(i*PI/3),2.486,-.55+.117*cos(i*PI/3),.008,.217);
 peg(edge,.39,2.391,-.55,.197,.019);
 return {...m.finishRoom(visit),lights}
}
