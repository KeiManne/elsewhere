import {masonry} from './civic.js';
import {plate} from './swanston.js';

const {PI}=Math;

// Both W cars have the same joinery. Only their plates differ.
export function coachTrim(T,mat){
 const group=new T.Group();
 const kit=masonry(T,group,mat),{box,bar,at,turn}=kit;
 const rail=0xab47437,gold=0xac89452,black=0x21e1615,panel=0x72e1913,timber=0x76c3620,brgreen=0x3143929,green=0x8234735;
 const bone=0x9ebdab0,op=0x1ffdfa2;
 // The plaster and bronze domes hang just below the ceiling roses.
 for(const s of [-1,1]){
   at(0,0,0,s<0?PI:0);
   for(let i=0;i<3;i++){
     const z=.522+2.09*i;
     turn(0,2.736,z,[[-.091,0],[-.085,.1,op],[-.068,.161,op],[-.048,.202,op],[-.021,.233,op],[-.01,.265,rail],[.001,.269,rail],[.009,.256,gold],[.026,.251,panel],[.042,.268,timber],[.064,.286,rail],[.079,.295,gold],[.099,.301,panel],[.132,.299,timber],[.14,.277,rail],[.151,.271,panel]],rail,26,.792);
     turn(0,2.645,z,[[-.016,0],[-.011,.028,rail],[.001,.037,gold],[.007,.046,rail]],gold,12);
   }
   for(let j=0;j<6;j++){
     const z=.526+1.045*j;
     box(0,2.848,z,2.37,.038,.093,panel);
     box(0,2.822,z,2.37,.024,.115,timber);
     box(0,2.812,z,2.36,.012,.119,rail);
     for(const u of [-1,1]){
       box(1.13*u,2.798,z,.124,.074,.1,timber);
       box(1.159*u,2.728,z,.074,.147,.075,panel);
       bar(u*1.03,2.818,z,u*1.176,2.645,z,.033,timber,6);
     }
   }
   for(const u of [-1,1]){
     const x=.573*u;
     for(const [h,r] of [[1.101,.067],[1.135,.046],[1.574,.038],[1.669,.036],[2.749,.048],[2.779,.052]]){
       bar(x,h,2.305,x,h+.027,2.305,r,rail,10);
     }
     box(1.146*u,2.754,4.145,.109,.118,4.111,panel);
     box(1.081*u,2.78,4.135,.056,.055,4.101,timber);
     bar(u*1.055,2.759,2.126,u*1.055,2.759,6.154,.011,gold,7);
     for(const h of [1.415,1.502]){
       bar(u*.55,h,2.471,u*.55,h,6.05,.036,green,8);
     }
     box(u*.53,1.459,4.26,.036,.091,3.574,green);
     bar(u*.509,1.467,2.46,u*.509,1.467,6.06,.006,bone,6);
     for(let j=0;j<6;j++){
       const z=2.758+.588*j;
       bar(u*.542,1.334,z,u*.542,1.334,z+.004,.009,rail,7);
     }
     box(.535*u,1.164,4.25,.041,.086,3.626,panel);
     box(.543*u,1.124,4.25,.058,.018,3.62,rail);
     for(const z of [2.473,6.011]){
       box(.837*u,1.276,z,.564,.277,.066,panel);
       box(.837*u,1.279,z-.037,.467,.17,.018,timber);
       box(.837*u,1.279,z-.055,.391,.119,.026,brgreen);
       bar(.604*u,1.283,z-.052,1.073*u,1.283,z-.052,.012,rail,8)
     }
     for(let j=0;j<5;j++){
       const z=2.081+1.044*j;
       box(1.131*u,2.262,z,.072,.961,.073,timber);
       box(1.095*u,2.262,z,.018,.893,.027,panel);
       box(1.113*u,1.854,z,.086,.051,.105,rail)
     }
     box(.577*u,2.157,6.188,.029,1.269,.038,timber);
     for(const h of [1.571,2.743])box(.316*u,h,6.171,.627,.036,.032,rail);
     for(let j=0;j<5;j++)box(.769*u,1.513+j*.229,6.248,.548,.013,.048,panel);
   }
   box(0,2.175,6.197,1.129,1.076,.079,panel);
   box(0,2.184,6.135,1.024,.959,.067,timber);
   box(0,2.209,6.088,.942,.775,.047,rail);
   box(0,2.207,6.052,.893,.728,.034,brgreen);
   for(let j=-2;j<=2;j++)box(0,2.018+j*.047,6.016,.704,.015,.039,panel);
   for(const u of [-1,1]){
     const x=u*.83;
     for(let i=-5;i<=5;i++){
       const h=1.46+(i+5)*.113;
       box(x,h,6.21,.395,.03,.05,timber)
     }
   }
   // Plate over the step.
   for(const u of [-1,1]){
     const z=1.914;
     box(u*.866,.863,z-.071,.416,.11,.026,timber);
     box(u*.866,.873,z-.089,.365,.071,.014,panel);
     for(let j=0;j<3;j++)box(u*(.763+j*.089),.875,z-.102,.051,.021,.013,rail);
   }
   bar(-1.09,.947,1.852,1.09,.947,1.852,.012,gold,8);
 }
 at(0,0,0);
 // Deep, framed green panels and the mouth of the stop indicator.
 box(1.112,.84,0,.074,.124,4.067,panel);
 for(const h of [.901,1.326])box(1.098,h,0,.059,.024,4.116,timber);
 for(const z of [-1.531,-.048,1.471]){
   const w=z< -1?1.087:z>1?1.108:1.487;
   box(1.128,1.108,z,.037,.371,w,brgreen);
   for(const u of [-1,1]){
     box(1.087,1.108,z+u*w*.494,.042,.425,.047,panel);
     box(1.082,1.108,z+u*(w*.5-.051),.042,.357,.018,timber);
     box(1.088,1.109+u*.17,z,.038,.019,w-.089,timber)
   }
   box(1.119,1.11,z,.031,.296,w-.139,0x326513e);
 }
 box(1.082,1.112,.025,.022,.128,.668,rail);
 box(1.078,1.427,0,.071,.061,4.099,panel);
 box(1.071,1.392,0,.086,.01,4.099,gold);
 bar(1.066,1.509,-2.047,1.066,1.509,2.047,.016,rail,8);
 box(1.124,2.679,0,.126,.157,4.083,timber);
 for(const y of [2.599,2.76])bar(1.069,y,-2.042,1.069,y,2.042,.011,gold,8);
 for(const z of [-2.047,-.867,.752,2.047]){
   box(1.151,2.064,z,.081,1.067,.112,timber);
   box(1.097,2.066,z,.036,1.022,.053,panel);
   box(1.076,2.064,z,.02,.96,.022,timber);
   for(const h of [1.56,2.523]){
     box(1.093,h,z,.079,.083,.112,rail);
     for(const u of [-1,1])bar(1.039,h,z+u*.035,1.06,h,z+u*.035,.008,black,7)
   }
   for(const u of [-1,1])bar(1.133,1.542,z+u*.059,1.133,2.574,z+u*.059,.008,black,7)
 }
 for(const z of [-1.436,1.391]){
   bar(1.16,1.549,z-.505,1.16,1.549,z+.505,.008,black,8);
   bar(1.129,1.569,z-.117,1.129,1.569,z+.117,.015,rail,8);
   for(const u of [-1,1])bar(1.16,1.511,z+u*.097,1.129,1.575,z+u*.097,.012,gold,8)
 }
 for(const u of [-1,1]){
   box(1.074,1.657,.263+.413*u,.09,.22,.035,panel);
   box(1.072,1.663+.099*u,.263,.092,.032,.853,panel);
   bar(1.022,1.662+.082*u,-.132,1.022,1.662+.082*u,.658,.008,gold,6);
   for(const z of [-1.057,-.742,-.426,-.11,.206,.522,.838,1.154]){
     box(.515*u,2.802,z,.061,.06,.028,panel);
   }
 }
 return kit.finish(false)
}

export function fitOut(T,rig,side,trim){
 const group=new T.Group();
 group.add(trim.clone());rig.add(group);
 for(const s of [-1,1])plate(T,group,side?'Flinders St':'Chinatown',0,2.393,s*6.026,s>0?PI:0,.87,.22,'#102b23','#ffe7b6');
 plate(T,group,'P U L L   F O R   S T O P',1.069,1.112,.025,-PI/2,.633,.097,'#102a21','#f6dbab');
 plate(T,group,'104'+side,1.05,2.681,-1.464,-PI/2,.273,.09,'#2d241b','#f6dbab');
 return group
}
