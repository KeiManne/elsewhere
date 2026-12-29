import {head,bed,edgeStone,paint,handrail,tactile,post,rail} from './trackBed.js';
import {masonry,lamp,sign} from './civic.js';
import {arrival} from './tramLine.js';
import {floor} from './riverWalk.js';
const {PI,cos,sin}=Math;
const asphalt=0x4000000+0x534e49,path=0x3000000+0x958e89;
const line=paint+0xd6c9ae,iron=post+0x273a33,steel=handrail+0x928f85,black=0x242424,contact=0x544941;
const yellow=0xf4b940,tile=edgeStone+0x978d82,green=0x466856;
export const road=10.44,wire=16.36;
export function plate(T,scene,text,x,y,z,yaw,w=2.31,h=.421,bg='#1f493c',colour='#fff4da'){
 return sign(T,scene,x,y,z,w,h,yaw,(ctx,n,r)=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,n,r);ctx.fillStyle=colour;
   ctx.font='bold '+r*.592+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,n*.5,r*.522,n*.91)
 },256,[text,w,h,bg,colour].join('|'))
}
function linework(m,x,start,end,ink){
 // The two suspension wires meet at a low point between masts.
 const {bar}=m;
 for(let i=0;i<6;i++){
   const P=j=>[x,wire+.776-.553*sin(j*PI/6),start+(end-start)*j/6];
   bar(...P(i),...P(i+1),.015,ink,4);
   bar(...P(i),x,wire,P(i)[2],.016,ink,4)
 }
 bar(x,wire,start,x,wire,end,.022,ink,5)
}
// Distance-faded aerial catenary shader so thin overhead tram wires stay
// crisp up close on Princes Bridge without aliasing into dashed black bars
// across the sky from Southbank.
function overheadWire(T){
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
     attribute vec4 dye;
     varying vec3 point,ink;
     void main(){
       vec3 c=dye.rgb/255.;
       ink=mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,lessThanEqual(c,vec3(.04045)));
       vec4 wp=modelMatrix*vec4(position,1.);
       point=wp.xyz;
       gl_Position=projectionMatrix*viewMatrix*wp;
     }`,
   fragmentShader:`
     varying vec3 point,ink;
     void main(){
       float dist=distance(point,cameraPosition);
       float alpha=.86*(1.-smoothstep(38.,92.,dist));
       if(alpha<.01)discard;
       vec3 softened=mix(ink+vec3(.055,.05,.046),vec3(.24,.21,.20),smoothstep(18.,82.,dist));
       gl_FragColor=vec4(softened,alpha);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 mat.userData.byteDye=true;
 return mat
}
export function traction(m,start,count,step,cables=m){
 const {box,turn,bar}=m;
 for(let j=0;j<=count;j++){
   const z=start+j*step;
   for(const s of [-1,1]){
     const x=10.499*s;
     turn(x,road,z,[[0,.162],[.183,.181],[.675,.136],[.781,.091],[6.813,.067],[6.882,.087],[6.975,.042],[7.274,.018]],iron,8);
     const b=x-s*2.794;
     bar(x,wire+.699,z,b,wire+1.638,z,.048,iron);
     bar(x,wire+.925,z,b,wire+1.638,z,.042,iron);
     box(b,wire+1.653,z,1.244,.176,.465,iron);
     box(b,wire+1.558,z,1.139,.055,.346,lamp+0xffe4a4);
     bar(s*3.018,wire+.728,z,s*1.67,wire+.773,z,.052,steel,5);
     if(j<count)linework(cables,s*1.654,z,z+step,contact)
   }
   cables.bar(-10.525,wire+.715,z,10.525,wire+.715,z,.017,iron,4);
   cables.bar(-8.83,wire+.709,z,8.83,wire+.709,z,.027,iron,4)
 }
}
export function track(m,a,b,lane=1){
 const {box}=m;
 const len=b-a,z=(a+b)*.5;
 for(const s of [-1,1]){
   box(s*1.654,road-.024,z,3.308,.079,len,bed+0x726c62);
   for(const d of [-1,1]){
     const x=s*1.654+d*.7175;
     box(x,road+.014,z,.223,.009,len,0x2b2421);
     rail(m,x,d,a,b,road)
   }
   if(lane){
     box(s*3.32,road+.017,z,.127,.017,len,line);
     for(let j=a;j<b-2;j+=6)box(s*3.587,road+.018,j+1,.111,.014,1.829,line)
   }
 }
}

