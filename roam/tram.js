import {coachTrim,fitOut} from './tramTrim.js';
import {saloon,handholds,coachPaint} from './tramCabin.js';
import {departing,advance,carriageRide,axles} from './tramLine.js';
import {masonry,glass,lamp} from './civic.js';
import {plate,wire,road} from './swanston.js';

const {PI,abs}=Math;
const oak=0x480573c,green=0x315563d,edge=0x3398453,black=0x242525,rubber=0x282625;
const butter=0x3f1c660,cream=0x3f6db95,roof=0xb6ab8e,brass=0x5e2a94d,steel=0x5757572;
const title=['20   Chinatown','20   Flinders St'];

function cab(m,panes,end){
 const {at,box,bar,face}=m;
 at(0,0,6.591*end,end<0?PI:0);
 panes.at(0,0,6.591*end,end<0?PI:0);
 // Fold the sides of the driver's cab back from the windscreen. Paint
 // continues around the corner and onto the end of the drop centre.
 const shape=[[-1.208,-.242],[-1.181,.202],[-.603,.74],[.603,.74],[1.181,.202],[1.208,-.242]];
 const panel=(a,b,y,z,ink,d=0)=>{
   const [x,f]=a,[u,v]=b;
   const build=ink===glass?panes.face:face;
   build([x,y,f+d],[u,y,v+d],[u,z,v+d],[x,z,f+d],ink)
 };
 for(let i=1;i<shape.length;i++){
   const p=shape[i-1],q=shape[i];
   for(const [a,b,k] of [[.248,.387,black],[.387,1.398,green],[1.398,1.471,butter],[1.471,1.562,green],
       [1.562,1.708,butter],[1.708,1.779,oak],[1.779,2.578,glass],[2.578,2.631,black],[2.631,2.71,cream],[2.71,3.03,black],[3.03,3.298,roof]]){
     panel(p,q,a,b,k)
   }
   const rim=(y,r,ink,d=0)=>bar(p[0],y,p[1]+d,q[0],y,q[1]+d,r,ink,6);
   rim(.391,.028,edge,.011);
   rim(1.362,.011,brass,.006);
   rim(1.699,.041,cream,.019);
   rim(1.776,.017,rubber,.012);
   rim(2.555,.017,oak,.012);
   bar(p[0],1.624,p[1],p[0],2.795,p[1],.063,butter,8);
   bar(p[0],1.766,p[1]+.06,p[0],2.625,p[1]+.06,.012,cream,6);
   for(const y of [.48,.92,1.294])bar(p[0],y,p[1],p[0],y,p[1]+.034,.013,brass,6);
   bar(p[0],2.701,p[1],q[0],2.701,q[1],.053,black,4);
   bar(p[0],3.096,p[1],q[0],3.096,q[1],.059,cream,5)
 }
 // The driver's bulkhead closes off the space under the destination roll.
 box(0,2.818,.094,2.264,.342,.682,0x50392a);
 box(0,2.632,.32,1.64,.056,.66,0x393432);
 box(0,2.459,-.211,2.218,.059,.064,0x664328);
 box(0,2.239,-.174,1.32,.851,.061,0x6c432a);
 for(const x of [-.52,-.29,.29,.52])box(x,2.233,-.131,.024,.79,.022,oak);
 box(0,1.429,-.026,.551,.224,.507,black);
 box(0,1.562,.531,1.383,.372,.355,oak);
 box(0,1.753,.491,1.353,.049,.418,0x352720);
 for(const x of [-.229,.229]){
   bar(x,1.754,.42,x,1.875,.42,.079,0x342720,12);
   bar(x,1.875,.42,x,1.884,.42,.071,brass,12);
   bar(x,1.888,.42,x,1.894,.42,.06,black,12);
   bar(x,1.899,.42,x,1.899,.523,.021,brass,8);
   bar(x,1.899,.523,x,1.945,.523,.024,oak,8)
 }
 box(.464,1.862,.528,.275,.191,.053,black);
 box(.464,1.868,.559,.23,.141,.016,0xefe0b5);
 for(let k=0;k<3;k++)box(.46,1.892-.025*k,.57,.119+.034*(k%2),.01,.005,0x75322a);
 box(0,2.922,.657,1.528,.424,.349,black);
 box(0,3.185,.099,2.048,.264,.853,roof);
 box(0,.543,.731,1.76,.188,.223,black);
 box(0,.649,.78,1.745,.031,.131,steel);
 box(0,.414,.785,1.742,.064,.087,0x363437);
 for(const y of [.226,.324])bar(-.774,y,.883,.774,y,.883,.019,steel);
 for(let i=-7;i<=7;i++)if(Math.abs(i)>1)bar(i*.109,.46,.806,i*.109,.224,.881,.014,black,5);
 bar(-.553,1.525,.833,.553,1.525,.833,.019,brass,8);
 for(const s of [-1,1]){
   const lit=end===-1;
   const x=.48*s;
   bar(x,1.525,.741,x,1.525,.84,.026,brass,8);
   bar(x,.918,.673,x,.918,.802,.19,black,22);
   bar(x,.918,.794,x,.918,.838,.169,brass,24);
   bar(x,.918,.838,x,.918,.85,.153,steel,24);
   bar(x,.918,.85,x,.918,.861,.138,black,24);
   bar(x,.918,.862,x,.918,.878,.127,lit?lamp+0xc49750:0x512322,24,.118);
   bar(x,.918,.879,x,.918,.892,.089,lit?lamp+0xfff2b6:0x641715,18);
   const a=.86*s;
   bar(a,1.22,.384,a,1.22,.609,.097,steel,8);
   bar(a,1.22,.614,a,1.22,.62,.076,lit?0xea8812:lamp+0xff290d,8);
   bar(1.159*s,2.52,.118,1.41*s,2.543,.338,.027,black);
   box(1.414*s,2.339,.342,.169,.401,.081,black);
   box(1.417*s,2.324,.37,.144,.334,.057,glass+0x968579)
 }
 for(let j=0;j<7;j++)box(0,1.042-j*.044,.753,.364-.007*Math.abs(3-j),.024,.024,0x102a1e);
 box(0,1.24,.758,.469,.188,.049,brass);
 box(0,1.24,.786,.429,.158,.014,0x132a22);
 box(0,.441,1.027,.344,.222,.483,rubber);
 box(0,.434,1.26,.589,.17,.139,steel);
 bar(-.419,1.72,.738,-.419,1.72,.804,.046,black,10);
 bar(-.419,1.721,.805,.282,2.067,.805,.011,steel,5);
 bar(.201,1.836,.811,.401,2.451,.811,.015,black,4);

}

