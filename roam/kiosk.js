import {masonry,glass,lamp,sign} from './civic.js';
import {floor} from './riverWalk.js';

const {PI,cos,sin}=Math;
const polish=0x27000000;
const lacquer=0x174741,brass=polish+0xbc8c47,steel=0x312b26,paper=0xffedc7;
const fronts=[
 ['COFFEE','Short black', '4.00'],['HOT PIES','Steak & pepper','6.50'],['FLOWERS','Market bunch','18'],
 ['RECORDS','Second hand','8'],['BAKERY','Milk buns','3.50'],['BOOKS','Paperbacks','5']
];
const glaze=glass+0x1b2a27;
const bays=[-1,9,-1,4,2,0,7,5,1,3,10,8,-1,2,4,0,6,-1,-1];
const bindings=[0x1e463e,0x945032,0x463c3c,0x634155,0xe5c188,0x144153,0x953e2a];

// The counter comes out to the collision line. Behind the stock the
// shop ray continues a little way into a different room in each bay.
export function kiosks(T,scene,m,panes){
 const {box:b,bar,turn,face}=m,caseGlass=masonry(T,scene,panes);
 function upright(x,y,z,w,h,col){
   face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col)
 }
 function bottle(x,z,j){
   const h=.28+.032*(j%3);
   turn(x,1.003,z,[[0,.054],[h*.19,.054],[h*.46,.054,paper],[h*.6,.054],[h*.72,.023],[h,.021],[h+.018,.022,brass],[h+.018,0,steel]],polish+bindings[j%7],8);
   upright(x,1.04,z+.055,.066,.091,paper)
 }
 function espresso(){
   // Curved boiler, polished front rail, portafilters and two stacks of cups.
   b(-.39,1.216,.18,.872,.388,.314,polish+0x831d0d);
   b(-.39,1.195,.343,.794,.234,.046,steel);
   b(-.39,1.371,.344,.846,.083,.065,polish+0xc2ad90);
   for(const x of [-.759,-.704,-.649,-.13,-.075,-.02])bar(x,1.367,.378,x,1.367,.396,.018,steel,8,.013);
   b(-.39,1.056,.371,.815,.042,.136,brass);
   for(let i=0;i<3;i++){
     const x=-.648+.258*i;
     turn(x,1.267,.378,[[0,.033],[.033,.074],[.058,.076]],polish+0x937864,9,.81);
     bar(x,1.29,.386,x+.063,1.29,.492,.016,steel);
     for(let j=0;j<4-i;j++)turn(x,1.41+j*.055,.238,[[0,.053],[.062,.061],[.069,.067,0xb28f6a],[.08,.067],[.08,0]],paper,9)
   }
   for(let j=0;j<3;j++){
     const x=.44+j*.162;
     turn(x,1.002,.295,[[0,.049],[.06,.056],[.133,.066,lacquer],[.165,.067],[.181,.073,steel],[.188,.059,steel],[.188,0,steel]],paper,10)
   }
   // Two hoppers of dark beans with a brass collar.
   for(const x of [.96,1.218])turn(x,1.002,.193,[[0,.109],[.039,.104],[.046,.066],[.284,.062],[.303,.074,brass],[.38,.121,0x3f2116],[.53,.108,0x5c382a],[.557,.123],[.573,0]],steel,11)
 }
 function pastry(loaf){
   for(const side of [-1,1]){
     const u=.801*side;
     for(let j=0;j<3;j++){
       const y=1.027+j*.239;
       b(u,y,.242,1.44,.036,.418,0x875130);
       b(u,y,.449,1.454,.033,.036,brass);
       for(let k=0;k<5;k++){
         const x=u+(k-2)*.28;
         const pastry=j===1?0xd08b40:0xdb9845;
         turn(x,y+.018,.242,loaf?
           [[0,.112],[.047,.131],[.099,.114,0xc47532],[.135,.058,0xbe6625],[.14,0,0xd68834]]:
           [[0,.097],[.061,.11],[.071,.121,0xb37a3b],[.087,.109],[.102,.076,0xc47b28],[.111,0,0xe7ab55]],pastry,10,loaf?1.409:1.091);
         for(const d of [-1,1])b(x+.027*d,y+(loaf?.148:.129),.24,.014,.009,.084,loaf?0xf6bd72:0x7f4116,.34)
       }
     }
   }
   b(0,1.741,.233,3.128,.054,.454,steel);
   b(0,1.694,.382,3,.04,.027,lamp+0xffcd78);
   for(let x of [-1.55,0,1.55])b(x,1.36,.439,.036,.736,.039,brass);
   caseGlass.face([-1.546,1.007,.454],[1.546,1.007,.454],[1.546,1.723,.454],[-1.546,1.723,.454],0)
 }
 function flowers(){
   const palette=[0xffdf89,0xc83d39,0xd4a3b8,0xfff2cf,0xd56841,0xffda52,0x8968a9];
   for(let k=0;k<7;k++){
     const x=(k-3)*.422,h=1.49+.16*sin(k*1.85),color=palette[k];
     turn(x,1.003,.209,[[0,.12],[.03,.128],[.271,.166],[.289,.174,brass],[.291,0,0x112722]],polish+(k%2?0x567263:0x41615d),11);
     for(let j=0;j<9;j++){
       const a=j*2.4,r=.195*Math.sqrt(j/9),u=x+cos(a)*r,v=.223+r*sin(a),y=h+.318-r*.99+.045*cos(6*k+j*4);
       bar(x+(u-x)*.45,1.278,.227,u,y,v,.007,0x577139,3);
       for(const s of [-1,1]){
         const X=u+s*.116,Y=y-.153+.089*s;
         face([u,y-.295,v],[X-.046*s,Y,v+.061],[X,Y+.044,v+.048],null,s===1?0x66904a:0x20493b);
         face([X,Y+.044,v+.048],[u,y-.116,v],[u,y-.295,v],null,0x406239)
       }
       // Five folded petals turn towards the street.
       for(let i=0;i<5;i++){
         const t=i*1.257+a;
         face([u,y,v+.034],[u+.063*cos(t-.55),y+.063*sin(t-.55),v+.058],[u+.086*cos(t),y+.086*sin(t),v+.06],[u+.057*cos(t+.68),y+.057*sin(t+.68),v+.047],i===2?0xffedd1:color)
       }
       upright(u,y-.015,v+.057,.031,.031,0xc17a25)
     }
   }
 }
 function shelves(records){
   for(let k=0;k<5;k++){
     const x=(k-2)*.64,h=1.016;
     b(x,h,.228,.617,.038,.413,0x573629);
     if(records){
       for(let l=0;l<6;l++){
         const col=bindings[(k*3+l)%7];
         b(x-.079+.027*l,h+.297-.019*l,.087+.046*l,.365,.36,.021,col,-.14+.041*l)
       }
       const u=x+.056;
       // Record partly out of the sleeve, centre label, title strip.
       for(const [r,z,col] of [[.17,.335,0x0f1014],[.066,.339,k%2?0xe3b151:0xcf532e]]){
         for(let a=0;a<6.28;a+=PI/16)
           face([u,h+.247,z],[u+r*cos(a),h+.247+r*sin(a),z],[u+r*cos(a+PI/16),h+.247+r*sin(a+PI/16),z],null,col)
       }
       upright(u-.04,h+.034,.348,.361,.215,bindings[(k*2+1)%7]);
       upright(u-.08,h+.198,.349,.173,.018,paper);
       b(x,h+.051,.415,.619,.103,.052,0x7c4628)
     }else{
       for(let j=0;j<11;j++){
         const u=x+(j-5)*.054,height=.248+.013*((k+j*5)%7);
         b(u,h+.019+height/2,.192,.052,height,.245,bindings[(k+j*3)%7]);
         for(const at of [.085,.66,.805])upright(u,h+.023+height*at,.316,at===.66?.018:.042,at===.66?.035:.007,0xd9b77b)
       }
     }
   }
 }
 for(let i=0;i<bays.length;i++){
   const z=-67.887-i*5.34,cell=bays[i],special=i%3===1;
   m.at(-14.598,floor,z,PI/2);
   caseGlass.at(-14.598,floor,z,PI/2);
   b(0,2.405,-.136,4.867,5.589,.182,cell<0?glaze:steel);
   b(0,4.283,.154,.131,1.248,.302,steel);
   b(-2.67,2.988,.078,.64,6.067,.662,0x6a8071);
   b(0,4.665,1.561,5.341,.86,.33,0x395149);
   b(0,5.121,1.586,5.341,.113,.36,brass);
   b(0,3.898,.172,5.34,.139,.151,0xa69e71);
   b(0,4.886,1.128,3.772,.139,.23,steel);
   b(0,4.808,1.128,3.545,.036,.187,lamp+0xffe9bd);
   if(cell<0){b(0,1.92,.154,.112,3.976,.163,steel);continue}
   m.window(-2.36,2.36,.938,3.735,0,4.72,cell);
   b(0,.473,.169,4.792,.978,.486,lacquer);
   b(0,.11,.413,4.694,.22,.039,steel);
   b(0,.956,.216,4.776,.092,.53,0xc8b9a0);
   b(0,.875,.413,4.72,.039,.059,brass);
   for(const s of [-1,1]){
     b(s*2.276,2.392,.039,.092,2.811,.099,steel);
     b(s*1.728,2.373,.052,.046,2.752,.086,brass);
     b(s*1.728,.532,.404,.1,.744,.037,0x355e53)
   }
   b(0,3.592,.138,4.742,.243,.357,steel);
   b(0,3.445,.231,4.537,.05,.082,lamp+0xffd394);
   if(!special){
     for(let j=0;j<7;j++)bottle((i%2?1:-1)*(.473+j*.137),.216,i+j);
     if(i!==5&&i!==9)b(0,2.197,.087,4.59,.057,.066,steel);
     continue
   }
   const k=(i-1)/3,[word,goods,price]=fronts[k];
   if(k===0)espresso();
   else if(k===2)flowers();
   else if(k===3||k===5)shelves(k===3);
   else pastry(k===4);
   // The blade faces oncoming pedestrians. The price is readable from the tram side.
   b(-.344,4.009,.633,.081,.064,1.49,brass);
   for(const at of [.681,1.496])bar(-.35,3.8,at,-.35,4.011,at,.013,steel);
   b(-.35,3.516,1.06,.142,.648,1.24,steel);
   for(const s of [-1,1])sign(T,scene,-13.538,14.016,z+.35+s*.076,1.188,.598,s===1?0:PI,(c,w,h)=>{
     c.fillStyle='#ffdf9c';c.fillRect(0,0,w,h);
     c.fillStyle='#412e20';c.font='bold '+.316*h+'px Georgia';
     c.textAlign='center';c.fillText(word,.5*w,.623*h,.853*w)
   },128,'blade-'+word);
   for(const x of [1.203,1.612])b(x,2.94,.214,.016,1.052,.016,brass);
   b(1.41,2.371,.214,.847,.415,.049,steel);
   sign(T,scene,-14.356,floor+2.371,z-1.41,.824,.397,PI/2,(c,w,h)=>{
     c.fillStyle=k%2?'#601f17':'#123631';c.fillRect(0,0,w,h);
     c.strokeStyle='#d8ad72';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8);
     c.textAlign='center';c.fillStyle='#ffebc5';c.font='italic bold '+h*.264+'px Georgia';
     c.fillText(goods,w*.5,h*.424,w*.91);c.font='bold '+h*.317+'px Georgia';
     c.fillText('$'+price,w*.5,h*.816)
   },192)
 }
 m.at(0,0,0);
 caseGlass.finish(false)
}
