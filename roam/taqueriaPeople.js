import {cityHero} from './cityHero.js';
import {grip} from './cityGags.js';
import {castMap} from './portFaces.js';
import {scenery} from './boardwalk.js';
import {seats,tables,servingWare} from './taqueriaRoom.js';
import locals from './surfaces/nami.webp';
import staff from './surfaces/supper.webp';
import fitted from './supperHeads.json' with {type:'json'};

const {PI,sin,cos,atan2,hypot,acos,max,min,abs,exp}=Math;
const clamp=x=>max(0,min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const moment=(x,a,b,k)=>smooth((x-a)/k)*smooth((b-x)/k);
const cast=[
 [0,0xc37d54,0x1c1410,0x527387,'bun','shirt',.947,.887],
 [1,0xd18c68,0x101114,0xe9e3d8,'crop','shirt',.949,.97],
 [4,0xbb7e54,0x35302b,0x7393a9,'crop','polo',.995,1.039],
 [5,0xc47a45,0x201b14,0x262627,'bun','tee',.902,.883],
 [6,0xe4ab8c,0x281913,0xe6ddd0,'brushed','tee',.976,1.022],
 [10,0xc28b65,0x171514,0x2d7e62,'wave','shirt',.903,.89],
 [7,0xd5a284,0x663a22,0xc69c71,'bob','tank',.957,.901],
 [12,0xe6b28b,0x352319,0x48393a,'bob','shirt',.889,.861],
 [3,0x87513b,0x382e2b,0x2d3534,'curl','tee',.941,1.047],
 [2,0xf4b98d,0x864132,0x1e222a,'bun','tank',.914,.883],
 [9,0xdaa278,0x352522,0x6796ac,'wave','shirt',1.004,.995],
 [11,0xda9866,0x4d4138,0xebdfd2,'brushed','tee',.926,.963],
 [15,0xd69572,0x1b1612,0x4d5867,'parted','shirt',.942,.972],
 [14,0xb97a55,0x251f1b,0x546d64,'crop','tee',1.011,.985],
 [8,0xca8560,0x1b1712,0xc5ad85,'crop','tee',.962,1.021],
 [13,0xebaf87,0x876b5f,0xe4f0ea,'brushed','polo',.96,.951],
 [12,0xe1a383,0x1c191b,0x273746,'bun','shirt',.93,.901]
];

// Most of the first view of the room is a row of backs. Carry the weave,
// sling strap and cardigan creases with their owners when they lean in.
function wardrobe(T,who,paint,i,hair){
 const {body,head}=who;
 const {position,color}=body.children.find(o=>o.isMesh).geometry.attributes;
 for(let j=0;j<position.count;j++){
   const x=position.getX(j),y=position.getY(j),z=position.getZ(j);
   if(z<.059||y>.565||y<.015)continue;
   const bias=y+.19*x*sin(1.543*i)+.036*sin(6.*x+i);
   const fold=sin(75*bias)+.472*cos(bias*48+3.321*i+sin(17*x))+.361*sin(94*x-22*y);
   const fall=.814+.147*fold;
   position.setZ(j,z+.0053*fold);
   color.setXYZ(j,color.getX(j)*fall,color.getY(j)*fall,color.getZ(j)*fall)
 }
 if(i===4||i===8||i===10){
   const material=body.children.find(o=>o.isMesh).material;
   material.userData.fabric=i
 }
 if(i===9){
   // Faded blue dress ties behind the neck, flaring onto the seat.
   const dress=servingWare(T,body,paint(8));
   for(const s of [-1,1]){
     dress.bar(.077*s,.589,.091,.173*s,.198,.113,.014,0x5180af,7);
     dress.bar(.173*s,.198,.113,.154*s,.13,.133,.014,0x4f79ad,7)
   }
   dress.turn(0,0,.006,[[-.104,.239],[-.079,.242,0x34597e],[.031,.221],[.125,.194],[.177,.183,0x4f7292]],0x4872a4,27,.79);
   dress.finish()
 }
 if(i===5||i===7){
   const flowing=servingWare(T,head,paint(0));
   for(let k=-8;k<=8;k++){
     const u=k/8;
     const x=.112*u,z=.159-.072*u*u;
     const long=i===7?.321:.145;
     const a=long+.032*cos(k*8.414);
     const c=k%3?hair:i===7?0x503125:0x30271e;
     flowing.bar(x,.09,z-.034,x*1.091,-.033,z+.013,.016,c);
     flowing.bar(x*1.091,-.033,z+.013,x*.887+.024,-a*.692,.228-.031*u*u,.016,c,6,.021);
     flowing.bar(x*.887+.024,-a*.692,.228-.031*u*u,x*.873+.026,-a,.211-.027*u*u,.021,c,6,.004)
   }
   flowing.finish()
 }
 if(i===6){
   const braid=servingWare(T,head,paint(0));
   for(let k=0;k<16;k++){
     const y=.132-k*.028,z=.15+.076*smooth((k-3)/6),x=.013*cos(k*PI)+.039*sin(k*.264);
     braid.turn(x,y,z,[[-.031,.016],[-.006,.036],[.014,.031],[.022,.012]],k%2?hair:0x784730,9,.913)
   }
   braid.turn(-.013,-.258,.229,[[-.032,.025],[.027,.029],[.03,.019]],0xa04830);
   braid.finish();
   const sling=servingWare(T,body,paint(1));
   sling.bar(-.143,.564,.071,-.076,.383,.166,.012,0x6c361e);
   sling.bar(-.076,.383,.166,.137,.099,.15,.012,0x55251b);
   sling.box(.087,.156,.156,.048,.051,.014,0xc48841);
   sling.finish()
 }
}

function cap(T,who,i){
 const hat=scenery(T,who.head),c=i===1?0x303a31:0x1b1b1a;
 hat.oval(0,.19,.008,.129,.091,.139,c);
 hat.oval(0,.19,-.131,.105,.01,.092,c,.06);
 hat.oval(0,.246,-.09,.021,.019,.01,0xa76528);
 hat.finish()
}
function palm(a,side,open,bend=0){
 const {wrist,fingers}=a.limbs[side>0?1:0];
 wrist.rotateY(-side*open);
 fingers.rotation.set(-.134,-side*.043,-side*bend)
}
function sit(a,t,sway,lean){
 const {body,pelvis,height,low,limbs}=a,hip=(low?.577:.934)/height;
 pelvis.position.set(0,hip,0);
 pelvis.rotation.set(0,0,0);
 body.position.set(.005*sin(t*.778),hip+.003*sin(t*1.817),0);
 body.rotation.set(-lean,sway,.013*sin(t*.89));
 for(const {s,hip:thigh,knee,shoe} of limbs){
   const reach=low?.449+.032*s:.328+.09*sin(a.i*.718+s);
   const drop=hip-(low?.093:.393)/height;
   const theta=atan2(reach,drop),bend=acos(clamp(hypot(reach,drop)/.914));
   thigh.position.set(.1*s,hip,0);
   thigh.rotation.set(theta+bend,-s*(low?.209:.126),.072*s,'YXZ');
   knee.rotation.x=-2*bend;shoe.rotation.set(bend-theta,-s*.132,-.072*s)
 }
}
function dine(a,time,motion){
 const {root,i,head,low,hold,width,height,side}=a;
 const t=motion*time+i*1.317;
 const beat=(t*1.097+i*.436)%13.349;
 const chat=moment(beat,.37,5.793,1.092),bite=moment(beat,7.134,10.418,1.346);
 const nod=moment(beat,2.7,3.51,.392);
 const turn=side*chat;
 const company=low?.089:i===10?.286:i===8||i===5?-.158:0;
 sit(a,t,.381*turn+.156*cos(i*2.11)+.044*sin(t*.664),.394+.168*bite-.137*chat+.175*sin(i*11)+.045*sin(t*1.13));
 root.rotation.y=a.yaw+turn*.181+.136*sin(i*3.879)+company;
 a.body.rotation.z+=.084*sin(i*7.769)+.064*turn;
 const talking=chat*max(0,sin(12.118*t)+.454*cos(t*17))*.272;
 head.rotation.set(-.017-.119*bite+.294*chat-.18*nod+.039*cos(2.823*t),turn*.649+company+.084*sin(t*.933),.095*turn+.04*sin(.784*t));
 head.talk(talking,.14*chat,.204*turn);
 for(const s of [-1,1]){
   const up=(i%2?s===1:s===-1)?bite:0,carry=s===side?chat:0;
   const y=(low?.719:1.117)+.079*carry*(.94+.733*cos(5.706*t));
   const z=(low?.495:.506)+.028*cos(1.83*t)-.031*s;
   hold(s,s*(.137+.043*carry-.079*up)/width,(y+up*((low?.605:.957)+.654*height-y))/height,(-z+up*(z-.409))/height);
   palm(a,s,-1.493+.628*up+.869*carry,-.374-.691*up)
 }
}
function service(a,t){
 const {i,head,height,hold}=a;
 const prep=i===1?sin(t*4.397):cos(t*2.738);
 const call=moment(t%17,4.92,8.64,1.478);
 a.body.rotation.x=-.184+.04*prep;
 a.body.rotation.y=.157*sin(.801*t)+.192*call;
 head.rotation.set(-.315+.315*call+.057*sin(2.6*t),.913*call+.127*cos(.771*t),.04*sin(2.46*t));
 head.talk(.255*call*max(0,cos(t*9.118)),.224*call);
 for(const s of [-1,1]){
   const shake=s>0?prep:sin(t*.852);
   const y=(i===3?1.153:1.184)+.064*shake+.126*call;
   hold(s,s*.133+.082*cos(t*1.204),y/height,-.515+.045*shake);
   palm(a,s,s===-1?-1.231:-1.453,-.589-.379*shake)
 }
}

export function* people(T,root,light,api){
 const company=new T.Group(),original=castMap(T,staff,fitted.heads),visiting=castMap(T,locals);
 root.add(company);
 const roles=[
   [seats[3],-6.122,PI],[.634,-7.089,0],[2.177,-7.073,-.354],[-3.123,-6.231,PI],
   ...seats.flatMap((x,i)=>i===3?[]:[[x,-4.491,0]]),
   ...tables.flatMap(z=>[[4.072,z-.593,PI-.086],[4.325,z+.593,.15]])
 ];
 const team=[];
 for(const [i,[x,z,yaw]] of roles.entries()){
   const [face,skin,hair,top,style,fit,height,width]=cast[i];
   const actor=cityHero(T,api.reduced,{cast:face<8?original:visiting,face,skin,hair,style,fit:i<4?'apron':fit,hands:true,
     local:46+i,top,trim:i<4?i===3?0x462d25:0x242531:top,slim:width<.933,jean:i===9?0x3d608a:i%3===1?0x253449:0x292526});
   const {root:node}=actor;
   node.scale.set(width,height,height);node.position.set(x,0,z);node.rotation.y=yaw;
   if(i===1||i===2)cap(T,actor,i);
   if(i>=4&&i<11)wardrobe(T,actor,light.paint,i,hair);
   company.add(node);
   team.push({...actor,i,x,z,yaw,height,width,hold:grip(T,actor),low:i>10,side:i>10?.168:i===6||i===8||i===10?1:-1});
   if(i%2)yield
 }
 light.cast(company);
 let away=0,smile=0,tilt=0,listen=0;
 function move(dt,time,camera,slide,reaching,order,progress){
   const motion=api.reduced?0:1;
   for(const a of team){
     const t=time*motion+1.256*a.i;
     a.update(dt,t,0);
     if(a.i>=4){dine(a,time,motion);continue}
     if(a.i){service(a,t);continue}
     const {head,body,root:node,height,width,hold}=a;
     const delta=camera.x-a.x;
     const turn=atan2(delta,max(.1,camera.z-a.z));
     const look=api.speaker==='Marisol';
     const lit=look?api.mouth('Marisol'):0;
     const yes=look?max(0,api.spokenTime('Marisol')):0;
     const greet=look?moment(yes,.016,1.286,.526):0;
     const damp=1-exp(-dt*6.9);
     away+=(min(1,hypot(delta,camera.z-a.z)*.29)*(look||order?0:1)-away)*damp;
     smile+=(lit-smile)*(1-exp(-dt*29));
     tilt+=((away*.264-.072+.316*reaching+.196*slide)-tilt)*damp;
     listen+=(turn*(1-away)-listen)*damp;
     const step=sin(t*1.81)*.016;
     body.rotation.set(-.081-.496*reaching-.19*slide+.009*sin(t*1.835),.256*listen-.395*away-.438*slide+.055*cos(t*.797),step);
     head.rotation.set(-tilt+smile*.073-.096*greet,listen*.627-.591*away-.371*slide+.037*cos(t*.86),-.125*greet-.012*sin(t*2.16));
     head.talk(smile,.113+.161*greet+.156*smile,.26*listen);
     node.position.z=a.z+.193*reaching+.123*slide;
     node.rotation.y=PI+listen*.226;
     // Rest the left palm on the counter. The right hand comes up from
     // the prep side, touches the rim, then draws back over the pass.
     hold(-1,(-.276+.063*cos(1.077*t)+.131*reaching)/width,(1.097+.024*away+.029*greet)/height,-.559+.059*slide);
     palm(a,-1,-1.419,.167);
     const carry=progress>0?smooth((.878-progress)/.178):slide;
     const plate=light.served;
     const dx=progress>0?node.position.x-plate.x+.094:.461;
     const dy=progress>0?plate.y+.019:1.087;
     const dz=progress>0?node.position.z-plate.z+.077:-.341;
     hold(1,((.237+.081*away)*(1-carry)+dx*carry)/width,
       ((.984+.114*greet+.047*away)*(1-carry)+dy*carry)/height,
       -.211*(1-carry)+dz*carry/height);
     palm(a,1,-1.23*carry,.553-.44*carry)
   }
   light.track(time,team[0].root.position.x)
 }
 return move
}