export function* roads(T,scene,mat){
 const m=masonry(T,scene,mat),{box,bar}=m;
 const cables=masonry(T,scene,overheadWire(T));
 // Road paint sits clear of both the deck and the tile bevels.
 box(0,road-.037,58,20.79,.074,518,asphalt);
 box(0,road-.049,-211.018,963,.099,20.107,asphalt);
 for(const s of [-1,1]){
   box(s*263.282,9.487,-224.398,497.036,2.023,6.406,path);
   box(s*223.498,9.377,-198.675,415.602,2.249,4.957,path);
   box(s*224,road+.032,-201.194,420,.127,.343,tile);
   box(s*224,road+.032,-221.072,420,.127,.343,tile);
   box(s*10.507,10.406,-179.653,.436,.196,41.134,tile);
   box(s*13.261,10.315,-179.653,5.197,.37,41.134,path);
   for(const z of [-204.896,-217.556]){
     for(let x=16;x<303;x+=7.332)box(s*(x+1.347),road+.021,z,2.816,.021,.133,line)
   }
   box(0,road+.02,-211+s*3.43,630,.014,.194,line);
   box(0,road+.02,-211+s*1.667,603,.017,2.946,0x4000000+0x87827c);
   for(const v of [-1,1]){
     const z=-211+s*1.67+v*.718;
     box(0,road+.036,z,641,.017,.17,black);
     box(0,road+.048,z+.031,641,.012,.069,head+0xc1c1bc);
     cables.bar(-318,wire+.06,z,236,wire+.06,z,.021,contact,4)
   }
   // Pedestrian crossings behind the stop lines on all four arms.
   for(const x of [10.468,14.662])
     for(let j=0;j<28;j++)box(x*s,road+.071,-220.733+j*.715,.231,.021,.431,line);
   for(const z of [-196.774,-200.313,-221.631,-225.65])
     for(let j=0;j<14;j++)box((.361+j*.738)*s,road+.071,z,.473,.021,.235,line);
   box(15.47*s,road+.059,-215.78-1.865*s,.363,.039,6.476,line);
   box(6.977*s,road+.015,-15.25,.138,.023,350,line);
   for(let i=0;i<44;i++)box(7.353*s,road+.015,-188.8+i*8.77,.122,.022,2.27,line);
   for(const x of [5.281,8.383]){
     const X=s*x,z=(s>0?-43.69:-181.86);
     for(let k=0;k<4;k++){
       const j=z-s*29.3*k;
       box(X,road+.015,j,.194,.019,2.854,line);
       for(const side of [-1,1])for(let row=0;row<8;row++)box(X+side*.061*row,road+.016,j+s*(1.489-row*.129),.182,.021,.172,line)
     }
   }
   // Protect the footpath. Leave the approach to the corner open.
   const x=s*10.545;
   for(let j=0;j<115;j++)box(x,10.921,-154.4+j*1.906,.055,.877,.058,iron);
   for(const h of [10.688,11.114,11.367])bar(x,h,-154.86,x,h,63.245,.029,iron,5);
   box(s*9.868,road+.014,-5,.823,.022,368,0x4000000+green);
   box(s*9.416,road+.029,-5,.081,.022,368,line)
 }
 box(-18.777,10.286,-174.25,6.436,.428,13.88,path);
 box(-17.227,10.263,-167.731,5.292,.395,2.112,path);
 box(-6.95,road+.025,-194.513,6.955,.042,.326,line);
 box(0,road+.033,-194.513,5.824,.04,.326,line);
 // Embedded rail grooves carry on through the crossing.
 for(const s of [1,-1]){
   for(const z of s>0?[-72.134,-159.838]:[-159.838]){
     for(let k=0;k<11;k++)box((3.702+k*.616)*s,road+.041,z,.374,.015,3.235,line)
   }
 }
 track(m,-218,288);
 m.finish(false);yield;
 const wires=masonry(T,scene,mat);
 traction(wires,-194.577,9,38.064,cables);
 for(const s of [-1,1]){
   for(let i=0;i<6;i++){
     const x=s*(28.821+i*38.45);
     wires.bar(x,10.5,-222.697,x,17.44,-222.697,.105,iron,6);
     cables.bar(x,17.409,-222.694,x,17.156,-199.755,.019,iron,4);
     wires.bar(x,10.5,-199.755,x,17.43,-199.755,.097,iron,6);
     for(const z of [-212.667,-209.333])cables.bar(x,17.294,z,x,16.412,z,.023,iron,4)
   }
 }
 wires.finish();cables.finish(false);yield
}