// Build the common coach once. Clones share vertex buffers but move on
// their own springs. The stop lights, destination boards and hands differ.
function coach(T,mat,panes){
 const parts=new T.Group(),rig=new T.Group(),trucks=masonry(T,parts,mat);
 const m=masonry(T,rig,mat),{at,box,bar}=m;
 box(0,.54,0,2.157,.218,12.83,black);
 saloon(T,rig,mat,panes);
 const window=masonry(T,rig,panes);
 box(0,3.043,0,2.522,.167,13.291,black);
 box(0,3.186,0,2.387,.269,13.321,roof);
 box(0,3.32,0,1.879,.174,12.994,roof);
 box(0,3.513,-2.693,1.463,.307,2.83,steel);
 box(0,3.474,2.71,1.814,.216,3.078,steel);
 for(let i=-5;i<=5;i++)box(0,3.664,-2.636+i*.221,1.274,.075,.124,black);
 for(const s of [-1,1]){
   cab(m,window,s);
   at(1.196*s,0,0,PI*s*.5);
   for(const [y,h,k] of [[.581,.408,green],[.886,.202,edge],[1.1925,.411,green],[1.4345,.073,butter],[1.5165,.091,green],[1.6705,.217,butter],[2.866,.334,cream]]){
     if(y>2.7)box(0,y,0,12.94,h,.042,k);
     else for(const v of [-1,1])box(4.277*v,y,0,4.393,h,.042,k)
   }
   for(let i=-6;i<6;i++){
     const t=(i+.5)*1.041;
     if(abs(i+.5)<1.6)continue;
     box(t,2.684,.006,.953,.061,.044,oak);
     box(t,2.487,.034,.917,.039,.073,black);
     box(t+.52,2.202,.013,.09,1.229,.081,butter);
     box(t,1.801,.049,.775,.043,.073,0x2b3427);
     // Rebated enamel panels under each opening. Rivets fasten the
     // brass trim to the timber frame, set clear of the sliding doors.
     box(t,1.566,.023,1.039,.025,.021,brass);
     box(t+.516,1.26,.023,.016,.581,.018,edge);
     for(const v of [-1,1])for(const h of [1.031,1.506]){
       const x=t+.444*v;
       bar(x,h,.021,x,h,.031,.013,brass,6,.009)
     }
   }
   for(const v of [-1,1]){
     box(2.109*v,2.197,.037,.167,1.239,.086,butter);
     bar(2.069*v,.772,.134,2.069*v,2.638,.134,.032,brass);
     for(let i=0;i<3;i++)box(2.114*v,.587+i*.132,.131,.267,.04,.139,steel);
     // Wheel tread is over the near rail, not outside the bodywork.
     trucks.at(1.196*s,0,0,PI*s*.5);
     trucks.box(3.99*v,.39,-.209,2.91,.213,.248,black);
     trucks.box(3.99*v,.346,-.083,2.453,.097,.062,0x504943);
     for(const x of [axles[1],axles[0]]){
       const {bar,box}=trucks;
       bar(x*v,.421,-.54,x*v,.421,-.365,.368,steel,24);
       bar(x*v,.421,-.364,x*v,.421,-.316,.327,0x292725,18);
       bar(x*v,.421,-.34,x*v,.421,-.036,.126,black,12);
       box(x*v,.39,-.068,.336,.238,.155,0x393631);
       bar(x*v,.399,-.006,x*v,.399,.023,.077,steel,10);
       for(const k of [-1,1])bar(x*v+k*.117,.381,.013,x*v+k*.117,.381,.033,.021,brass,6)
     }
   }
   box(0,.491,.072,4.157,.087,.186,black);
   box(0,.513,.143,4.082,.047,.083,brass);
   box(0,2.733,.032,4.163,.224,.088,cream);
   for(let i=-1;i<2;i++)box(i*3.247,3.008,.004,2.52,.163,.074,0xffe9b2);
   plate(T,rig,'SOUTHBANK    •    CITY',s*1.246,3.022,0,s*PI/2,4.382,.322,'#ffefdc','#173225');
   at(0,0,0);
   for(const z of [-2.224,1.17]){
     bar(.574*s,3.63,z,.619*s,4.809,-2.812,.044,black);
     bar(.619*s,4.814,-2.815,.604*s,wire-road-.168,-.982,.05,black)
   }
 }
 // A dark red lens just below the pull. Only a passenger's request
 // lights it. The driver's warning gong still works independently.
 at(0,0,0);
 box(1.098,1.667,.263,.093,.168,.781,brass);
 box(1.045,1.667,.263,.029,.139,.747,black);
 // Only the kerb side opens. The offside windows share a deep sill.
 at(0,0,0);
 box(1.206,.971,0,.119,1.026,4.183,green);
 box(1.178,1.458,0,.17,.123,4.183,oak);
 box(1.208,1.341,0,.137,.079,4.172,butter);
 box(1.205,2.672,0,.144,.129,4.198,cream);
 for(const z of [-2.052,-.867,.752,2.052])box(1.206,2.074,z,.113,1.119,.081,butter);
 window.at(0,0,0);
 window.face([1.21,1.501,-2.051],[1.21,1.501,2.051],[1.21,2.615,2.051],[1.21,2.615,-2.051],0);
 window.finish(false);
 // The live roof wire is a constant height above the rail head.
 bar(-.976,wire-road-.042,-.975,.976,wire-road-.042,-.975,.047,black);
 for(const k of [-1,1])bar(.976*k,wire-road-.042,-.975,1.288*k,wire-road-.262,-.98,.049,black);
 m.finish();
 const doors=[];
 for(const s of [-1,1]){
   const leaf=masonry(T,parts,mat),pane=masonry(T,parts,panes);
   for(let i=0;i<2;i++){
     const z=(.504+i*.994)*s;
     const x=-1.274;
     leaf.box(x,1.028,z,.067,.917,.995,green);
     for(const y of [1.474,2.612])leaf.box(x,y,z,.057,.12,.993,cream);
     for(const u of [-.462,.462])leaf.box(x,2.04,z+u,.069,1.129,.054,cream);
     pane.face([x,1.524,z-.444],[x,1.524,z+.444],[x,2.569,z+.444],[x,2.569,z-.444],0);
     leaf.box(x,1.575,z+.484*s,.082,2.079,.027,black)
   }
   const door=leaf.finish();door.add(pane.finish(false));doors.push(door)
 }
 return {rig,doors,trucks:trucks.finish()}
}

