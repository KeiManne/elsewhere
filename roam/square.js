import {masonry,sign,lamp,glass} from './civic.js';
import {parasol} from './hamer.js';
import {floor,tables,garden} from './riverWalk.js';
import {exhibition} from './exhibition.js';

const {PI,sin,cos}=Math;
const zinc=0x26000000;
const steel=0x748085,frame=0x464947,panel=0xafa399,glassWall=glass+0x2c3b47;
const deck=0x3000000+0xbba898,plinth=0xa48a70,cream=0xe8d9bf;
const seed=i=>{const x=sin(i*541.218+741)*5471.39;return x-Math.floor(x)};
function cladding(m,start,span,top,n){
 const {box,face,bar}=m;
 box(start+span*.5,(top+4.211)*.5,-3.32,span,top-4.26,6.392,glassWall);
 for(let i=0;i<n*3;i++){
   const x=start+i*span/(n*3);
   box(x,top*.52,.036,.1,top*.942,.076,steel);
   box(x,.123,.38,span/(n*3),.242,.273,plinth)
 }
 for(let j=0;j<6;j++)box(start+span*.5,j*3.41+.16,.083,span,.117,.134,frame);
 // Each sheet stands on its own three supports. Open patches expose the
 // window wall and its diagonals below the zinc and sandstone panels.
 const grid=[],y0=4.027;
 for(let k=0;k<=4;k++){
   const row=[];
   for(let i=0;i<=n;i++){
     const key=k*(n+1)+i,edge=!i||i===n;
     const x=start+span*(i+(edge?0:(k%2?.264:-.227)+.468*(seed(key)-.5)))/n;
     const y=y0+(top-y0)*k*.25+(k?(seed(key+100)-.5)*(k===4?6.966:2.747):0);
     row.push([x,y,.288+seed(key+32)*2.211])
   }
   grid.push(row)
 }
 const palette=[0x64727a,0xc6b3a2,0xb19d82,0x9ca3a4,0x768287,0xa7b0ae,0x917e70];
 function tile(a,b,c,index){
   const light=seed(index+533);
   const t=a.map((v,i)=>(v+b[i]+c[i])/3);
   if(light>.29){
     face(a,b,c,null,zinc+palette[Math.floor(light*6.982)]);
     if(seed(index+11)>.383){
       for(const v of [a,b,c])bar(...t,...v,.026,steel,4)
     }else{
       for(let j=1;j<9;j++){
         const f=j/9;
         const U=b.map((q,i)=>q+(a[i]-q)*f),V=c.map((q,i)=>q+(a[i]-q)*f);
         bar(...U,...V,.034,frame,4)
       }
     }
   }
   bar(...a,...b,.066,steel,4);bar(...b,...c,.061,frame,4)
 }
 for(let i=0;i<n;i++)for(let k=0;k<4;k++){
   const a=grid[k][i],b=grid[k][i+1],c=grid[k+1][i+1],d=grid[k+1][i],j=i*8+k*2;
   if((k+i)%2){tile(a,b,c,j);tile(c,d,a,j+1)}
   else{tile(d,a,b,j);tile(b,c,d,j+1)}
 }
 box(start+span*.5,4,.701,span,.212,1.947,panel)
}

