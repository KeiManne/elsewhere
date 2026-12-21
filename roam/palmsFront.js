import {fastlaneDoor,frontage,storey,sill,rise,tread,count,start,bend,landing,radius,lip,annex} from './palms.js';
import {seaBreeze} from './officeGlass.js';
import letters from './fastlaneMark.json' with {type:'json'};

const {PI,cos,sin}=Math;
const lime=0xebd9bc,marble=0xf4e8d5,iron=0x242529,shadow=0x13151b,brass=0xbd8853;
const oak=0xb37649,walnut=0x76412d,glow=0xffdea6,red=0xb82b21;

// Outlines of the same Fastlane artwork as No. 31. Coordinates are pixels
// in fastlane.png. Keep the counters of the two a's and the e open.
// All three street signs share a draw, including the metal returns of
// each letter. Use the same outline inside the upstairs entrance.
export function fastlaneSigns(T,scene,stair){
 const position=[],colour=[],index=[];
 function mount(x,y,z,w,d,yaw,count){
   const scale=w/(count===2?454:1505),centre=count===2?295:820.5;
   const a=cos(yaw),b=sin(yaw);
   for(const paths of letters.slice(0,count)){
     const loops=paths.map(coords=>{
       const loop=[];
       for(let i=0;i<coords.length;i+=2)loop.push(new T.Vector2((coords[i]-centre)*scale,(323-coords[i+1])*scale));
       return loop
     });
     const start=position.length/3;
     for(const [i,j,k] of T.ShapeUtils.triangulateShape(loops[0],loops.slice(1)))index.push(start+i*3,start+j*3,start+k*3);
     for(const loop of loops){
       const base=position.length/3;
       for(let j=0;j<loop.length;j++){
         const p=loop[j],u=x+p.x*a,v=z-p.x*b;
         const i=base+3*j,k=base+3*((j+1)%loop.length);
         position.push(u+d*b,y+p.y,v+d*a,u+d*b,y+p.y,v+d*a,u,y+p.y,v);
         colour.push(2.29,2.23,2.07,.77,.56,.36,.093,.074,.061);
         index.push(i+1,i+2,k+1,k+1,i+2,k+2)
       }
     }
   }
 }
 if(stair)mount(-.061,stair+1.536,-6.813,.968,.023,0,10);
 else{
   mount(0,3.274,.201,4.389,.094,0,10);
   mount(-3.514,1.78,-2.01,1.635,.064,0,2);
   mount(6.511,3.459,-4.624,5.184,.076,PI/2,10)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 g.setIndex(index);
 const lit=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
 if(!stair){lit.position.set(frontage,0,fastlaneDoor.z);lit.rotation.y=-PI/2}
 scene.add(lit)
}

// The cedar ceiling and the stone floor wrap into the recessed entrance.
// Only the lobby is built on the street. Upstairs is still loaded on entry.
export function palmsFront(T,scene,{aim,flush,add,box,light,arch,rail,pane,post}){
 const z=fastlaneDoor.z;
 flush();
 const hinge=new T.Group();
 hinge.position.set(frontage+.694,0,z-.711);hinge.rotation.y=-PI/2;scene.add(hinge);
 aim(0,0,0);
 for(const x of [.034,1.373])box(x,1.326,0,.068,2.546,.079,iron);
 for(const h of [.122,2.554])box(.7,h,0,1.31,.104,.074,iron);
 box(.704,.131,.045,1.371,.126,.011,brass);
 pane(.704,1.34,.006,1.297,2.35,0,0xc3c3c3);
 for(const h of [.836,1.551])box(1.287,h,.071,.032,.035,.13,brass);
 post(1.287,1.188,.142,.041,1.08,brass);
 flush(hinge);
 aim(frontage,z,-PI/2);
 const walnutSlat=(x,y,z,h,i)=>box(x,y,z,.056,h,.076,i%3?oak:walnut);
 // The monogram and a small travertine reception desk face Lucky's.
 box(0,3.384,-1.562,12.888,1.403,3.427,iron);
 box(0,3.341,.139,12.895,1.254,.099,shadow);
 box(0,3.966,.228,13.07,.106,.25,brass);
 box(0,3.891,.207,12.922,.043,.18,iron);
 box(0,2.628,-.613,13.019,.118,3.203,walnut);
 for(let i=0;i<14;i++)box(0,2.566,.909-i*.184,12.874,.074,.146,i%4?oak:walnut);
 box(0,2.659,.958,13.031,.138,.092,iron);
 light(0,2.532,.781,12.703,.031,.042,glow);
 box(0,.003,-1.341,12.89,.071,2.92,lime);
 box(0,2.632,-.681,1.605,.122,.258,iron);
 for(const s of [-1,1]){
   box(.743*s,1.323,-.69,.075,2.598,.242,iron);
   box(.861*s,1.333,-1.292,.168,2.62,2.638,walnut);
   for(let j=0;j<6;j++)box(s*.744,1.3,-.049-.082*j,.091,2.553,.047,oak);
   box(s*1.004,1.34,.004,.231,2.67,.278,iron);
   box(s*.878,1.322,.154,.031,2.496,.061,brass);
   light(s*.919,1.372,.153,.028,2.395,.021,glow);
   for(let i=0;i<22;i++)box(s*(3.329+i*.143),3.32,.187,.036,1.127,.082,iron);
   box(s*6.217,1.333,-1.056,.438,2.664,2.38,iron);
   box(s*6.095,1.368,.138,.041,2.37,.083,brass);
   box(s*3.562,.099,-.032,4.951,.183,.218,iron);
   for(const a of [2.337,4.778])pane(s*a,1.333,-.081,2.427,2.391,0,0xc3c3c3);
   for(const u of [1.112,3.56,6.011])box(s*u,1.339,-.083,.049,2.435,.08,iron);
   box(s*3.622,1.31,-3.546,5.502,2.642,2.59,s<0?red:walnut);
   box(s*3.527,.105,-1.247,4.956,.129,2.164,lime);
   light(s*3.536,2.508,-1.958,4.755,.043,.056,glow)
 }
 box(-3.525,1.367,-2.222,4.956,2.419,.316,0x91211c);
 light(-3.519,1.773,-2.038,4.95,1.43,.064,0xc33924);
 box(-3.519,.51,-1.117,3.54,.713,.683,walnut);
 box(-3.519,.526,-.747,3.56,.583,.11,marble);
 box(-3.519,.868,-1.12,3.653,.115,.855,marble);
 light(-3.519,.214,-.773,3.471,.026,.06,glow);
 for(const x of [-4.487,-2.742]){
   box(x,.961,-1.09,.348,.026,.188,iron);
   box(x,1.073,-1.09,.072,.251,.044,iron);
   box(x,1.183,-1.101,.642,.338,.047,iron,0,0,.16)
 }
 // A low banquette under a cluster of opal pendants in the other window.
 for(let i=0;i<40;i++)walnutSlat(1.154+i*.122,1.313,-2.217,2.417,i);
 box(3.642,.319,-1.774,3.042,.29,.827,walnut);
 for(let j=0;j<3;j++){
   const x=2.642+j;
   box(x,.506,-1.677,.987,.167,.661,lime);
   box(x,.793,-2.014,.988,.56,.182,marble,0,0,.111)
 }
 for(let j=0;j<3;j++){
   const x=3.81+.574*(j-1),at=1.654+j*.293,dz=-1.5+.288*cos(j*3);
   post(x,(at+2.61)/2,dz,.016,2.61-at,iron);
   post(x,at+.068,dz,.17,.119,brass);
   add('round',x,at-.081,dz,.468,.28,.468,glow)
 }
 for(const x of [3.051,4.08]){
   post(x,.326,-.797,.26,.322,walnut);
   post(x,.521,-.797,.815,.079,marble)
 }
 for(let j=0;j<3;j++)box(3.143,.58+.035*j,-.733,.299,.033,.232,j?iron:red,j*.109);
 const pots=[[-5.552,.727,-1.221,1.55],[5.51,.727,-1.347,1.45],[1.63,.571,-1.42,1.18]];
 for(const [x,h,d] of pots){
   post(x,(h+.169)/2,d,.447,h-.169,walnut);
   post(x,h-.046,d,.46,.058,brass);
   post(x,h,d,.411,.015,shadow)
 }
 const lobby=new T.Group();
 lobby.rotation.y=-PI/2;lobby.position.set(frontage,0,z);scene.add(lobby);
 seaBreeze(T,lobby,pots);
 // The lower flight must have a clear head space at the turn.
 const front=bend-.42,back=landing+radius+.08;
 function slab(a,b,c,d){box((a+b)/2,storey-.184,-(c+d)/2,b-a,.34,d-c,marble)}
 slab(-6.43,6.43,0,front);slab(-6.43,6.43,back,9.33+annex);
 slab(-6.43,-.82,front,back);slab(lip,6.43,front,back);
 const height=5.06;
 // Preserve the sea view between the arches. People in the studio see
 // the same fine bronze balcony rail as the player on the pavement.
 box(0,storey+2.51,-9.304-annex,12.85,5.09,.187,lime);
 for(const s of [-1,1])box(s*6.361,storey+2.51,-9.287-annex/2,.134,5.09,annex+.17,lime);
 for(let i=-2;i<=2;i++){
   const x=i*2.58;
   arch(x,storey+3.434,-.237,1.184,.274,.38,marble);
   box(x,storey+.218,-.23,2.587,.474,.371,lime);
   box(x,storey+.473,-.233,2.612,.092,.538,marble);
   for(const u of [-1.098,0,1.098])box(x+u,storey+2.29,-1.05,.049,4.512,.073,iron);
   for(const v of [.236,1.678,3.386,4.384])box(x,storey+v,-1.05,2.58,.045,.067,iron);
   for(let j=-6;j<=6;j++)box(x+j*.179,storey+.834,-.239,.022,.661,.024,iron);
   if(i%2===0){
     box(x-.08,storey+.158,-.693,1.161,.318,.428,walnut);
     box(x-.08,storey+.29,-.693,1.241,.093,.486,oak)
   }
 }
 box(0,storey+1.162,-.239,12.9,.053,.058,brass);
 for(let i=0;i<=5;i++){
   const x=(i-2.5)*2.58;
   box(x,storey+1.72,-.239,.375,3.46,.401,marble);
   box(x,storey+3.365,-.239,.528,.143,.546,marble);
   box(x,storey+2.38,-1.065,.369,4.772,.288,lime);
   if(i&&i!==5){
     box(x,storey+1.984,-.028,.147,.712,.125,iron);
     light(x,storey+1.984,.039,.055,.639,.044,glow)
   }
 }
 box(0,storey+height-.247,-.53,13.05,.58,1.26,marble);
 box(0,storey+height,-4.443-annex/2,13.174,.226,9.873+annex,iron);
 box(0,storey+height-.061,.404,13.192,.121,.28,brass);
 // The return runs along the side street, under the shared party wall.
 box(6.386,1.944,-4.648,.235,3.949,9.339,iron);
 box(6.401,storey+2.421,-4.64,.161,4.988,9.37,lime);
 for(let i=0;i<4;i++){
   const v=-1.151-i*2.307;
   box(6.493,storey+2.603,v,.054,3.529,1.707,iron);
   add('room',6.524,storey+2.604,v,1.542,3.327,1,i%2?0x685142:0x353a46,PI/2);
   for(let j=0;j<12;j++)box(6.533,1.375,v+(j-5.5)*.192,.109,2.436,.082,walnut);
   light(6.511,2.637,v,.075,.044,2.294,glow)
 }
 box(6.468,3.953,-4.621,.149,.104,9.375,brass);
 fastlaneSigns(T,scene);
 flush();
 const blinds=new T.Group();scene.add(blinds);
 for(let i=-2;i<=2;i++)add('room',i*2.58,storey+2.421,-1.211,2.477,4.827,1,i%2?0x3b4e51:0x71534a);
 // Use the actual climb dimensions behind the door while the furnished
 // room is unloaded. The same step edges stay in place when the door opens.
 for(let i=0;i<count;i++){
   const y=sill+rise*(i+1),v=-start-i*tread;
   box(0,y-rise/2,v,1.55,rise,.073,walnut);
   light(0,y-.024,v,1.56,.048,.095,0xd4975a)
 }
 for(const s of [-1,1]){
   box(.845*s,1.941,-4.42,.089,3.99,5.46,lime);
   rail(.746*s,sill+.985,-start,.746*s,sill+count*rise+.985,-bend,.081,walnut)
 }
 box(0,1.91,-7.04,1.7,4.22,.091,lime);
 flush(blinds);
 return {open(a){hinge.rotation.y=-PI/2+a*1.51},reveal(open){blinds.visible=!open}}
}
