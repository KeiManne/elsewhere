import {fastlaneDoor,frontage,storey,bend,landing,radius,lip,annex} from './palms.js';

const {PI}=Math;
const shell=0xffedcf,peach=0xe8b48e,rail=0x392e2b,brass=0xba834c,green=0x11514f;

// The arch mouldings, outer shutters and the ground-floor door stay in
// the street drawing. The furnished floor is only built on a visit.
export function palmsFront(T,scene,{aim,flush,box,light,arch,label,pane,post}){
 const z=fastlaneDoor.z;
 flush();
 const hinge=new T.Group();
 hinge.position.set(frontage+.694,0,z-.711);hinge.rotation.y=-PI/2;scene.add(hinge);
 aim(0,0,0);
 for(const x of [.058,1.348])box(x,1.29,0,.116,2.51,.086,green);
 for(const [h,d] of [[.27,.47],[1.01,.12],[2.46,.17]])box(.704,h,0,1.198,d,.086,green);
 box(.704,.123,.045,1.35,.156,.011,brass);
 pane(.704,1.722,.012,1.18,1.31);
 pane(.704,.724,.012,1.18,.45);
 for(const h of [.838,1.312])box(1.344,h,.082,.038,.039,.14,brass);
 post(1.345,1.074,.144,.042,.621,brass);
 flush(hinge);
 aim(frontage,z,-PI/2);
 // The front two metres are shared with the café display cases.
 for(const s of [-1,1]){
   box(s*.749,1.35,-.686,.078,2.67,.278,green);
   box(s*3.65,1.976,-3.623,5.68,3.948,3.405,shell);
 }
 box(0,2.8,-.686,1.582,.489,.286,green);
 box(0,2.772,-.533,1.755,.43,.039,brass);
 label(0,2.774,-.510,1.704,.388,'Fastlane','#ffb4ba','#4f111e',0,'script');
 for(const s of [-1,1]){
   box(s*.808,1.859,-.236,.042,1.717,1.2,peach);
   box(s*.816,1.751,.163,.11,.35,.091,brass);
   light(s*.816,1.751,.221,.067,.263,.062,0xffda9e);
 }
 box(0,.007,-1.263,1.657,.069,2.624,0xa37952);
 // Leave a slot above the entire top flight and the last lower tread.
 const front=bend-.42,back=landing+radius+.08;
 function slab(a,b,c,d){box((a+b)/2,storey-.184,-(c+d)/2,b-a,.34,d-c,shell)}
 slab(-6.43,6.43,0,front);slab(-6.43,6.43,back,9.33+annex);
 slab(-6.43,-.82,front,back);slab(lip,6.43,front,back);
 const height=5.06;
 // Street level can see through the arcade to the planted window ledge.
 box(0,storey+2.51,-9.304-annex,12.85,5.09,.187,peach);
 for(const s of [-1,1])box(s*6.361,storey+2.51,-9.287-annex/2,.134,5.09,annex+.17,peach);
 for(let i=-2;i<=2;i++){
   const x=i*2.58;
   arch(x,storey+3.434,-.237,1.184,.26,.38,shell);
   box(x,storey+.228,-.23,2.587,.472,.371,peach);
   box(x,storey+.483,-.233,2.612,.086,.55,shell);
   for(const u of [-1.098,0,1.098])box(x+u,storey+2.29,-1.05,.049,4.512,.073,rail);
   for(const v of [.236,1.678,3.386,4.384])box(x,storey+v,-1.05,2.58,.045,.067,rail);
   for(let j=-6;j<=6;j++)box(x+j*.179,storey+.834,-.239,.022,.661,.024,rail);
   if(i%2===0){
     box(x-.08,storey+.158,-.693,1.161,.318,.428,0xad523e);
     box(x-.08,storey+.29,-.693,1.241,.093,.486,0xcb7654)
   }
 }
 box(0,storey+1.162,-.239,12.9,.053,.058,rail);
 for(let i=0;i<=5;i++){
   const x=(i-2.5)*2.58;
   box(x,storey+1.72,-.239,.375,3.46,.401,shell);
   box(x,storey+3.365,-.239,.528,.143,.546,shell);
   box(x,storey+2.38,-1.065,.369,4.772,.288,shell)
 }
 box(0,storey+height-.247,-.53,13.05,.58,1.26,shell);
 box(0,storey+height,-4.443-annex/2,13.174,.226,9.873+annex,0xba6745);
 box(0,storey+height-.061,.404,13.192,.121,.28,peach);
 flush();
 const blinds=new T.Group();scene.add(blinds);
 for(let i=-2;i<=2;i++)box(i*2.58,storey+2.421,-1.215,2.45,4.827,.127,i%2?0x3b4e51:0x71534a);
 box(0,1.62,-2.936,1.73,3.15,.159,0xab7043);
 flush(blinds);
 return {open(a){hinge.rotation.y=-PI/2+a*1.51},reveal(open){blinds.visible=!open}}
}
