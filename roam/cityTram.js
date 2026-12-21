import {head,edgeStone,paint,post,handrail} from './trackBed.js';
import {masonry,lamp,sign} from './civic.js';
import {track,traction,plate,road} from './swanston.js';
import {junctions,northMast,interval} from './tramStreets.js';
import {stops} from './tramLine.js';

const {PI,abs}=Math;
const stone=0x3000000+0x968e87,kerb=edgeStone+0x9f9485,stripe=paint+0xe3d6bd;
const pavement=0x4000000+0x534e49,yellow=0xf3b637;
const gum=post+0x14392e,lime=0x74b941,metal=handrail+0x4a4d48,skin=head+0xc1c1bc,night=0x203932;
const edge=3.33;
function raised(m,z,side){
 // Match streetLevel's sloping shoulders and the two ramps at each end.
 const {at,face,box}=m;
 at(0,road+.266,z,0);
 const p=(u,v)=>[side*u,-.206*Math.max(0,(abs(v)-19.442)/3.17,(u-6.246)/3.291),v];
 function flat(a,b,u,v,ink){
   const l=side===1?a:b,r=side===1?b:a;
   face(p(l,v),p(r,v),p(r,u),p(l,u),ink)
 }
 for(const [a,b] of [[-22.612,-19.442],[-19.442,19.442],[19.442,22.612]]){
   for(const [w,r] of [[edge,3.454],[3.454,3.828],[3.828,6.246]])
     flat(w,r,a,b,w===edge?kerb:w===3.454?yellow:stone);
   const A=p(edge,a),B=p(edge,b);
   const l=side<0?A:B,r=side<0?B:A;
   face(l,r,[r[0],-.241,r[2]],[l[0],-.241,l[2]],kerb);
   if(a===-19.442)flat(6.246,9.537,a,b,stone);
   else{
     const from=a>0?a:b,to=a>0?b:a;
     face(p(6.246,from),p(9.537,from),p(9.537,to),null,stone);
     face(p(6.246,from),p(9.537,to),p(6.246,to),null,stone)
   }
 }
 // Tactile paving breaks around the blue accessibility marker.
 for(let k=-46;k<=46;k++)box(3.611*side,.003,k*.41,.318,.009,.019,0xb77d2a);
 box(3.987*side,.008,2.432,.594,.012,1.85,0x186f85);
 box(3.98*side,.016,2.42,.409,.014,.134,stripe)
}

function shelter(T,scene,m,panes,s,j){
 const {z,name}=stops[j];
 raised(m,z,s);
 const {at,box,bar}=m;
 at(5.58*s,10.706,z,-s*PI*.5);
 panes.at(5.58*s,10.706,z,-s*PI*.5);
 for(let i=-3;i<=3;i++){
   const x=i*2.499;
   box(x,1.504,0,.086,3.03,.119,metal);
   box(x,2.992,.863,.106,.122,2.745,metal);
   bar(x,2.361,.011,x,2.969,1.481,.038,metal,5);
   if(i===3)continue;
   panes.face([x+.04,.107,0],[x+2.459,.107,0],[x+2.459,2.39,0],[x+.04,2.39,0],0);
   box(x+1.249,.946,.039,2.421,.051,.033,skin);
   box(x+1.249,3.062,.864,2.503,.089,2.784,0x38635b);
   box(x+1.249,2.981,.787,1.896,.047,.172,lamp+0xffedc7);
   if(i===2||i===-3){
     box(x+1.254,1.32,.051,1.361,2.294,.167,night);
     sign(T,scene,s*5.431,12.021,z+s*(x+1.254),1.239,2.164,-s*PI*.5,(c,w,h)=>{
       c.fillStyle=j===1?'#933431':'#22433d';c.fillRect(0,0,w,h);
       c.fillStyle='#ffdfae';c.font='bold 30px Georgia';c.textAlign='center';
       c.fillText(name,w*.5,63,w-21);
       c.font='18px Georgia';c.fillText(j===1?'Organ recitals':'Little Bourke St',w*.5,96);
       c.strokeStyle='#e3ae79';c.lineWidth=3;
       for(let k=0;k<23;k++){
         const x=20+k*9.77;
         c.beginPath();c.moveTo(x,h-36);
         c.lineTo(x,h-183-99*Math.cos(.515*k));c.stroke()
       }
     },256,'Swanston poster '+j)
   }
 }
 box(0,3.085,2.216,15.093,.348,.099,gum);
 box(0,2.842,2.225,15.088,.13,.097,lime);
 for(const d of [-1,1]){
   box(d*7.5,3.082,.853,.124,.347,2.846,gum);
   plate(T,scene,name,5.58*s-s*.863,13.797,z+d*7.571,d===1?0:PI,2.727,.328,'#173c35')
 }
 plate(T,scene,name,3.302*s,13.81,z,-s*PI*.5,4.16,.336,'#173c35');
 box(0,1.924,.045,3.23,.56,.103,night);
 // The doors frame the centre of this board, even on a portrait screen.
 const next=stops[j-s];
 sign(T,scene,5.475*s,12.63,z,3.121,.456,-s*PI*.5,(c,w,h)=>{
   c.fillStyle='#122e29';c.fillRect(0,0,w,h);
   c.fillStyle='#fbf4d4';c.fillRect(7,7,81,h-14);
   c.textAlign='center';c.textBaseline='middle';c.font='bold 30px Arial';
   c.fillStyle='#163a2c';c.fillText('20',47,h*.39);
   c.font='bold 11px Arial';c.fillText(s<0?'Northbound':'Southbound',47,h*.745);
   c.fillStyle='#fffae3';c.font='bold 34px Arial';c.fillText(name,194,h*.52,163);
   c.fillStyle='#100f0a';c.fillRect(w-148,7,141,h-14);
   c.fillStyle='#ffb949';c.font='bold 17px Arial';
   if(next){
     c.fillText('Next',w-77,h*.35);
     c.fillText(next.name,w-77,h*.68,130)
   }else c.fillText('Last stop',w-77,h*.52)
 },448)
 at(0,0,0)
}

