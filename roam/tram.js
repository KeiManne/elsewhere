import {masonry,glass,lamp} from './civic.js';
import {plate,wire,road} from './swanston.js';

const {PI,sin,cos,min,max,abs,sqrt}=Math;
const green=0x15563d,edge=0x398453,black=0x242525,rubber=0x282625;
const butter=0xf1c660,cream=0xf6db95,roof=0xb6ab8e,brass=0xe2a94d,steel=0x757572;
const windowInk=glass+0x17272a;
const title=['20   City','20   Arts Centre'];
export const stopAt=[-134.37,-95.12];

function cab(m,end){
 const {at,box,bar,face}=m;
 at(0,0,6.591*end,end<0?PI:0);
 // Fold the sides of the driver's cab back from the windscreen. Paint
 // continues around the corner and onto the end of the drop centre.
 const shape=[[-1.208,-.242],[-1.181,.202],[-.603,.74],[.603,.74],[1.181,.202],[1.208,-.242]];
 const panel=(a,b,y,z,ink,d=0)=>{
   const [x,f]=a,[u,v]=b;
   face([x,y,f+d],[u,y,v+d],[u,z,v+d],[x,z,f+d],ink)
 };
 for(let i=1;i<shape.length;i++){
   const p=shape[i-1],q=shape[i];
   for(const [a,b,k] of [[.248,.387,black],[.387,1.398,green],[1.398,1.471,butter],[1.471,1.562,green],
       [1.562,1.708,butter],[1.708,2.631,windowInk],[2.631,2.71,cream],[2.71,3.03,black],[3.03,3.298,roof]]){
     panel(p,q,a,b,k)
   }
   bar(p[0],1.624,p[1],p[0],2.795,p[1],.056,butter,5);
   bar(p[0],2.701,p[1],q[0],2.701,q[1],.053,black,4);
   bar(p[0],3.096,p[1],q[0],3.096,q[1],.059,cream,5)
 }
 box(0,2.922,.657,1.528,.424,.349,black);
 box(0,3.185,.099,2.048,.264,.853,roof);
 box(0,.543,.731,1.76,.188,.223,black);
 for(const s of [-1,1]){
   const lit=end===-1;
   const x=.48*s;
   bar(x,.898,.673,x,.898,.813,.193,black,12);
   bar(x,.898,.816,x,.898,.825,.137,lit?lamp+0xffeca4:0x512322,12);
   const a=.86*s;
   bar(a,1.22,.384,a,1.22,.609,.097,steel,8);
   bar(a,1.22,.614,a,1.22,.62,.076,lit?0xea8812:lamp+0xff290d,8);
   bar(1.159*s,2.52,.118,1.41*s,2.543,.338,.027,black);
   box(1.414*s,2.339,.342,.169,.401,.081,black);
   box(1.417*s,2.324,.37,.144,.334,.057,glass+0x968579)
 }
 box(0,1.261,.76,.447,.183,.043,0xe8d6b4);
 box(0,.441,1.027,.344,.222,.483,rubber);
 box(0,.434,1.26,.589,.17,.139,steel);
 bar(-.396,1.721,.78,.268,2.347,.78,.016,rubber,4);
 bar(.102,2.186,.791,.482,2.545,.791,.022,black,4)
}