export function* fedSquare(T,scene,mat,stand,panes,api,prints){
 const plaza=masonry(T,scene,mat),{box,bar,turn,at}=plaza;
 // A shallow bronze ramp over the tracks, rising to the big screen.
 box(89.88,9.869,-143.275,149.024,1.27,102.85,deck);
 box(40,8.778,-107,50.32,3.358,22.42,plinth);
 for(const [x,z] of tables){
   at(x,floor,z);
   parasol(plaza,0,0,0,2.627,0xffb415);
   turn(0,.05,0,[[0,.453],[.113,.369],[.197,.103],[.666,.089],[.738,1.118],[.782,1.118],[.782,0]],steel,12);
   for(let k=0;k<5;k++){
     const a=.165+k*2*PI/5;
     at(x+1.418*sin(a),floor,z+1.418*cos(a),a);
     box(0,.469,0,.447,.079,.462,0xa9412e);
     box(0,.815,.24,.458,.378,.062,0xb6462c);
     for(const s of [-1,1]){
       bar(.2*s,.481,-.2,.2*s,0,-.23,.027,frame,4);
       bar(.2*s,.839,.24,.2*s,.01,.207,.029,frame,4)
     }
   }
 }
 at(0,0,0);
 for(const [x,z] of garden){
   box(x,floor+.31,z,1.834,.62,1.883,0xb8afa1);
   box(x,floor+.618,z,1.581,.113,1.594,0x745332);
   box(x,floor+.539,z,2.049,.071,2.082,0xd0b283)
 }
 for(const x of [15.56,18.2,21,23.8,26.6,29.4,32.2,35,37.8,40.6,43.4,46.2,49,51.8]){
   turn(x,floor,-195,[[0,.164],[.837,.159],[.851,.133],[.966,.121],[1.001,.159],[1.096,.152],[1.14,0]],steel,6)
 }
 // Flinders St shard. Pull the rail entrance back beneath the blades.
 box(68.22,19.511,-178.462,9.434,19.813,20.419,glassWall);
 at(63.47,floor,-178.462,-PI/2);
 // Eleven folded zinc fins. Some stop short to reveal a slot of glazing.
 for(let i=0;i<11;i++){
   const x=(i-5)*1.839,h=17.723+.312*i+seed(17*i)*.714;
   const depth=.162+.438*seed(i+14),s=i%4;
   const tint=zinc+[0x817f78,0xb6a291,0x6c7778,0xafb6b6][s];
   const gap=i>2&&i<6?4.17:i>6&&i<10?10.73:0;
   box(x,.298,.118,1.831,.594,.252,plinth);
   box(x,h-.782,depth*.46,1.797,1.578,depth,frame);
   for(const [y,t] of gap?[[.593,gap],[gap+2.691,h]]:[[.593,h]]){
     box(x,(t+y)*.5,depth*.5,1.794,t-y,depth,tint);
     box(x-.824,(t+y)*.5,depth+.043,.064,t-y,.09,steel);
     box(x,t-.064,depth+.056,1.811,.112,.128,frame)
   }
   if(gap){
     box(x,gap+.083,depth*.41,1.87,.166,depth+.38,frame);
     box(x,gap+2.496,.46,1.866,.284,.989,frame);
     box(x,gap+2.338,.851,1.772,.032,.083,lamp+0xffcd85);
     box(x-.89,gap+1.24,.056,.086,2.247,.14,steel)
   }
 }
 at(0,0,0);
 box(33.781,17.419,-188.644,33.341,6.087,11.826,glassWall);
 box(33.781,12.501,-190.04,33.341,4,9.034,glassWall);
 box(17.932,12.501,-183.662,1.988,4,2.351,glassWall);
 box(33.781,22.564,-188.644,33.764,5.279,12.321,0x968676);
 box(33.781,25.344,-188.644,33.805,.447,12.542,0x533d32);
 for(let s of [-1,1]){
   at(33.781,floor,-188.64+6.154*s,s<0?PI:0);
   for(let i=0;i<23;i++){
     const x=-16.343+i*1.485;
     const high=s>0&&i>1&&(i-1)%3!==0;
     box(x,high?6.648:4.682,.152,.154,high?5.418:9.35,.147,frame);
     box(x,12.203,.166,1.431,5.148,.182,zinc+(i%4===2?0xb19c85:panel))
   }
   for(const y of [s>0?3.644:3.27,6.6,9.271])box(0,y,.218,33.6,.134,.214,frame);
   box(0,4.134,.811,34.314,.364,2.674,frame);
   box(0,4.037,2.15,32.743,.067,.098,lamp+0xffde99)
 }
 // Flinders Street looks straight into the back of the exhibition.
 // Break the upper surface into folded triangular sheets, with clerestory
 // glass in the gaps. Keep their tips above the full width of the pavement.
 at(33.781,floor,-194.81,PI);
 const grid=[];
 for(let j=0;j<4;j++){
   const row=[];
   for(let k=0;k<=9;k++){
     const x=(k-4.5)*3.734+(!k||k===9?0:.73*(j%2?1:-1)+.45*(seed(k*7+j)-.5));
     const y=4.31+j*3.466+(j&&j<3?(seed(j*17+k)-.5)*2.457:0);
     row.push([x,y,.479+seed(k*17+j*13)*1.369])
   }
   grid.push(row)
 }
 const palette=[panel,0x80756c,0x998374,0xc8bcaa,0x7b8588,0xb39c85,0x73655c];
 function fold(a,b,c,j){
   if(j%7!==1&&j%11!==3){
     const tint=zinc+palette[Math.floor(seed(j+73)*7)];
     const u=a.map((q,i)=>(q+b[i]+c[i])/3+(i===2?.129:0));
     for(const [v,w] of [[a,b],[b,c],[c,a]]){
       plaza.face(v,w,u,null,tint);
       bar(...v,...u,.024,steel,4)
     }
   }
   bar(...a,...b,.046,frame,5);
   bar(...b,...c,.046,steel,5)
 }
 for(let j=0;j<3;j++)for(let k=0;k<9;k++){
   const a=grid[j][k],b=grid[j][k+1],c=grid[j+1][k+1],d=grid[j+1][k],seed=k*6+j*2;
   if((k+j)%2){fold(a,b,c,seed);fold(c,d,a,seed+1)}
   else{fold(b,c,d,seed);fold(d,a,b,seed+1)}
 }
 for(let k=0;k<7;k++){
   const x=(k-3)*4.65;
   at(33.781-x,floor,-194.811,PI);
   plaza.window(-2.308,2.308,.192,3.731,.031,4.616,[8,1,3,11,6,2,9][k]);
   box(0,.122,.044,4.658,.244,.11,plinth);
   box(0,3.67,.09,4.65,.162,.153,frame);
   box(0,3.555,.084,4.519,.05,.089,lamp+0xffda8b);
 }
 const gallery=exhibition(T,scene,plaza,panes,api,prints);
 at(16.87,floor,-188.644,-PI/2);
 for(let k=-3;k<=3;k++)box(k*1.674,6.967,.21,1.551,13.814,.514,0x9c8c7c);
 box(0,7.134,.51,10.611,9.374,.249,frame);
 plaza.finish();yield;
 stand(garden.map(([x,z],i)=>[x,floor+.57,z,5.468+seed(i)*2.9,2.88,.241]),98);
 const museum=masonry(T,scene,mat);
 museum.at(86.7,floor,-166.3,-PI*.533);
 museum.box(0,9.614,-13.51,48.74,19.233,27.124,glassWall);
 cladding(museum,-20.317,50.38,22.941,8);
 museum.at(88.047,floor,-91.7,PI*1.136);
 museum.box(0,8.829,-12.71,61.863,17.66,24.865,glassWall);
 cladding(museum,-27.66,56.372,17.341,9);
 museum.at(123.177,floor,-101.615,-PI*.52);
 cladding(museum,-34,71.198,20.741,9);
 museum.finish();yield;
 return gallery
}