function cross(T,scene,m,z,h,name){
 const {box,bar}=m;
 box(0,road-.027,z,550,.084,h*2,pavement);
 for(const s of [-1,1]){
   for(const side of [-1,1]){
     box(side*64,road+.023,z+h*s,121, .103,.249,kerb);
     for(let i=0;i<15;i++)box(side*6.579,road+.027,z+s*(i+.5)*h/15,1.745,.011,.125,stripe);
     if(h<10)continue;
     const x=9.647*side,k=z+(h+.577)*s;
     bar(x,road,k,x,14.822,k,.082,gum,8);
     box(x,13.12,k,.338,.957,.338,night);
     for(let b=0;b<3;b++){
       bar(x,13.42-.292*b,k,x,13.42-.292*b,k-s*.279,.117,night,7);
       bar(x,13.42-.292*b,k-s*.278,x,13.42-.292*b,k-s*.285,.095,b===2?lamp+0x47cd90:0x291d19,7)
     }
   }
   if(h>10){
     for(const d of [-1,1]){
       box(0,road+.025,z+1.528*s+.732*d,330,.023,.186,night);
       box(0,road+.039,z+1.528*s+.732*d,330,.011,.061,skin)
     }
     box(0,road+.031,z+(h-1.875)*s,236,.012,.091,stripe);
     box(0,road+.014,z+(h-1.081)*s,232,.023,1.349,0x4000000+0x4d6957)
   }
   const x=10.248*s,k=z+(h+.815)*s;
   plate(T,scene,name,x,14.574,k,s>0?0:PI,2.441,.417);
   bar(x,road,k,x,14.83,k,.046,gum,6);
   box(x,14.572,k-s*.044,2.483,.482,.058,night)
 }
}

export function* cityTram(T,scene,mat,glass){
 const m=masonry(T,scene,mat);
 track(m,-1056,-218,0);
 for(const s of [-1,1]){
   let far=-221.176;
   for(const [z,h] of [...junctions,[-1059,0]]){
     const near=z+h;
     m.box(10.896*s,10.414,(far+near)*.5,15.078,.172,far-near,stone);
     m.box(3.348*s,10.464,(far+near)*.5,.161,.071,far-near,kerb);
     far=z-h
   }
 }
 for(const j of junctions)cross(T,scene,m,...j);
 m.finish(false);
 yield;
 for(let i=0;i<3;i++){
   const wires=masonry(T,scene,mat);
   traction(wires,northMast-(i*8+8)*interval,8,interval);
   wires.finish(false);
   yield
 }
 for(const j of [1,2]){
   const pair=masonry(T,scene,mat),panes=masonry(T,scene,glass);
   for(const s of [-1,1])shelter(T,scene,pair,panes,s,j);
   pair.finish();panes.finish(false);yield
 }
}