export function carriage(T,mat,side){
 const rig=new T.Group(),m=masonry(T,rig,mat),{at,box,bar}=m;
 box(0,.687,0,2.362,.46,12.83,black);
 box(0,1.716,0,2.332,1.722,12.41,0x2f362b);
 box(0,3.043,0,2.522,.167,13.291,black);
 box(0,3.186,0,2.387,.269,13.321,roof);
 box(0,3.32,0,1.879,.174,12.994,roof);
 box(0,3.513,-2.693,1.463,.307,2.83,steel);
 box(0,3.474,2.71,1.814,.216,3.078,steel);
 for(let i=-5;i<=5;i++)box(0,3.664,-2.636+i*.221,1.274,.075,.124,black);
 for(const s of [-1,1]){
   cab(m,s);
   at(1.196*s,0,0,PI*s*.5);
   for(const [y,h,k] of [[.582,.411,green],[.889,.208,edge],[1.255,.596,green],[1.443,.056,butter],[1.681,.211,butter],[2.866,.334,cream]]){
     box(0,y,0,12.94,h,.042,k)
   }
   for(let i=-6;i<6;i++){
     const t=(i+.5)*1.041;
     if(abs(i+.5)<1.6)continue;
     box(t,2.22,0,.953,.996,.058,windowInk);
     box(t,2.487,.034,.917,.039,.073,black);
     box(t+.52,2.202,.013,.09,1.229,.081,butter);
     box(t,1.801,.049,.775,.043,.073,0x2b3427)
   }
   for(const v of [-1,1]){
     box(2.109*v,2.197,.037,.167,1.239,.086,butter);
     bar(2.069*v,.772,.134,2.069*v,2.638,.134,.032,brass);
     for(let i=0;i<3;i++)box(2.114*v,.587+i*.132,.131,.267,.04,.139,steel);
     for(const x of [2.83,5.16]){
       bar(x*v,.474,-.442,x*v,.474,.012,.368,rubber,12);
       bar(x*v,.474,.014,x*v,.474,.045,.207,steel,9);
       bar(x*v,.474,.046,x*v,.474,.063,.087,black,8)
     }
   }
   box(0,.491,.072,4.157,.087,.186,black);
   box(0,.513,.143,4.082,.047,.083,brass);
   box(0,1.687,.041,4.044,2.066,.061,0x352a20);
   box(0,.637,.032,3.869,.173,.088,steel);
   box(0,1.544,.061,.183,1.72,.083,butter);
   for(let i=-1;i<2;i++)box(i*3.247,3.008,.004,2.52,.163,.074,0xffe9b2);
   plate(T,rig,'SOUTHBANK    •    CITY',s*1.246,3.022,0,s*PI/2,4.382,.322,'#ffefdc','#173225');
   plate(T,rig,title[side],0,2.918,7.445*s,s<0?PI:0,1.446,.337,'#161714','#fff4c9');
   at(0,0,0);
   for(const z of [-2.224,1.17]){
     bar(.574*s,3.63,z,.619*s,4.809,-2.812,.044,black);
     bar(.619*s,4.814,-2.815,.604*s,wire-road-.168,-.982,.05,black)
   }
 }
 // The live roof wire is a constant height above the rail head.
 bar(-.976,wire-road-.042,-.975,.976,wire-road-.042,-.975,.047,black);
 for(const k of [-1,1])bar(.976*k,wire-road-.042,-.975,1.288*k,wire-road-.262,-.98,.049,black);
 m.finish();
 const doors=[];
 for(const s of [-1,1]){
   const leaf=masonry(T,rig,mat);
   for(let i=0;i<3;i++){
     const z=(.347+i*.657)*s;
     for(const x of [1.294,-1.294]){
       leaf.box(x,1.028,z,.067,.917,.661,green);
       leaf.box(x,2.021,z,.057,1.176,.649,cream);
       leaf.box(x,2.041,z,.079,.946,.511,windowInk);
       leaf.box(x,1.575,z+.318*s,.082,2.079,.046,black)
     }
   }
   doors.push(leaf.finish())
 }
 return {rig,doors}
}

export function trams(T,scene,mat){
 const fleet=[0,1].map(i=>{
   const car=carriage(T,mat,i),s=i===0?-1:1;
   const state={...car,s,i,cruise:10.436,speed:10.436,z:i===0?233:-300,wait:0,called:false,open:0,passed:false};
   car.rig.rotation.y=s<0?0:PI;scene.add(car.rig);
   return state
 });
 function step(dt,p){
   for(const car of fleet){
     const {s,i,rig}=car,stop=stopAt[i],x=1.654*s;
     const dist=s*(stop-car.z);
     const ahead=(p.z-car.z)*s;
     const brake=abs(p.x-x)<1.842&&ahead>0&&ahead<44;
     let speed=car.cruise;
     if(!car.passed)speed=min(speed,sqrt(2.716*max(0,dist)));
     if(brake)speed=min(speed,sqrt(5.4*max(0,ahead-10.42)));
     if(!car.passed&&dist<.026){
       if(!car.wait)car.wait=6.4;
       car.z=stop;car.speed=0;car.wait-=dt;
       if(car.wait<=0){car.wait=0;car.passed=true;car.ringing=true}
     }else{
       car.speed+=max(-(brake?3.69:1.46)*dt,min(1.165*dt,speed-car.speed));
       car.z+=s*min(brake?max(0,ahead-8.848):1e4,car.speed*dt)
     }
     if(ahead>9&&ahead<39&&abs(p.x-x)<28&&!car.called){car.ringing=true;car.called=true}
     if(s*car.z>(i===0?510:288)){
       car.z=-s*(i===0?268:510);car.passed=car.called=false
     }
     car.open=car.wait>0?max(0,min(1,(6.4-car.wait)*1.84,(car.wait-.287)*2.084)):0;
     rig.position.set(x,road,car.z);
     car.doors.forEach((door,k)=>{door.position.z=(k?1:-1)*1.99*car.open})
   }
 }
 return {fleet,step}
}