export function trams(T,scene,shared,panes,reduced){
 const paint=coachPaint(T,scene,shared),trim=coachTrim(T,paint);
 const body=coach(T,paint,panes),cabinShared={};
 const compact=scene.userData.touchAuto||scene.userData.lowPower;
 if(compact)body.trucks.castShadow=false;
 const fleet=[-1,1].map((s,i)=>{
   const frame=new T.Group(),rig=body.rig.clone(),doors=body.doors.map(d=>d.clone());
   frame.add(rig,body.trucks.clone());rig.add(...doors);
   const sway=handholds(T,rig,paint,cabinShared),fittings=fitOut(T,rig,i,trim);
   for(const end of [-1,1]){
     plate(T,rig,i?'1041':'1040',0,1.24,7.386*end,end<0?PI:0,.404,.146,'#102d25','#ffdfa2');
     plate(T,rig,title[i],0,2.918,7.445*end,end<0?PI:0,1.446,.337,'#161714','#fff4c9')
   }
   const signal=plate(T,rig,'S T O P P I N G',1.027,1.667,.263,-PI/2,.684,.108,'#bd1c0f','#ffefb4');
   signal.material.color.setScalar(.083);
   frame.rotation.y=s<0?0:PI;scene.add(frame);
   if(i===0){
     frame.userData.warmAlways=true;
     frame.traverse(o=>{if(o.isMesh)o.userData.warmAlways=true})
   }
   return {frame,rig,doors,sway,signal,fittings,springs:carriageRide(),...departing(s),z:i===0?233:-300,at:0}
 });
 // Southbank is 126 metres from the line. Start the close surfaces
 // as the player reaches the bridge, well before boarding.
 let stocked=false;
 const trimRange=compact?36:51;
 function step(dt,p,riding,feet){
   if(!stocked&&abs(p.x)<55){paint.loadCabin();stocked=true}
   for(const car of fleet){
     advance(car,dt,p,car===riding,feet,reduced);
     car.springs(car,dt);car.sway(car,dt,reduced);
     const near=abs(p.z-car.z)<trimRange&&abs(p.x-car.x)<trimRange;
     car.fittings.visible=near;
     if(car.sway.loop)car.sway.loop.visible=near||car===riding;
     car.frame.position.set(car.x,road,car.z);
     car.rig.position.y=car.heave;
     car.rig.rotation.x=car.trim;
     car.rig.updateWorldMatrix(true,false);
     car.handle.premultiply(car.rig.matrixWorld);
     car.signal.material.color.setScalar(car.requestStop&&car.pull<=.504?2.42:.083);
     car.doors.forEach((door,k)=>{door.position.z=(k?1:-1)*1.99*car.open})
   }
 }
 function shadows(batch,p){
   for(const car of fleet){
     if(abs(car.z-p.z)>115||abs(car.x-p.x)>115)continue;
     batch.add(car.x,road,car.z,1.45,7.4,car.s<0?0:PI,.52)
   }
 }
 return {fleet,step,shadows}
}
