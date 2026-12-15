import {masonry,sign,lamp,glass} from './civic.js';
import {parasol} from './hamer.js';
import {floor,tables,garden} from './riverWalk.js';

const {PI,sin,cos}=Math;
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
     face(a,b,c,null,palette[Math.floor(light*6.982)]);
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

export function* fedSquare(T,scene,mat,stand){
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
 box(68.22,19.511,-178.462,9.434,19.813,20.419,steel);
 box(68.209,28.132,-179.671,10.37,7.665,14.318,panel);
 for(let i=0;i<11;i++){
   const z=-187.557+i*1.839;
   box(63.441,21.822,z,.392,19.833,1.78,i%4===2?0x889799:0xafb6b6)
 }
 for(let i=0;i<4;i++)box(63.034,15.334+i*4.413,-176.31-seed(i)*8,.493,1.812,4.592,glassWall,.122);
 box(33.781,15.482,-188.644,33.341,9.961,11.826,glassWall);
 box(33.781,22.564,-188.644,33.764,5.279,12.321,0x968676);
 box(33.781,25.344,-188.644,33.805,.447,12.542,0x533d32);
 for(let s of [-1,1]){
   at(33.781,floor,-188.64+6.154*s,s<0?PI:0);
   for(let i=0;i<23;i++){
     const x=-16.343+i*1.485;
     box(x,4.682,.152,.154,9.35,.147,frame);
     box(x,12.203,.166,1.431,5.148,.182,i%4===2?0xb19c85:panel)
   }
   for(const y of [3.27,6.6,9.271])box(0,y,.218,33.6,.134,.214,frame);
   box(0,4.134,.811,34.314,.364,2.674,frame);
   box(0,4.037,2.15,32.743,.067,.098,lamp+0xffde99)
 }
 at(16.87,floor,-188.644,-PI/2);
 for(let k=-3;k<=3;k++)box(k*1.674,6.967,.21,1.551,13.814,.514,0x9c8c7c);
 box(0,7.134,.51,10.611,9.374,.249,frame);
 sign(T,scene,16.187,floor+7.134,-188.644,10.353,9.163,-PI/2,(ctx,w,h)=>{
   ctx.fillStyle='#181e23';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#fff1d3';ctx.font='bold 87px Arial';ctx.fillText('Fed',36,106);ctx.fillText('Square',36,186);
   ctx.fillStyle='#f2a740';
   for(let i=0;i<5;i++)for(let j=0;j<3;j++){
     const x=i*119-j*61,y=250+68*j;
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+111,y);ctx.lineTo(x+55,y+62);ctx.closePath();ctx.fill()
   }
 });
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
 museum.finish();yield
}