// Each direction has one departures board, repeated along the canopy.
// Keep the artwork and glass still. Only repaint when the car changes state.
function departures(T,scene,m,s){
 const north=s<0;
 function paint(c,w,h,status=''){
   c.fillStyle='#122e29';c.fillRect(0,0,w,h);
   c.fillStyle='#fbf4d4';c.fillRect(8,8,79,h-16);
   c.fillStyle='#163a2c';c.textAlign='center';c.font='bold 49px Arial';
   c.fillText('20',47,h*.5+17);
   c.textAlign='left';c.fillStyle='#fffae3';c.font='bold 43px Arial';c.fillText('Flinders Street',106,49,309);
   c.font='23px Arial';c.fillStyle='#d3e7c8';
   c.fillText(north?'To Chinatown via Town Hall':'Last stop on Swanston St',107,83,293);
   c.fillStyle='#120e09';c.fillRect(425,9,w-434,h-18);
   c.textAlign='center';c.fillStyle='#ffb949';c.font='bold 30px Arial';
   c.fillText(status||(north?'Northbound':'Southbound'),528,h*.5+10,186);
   c.fillStyle='#0a100a44';
   for(let y=12;y<h-9;y+=3)c.fillRect(425,y,w-434,1)
 }
 let panel,current='';
 for(const z of [-136.53,-117.39,-98.25]){
   m.box(5.143*s,13.079,z,.186,.821,4.671,iron);
   for(const k of [-1,1]){
     m.box(5.107*s,13.506,z+k*1.37,.123,.272,.086,steel);
     m.box(5.033*s,13.079+k*.385,z,.047,.032,4.59,steel)
   }
   if(!panel)panel=sign(T,scene,s*5.041,13.079,z,4.53,.741,-s*PI*.5,paint,640);
   else{const repeat=panel.clone();repeat.position.z=z;scene.add(repeat)}
 }
 const map=panel.material.map;
 const rawW=map.userData.logicalWidth||map.image.width,rawH=map.userData.logicalHeight||map.image.height;
 map.userData.keepCanvas=true;
 return car=>{
   const state=arrival(car,0);
   if(state===current)return;
   current=state;
   const ctx=map.image.getContext('2d');
   const sx=map.image.width/rawW,sy=map.image.height/rawH;
   ctx.save();
   if(sx!==1||sy!==1)ctx.scale(sx,sy);
   paint(ctx,rawW,rawH,state);
   ctx.restore();
   map.needsUpdate=true
 }
}

