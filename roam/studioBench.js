import {scenery} from './boardwalk.js';
import {upholstery} from './sunroom.js';

const {PI,sin,cos}=Math;
const ink=0x222329,coal=0x363b41,brass=0xae804d,glass=0x292c2d;
const white=0xf0e6d4,paper=0xfffceb,ash=0xddd0b8,linen=0xc5baac;
export const bench={x:-3.49,z:-5.16,w:1.82,d:5.14,height:.775};
export const deskSeats=[
 ['Grace',-1,0],['Anish',1,0],['Ryan',-1,1],['Jackson',1,1],
 ['Anakin',-1,2],['Hindie',1,2]
].map(([name,side,row])=>({name,side,row,x:bench.x+side*1.262,z:bench.z+1.62*(1-row),yaw:side*PI*.5}));

function displays(T,root){
 const screen=document.createElement('canvas');screen.width=1024;screen.height=512;
 const ctx=screen.getContext('2d');
 for(let i=0;i<4;i++){
   ctx.save();ctx.translate(i%2*512,i>=2?256:0);
   const bg=['#322434','#d8d1c5','#281d2e','#162135'][i];
   ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);
   ctx.fillStyle='#10131c';ctx.fillRect(0,0,512,14);
   for(let j=0;j<3;j++){
     ctx.fillStyle=['#ed8da8','#d5c885','#73aaa3'][j];
     ctx.beginPath();ctx.arc(10+8*j,7,2.2,0,PI*2);ctx.fill()
   }
   if(i===1||i===2){
     ctx.fillStyle='#20202b';ctx.fillRect(0,10,65,246);
     for(let j=0;j<7;j++){
       ctx.fillStyle=j===1?'#fb8295':'#535e70';
       ctx.fillRect(15,36+j*17,31+j,4)
     }
     // Three frames from the launch edit sit above the audio timeline.
     ctx.font='600 14px Arial';ctx.fillStyle=i===1?'#252327':'#f7f6f5';
     ctx.fillText('Fastlane   /   Launch edit',84,39);
     for(let j=0;j<3;j++){
       const x=85+j*139;
       ctx.fillStyle=['#161618','#ec3245','#ffebe5'][j];ctx.fillRect(x,52,133,104);
       ctx.fillStyle=j===2?'#17161a':'#fff';
       if(j===0){
         ctx.save();ctx.translate(x+26,86);ctx.scale(.78,.78);
         ctx.fill(new Path2D('M16 30L30 16H42Q51 16 57 11L72 1H114L105 16H61Q53 16 47 21L36 30ZM0 48L14 34H26Q35 34 41 29L53 20H92L83 35H48Q41 35 34 40L22 48Z'));
         ctx.restore()
       }else{
         ctx.font='bold 23px Arial';ctx.fillText(j===1?'Grow faster.':'Fastlane',x+(j===1?5:19),110)
       }
       ctx.fillStyle=['#718fbb','#735171','#488574'][j];ctx.fillRect(x,176,133,23);
       for(let a=0;a<32;a++){
         const h=16+10*cos(a*4.7+j)+5*cos(a*.6);
         ctx.fillRect(x+4*a,221-.5*h,2,h)
       }
     }
     ctx.fillStyle='#ff4637';ctx.fillRect(261,164,2,80)
   }else{
     for(let j=0;j<16;j++){
       const indent=21+16*(j%5);
       let x=indent;
       for(let k=0;k<4;k++){
         const w=12+89*(.5+.5*sin(17*j+k*4));
         ctx.fillStyle=['#d3c8bf','#70bfda','#e69cae','#847bb5','#505d6b'][(j+k)%5];
         ctx.fillRect(x,29+j*13,w,3.1);x+=w+8
       }
     }
     ctx.fillStyle='#121924';ctx.fillRect(372,18,140,232);
     for(let j=0;j<21;j++){
       ctx.fillStyle=j%4?'#7b8292':'#e2b272';ctx.fillRect(381,29+9*j,70+44*sin(j*13),2)
     }
   }
   ctx.restore()
 }
 const map=new T.CanvasTexture(screen);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 const points=[],uv=[];
 function pane(x,y,z,s,w,h,pattern){
   for(const [i,j] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
     points.push(x,y+(j-.5)*h,z-s*(i-.5)*w);
     uv.push((pattern%2+.01+.98*i)/2,(1-(pattern>>1)+.01+.98*j)/2)
   }
 }
 function finish(){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   root.add(new T.Mesh(geo,mat))
 }
 return {pane,finish}
}

