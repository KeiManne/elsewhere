import {postalEnamel} from './linerPatina.js';
import {droidKit} from './linerDroids.js';
const {atan2,abs,sin,cos,exp,min,max,PI}=Math;
const ink=0x241d1c,cream=0xe9d5a9,brass=0xaf7746,black=0x161b24;
const sat=x=>min(1,max(0,x));

// Two delayed pilots and the attendant behind the tap. Local +Z looks
// towards the table. The forearm carries the hand and cup as a single joint.
export function regulars(T,club,api,use,focus){
 const {mount,part,round,peg,disc}=droidKit(T,null,postalEnamel(T));
 const orb=new T.SphereGeometry(.5,18,13),cone=new T.CylinderGeometry(.34,.5,1,16);
 const oval=(...a)=>part(orb,...a);
 function patron(name,x,z,yaw,coat,skin,seat){
   const pilot=name==='Kit',server=!seat;
   const root=mount(club,x,seat?7.56:7.77,z);
   root.rotation.y=yaw;
   part(cone,coat,0,.368,0,.936,.918,.673);
   oval(coat,0,.731,.009,.96,.431,.63);
   oval(ink,0,.676,.233,.772,.265,.289);
   for(const y of [.687,.74,.787])oval(cream,0,y,.237,.709,.046,.277);
   for(let i=0;i<4;i++)disc(brass,.068,.14+i*.122,.324,.047,.045);
   for(const s of [-1,1]){
     round(ink,s*.227,.447,.291,.118,.72,.073,0,0,s*-.16);
     round(brass,s*.236,.34,.349,.133,.115,.033);
     oval(coat,s*.448,.648,.021,.318,.384,.381);
     if(seat){
       round(black,s*.253,.016,.41,.359,.259,.771,-.07,s*.212);
       round(black,s*.331,-.368,.733,.276,.818,.27,-.133);
       round(ink,s*.331,-.886,.893,.326,.347,.48,-.116)
     }
   }
   peg(skin,0,.882,0,.36,.401);
   const body=mount(root);
   oval(skin,0,.206,0,pilot?.54:server?.599:.743,.676,.586);
   if(server){
     // Folded fan crest and lacquer comb. The folds move with the head.
     for(let j=-3;j<=3;j++){
       oval(j%2?0x732717:0xb35128,j*.087,.55,0,.135,.407-abs(j)*.049,.388,.16,0,-j*.16);
       oval(brass,j*.107,.669-abs(j)*.021,.036,.042,.057,.081)
     }
     oval(ink,0,.377,.046,.646,.194,.573)
   }else if(pilot){
     oval(0x5d4937,0,.384,-.061,.644,.436,.661);
     for(const s of [-1,1]){
       oval(cream,s*.168,.566,-.105,.137,.571,.153,-.7,0,-s*.4);
       oval(ink,s*.32,.23,0,.152,.373,.419);
       oval(brass,s*.364,.234,.004,.077,.281,.311)
     }
     oval(0xc28043,0,.084,.346,.275,.17,.401,.174)
   }else{
     for(const s of [-1,1]){
       for(let j=0;j<3;j++)oval(0xa65c39,s*(.328+.047*j),.194-j*.079,-.116,.266,.089,.454,-.2,s*-.19,-s*.09);
       oval(skin,s*.213,.363,.108,.295,.32,.293)
     }
     oval(cream,0,.434,-.094,.374,.084,.347);
     for(let j=-2;j<=2;j++)oval(brass,j*.076,.461,.027,.052,.058,.048)
   }
   for(const s of [-1,1]){
     oval(pilot?brass:ink,s*.148,.252,.237,.24,.216,.154);
     oval(black,s*.148,.252,.276,.182,.164,.121);
     oval(cream,s*.148+.028,.267,.331,.045,.048,.021)
   }
   const head=mount(body,0,.884,.014);
   oval(ink,0,.007,.247,server?.257:.346,.097,.087);
   oval(pilot?0x9c5725:skin,0,-.019,pilot?.326:.228,.313,.121,pilot?.32:.164);
   const jaw=mount(head);
   for(const s of [-1,1]){
     round(coat,s*.444,.39,.071,.24,.533,.253,-.24);
     if(s<0){
       round(coat,-.45,.237,.368,.229,.214,.562,-.221);
       oval(skin,-.462,.296,.662,.237,.198,.233)
     }
   }
   mount(body);
   round(coat,0,-.04,.238,.21,.227,.552,.126);
   oval(skin,-.038,-.021,.553,.244,.216,.219);
   if(seat){
     peg(brass,-.136,.077,.586,.186,.374);
     peg(ink,-.136,.265,.586,.149,.021);
     for(let i=0;i<3;i++)round(skin,-.116,.091-.052*i,.661,.152,.041,.057);
   }else round(cream,-.088,-.145,.59,.39,.049,.386);
   const elbow=mount(body,.446,.264,.118);
   const phase=x*1.8;
   let gaze=0;
   return (dt,t,px,pz,cheering,fill)=>{
     const facing=atan2(px-x,pz-z)-yaw;
     const talking=api.speaker===name;
     const near=Math.hypot(px-x,pz-z)<4.15;
     const look=near||talking||cheering?max(-.94,min(.94,atan2(sin(facing),cos(facing)))):.27*sin(t*.85+phase);
     gaze+=(look-gaze)*(api.reduced?1:1-exp(-dt*4.7));
     const sip=api.reduced||talking||near?0:sat(1.71-abs((t+26+phase)%8.7-4.1)*1.31);
     const lift=cheering&&!api.reduced?.73:sip;
     body.rotation.y=gaze*.24;
     body.rotation.x=.043+.025*sin(t*1.3+phase);
     head.rotation.y=gaze*.76;
     head.rotation.x=.037*cos(t*2.41+phase)-.156*lift+.086*Number(talking);
     jaw.position.y=-.071*api.mouth(name);
     elbow.rotation.x=seat?-.16-lift*1.07:-.12;
     elbow.position.y=.264+(seat?lift*.239:.036);
     elbow.position.x=.446-(seat?.221*lift:.18*sin(t*3.27)+.34*Number(fill>0&&fill<1))
   }
 }
 const kit=patron('Kit',-14.22,52.48,2.37,0x884627,0x76907c,true);
 const ollo=patron('Ollo',-7.01,52.54,-2.41,0x32454f,0xbf7947,true);
 const roz=patron('Roz',-12.87,37.04,.14,0x363232,0x839c94,false);
 function greet(name,line){focus(name);api.speak(name,line)}
 use(-14.66,50.53,'Talk to Kit',()=>greet('Kit','I told him my flight was delayed. He took the engines off to have a look.'),0,2.37);
 use(-6.63,50.45,'Talk to Ollo',()=>greet('Ollo',api.has('liner-pin')?'I’ve watched him give out sixes for twelve years.':'Watch the horn player when he holds up your score.'),0,2.14);
 use(-12.87,38.39,'Talk to Roz',()=>greet('Roz',api.has('liner-tab')?'You’re all square. Same again?':api.has('liner-pip')?'Quick, ring the bell on the next table before he nods off again.':'That blue droid ordered a round, then fell asleep when I brought the bill.'),0,2.67);
 return (dt,t,x,z,cheer,fill)=>{
   kit(dt,t,x,z,cheer,fill);ollo(dt,t,x,z,cheer,fill);roz(dt,t,x,z,cheer,fill)
 }
}