export function stop(T,scene,mat,glass){
 const m=masonry(T,scene,mat),{box,bar,turn,at}=m;
 const clear=masonry(T,scene,glass),boards=[];
 for(const s of [-1,1]){
   boards.push(departures(T,scene,m,s));
   const X=4.57*s;
   // Taper the concrete island down to the level crossing at each end.
   box(X,road+.128,-114.508,2.371,.276,71.385,path);
   for(const d of [-1,1]){
     const b=-114.508+d*35.326;
     for(let i=0;i<12;i++){
       const h=.268-.021*i;
       box(X,road+.5*h,b+d*i*.284,2.358,h,.297,tile)
     }
   }
   box(3.511*s,road+.258,-114.508,.234,.034,71.431,tactile+yellow);
   for(let j=0;j<33;j++){
     const z=-148.77+j*2.157,x=5.653*s;
     box(x,11.243,z,.05,1.105,.055,iron);
     if(j!==32){
       box(x,11.192,z+1.08,.041,.821,2.065,0x324c47);
       for(const y of [10.865,11.695])box(x,y,z+1.08,.087,.044,2.095,steel);
       box(x,11.428,z+1.08,.064,.051,2.095,yellow)
     }
   }
   for(let i=0;i<9;i++){
     const z=-139.718+i*6.38;
     box(5.197*s,12.16,z,.194,3.166,.16,iron);
     box(4.463*s,13.689,z,2.763,.181,.134,steel);
     // Galvanised feet, splice plates and safety bands on each stanchion.
     box(5.197*s,10.734,z,.369,.062,.343,iron);
     box(5.197*s,10.824,z,.262,.135,.226,steel);
     for(const y of [11.619,11.701])box(5.197*s,y,z,.2,.048,.166,yellow);
     for(const y of [12.789,13.526]){
       box(5.193*s,y,z,.221,.253,.187,steel);
       for(const dz of [-1,1])box(5.171*s,y,z+.101*dz,.073,.055,.031,iron)
     }
     bar(5.213*s,12.813,z,3.22*s,13.68,z,.061,steel,6);
     if(i<8){
       box(4.546*s,13.728,z+3.19,2.62,.128,6.392,0x678078);
       box(5.828*s,13.78,z+3.19,.228,.434,6.394,green);
       box(3.246*s,13.679,z+3.19,.092,.17,6.38,iron);
       box(3.246*s,13.631,z+3.19,.145,.026,6.38,steel);
       box(4.023*s,13.618,z+3.19,.297,.141,4.276,iron);
       box(4.023*s,13.567,z+3.19,.22,.092,4.159,lamp+0xfff7d8);
       for(const d of [1.129,3.19,5.251])box(4.023*s,13.582,z+d,.291,.137,.044,steel);
       clear.face([5.318*s,10.975,z+.06],[5.318*s,10.975,z+6.32],[5.318*s,13.485,z+6.32],[5.318*s,13.485,z+.06],0);
       for(let k=0;k<=4;k++){
         const key=z+k*1.595;
         box(5.318*s,12.23,key,.111,2.598,.048,iron);
         for(const y of [11.05,13.284])box(5.31*s,y,key,.147,.053,.158,steel)
       }
       for(const y of [10.962,13.49])box(5.318*s,y,z+3.19,.121,.062,6.38,iron);
       for(let k=0;k<12;k++)box(5.318*s,11.877,z+.265+k*.531,.016,.032,.34,0xfff5de);
       bar(5.138*s,11.65,z+.089,5.138*s,11.65,z+6.291,.034,steel,8);
       for(const k of [.113,3.19,6.267])bar(5.135*s,11.65,z+k,5.335*s,11.65,z+k,.028,iron,6);
       box(5.416*s,12.577,z+3.19,.127,.087,6.375,iron);
       box(5.412*s,12.374,z+3.19,.119,.041,6.375,green)
     }
     if(i<8&&i%3===0){
       const u=z+2.98;
       box(5.534*s,12.264,u,.278,1.917,1.468,iron);
       sign(T,scene,5.688*s,12.264,u,1.302,1.762,PI*s*.5,(c,w,h)=>{
         const cream='#ffeabe';
         c.fillStyle=['#a53b27','#22606a','#304233'][i/3];c.fillRect(0,0,w,h);
         c.fillStyle=cream;c.textAlign='center';
         c.font='bold 37px Georgia';c.fillText(['Late shows','River ferry','Town Hall'][i/3],w*.5,51);
         c.font='16px Arial';c.fillText(['EVERY FRIDAY','SOUTHBANK','LUNCHTIME RECITALS'][i/3],w*.5,h-28);
         for(let j=0;j<6;j++){
           c.lineWidth=6;c.strokeStyle=cream;c.beginPath();
           c.arc(.5*w,.54*h,19+j*13,Math.PI*j*.36,Math.PI*(1.37+j*.36));c.stroke()
         }
       },256,'Flinders poster '+i)
     }
     if(i%3===1)plate(T,scene,'Flinders Street Station',s*5.974,13.822,z+3.17,PI*s*.5,4.712,.396);
     if(i===1||i===4){
       box(5.559*s,12.046,z+2,.412,2.508,1.534,black);
       plate(T,scene,i===1?'Flinders St':'Swanston St',s*5.789,12.053,z+2,PI*s*.5,1.457,.558,'#284334')
     }
   }
 }
 m.finish();clear.finish(false);
 return fleet=>{for(const car of fleet)boards[car.s<0?0:1](car)}
}