export function workbench(T,root,paint){
 const {x,z,d,w,height:y}=bench;
 const fabric=upholstery(T,root,paint(5)),screens=displays(T,root);
 const mill=scenery(T,root,paint(1)),tools=scenery(T,root,paint(0)),frames=scenery(T,root,paint(2));
 const {box,rod}=frames;
 mill.box(x,y-.046,z,w,.092,d,0xb46d3c);
 mill.box(x,y-.018,z,w+.013,.034,d+.012,0xe0b277);
 for(const a of [-1,1]){
   const end=z+a*2.221;
   box(x,.427,end,.073,.69,.095,coal);
   box(x,.048,end,1.513,.058,.129,ink);
   box(x,.682,end,1.589,.069,.076,coal);
   for(const s of [-1,1])box(x+.679*s,.036,end,.095,.062,.066,ink);
   box(x+.426*a,.589,z,.054,.062,4.526,ink);
   for(let j=0;j<2;j++)frames.oval(x+a*.432,.649,z+.61+j*.078,.037,.067,.034,ink)
 }
 box(x,.516,z,.642,.089,4.345,coal);
 box(x,.57,z,.536,.006,4.31,ink);
 const mugColours=[0xf5ccb3,0xc17167,0x687b66,0xeece9c,0xc57453,0x9381a0];
 for(const [i,p] of deskSeats.entries()){
   const s=p.side,tx=x+s*.666,chair=p.x+s*.038,back=chair+s*.279;
   const z=p.z;
   // Oak swivel base, shell back, linen seat and the little chrome ferrule.
   for(let j=0;j<5;j++){
     const a=j*PI*.4,xx=chair+.31*cos(a),zz=z+.31*sin(a);
     rod(chair,.144,z,xx,.07,zz,.041,coal);
     frames.oval(xx,.044,zz,.041,.041,.043,ink)
   }
   box(chair,.285,z,.086,.329,.086,brass);
   fabric.cushion({x:chair,y:.457,z},0,.306,.081,.301,0,white);
   fabric.cushion({x:back,y:.781,z},PI/2,.306,.322,.086,0,i%3?ash:white);
   for(const a of [-1,1]){
     const side=z+.278*a;
     rod(chair,.455,side,chair+s*.043,.686,side,.031,brass);
     mill.box(chair,.702,side,.411,.042,.067,0x996d4c)
   }
   const displayX=x+s*.349;
   if(p.name!=='Anish'){
     box(displayX-.021*s,1.177,z,.033,.405,.711,ink);
     box(displayX-.05*s,1.18,z,.042,.22,.241,coal);
     box(displayX-.062*s,.95,z,.069,.347,.069,coal);
     box(displayX-.011*s,.789,z,.192,.022,.283,ink);
     screens.pane(displayX,1.184,z,s,.682,.355,(i+1)%4);
     // One slack cable per monitor drops behind the tray.
     rod(displayX,.821,z+.326,displayX,.816,z+.179,.009,ink);
     tools.box(tx,y+.008,z,.355,.014,.649,i%3?0x514539:0x354449);
     box(tx+.013*s,y+.037,z+.062*s,.153,.027,.372,i%2?ash:ink);
     for(let j=0;j<5;j++)box(tx+s*(j-1)*.025,y+.054,z+.063*s,.021,.007,.352,i%2?white:coal);
     frames.oval(tx+.041*s,y+.044,z-.221*s,.061,.028,.042,i%2?white:ink)
   }
   if(p.name!=='Hindie'){
     const mx=tx-.143*s,mz=z+.471*s;
     const c=mugColours[i];
     tools.oval(mx,y+.071,mz,.065,.088,.064,c);
     tools.oval(mx,y+.132,mz,.061,.011,.061,c);
     tools.oval(mx,y+.14,mz,.053,.006,.053,0x4a2f20);
     tools.oval(mx-.049*s,y+.081,mz-.046*s,.055,.044,.049,c)
   }
   if(i%2===0){
     for(let j=0;j<6;j++)tools.box(tx,y+.007+j*.006,z-.495,.199,.006,.252,j?paper:linen,0,.047*sin(j*17));
     mill.box(tx+.038,y+.047,z-.499,.011,.01,.186,0x764122,0,.37)
   }
 }
 // Clerestory sill. Leave the gap between the seats clear for Kev.
 for(let i=0;i<17;i++){
   const h=.24+.037*(i%4);
   tools.box(-6.071,1.843+h/2,-8.01+i*.041,.226,h,.039,[ink,white,brass,0xa74632,0x406964][i%5])
 }
 mill.box(-6.036,.362,-5.138,.335,.682,7.241,0x614333);
 mill.box(-6.026,.716,-5.138,.369,.038,7.263,0xb68c61);
 for(let j=0;j<10;j++){
   mill.box(-5.848,.378,-8.391+j*.716,.023,.68,.707,0x8d583e);
   frames.oval(-5.825,.581,-8.267+j*.716,.013,.013,.013,brass)
 }
 mill.finish();frames.finish();tools.finish();fabric.finish();screens.finish()
}
