import {coastalBlimp} from './placements.js';
import {human} from './cityPeople.js';
import {waterline} from './waterline.js';
// Port Nami's waterfront is built from a handful of instanced primitives.
// All dimensions are metres. The timber pier sits just above the water.
const {PI,sin,cos,hypot,atan2,abs,min,max}=Math;
export function scenery(T,root,finishMaterial){
 const d=new T.Object3D(),tint=new T.Color(),pieces=new Map();
 function add(kind,x,y,z,w,h,l,c,rz=0,ry=0,rx=0){
   d.rotation.set(rx,ry,rz,'YXZ');d.position.set(x,y,z);d.scale.set(w,h,l);d.updateMatrix();
   if(!pieces.has(kind))pieces.set(kind,[]);
   pieces.get(kind).push([d.matrix.clone(),c])
 }
 const box=(...a)=>add('block',...a),dot=(x,y,z,r,c)=>add('ball',x,y,z,r,r,r,c);
 function rod(x,y,z,u,v,w,r,c){
   const a=u-x,b=v-y,e=w-z;
   add('block',x+a/2,y+b/2,z+e/2,r,r,hypot(a,b,e),c,0,atan2(a,e),-atan2(b,hypot(a,e)))
 }
 function sign(x,y,z,w,h,label,bg,fg,yaw=0,script=false){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='#000';ctx.fillRect(0,0,768,192);ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.shadowColor=ctx.strokeStyle='#fff';ctx.shadowBlur=14;ctx.lineWidth=4;ctx.strokeRect(11,11,746,170);
   // Paint the wayfinding mark ourselves. Looking up a fallback font for
   // a single arrow stalled the first drive, and changed its weight by OS.
   const arrow=label.match(/[←→↑]/)?.[0],left=arrow==='←';
   ctx.fillStyle='#fff';ctx.font=script?'italic bold 129px Georgia':'bold 116px monospace';
   ctx.fillText(arrow?label.replace(arrow,'').trim():label,arrow?(left?452:316):384,101,arrow?536:695);
   if(arrow){
     ctx.translate(left?119:649,96);ctx.rotate(left?PI:arrow==='↑'?-PI/2:0);
     ctx.beginPath();ctx.moveTo(-54,-11);ctx.lineTo(18,-11);ctx.lineTo(-6,-36);ctx.lineTo(9,-51);
     ctx.lineTo(59,0);ctx.lineTo(9,51);ctx.lineTo(-6,36);ctx.lineTo(18,11);ctx.lineTo(-54,11);ctx.fill()
   }
   // Each board has two inks. One coverage channel keeps the fine
   // lettering without uploading four copies of the same mask.
   const map=new T.CanvasTexture(canvas);map.format=T.RedFormat;map.anisotropy=4;
   const paint=new T.MeshBasicMaterial({map,toneMapped:false});
   paint.onBeforeCompile=s=>{
     s.uniforms.paper={value:new T.Color(bg).convertLinearToSRGB()};
     s.uniforms.ink={value:new T.Color(fg).convertLinearToSRGB()};
     s.fragmentShader='uniform vec3 paper,ink;\n'+s.fragmentShader.replace('#include <map_fragment>',
       'diffuseColor=sRGBTransferEOTF(vec4(mix(paper,ink,texture2D(map,vMapUv).r),1.));')
   };
   const panel=new T.Mesh(new T.PlaneGeometry(w,h),paint);
   panel.position.set(x,y,z);panel.rotation.y=yaw;root.add(panel)
 }
 function finish(receive=false){
   const material=finishMaterial||new T.MeshBasicMaterial({toneMapped:false});
   for(const [kind,list] of pieces){
     const geo=kind==='ball'?new T.SphereGeometry(1,7,5):new T.BoxGeometry();
     const mesh=new T.InstancedMesh(geo,material,list.length);
     list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(c))});
     mesh.receiveShadow=receive;root.add(mesh)
   }
 }
 return {box,rod,dot,sign,finish,oval:(...a)=>add('ball',...a)}
}
// Six weathered boards share a repeatable grain. Different tint and phase
// per plank keep the knots from lining up across the pier.
function pierWood(T){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
 const pen=canvas.getContext('2d');
 let state=104;
 function roll(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 pen.fillStyle='#e2dfd3';pen.fillRect(0,0,1024,384);
 for(let b=0;b<6;b++){
   const x=roll()*874+75,y=b*64+18+roll()*25;
   for(let j=0;j<165;j++){
     const y0=b*64+roll()*64;
     pen.beginPath();
     const frequency=PI*2*(1+Math.floor(roll()*4))/1024;
     for(let u=0;u<=1024;u+=8){
       const curve=Math.exp(-(((u-x)/51)**2))*(y0-y)*.6;
       pen.lineTo(u,y0+curve+sin(u*frequency)+.58*roll())
     }
     pen.strokeStyle=j%3?'#684c3c35':'#fff8dc72';pen.lineWidth=.33+1.24*roll();pen.stroke()
   }
   for(let j=0;j<6;j++){
     pen.beginPath();pen.ellipse(x,y,2+4*j,1+j*.94,0,0,2*PI);pen.strokeStyle='#462f235a';pen.stroke()
   }
   for(const side of [-1,1]){
     pen.fillStyle='#33231688';pen.fillRect(0,b*64+(side===1?62:0),1024,2);
     for(let u=54;u<1024;u+=216){
       pen.beginPath();pen.arc(u,b*64+32+side*18,2.6,0,PI*2);
       pen.fillStyle='#2d211b';pen.fill();pen.fillStyle='#fff9d1';pen.fillRect(u-1,b*64+30+side*18,2,1)
     }
   }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping;
 const wood=new T.MeshStandardMaterial({map,roughness:.84});
 wood.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     vec3 plank=(instanceMatrix*vec4(position,1.)).xyz;
     float row=round((instanceMatrix[3].z+20.91)/.425);
     vMapUv=vec2(plank.x/6.+fract(row*.617),(row+position.z+.5)/6.);
   `)
 };
 return wood
}

export const shopDoor={x:5.05,z:-6.45},queue={x:-17,z:-9};
// The two loading bays leave a strip of footpath clear to the glass doors.
// Taper the ends back towards the shopfront so a tyre can slide onto the lane.
const loadingBays=[[-14,1],[-53,-29]];
function kerbEdge(z){
 for(const [a,b] of loadingBays)if(z>=a&&z<=b)return 4.16+.285*max(0,4-min(z-a,b-z));
 return Infinity
}
export function promenade(T,scene,blocked,trunk){
 const {box,rod,dot,sign,finish,oval}=scenery(T,scene);
 const ink=0x271530,peach=0xff9c59,lemon=0xffdf8d,red=0xff5651,ice=0x73f4eb,brass=0x84464b;
 const palette=[lemon,red,ice,0xff8cc9];
 // The old pier now meets the seafront along a continuous timber deck.
 const north=(x,z)=>x>=-32.3&&x<=-7.6&&abs(z+59)<4.62;
 const deck=(x,z)=>x>=-32.3&&x<=-7.6&&(z>=-21&&z<23.45||north(x,z));
 for(const [a,b] of loadingBays)for(let z=a;z<b;z++){
   const first=kerbEdge(z),last=kerbEdge(z+1),x=(first+last)*.5;
   const length=hypot(1,last-first),yaw=atan2(last-first,1);
   box(x+.084,.041,z+.5,.175,.094,length-.012,z%3===0?0x916958:0xb89577,0,yaw);
   box(x+.079,.087,z+.5,.156,.018,length-.006,z%5?0xdad1b5:0xdaa854,0,yaw);
   if(z%2)box(x-.006,.057,z+.49,.015,.054,.19,0xe8ad51,0,yaw)
 }
 function collision(x,z,vehicle){
   if(vehicle&&x>4.16&&x<5.62&&x>kerbEdge(z))return true;
   if(trunk?.(x,z))return true;
   if(x< -8&&((z>=24&&z<69)||(z<=-22&&z>=-54))){
     return x<waterline(z)+.76||obstacles.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)
   }
   // Gate posts, the windbreak and both rows of seats are solid.
   if(x< -22&&x> -33)for(const centre of [-59,19]){
     const d=abs(z-centre);
     if(d<4.84&&(x< -31.55&&d>1.37||x> -29.04&&x< -22.75&&d>2.92&&d<4.6))return true
   }
   if(north(x,z))return false;
   if(!deck(x,z))return blocked(x,z);
   return (x< -24.5&&z>-2.4&&z<12.5)||(x< -20.9&&z<-12.9)
 }
 const timber=scenery(T,scene,pierWood(T));
 for(let i=0;i<105;i++){
   const z=-20.91+i*.425;
   timber.box(-20.4,.003,z,24.55,.049,.416,[0xaa8170,0x9a7464,0x986f66,0x806051,0x936b5c][i%5]);
   for(let k=0;k<3;k++)box(-28+k*7+(i%3)*1.52,.031,z,.025,.007,.405,0x3a2239)
 }
 for(let i=0;i<24;i++){
   timber.box(-20.41,.003,-63.89+i*.425,24.92,.049,.416,[0x986e51,0xa7876d,0x986f66,0x9a7863][i%4])
 }
 // Paired timber piles tie the deck to the tide line. Keel rubbers
 // sit on the outer face, below the lights and clear of the gangways.
 for(const [a,b,n] of [[-63.99,-53.95,4],[-21.09,23.56,15]]){
   timber.box(-32.59,-.139,(a+b)*.5,.25,.311,b-a,0x432b20);
   for(let i=0;i<=n;i++){
     const z=a+(b-a)*i/n;
     if(abs(z+59)<1.52||abs(z-19)<1.52)continue;
     const h=i%2?.51:.79;
     timber.box(-32.813,h*.5-.25,z,.311,h+.5,.39,0x6b4c37);
     timber.box(-32.813,h,z,.319,.066,.399,0xbbb39c);
     box(-33.012,.127,z,.157,.78,.318,0x231d1c);
     box(-32.86,h*.73,z,.422,.062,.454,0x493930)
   }
 }
 timber.finish(true);
 for(const z of [-20.86,23.44])for(let i=0;i<12;i++){
   const x=-32.31+2*i;
   box(x,.6,z,.117,1.2,.117,ink);dot(x,1.19,z,.089,lemon);
   for(const y of [.33,.93])box(x+1,y,z,2,.075,.06,ink)
 }
 for(const x of [-32.16,-12.55])for(let i=0;i<6;i++){
   const z=-20.84+i*7.35;
   if(x< -30&&i!==5)box(x,.44,z+3.68,.091,.75,7.4,ink);
   box(x,2.44,z,.137,4.86,.137,ink);dot(x,4.94,z,.14,peach);
   for(let j=0;j<10;j++){
     const a=j/10,b=(j+1)/10,h=n=>4.72-sin(n*PI)*.85;
     rod(x,h(a),z+a*7.35,x,h(b),z+b*7.35,.035,ink);
     dot(x,h(a)-.13,z+a*7.35,.084,j%3?lemon:red)
   }
 }
 // Hard-packed sand connects two sides of the pier. The office lane runs
 // between rows of marked parking bays, with open curb cuts on both ends.
 const obstacles=[];
 function solid(x,z,w,d){obstacles.push([x,z,w*.5,d*.5])}
 for(const x of [-21.6,-8.86]){
   for(let k=0;k<7;k++){
     const z=33.48+k*2.96;
     box(x,.056,z,.21,.116,1.97,0xe9c275)
   }
   for(const z of [32.7,52.4]){
     box(x,.363,z,.52,.71,.52,0x948779);box(x,3.21,z,.116,5.69,.116,0x343537);
     for(const s of [-1,1]){
       box(x+.358*s,6,z,.78,.119,.24,0x494442);
       box(x+.44*s,5.92,z,.51,.036,.22,0xf4d398)
     }
   }
 }
 // Lifeguard towers have shadowed louvres, railings, a ramp and flags.
 for(const [x,z,id] of [[-29,45,'07'],[-30,-39,'12']]){
   solid(x,z,4.48,3.77);
   for(const s of [-1,1])for(const k of [-1,1]){
     box(x+s*1.662,.856,z+k*1.39,.207,1.72,.207,0x937459);
     rod(x+s*1.66,.11,z+k*1.39,x-s*1.66,1.68,z+k*1.39,.104,0x9b7759)
   }
   box(x,1.72,z,4.48,.183,3.77,0xeac592);
   box(x-.42,2.471,z,2.91,1.4,3.11,0x54858b);
   box(x-.42,3.402,z,2.987,.716,3.166,0x273a43);
   box(x-.42,3.803,z,3.761,.254,3.73,0xffe1b9,.086);
   for(let i=0;i<14;i++)box(x+1.039,2.421,z-1.5+i*.233,.069,1.24,.054,0x679ea5);
   for(let i=-1;i<2;i++)box(x+1.113,3.453,z+1.373*i,.062,.832,.079,0xffdbad);
   sign(x+1.118,2.561,z,1.921,.476,'LIFEGUARD  '+id,'#23545b','#ffeecb',PI/2);
   box(x+.701,4.93,z-1,.062,2.554,.062,ink);
   box(x+1.29,5.76,z-1,1.23,.672,.044,red,-.096);
   box(x+2.769,.872,z,3.302,.146,1.4,0xb88c67,-.555);
   for(const s of [-1,1])rod(x+1.494,2.46,z+s*.697,x+4.214,.72,z+s*.697,.071,0x875741)
 }
 for(const [x,z] of [[-34,-44],[-24,-35],[-34,34],[-29,54]]){
   for(const [j,c] of [0xf85930,0x498791,0xe2a34b].entries()){
     const a=x+j*2.35,b=z+(j%2)*2.61;
     box(a,1.056,b,.046,2.11,.046,0xcfb78b);
     for(let k=0;k<8;k++){
       const u=k*PI/8;box(a,1.922,b,2.1,.076,.259,k%2?0xffefd2:c,0,u)
     }
     dot(a,2.011,b,.219,c);box(a+.15,.049,b+.276,1.09,.045,1.823,c,0,j*.61)
   }
 }
 solid(-32,-30.0,8.05,.12);
 solid(-27,-29,6.72,6.72);
 for(const x of [-36,-28])box(x,1.13,-30,.081,2.26,.081,ink);
 for(let i=0;i<8;i++)box(-32,1.453+i*.111,-30,8,.025,.014,i===7?0xffdb97:ink);
 for(let i=0;i<59;i++)box(-36+i*.138,1.818,-30,.019,.779,.019,ink);
 for(const z of [-52,-23,27,39]){
   box(-7.03,2.168,z,.116,4.34,.116,0x473434);
   for(const s of [-1,1])sign(-7.03,3.516,z+.066*s,3.592,.938,s>0?'← BEACH':'BEACH →','#17464a','#fff4d5',s>0?0:PI)
 }
 // The beach turns right at the south end of the pier. The garage is ahead.
 box(-7.03,2.667,27,3.03,.665,.147,0x952b22);
 sign(-7.03,2.667,26.918,2.98,.626,'Lucky’s Garage  ↑','#a02d21','#ffde9a',PI,true);
 // Two late-night concessions with striped canopies, warm lamps and
 // small, lettered menu boards facing out along the promenade.
 const vendors=[];
 for(let i=0;i<2;i++){
   const z=1.23+i*7.7;
   box(-28.35,1.47,z,6.36,2.96,6.7,ink);box(-25.12,1.66,z,.14,1.58,5.96,i?0xd65d3d:0x388483);
   box(-24.97,1.02,z,.54,.174,6.33,lemon);
   for(let j=0;j<14;j++){
     const u=z-3.16+j*.485;
     box(-24.97,3.02,u,2.24,.12,.489,j%2?lemon:i?red:0x4e908d,.164);
     box(-23.89,2.97,u,.11,.36,.489,j%2?lemon:i?red:0x4e908d);
     dot(-24.93,2.58,u,.073,peach)
   }
   const vendor=human(T,i?'vendor':5,false);vendors.push(vendor);scene.add(vendor.root);
   vendor.root.position.set(-24.808,.274,z);vendor.root.rotation.y=-PI/2;
   box(-24.797,.168,z,.65,.285,1.61,ink);
   box(-24.791,.52,z,.839,.988,2.081,i?red:0x275753);
   for(let j=-5;j<=5;j++)box(-24.361,.555,z+.186*j,.037,.879,.15,j%2?lemon:i?red:0x4e908d);
   box(-24.631,1.06,z,.831,.17,2.163,i?red:ice);
   box(-24.491,1.192,z+.771,.304,.137,.369,ink);
   box(-24.614,1.318,z+.771,.12,.219,.328,ink,0,0,.2);
   box(-24.531,1.324,z+.771,.061,.111,.267,ice);
   for(const s of [-1,1]){
     box(-24.77,1.874,z+1.127*s,.128,1.936,.128,brass);
     box(-24.931,.527,z+1.127*s,.542,1.064,.244,ink);
     dot(-24.717,2.35,z+1.127*s,.216,lemon)
   }
   // The serving shelf is behind the counter, clear of the walking route.
   for(const s of [-1,1]){
     const side=z+s*2.077;
     box(-25.044,1.776,side,.076,1.295,1.668,0x281e27);
     for(const h of [1.118,2.403])box(-24.968,h,side,.228,.072,1.781,brass);
     for(const end of [-1,1]){
       box(-24.951,1.764,side+end*.844,.223,1.311,.069,brass);
       rod(-25.04,2.33,side+end*.81,-24.015,2.82,side+end*.81,.045,brass)
     }
     if(!i){
       for(let j=-1;j<=1;j++){
         const u=side+.447*j;
         oval(-24.898,1.745,u,.062,.589,.213,[ice,0xf9764f,lemon][(j+s+3)%3],0,0,-.087);
         box(-24.837,1.743,u,.01,1.107,.033,0xfff6d9,0,0,-.087)
       }
       for(const h of [1.389,2.091])box(-24.794,h,side,.061,.043,1.761,brass)
     }else{
       box(-24.888,1.732,side,.32,1.141,1.429,0xd0cdc0);
       box(-24.694,1.602,side,.117,.649,1.287,ink);
       for(let j=-1;j<=1;j++){
         const u=side+.389*j;
         dot(-24.632,2.119,u,.117,[0xffdfaa,0xef8c76,0x85462e][j+1]);
         rod(-24.574,1.711,u,-24.474,1.938,u,.051,lemon);
         box(-24.619,1.636,u,.208,.121,.124,0xcfb395);
         box(-24.544,1.301,u,.321,.047,.301,0x8f8471)
       }
     }
   }
   box(-24.176,3.746,z,.183,.98,5.862,brass);
   for(const side of [-1,1])box(-24.266,3.276,z+side*2.316,.12,.517,.119,brass);
   sign(-24.066,3.748,z,5.747,.915,i?'SOFT SERVE':'SURF RENTAL','#482138',i?'#ffca74':'#91ffeb',PI/2)
 }
 // Build a lit truss and two independent rings around a fixed axle.
 const mount=new T.Group();mount.position.set(-21.46,11.8,-13.92);mount.rotation.y=.69;scene.add(mount);
 const base=scenery(T,mount),rotor=new T.Group();mount.add(rotor);
 const ring=scenery(T,rotor),R=9.65,N=18,step=PI*2/N;
 for(const face of [-1,1]){
   for(const side of [-1,1]){
     base.rod(side*5.2,-11.72,face*2.52,0,.01,face*1.15,.52,ink);
     base.rod(side*5.2,-11.72,face*2.81,0,.02,face*1.47,.078,peach)
   }
   base.rod(-3.21,-7.05,face*2.04,3.21,-7.05,face*2.04,.25,brass);
   base.rod(0,0,0,0,0,face*2.65,1.57,brass);base.dot(0,0,face*2.65,1.04,lemon);
   for(let j=0;j<72;j++){
     const a=j*step/4,b=a+step/4,z=face*1.02;
     for(const radius of [R,R-.67])ring.rod(cos(a)*radius,sin(a)*radius,z,cos(b)*radius,sin(b)*radius,z,.116,radius===R?lemon:0xef5c64);
     ring.rod(cos(a)*R,sin(a)*R,z,cos(b)*(R-.67),sin(b)*(R-.67),z,.091,brass);
     ring.dot(cos(a)*R,sin(a)*R,z,.156,palette[Math.floor(j/6)%4]);
     if(j%4===0){
       for(const offset of [-.09,.09])ring.rod(0,0,z,(R-.68)*cos(a+offset),(R-.68)*sin(a+offset),z,.066,brass);
       for(let n=2;n<=8;n++)ring.dot(cos(a+.09)*n,sin(a+.09)*n,z,.092,palette[Math.floor(j/4+n/4)%4])
     }
   }
 }
 ring.finish();base.finish();
 const pods=[];
 for(let i=0;i<N;i++){
   const node=new T.Group(),pod=scenery(T,node);mount.add(node);pods.push(node);
   const col=palette[i%4];
   pod.box(0,-.86,0,1.8,.75,1.82,col);pod.box(0,-1.19,0,1.86,.12,1.89,ink);
   pod.box(0,-.45,0,1.837,.074,1.878,lemon);pod.box(0,.71,0,2.15,.18,2.2,col);
   for(const x of [-.791,.791])for(const z of [-.838,.838])pod.box(x,.17,z,.076,1.24,.076,ink);
   pod.box(0,0,0,.13,.13,2.28,brass);pod.finish()
 }
 const qx=queue.x,qz=queue.z,angle=.69;
 for(const s of [-1,1])box(qx+cos(angle)*2.4*s,1.69,qz-sin(angle)*2.4*s,.131,3.39,.131,ink);
 sign(qx,3.51,qz,5.27,1.17,'Pacific Wheel','#5b1939','#ffc168',angle,true);
 for(let j=-12;j<=12;j++)dot(qx+cos(angle)*.211*j,4.2,qz-sin(angle)*.211*j,.083,j%2?red:lemon);
 // The south gate shows the dunes beyond the town boundary. Its east
 // and west pillars stay clear of both traffic lanes and the footpaths.
 for(const s of [-1,1]){
   box(5.04*s,3.45,63.41,.56,6.92,.99,ink);
   box(4.819*s,3.45,62.88,.095,6.69,.087,lemon);
   box(5.04*s,.77,63.41,.84,1.54,1.31,brass);
   box(5.04*s,6.94,63.41,.96,.089,1.61,peach);
   dot(5.04*s,7.218,63.41,.174,red);
   for(let i=0;i<4;i++)box(5.04*s,.38+i*.281,62.738,.714,.109,.045,lemon,.21*s);
 }
 box(0,5.988,63.41,10.298,1.647,1.08,ink);
 box(0,5.109,63.41,10.298,.115,1.12,peach);
 sign(0,5.99,62.841,8.91,1.465,'D U N E S   ↑','#432333','#ffce7b',PI);
 sign(0,5.99,63.987,8.91,1.465,'P O R T   N A M I','#482742','#8af7da');
 finish();
 const blimp=coastalBlimp(T,scene);
 let angleNow=0,seat=0,clock=0;
 function board(){seat=Math.round((-PI/2-angleNow)/step)}
 function update(dt,reduced,riding){
   blimp?.(dt,reduced);
   if(!reduced)angleNow=(angleNow+dt*(riding?PI/10:.183))%(2*PI);
   rotor.rotation.z=angleNow;
   if(!reduced)clock+=dt;
   vendors.forEach((v,i)=>v.update(dt,clock,0,.46*sin(clock*.77+i),reduced?0:max(0,sin(.8*clock+i)*3-2)));

   pods.forEach((pod,i)=>{
     const a=angleNow+i*step;pod.position.set(cos(a)*R,sin(a)*R,0)
   })
 }
 function ride(camera,reduced,look,pitch){
   const a=reduced?PI/2:angleNow+seat*step;
   const x=cos(a)*R,z=3.65;
   camera.position.set(mount.position.x+x*cos(angle)+z*sin(angle),11.77+sin(a)*R,mount.position.z-x*sin(angle)+z*cos(angle));
   camera.rotation.set(pitch-.056-.108*(1+sin(a)),look-1.063+.854*sin(a),0,'YXZ')
 }
 return {collision,update,board,ride,deck}
}
