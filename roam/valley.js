import {hunt} from './hunt.js';
import {mountKeepsake} from './keepsakeProp.js';
import {equipment} from './valleyTools.js';
import {trail,trauma} from './valleyLife.js';
import {meals,weapons,instruction} from './provisions.js';
import {pitHead} from './mine.js';
import {B,depth,pigments,minerals,decorateTiles,digSeams,landings,stopAt} from './seams.js';
import {decal} from './placements.js';
import {workshop} from './valleyPack.js';
import {quarry} from './valleyDig.js';
import {creatures,keeperMark} from './grove.js';
import {carpenter,bench} from './joiner.js';
import {garden} from './valleyGarden.js';
import {daylight} from './valleyLight.js';
import {range} from './valleyRange.js';
import {streetPlate} from './streetPlate.js';
import alpine from './surfaces/alpine.webp';
import {underBridge} from './valeWater.js';
import {stream} from './valleyStream.js';
import {EXTRA,EXTRA_COLOURS,isPlaceable,tileSlot,extraName,extraInstruction,paintExtraTiles,ringChime} from './valleyCraft.js';
import {chunkMesher} from './valleyChunk.js';
import {crystalMotes} from './valleyMotes.js';
// A small editable alpine garden. The same cell array drives meshing, picking and collision.
export function* buildValley(T,scene,camera,api){
 const {abs,min,max,sin,cos,PI,sqrt,floor,hypot,exp}=Math;
 const clamp=(x,a,b)=>max(a,min(x,b));
 let seed=4462;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const names=['Meadow','Cedar planks','Limestone','Vermilion','Cherry blossom','Glowing amber','Jade','Slate','Snow','Earth','Cedar log','Sandstone','Brass pick'];
 const colours=[0x000000,0x83ab45,0xb67946,0xeac187,0xbd3824,0xfb93a6,0xffdf69,0x377f62,0x51546c,0xfff1dc,0x805234,0x77422f,0xb68c62,0x739842,0xde6246,0x4ecfa6];
 const palette=colours.map(hex=>new T.Color(hex));
 const atlas=document.createElement('canvas');atlas.width=512;atlas.height=16;
 const ctx=atlas.getContext('2d');
 for(let n=0;n<colours.length;n++){
   const paint=(x,y,w,h,k=1,u=n)=>{
     ctx.fillStyle=palette[u].clone().multiplyScalar(k).getStyle();
     ctx.fillRect(n*16+x,y,w,h)
   };
   paint(0,0,16,16);
   for(let j=0;j<58;j++){
     const x=floor(rand()*15),y=floor(rand()*15);
     const shift=n===2||n===3||n===8||n===12;
     paint(x,y,min(16-x,shift?2+floor(rand()*5):1+floor(rand()*2)),n===11?min(16-y,6):1+floor(rand()*2),.69+rand()*.66)
   }
   if(n===2||n===4||n===8)for(let j=0;j<4;j++){
     paint(0,j*4,16,1,.61);paint((j%2)*8+3,j*4,1,4,.66)
   }
   if(n===13){
     for(let j=0;j<16;j++)paint(j,3+floor(rand()*3),1,13,.85+rand()*.4,10)
   }
   if(n===5)for(let j=0;j<6;j++)paint(floor(rand()*14),floor(rand()*14),2,2,.93,9);
   if(n===6){
     for(const u of [0,14]){paint(u,0,2,16,.7,11);paint(0,u,16,2,.7,11)}
     paint(7,1,1,14,.8,2);paint(1,7,14,1,.8,2)
   }
   if(n===15){
     paint(1,1,14,14,.72,8);paint(2,2,12,12,1,15);
     for(let j=0;j<2;j++)for(let i=0;i<5;i++){
        paint(3+i,7-i+j*4,2,2,1.2,9);paint(11-i,7-i+j*4,2,2,1.2,9)
     }
   }
   if(n===14){
     paint(3,5,10,7,1,9);
     for(let i=0;i<5;i++){paint(3+i,5+i,1,1,.45,4);paint(12-i,5+i,1,1,.45,4)}
   }
 }
 // Sparse flecks, veins and joints break up the repeated tiles without
 // advancing the terrain's generator (old save coordinates must still match).
 function texel(tile,x,y,w,h,c){
   ctx.fillStyle=c;ctx.fillRect(tile*16+x,y,w,h)
 }
 for(let n=0;n<7;n++){
   const x=(5*n+3)%13,y=(n*n+2*n)%14;
   texel(1,x,y,2,1,'#75943d');texel(1,x+1,y+1,1,1,'#c4d977');
   texel(5,x,y,2,1,'#d86f88');texel(5,x+1,y+1,2,1,'#ffe0d4');
   texel(11,x,y,1,min(16-y,4),'#4b2922');
   texel(12,x,y,3,1,n%2?'#a07956':'#ce9d67');
   texel(7,x,y,2,1,'#266347');texel(7,x+1,y+1,2,1,'#4d9a62')
 }
 for(let n=0;n<4;n++){
   for(const b of [2,4,8])texel(b,0,n*4+1,16,1,'#fff9a929');
   texel(6,1+8*(n%2),1+floor(n/2)*8,5,5,'#ffed9a');
   texel(6,2+8*(n%2),2+floor(n/2)*8,3,3,'#fffdd6')
 }
 // Perforated leaf tiles let the sun pick out the path below. The same
 // alpha mask is used by the colour and depth passes.
 for(const [u,v,w,h] of [[0,2,2,2],[7,0,3,1],[14,12,2,3],[4,7,2,1],[10,4,1,2],[8,10,1,1],[1,14,2,1],[13,1,1,2],[5,12,1,2],[12,8,1,1]]){
   ctx.clearRect(80+u,v,w,h)
 }
 colours.push(...pigments);
 palette.push(...pigments.map(c=>new T.Color(c)));
 decorateTiles(texel);paintExtraTiles(texel);
 // Read by valleyLight.js:78 and valleyPack.js:51.
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.userData.keepCanvas=true;
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter;
 for(const [id,hex] of Object.entries(EXTRA_COLOURS)){colours[+id]=hex;palette[+id]=new T.Color(hex)}
 const R=40,W=2*R,H=44,A=W*W,waterLevel=5.74,base=A*depth,blocks=new Uint8Array(A*(H+depth));
 const colTop=new Int16Array(A).fill(-depth-1);
 const inside=(x,y,z)=>x>=-R&&x<R&&z>=-R&&z<R&&y>=-depth&&y<H;
 const at=(x,y,z)=>x+R+(z+R)*W+y*A;
 const get=(x,y,z)=>inside(x,y,z)?blocks[base+at(x,y,z)]:0;
 function set(x,y,z,b){
   if(!inside(x,y,z))return;
   const xz=x+R+(z+R)*W;
   blocks[base+xz+y*A]=b;
   if(b){if(y>colTop[xz])colTop[xz]=y}
   else if(y===colTop[xz]){
     let top=y-1;
     while(top>=-depth&&!blocks[base+xz+top*A])top--;
     colTop[xz]=top
   }
 }
 function fill(x,y,z,w,h,d,b){
   for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)for(let k=z;k<z+d;k++)set(i,j,k,b)
 }
 const river=x=>5.5+2.1*sin(.194*x)+1.12*sin(.34*x);
 for(let z=-R;z<R;z++)for(let x=-R;x<R;x++){
   const edge=max(abs(x),abs(z));
   const bank=abs(z-river(x)),flood=clamp((bank-2.6)*.42,0,1);
   const distance=hypot(x,z*.74),rise=clamp((distance-10)/15,0,1)*clamp((abs(x)-2)/5+max(0,-z-17)*.23,0,1);
   const rim=clamp((edge-25)/15,0,1);
   const hills=(3.6+1.4*sin(x*.27+cos(z*.24))+1.7*sin(z*.34-x*.14))*rise;
   const cliffs=rim**1.48*(13+5*sin(x*.34+z*.27)+3*sin(x*.73-z*.36)+4*cos(z*.24+x*.18))+.24*rand();
   const edgeHeight=floor(4+flood*(2+hills+cliffs));
   const falloff=z>20?clamp((abs(x)-10)*.09,0,1)*clamp((40-z)*.11,0,1):1;
   const high=z>20?6+floor((edgeHeight-6)*falloff):edgeHeight;
   for(let y=0;y<high;y++){
     let b=y<high-3?8:10;
     if(y===high-1)b=high>17+rand()*2?9:high>13?12:bank<5.1?3:abs(x)<1.7&&z<24&&z>-17?12:1;
     else if(y>12)b=12;
     set(x,y,z,b)
   }
 }
 function height(x,z){
   if(x<-R||x>=R||z<-R||z>=R)return -depth;
   return colTop[x+R+(z+R)*W]+1
 }
 // Vary the silhouette as well as the blossom colours.
 function tree(x,z,pink){
   const y=height(x,z),t=4+floor(rand()*3);
   if(y<6||y>15||get(x,y-1,z)!==1)return;
   fill(x,y,z,1,t,1,11);
   if(pink){
     for(const [dx,dy,dz] of [[-2,-1,0],[2,0,1],[0,0,-2],[0,1,0]]){
       set(x+Math.sign(dx),y+t+dy-2,z+Math.sign(dz),11);
       for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++)for(let j=-1;j<=1;j++){
         const a=x+dx+i,b=y+t+dy+j,c=z+dz+k;
         if(i*i+k*k+3*j*j<4.5+rand()*3&&!get(a,b,c))set(a,b,c,5)
       }
     }
   }else{
     for(let j=1;j<=t+1;j++){
       const r=j>t-1?0:j===t-1||j===t-3?1:2;
       for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++){
         if(abs(i)+abs(k)<=r+rand()*1.6)set(x+i,y+1+j,z+k,j>t&&y>12?9:7)
       }
     }
   }
 }
 for(let i=0;i<175;i++){
   const x=floor(rand()*65)-32,z=floor(rand()*65)-32;
   if(abs(x)<11&&z>-22||abs(x)<5||abs(x+19)<5||abs(z-river(x))<5)continue;
   tree(x,z,rand()<.15)
 }
 for(const [x,z] of [[-7,12],[6,15],[9,-6],[-10,-4],[-7,-14],[6,-17],[-8,22]])tree(x,z,true);
 function bridge(x,z,len){
   const from=z-len;
   for(let k=from;k<=z+len;k++){
     const landing=x===0&&k===z+len;
     fill(x-(landing?3:2),5,k,landing?7:5,1,1,2);
     for(const side of [-2,2]){
       const pier=(k-from)%len===0;
       const post=x+side+(landing?Math.sign(side):0);
       set(x+side,6,k,4);
       if(pier){
         // Keep the two landing lamps below Yui’s hat and the bank
         // beside them open for the dive under the bridge.
         if(landing){fill(post,2,k,1,4,1,11);set(post,6,k,6)}
         else {fill(post,2,k,1,6,1,11);set(post,8,k,6);set(post,9,k,8)}
       }
     }
   }
 }
 bridge(0,5,5);bridge(-19,6,7);
 // Keep both stone abutments and the timber piers solid. Dive between them.
 for(const [cx,cz] of [[0,5],[-19,6]]){
   for(let x=cx-4;x<=cx+4;x++)for(let z=cz-2;z<=cz+2;z++){
     if(get(x,5,z)===11||!underBridge(x,z)&&get(x,5,z))continue;
     set(x,4,z,0);set(x,3,z,0);set(x,2,z,8)
   }
 }
 // A wind gate frames the letterbox at the far end of the path.
 for(const side of [-3,3]){
   fill(side,5,-6,1,9,1,4);fill(side,6,-6,1,2,1,8);
   set(side,10,-5,6);
 }
 fill(-4,11,-6,9,1,1,4);fill(0,12,-6,1,1,1,11);
 fill(-5,13,-6,11,1,1,4);fill(-5,14,-6,11,1,1,8);
 for(const side of [-6,6]){set(side,14,-6,4);set(side,15,-6,8)}
 fill(-1,5,-13,3,1,3,8);set(0,6,-12,11);set(0,7,-12,14);
 for(const side of [-2,2]){set(side,6,-13,8);set(side,7,-13,6)}
 // Low banks at the path edge keep the first few steps out of the water.
 for(let x=-2;x<=2;x++)for(let z=11;z<=15;z++)if(!get(x,5,z))set(x,5,z,3);
 // The path starts at the desert crossing. Leave room to pass the loose
 // sandstone on either side, with a solid paving stone under the drop.
 fill(3,5,12,1,1,1,2);
 fill(-1,5,24,3,1,16,12);
 fill(-1,5,15,3,1,1,3);
 // Two cherry trees meet over the postbox. Keep the view through the
 // gate clear and leave the seeded forest untouched for returning players.
 for(const s of [-1,1]){
   fill(s*3,6,-14,1,5,1,11);
   set(s*2,10,-14,11);set(s,11,-14,11);
   fill(s*2-2,11,-15,5,2,3,5);
   fill(s*2-1,12,-16,3,1,5,5);
   fill(s*3-1,10,-13,3,1,1,5)
 }
 // A cedar tea house cut into the eastern bank.
 for(let x=9;x<=21;x++)for(let z=-17;z<=-6;z++){
   fill(x,1,z,1,5,1,3);fill(x,6,z,1,25,1,0);
   if(x>=10&&x<=20&&z>=-16&&z<=-7)set(x,5,z,2)
 }
 for(let x=9;x<=21;x++)for(let z=-17;z<=-6;z++){
   const edge=min(x-9,21-x,z+17,-6-z);
   set(x,11+min(edge,3),z,8);
   if(!edge)set(x,10,z,4);
   if(edge===1&&((x===10||x===20)&&(z===-16||z===-7)))fill(x,6,z,1,6,1,11)
 }
 for(const x of [11,15,19]){set(x,9,-6,6);set(x,6,-15,6)}
 fill(13,6,-13,5,1,2,2);set(15,7,-12,6);
 // A spur at the letter leads to Yui's shortcut. The springboard on the
 // jade tile clears the red sill, then the open skylight drops into the room.
 fill(2,5,-11,7,1,2,3);
 fill(6,5,-12,3,1,4,2);
 set(7,5,-10,7);
 fill(9,11,-11,3,3,2,0);
 for(const z of [-12,-9])set(9,11,z,6);
 // Two open-front cedar cottages flank the path back to the desert. Build
 // before applying saved edits, so a player can still take them apart.
 for(const sign of [-1,1]){
   const cx=sign*12,cz=sign>0?24:26;
   for(let i=-4;i<=4;i++)for(let k=-4;k<=4;k++){
     const x=cx+i,z=cz+k,r=max(abs(i),abs(k));
     // Clear the seeded canopy before laying the roof and the sleeping mat.
     fill(x,6,z,1,11,1,0);
     if(r<=3){
       set(x,5,z,2);
       if(r===3){
         const post=abs(i)===3&&abs(k)===3;
         if(post)fill(x,6,z,1,4,1,11);
         else if(i!==-sign*3||abs(k)>1){
           set(x,6,z,2);
           if(abs(k)===3&&abs(i)===2||i===sign*3)fill(x,7,z,1,2,1,3);
           set(x,9,z,4)
         }
       }
     }
     set(x,10+min(2,4-r),z,8)
   }
   for(const end of [-1,1])set(cx-sign*3,8,cz+end*2,6);
   fill(cx+sign,6,cz-2,1,1,4,2);set(cx+sign,7,cz,6);
   fill(cx-1,6,cz+2,3,1,1,4);set(cx+sign,6,cz+2,9);
   for(let x=2;x<9;x++)set(x*sign,5,cz,12)
 }
 // At the south end the cedar roofs meet above the road. Do this
 // before restoring edits so a returning builder still owns the gate.
 for(const side of [-1,1]){
   const x=side*7;
   set(x,6,30,8);fill(x,7,30,1,4,1,11);
   set(side*5,10,30,11);set(side*5,9,30,6);
   set(side*6,10,30,4);set(side*9,13,30,8)
 }
 fill(-9,11,30,19,1,1,4);
 fill(-9,12,30,19,1,1,8);
 for(let z=24;z<40;z++)for(let x=-9;x<=9;x++){
   const k=Math.abs(x),edge=(z-23)/15;
   if(k<2||get(x,5,z)!==1)continue;
   const stone=Math.abs(sin(x*12.31+z*67.7));
   if(stone<edge*edge||k===2&&z%3!==1)set(x,5,z,stone<edge*.43?3:12)
 }
 // The skiff can arrive on either shoulder, outside the trees. Cut a
 // stepped terrace into the seeded rim before applying the owner's edits.
 // Leave two flat rows inside the seam for dismounting and turning back.
 for(let z=23;z<R;z++)for(let x=-R;x<R;x++){
   if(abs(x)<10)continue;
   const step=max(0,28-z+Math.round(sin(x*.37)));
   const top=6+step;
   if(height(x,z)<=top)continue;
   fill(x,top,z,1,H-top,1,0);
   if(get(x,top-1,z))set(x,top-1,z,step?1:z>31?3:12)
 }
 yield* digSeams(get,set);
 // Only columns connected to the original stream can flood. A cut through
 // the bank fills nearby channels. Rebuilding a dam drains the dry side.
 const sources=[],flooded=new Uint8Array(A),bed=new Uint8Array(A);
 for(let z=-R;z<R;z++)for(let x=-R;x<R;x++){
   if(!get(x,5,z)&&abs(z-river(x))<3)sources.push([x,z])
 }
 function liquid(x,z,y=waterLevel){
   if(x< -R||x>=R||z< -R||z>=R)return false;
   const cell=at(floor(x),0,floor(z));
   return !!flooded[cell]&&y>=bed[cell]-depth-.001
 }
 const key='km.valley.v1';
 const edits=new Map();
 try{
   for(const [idx,val] of JSON.parse(api.storage.getItem(key)||'[]')){
     if(Number.isInteger(idx)&&idx>=A-base&&idx<A*H&&Number.isInteger(val)&&(!val||isPlaceable(val))&&blocks[base+idx]!==14){
       const raw=base+idx,y=floor(raw/A)-depth,rem=raw%A,x=rem%W-R,z=floor(rem/W)-R;
       set(x,y,z,val);edits.set(idx,val)
     }
   }
 }catch{}
 // An older save may already have dug through the path here.
 if(!edits.has(at(0,5,15))&&!edits.has(at(0,6,15)))set(0,6,15,12);
 if(!edits.has(at(bench.x,bench.y-1,bench.z))&&!edits.has(at(bench.x,bench.y,bench.z)))set(bench.x,bench.y,bench.z,11);

 yield;
 const plaque=decal(T,scene,'gate',4.9,.89,.5,11.5,-4.985);
 function beam(){
   if(!plaque)return;
   plaque.visible=true;
   for(let x=-2;x<=2;x++)if(get(x,11,-6)!==4)plaque.visible=false
 }
 beam();
 const light=daylight(T,blocks,W,H+depth,map,bed,waterLevel,palette,depth);
 const {surface}=light;
 const mesher=chunkMesher(T,scene,surface,blocks,colTop,R,H,depth);
 const {chunks,chunk}=mesher;
 for(let z=-R;z<R;z+=16){
   for(let x=-R;x<R;x+=16)chunk(x,z);
   yield
 }
 // Keep underground buffers local to the camera. Empty volumes cost no draws.
 let lastChunk='';
 function caverns(){
   const key=[floor(p.x/4),floor(p.y/4),floor(p.z/4)].join();
   if(key===lastChunk)return;
   lastChunk=key;
   for(let y=-16;y>=-depth;y-=16)for(let z=-R;z<R;z+=16)for(let x=-R;x<R;x+=16){
     const dx=max(0,abs(p.x-x-8)-8),dz=max(0,abs(p.z-z-8)-8),dy=max(0,abs(p.y-y-8)-8);
     const id=x+':'+z+':'+y,m=chunks.get(id);
     if(dx*dx+dz*dz+dy*dy<23*23&&p.y-y<39){
       if(!m)chunk(x,z,y)
     }else if(m){m.geometry.dispose();scene.remove(m);chunks.delete(id)}
   }
 }
 const dirty=new Map();
 let pendingFlood=false,pendingGarden=false;
 function edit(x,y,z,v,batch=false){
   if(!inside(x,y,z)||y===-depth||get(x,y,z)===14)return;
   const previous=get(x,y,z);
   set(x,y,z,v);revision++;if(y===11&&z===-6)beam();
   motes.syncLantern(x,y,z,v);
   const cellIdx=base+at(x,y,z);
   if(batch){
     if(y<=5&&(y>=4||liquid(x,z)))pendingFlood=true;
     light.queue(cellIdx);
     if(y>=0)pendingGarden=true
   }else{
     const waterChanged=y<=5&&(y>=4||liquid(x,z))?brook.flood():false;
     light.change(cellIdx,waterChanged);
     if(y>=0)details.rebuild(x,y,z,previous,v,waterChanged)
   }
   edits.set(at(x,y,z),v);
   const start=u=>floor((u+R)/16)*16-R;
   for(let i=start(x-1);i<=start(x+1);i+=16)
     for(let k=start(z-1);k<=start(z+1);k+=16)
       for(let j=min(0,floor((y-1)/16)*16);j<=min(0,y+1);j+=16){
         const id=i+':'+k+':'+j;
         if(chunks.has(id))dirty.set(id,[i,k,j])
       }
   if(!batch)flush()
 }
 function flush(){
   if(pendingFlood||pendingGarden){
     const wc=pendingFlood?brook.flood():false;
     pendingFlood=false;
     light.flush(wc);
     if(pendingGarden||wc){details.rebuild(undefined,undefined,undefined,0,0,wc);pendingGarden=false}
   }else light.flush(false);
   if(!dirty.size)return;
   for(const loc of dirty.values())chunk(...loc);
   dirty.clear();
   try{api.storage.setItem(key,JSON.stringify([...edits]))}catch{}
 }
 const approachFog=new T.FogExp2(0xb4957b,.0081);
 const dusk=new T.Color(0x191326),cave=new T.FogExp2(0x191326,.072);
 const air=new T.FogExp2(0xc9d9e9,.0144),submerged=new T.FogExp2(0x247b86,.139);
 scene.fog=air;
 const vapour=streetPlate(T,alpine);vapour.wrapS=T.RepeatWrapping;
 vapour.generateMipmaps=false;vapour.minFilter=T.LinearFilter;
 const sky=new T.Mesh(new T.SphereGeometry(128,32,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{day:light.day,seconds:light.clock,vapour:{value:vapour}},vertexShader:`
    varying vec3 v;
    void main(){v=position;gl_Position=(projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.)).xyww;}
   `,fragmentShader:`
    varying vec3 v;
    uniform float seconds,day;
    uniform sampler2D vapour;
    void main(){
      vec3 d=normalize(v);
      float h=max(0.,d.y);
      vec3 color=mix(vec3(1.,.857,.707),vec3(.16,.565,.802),smoothstep(-.07,.54,h));
      vec3 p=normalize(vec3(-.111,.431,-1.));
      vec3 diff=d-p;
      float dotR=length(diff);
      color+=vec3(.49,.21,.08)*exp(-4.*dotR);
      float bands=floor((d.y-.17*d.x)*100.)/100.;
      vec3 moon=mix(vec3(.9,.38,.24),vec3(1.,.895,.63),.6+.2*sin(80.*bands)+.2*cos(31.*bands));
      float sphere=1.-smoothstep(.128,.13,dotR);
      color=mix(color,moon*(1.-smoothstep(-.05,.12,diff.x)*.44),sphere*.8);
      float plane=diff.y-.3*diff.x;
      float ring=length(vec2(diff.x,plane*5.8));
      if(d.z<0.&&(plane<0.||sphere<.1))color+=vec3(.45,.34,.19)*float(ring>.176&&ring<.233)*(.65+.35*sin(ring*500.));
      // The bank is baked in three layers. Keep its soft, forward-lit
      // edges, then take a wide step through its shadow at the horizon.
      float sun=length(d-normalize(vec3(-39.,38.,-28.)));
      vec2 uv=vec2(atan(d.x,d.z)*.15915494+.582+.011*sin(.034*seconds),asin(clamp(d.y,-1.,1.)));
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 air=textureGrad(vapour,uv,dx,dy).rgb;
      float veil=.91*smoothstep(.018,.12,h)*(1.-smoothstep(.81,.99,h));
      vec3 wool=vec3(.517,.612,.737)*air.r+vec3(.22,.217,.225)*air.b+
        air.g*(vec3(.509,.446,.311)+vec3(.31,.156,.07)*exp(-sun*3.7));
      color+=veil*(wool-color*air.r);
      float light=1.-.78*air.r*veil;
      color+=vec3(1.,.80,.53)*light*(.65*exp(-5.*sun)+.29*exp(-16.*sun)+1.06*(1.-smoothstep(.041,.044,sun)));
      vec3 stars=floor(d*245.);
      float seed=fract(sin(dot(stars,vec3(27.1,373.72,44.5)))*7942.2);
      vec3 night=mix(vec3(.087,.155,.27),vec3(.025,.047,.13),h)+
       (1.-sphere)*smoothstep(.9977,.9996,seed)*.63*smoothstep(.03,.43,h)+moon*sphere*vec3(.56,.77,.98);
      color=mix(night,color,day)+vec3(.42,.106,.025)*(4.*day*(1.-day))*(1.-smoothstep(0.,.6,h));
      color=mix(vec3(.098,.074,.149),color,smoothstep(-11.,1.,cameraPosition.y));
      gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
      #include <colorspace_fragment>
    }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 range(T,scene,light.clock,waterLevel,map);
 const brook=stream(T,scene,api,get,inside,at,flooded,sources,liquid,waterLevel,river,bed,depth);
 const details=garden(T,scene,api,get,liquid,camera);
 const motes=crystalMotes(T,scene,api,get);
 for(const [idx,val] of edits)if(val===EXTRA.lantern){
   const raw=base+idx,ly=floor(raw/A)-depth,rem=raw%A,lx=rem%W-R,lz=floor(rem/W)-R;
   motes.syncLantern(lx,ly,lz,val)
 }
 const borderDay=new T.Color(0xfff2b7),borderHot=new T.Color(0xff9c4a);
 const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.012,1.012,1.012)),new T.LineBasicMaterial({color:0xfff2b7,toneMapped:false}));
 scene.add(border);
 const held=new T.Group();scene.add(held);
 const cubeGeo=new T.BoxGeometry();
 const sleeve=[];
 for(const light of [.63,.91,1.15,.47,.66,.87]){
   for(let k=0;k<4;k++)sleeve.push(light,light,light*1.05)
 }
 cubeGeo.setAttribute('color',new T.Float32BufferAttribute(sleeve,3));
 function detail(x,y,z,a,b,c,color){
   const mesh=new T.Mesh(cubeGeo,new T.MeshBasicMaterial({color,vertexColors:true,toneMapped:false,depthTest:false,depthWrite:false,transparent:true}));
   mesh.position.set(x,y,z);mesh.scale.set(a,b,c);mesh.renderOrder=12;held.add(mesh);return mesh
 }
 detail(0,-.105,.088,.18,.23,.42,0x333b48);
 detail(-.078,.012,.096,.017,.013,.421,0x535d69);
 detail(0,-.064,-.09,.19,.19,.106,0x343743);
 detail(0,-.064,-.113,.192,.192,.013,0xba6b40);
 detail(0,-.064,-.141,.19,.191,.018,0x242632);
 detail(0,-.047,-.174,.155,.17,.077,0xbe7950);
 // Keep the closed fist for tools. Open the hand when it reaches for fur.
 const pat=new T.Group();held.add(pat);
 function finger(x,y,z,w,h,d,color){
   const mesh=detail(x,y,z,w,h,d,color);mesh.renderOrder=13;pat.add(mesh);return mesh
 }
 const thumb=finger(-.086,-.048,-.229,.058,.073,.113,0xb36d42);
 finger(0,-.013,-.235,.146,.085,.106,0xc77a49);
 const tips=[-1,0,1].map((n,i)=>finger(.05*n,-.009,-.306,.048,.067,.106-.021*n*n,[0xe39e68,0xd89059,0xcc8453][i]));
 const elbow=detail(0,0,0,.21,.233,1,0x2e3644);
 elbow.layers.set(1);scene.add(elbow);elbow.renderOrder=11;
 const block=new T.Mesh(new T.BoxGeometry(.235,.235,.235),new T.MeshBasicMaterial({map,toneMapped:false,depthTest:false,depthWrite:false,transparent:true,vertexColors:true}));
 const uv0=block.geometry.attributes.uv,baseUV=uv0.array.slice(),shades=[];
 for(let i=0;i<24;i++){
   const value=[.72,.48,1,.44,.91,.68][floor(i/4)];shades.push(value,value,value)
 }
 block.geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 block.position.set(0,.085,-.223);block.rotation.y=.34;block.renderOrder=14;held.add(block);
 let current=0,swipe=0,revision=0,fending=0;
 function name(b){return extraName(b)||(b>=16?minerals[b-16]:b===15?'Springboard':b===14?'Letter':names[b-1])}
 yield;
 const pack=workshop(api,atlas,name,hold);
 const {belt,label,hint,inventory}=pack;
 const ghost=new T.Mesh(block.geometry,new T.MeshBasicMaterial({map,transparent:true,opacity:.29,depthWrite:false,toneMapped:false}));
 const outline=new T.LineSegments(border.geometry,new T.LineBasicMaterial({color:0x91ffe0,transparent:true,opacity:.92,toneMapped:false}));
 ghost.scale.setScalar(.992/.235);scene.add(ghost,outline);
 // The first-person tools and placement outline belong to the main eye only.
 camera.layers.enable(1);
 for(const o of [held,ghost,outline,border])o.layers.set(1);
 const pick=new T.Group();held.add(pick);
 function part(x,y,z,w,h,d,c){
   const piece=detail(x,y,z,w,h,d,c);pick.add(piece);return piece
 }
 part(0,.105,-.128,.038,.51,.038,0x99552b);
 part(0,.333,-.132,.067,.083,.28,0xf9ba4d);
 part(0,.362,-.135,.07,.03,.31,0xffda64);
 part(0,.335,-.142,.079,.075,.068,0x894036);
 for(const sign of [-1,1]){
   part(0,.294,-.13+sign*.152,.064,.059,.068,0xc47b32);
   part(0,.255,-.13+sign*.185,.056,.065,.047,0xffc95e)
 }
 pick.rotation.z=.19;
 held.traverse(o=>o.layers.set(1));
 const dig=quarry(T,scene,api,map,palette,get,waterLevel,liquid,brook.splash,b=>{
   pack.earn(b);api.foley('stow',.72);
   pickupAge=1.15;label.textContent='+1 '+name(b)
 });
 let pickupAge=0;
 function hold(n){
   current=n;pickupAge=0;
   if(!isPlaceable(n))return;
   const tex=tileSlot(n);
   for(let i=0;i<24;i++){
     const face=floor(i/4),side=n===1&&face!==2?face===3?10:13:tex;
     uv0.setXY(i,(side+.05+.9*baseUV[i*2])/32,.05+.9*baseUV[i*2+1])
   }
   uv0.needsUpdate=true
 }
 pack.draw();
 function tile(x,z){
   if(p.y<2){
     const floorY=floor(p.y/4)*4;
     for(let h=floorY+6;h>=max(-depth+1,floorY-5);h--)if(get(x,h-1,z)&&!get(x,h,z)&&!get(x,h+1,z)){
       if(liquid(x,z,h))return '#5287aa';
       if(mine.onRoad(x,h,z))return '#f8ca6d';
       return h<floorY?'#604a50':'#966e61'
     }
     return '#2c202a'
   }
   const y=height(x,z),b=get(x,y-1,z);
   return y<waterLevel&&liquid(x,z)?'#4996ac':'#'+(colours[b]||0x808080).toString(16).padStart(6,'0')
 }
 let third=false;
 function chart(){
   const deep=p.y<2,k=stopAt(p.y);
   const view=deep?landings.slice(max(0,k-1),k+3).map(([x,y,z,name])=>({x:x+.5,y,z:z+.5,name:name+' · '+(6-y)+' down',icon:'ride'})):[carpenter,keeperMark,...mine.marks(),{x:.5,z:31,name:'Arrakis',icon:'sun'},{x:.5,z:5,name:'Bridge'},{x:-18.5,z:6,name:'Cedar bridge'},{x:.5,z:-11.5,name:'Letter',icon:'ticket'},{x:15,z:-11,name:'Tea house',icon:'house'}];
   return {x:p.x,y:p.y,z:p.z,yaw,tile,revision:revision*100+(deep?floor(p.y/4)-1:0),points:life.marks().concat(view)}
 }
 const p=new T.Vector3(),direction=new T.Vector3(),probe=new T.Vector3(),sight=new T.Vector3();
 let yaw=0,pitch=-.28,vx=0,vy=0,vz=0,grounded=false,jumpBuffer=0,coyote=0,bob=0,eye=1.62,prompt='',target=null;
 const radius=.297;
 function blocked(x,y,z,crouch=false){
   const yTop=floor(y+(crouch?1.49:1.79));
   if(y<-depth||x<-R+radius||x>R-radius||z<-R+radius||z>R-radius)return true;
   if(y<-90.3&&yTop>=-93&&abs(x-16.5)<.72+radius&&abs(z+11.5)<.23+radius)return true;
   for(let i=floor(x-radius);i<=x+radius;i++)for(let k=floor(z-radius);k<=z+radius;k++)
     for(let j=floor(y);j<=yTop;j++)if(get(i,j,k))return true;
   return false
 }
 const vaultRunKey='km.vale.vaultRun.v1';
 let vaultRunActive=false,vaultRunTime=0,vaultLiftUsed=false,vaultRunDone=false;
 function resetVaultRun(){
   vaultRunActive=false;vaultRunTime=0;vaultLiftUsed=false;vaultRunDone=false
 }
 function finishVaultRun(){
   if(!vaultRunActive||vaultLiftUsed||vaultRunDone)return;
   vaultRunDone=true;vaultRunActive=false;
   const elapsed=Math.round(vaultRunTime*100)/100;
   if(!(elapsed>0))return;
   let prev=0;
   try{prev=Number(api.storage.getItem(vaultRunKey))||0}catch{}
   if(!prev||elapsed<prev){
     try{api.storage.setItem(vaultRunKey,String(elapsed))}catch{}
   }
   api.passport?.submit('vale_vault',elapsed)
 }
 let host=null,frame=0,watching=false;
 const portrait=new T.Quaternion(),look=new T.Euler(0,0,0,'YXZ');
 function spawn(){
   host=null;frame=0;watching=false;resetVaultRun();
   p.set(.5,6,20.5);
   if(!get(0,5,20)||blocked(.5,6,20.5)){
     // Select the closest dry spot with headroom if the old spawn is a
     // mineshaft or a tower. Never destroy a build to revive the player.
     scan:for(let r=1;r<16;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
       if(abs(i)!==r&&abs(j)!==r)continue;
       const y=height(i,20+j);
       if(y<6||y>8||blocked(i+.5,y,20.5+j)||!get(i,y-1,20+j))continue;
       p.set(i+.5,y,20.5+j);break scan
     }
     while(blocked(p.x,p.y,p.z))p.y++
   }
   vx=vy=vz=yaw=0;pitch=-.28;grounded=true
 }
 spawn();
 // Test the segment from the eye to the character, including player-built
 // walls. In portrait a character must be closer to the centre of the view.
 function canReach(x,y,z,minFacing=0){
   const dx=x-p.x,dy=y-p.y-eye,dz=z-p.z,len=hypot(dx,dy,dz);
   if((dx*direction.x+dy*direction.y+dz*direction.z)<len*max(minFacing,camera.aspect<.86?.75:.54))return false;
   const steps=Math.ceil(len*7);
   for(let i=1;i<steps;i++){
     const f=i/steps;
     if(get(floor(p.x+dx*f),floor(p.y+eye+dy*f),floor(p.z+dz*f)))return false
   }
   return true
 }
 function listener(name){
   const friend=name==='Moss'?crowd.moss:name==='Bea'?mine.position:crowd.yui;
   const dx=friend.x-p.x,dz=friend.z-p.z;
   return {x:p.x,z:p.z,range:hypot(dx,dz),outOfRange:hypot(dx,dz)>4.7||abs(friend.y-p.y)>3,pan:.71*(cos(yaw)*dx-sin(yaw)*dz)/max(1,hypot(dx,dz))}
 }
 const crowd=creatures(T,scene,Object.assign(Object.create(api),{gift(){pack.earn(15,true)}}),get,liquid,canReach,light.cloth,pack);
 const mine=pitHead(T,scene,api,crowd.kit,get,canReach,pack);
 const life=trail(T,scene,api,pack,crowd.kit,get,p,revived=>{
   mine.cancel();wild.cancel();stop();host=null;frame=0;watching=false;prompt='';api.prompt('');
   vx=vy=vz=stepHeight=rideEye=jumpBuffer=0;
   if(revived){spawn();inWater=false;landing=0;third=false}
 });
 yield;
 function blast(cx,cy,cz){
   // A hollow in the mine persists like any other dig. Keep the village,
   // the entrance line and the signed letter out of the damage radius.
   stop();
   for(let x=floor(cx)-2;x<=floor(cx)+2;x++)
    for(let y=floor(cy)-2;y<=floor(cy)+2;y++)
     for(let z=floor(cz)-2;z<=floor(cz)+2;z++){
       if(hypot(x+.5-cx,y+.5-cy,z+.5-cz)>2.21||y>=0&&hypot(x,z-16)<12)continue;
       const b=get(x,y,z);
       if(!isPlaceable(b)||y>=0&&z===17&&x>=-29&&x<-5)continue;
       edit(x,y,z,0,true);dig.burst(b,x+.5,y+.5,z+.5,3,.61)
     }
   flush();target=aim()
 }
 function hurt(dx,dz,power){
   if(life.lost)return;
   vx+=power*dx;vz+=power*dz;
   if(grounded){vy=power*.71;grounded=false}
 }
 const wild=hunt(T,scene,api,crowd.kit,get,liquid,p,life,pack,dig,blast,hurt);
 const tools=equipment(T,crowd.kit,held,pack);
 const tape=mountKeepsake(T,scene,api,'valley',{isPaused:()=>!!(mine.riding||details.serving||life.lost||photo)});
 const dayColour=air.color.clone(),blueHour=new T.Color(0x182440);
 const valleyMoods={
   default:null,
   golden:{day:.42,sunColor:0xffa457,sunIntensity:3.55,domeSky:0x889ed8,domeGround:0xe08d58,domeIntensity:1.25,airColor:0xd99f77},
   blue:{day:.16,sunColor:0x6d89cc,sunIntensity:1.10,domeSky:0x46639e,domeGround:0x4e425e,domeIntensity:.92,airColor:0x2d3f69},
   night:{day:.02,sunColor:0x7ca1de,sunIntensity:.62,domeSky:0x2d4375,domeGround:0x2b283d,domeIntensity:.72,airColor:0x162038}
 };
 let mood=null,photo=false,warmIndex=0,linking=null;
 const warmQueue=[dig.meshes,wild.warmGroup].filter(Boolean);
 function preparePeople(renderer,sceneLight){
   if(!sceneLight?.firstFigure)return;
   try{
     if(linking){
       if(linking.next().done)linking=null;
       return
     }
     if(warmIndex<warmQueue.length){
       linking=sceneLight.firstFigure(renderer,camera,warmQueue[warmIndex++])
     }
   }catch(error){
     linking=null;console.warn('Preparing Blossom Vale shaders failed',error)
   }
 }
 function applyMood(){
   if(!mood){
     light.day.value=life.sun;
     crowd.kit.sun.intensity=.21+4.56*life.sun;
     crowd.kit.dome.color.setHex(0xb2cff9);
     crowd.kit.dome.groundColor.setHex(0xfac1a8);
     crowd.kit.dome.intensity=.53+.98*life.sun;
     crowd.kit.sun.color.setRGB(.26+.74*life.sun,.43+.33*life.sun,.97-.47*life.sun);
     air.color.lerpColors(blueHour,dayColour,life.sun)
   }else{
     light.day.value=mood.day;
     crowd.kit.sun.color.setHex(mood.sunColor);
     crowd.kit.sun.intensity=mood.sunIntensity;
     crowd.kit.dome.color.setHex(mood.domeSky);
     crowd.kit.dome.groundColor.setHex(mood.domeGround);
     crowd.kit.dome.intensity=mood.domeIntensity;
     air.color.setHex(mood.airColor)
   }
   const h=camera.position.y,k=clamp((5-h)/8,0,1);
   cave.color.lerpColors(air.color,dusk,Math.sqrt(k));cave.density=.0144+.058*k
 }
 function atmosphere(preset){
   const key=typeof preset==='string'?preset:(preset?.mode||preset?.id||'default');
   const base=valleyMoods[key]??null;
   mood=key==='default'||!base?null:(preset&&typeof preset==='object'?{...base,...preset}:base);
   applyMood()
 }
 function photoMode(on){
   photo=!!on;
   if(photo){held.visible=elbow.visible=border.visible=ghost.visible=outline.visible=false}
 }
 function warp(x,y,z){
   for(let r=0;r<=3;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
     if(!get(floor(x)+i,y-1,floor(z)+j)||blocked(x+i,y,z+j))continue;
     stop();p.set(x+i,y,z+j);vx=vy=vz=stepHeight=jumpBuffer=0;grounded=true;
     yaw=y<0?-2.36:-.28;pitch=y<0?-.38:-.68;return true
   }
   return false
 }
 // Keep the faces and the work in the same view without changing aim.
 // Check every step back for walls, including blocks the player has placed.
 function conversation(dt,input,amount){
   if(!host)return;
   if(input.x||input.z||input.lookX||input.lookY||input.jump||input.mine||third||!api.speaking)watching=false;
   frame+=((watching?1:0)-frame)*(1-exp(-dt*10));
   if(!watching&&frame<.003){host=null;return}
   if(!amount||third)return;
   const dx=p.x-host.x,dz=p.z-host.z,range=hypot(dx,dz),mix=frame*amount;
   const bell=host===crowd.yui?crowd.listen:0;
   const back=clamp((camera.aspect<.81?2.24:1.83)+.59*bell-range,0,1.73)*mix;
   if(range>.001)for(let i=1;i<=16&&back>0;i++){
     const x=p.x+dx/range*back*i/16,z=p.z+dz/range*back*i/16;
     if(get(floor(x),floor(camera.position.y),floor(z)))break;
     camera.position.x=x;camera.position.z=z
   }
   const bench=host===crowd.moss,narrow=camera.aspect<.81;
   const at=bench?1.27:(narrow?1.47:1.38)-.42*bell;
   const x=camera.position.x-host.x+.39*bell,z=camera.position.z-host.z;
   look.set(Math.atan2(host.y+at-camera.position.y,hypot(x,z)),Math.atan2(x,z),0);
   camera.quaternion.slerp(portrait.setFromEuler(look),mix)
 }
 function arrive(info){
   // Leave the steering room between the two entrance lanterns clear.
   p.set(clamp(info.lane??.5,-5.5,5.5),6,30.5);
   while(blocked(p.x,p.y,p.z))p.y++;
   third=false
 }
 if(api.arrival)arrive(api.arrival);

 let stepHeight=0,rideEye=0,lastChime=-1,crouching=false;
 function chimeAt(x,y,z,vol=.78){
   const dx=x+.5-p.x,dz=z+.5-p.z,d=max(1,hypot(dx,dz));
   const pan=.72*(cos(yaw)*dx-sin(yaw)*dz)/d;
   const step=ringChime(api,x,y,z,pan,vol);
   dig.chime(x,y,z,step)
 }
 let stride=0,landing=0,obstacle=0,inWater=false,sprung=false;
 function physics(dt,input){
   let crouch=input.crouch||blocked(p.x,p.y,p.z);
   crouching=crouch;
   const wet=p.y<waterLevel-.19&&liquid(p.x,p.z,p.y+.16);
   if(wet&&!inWater&&dt)dig.step(p,.85,true);
   inWater=wet;
   coyote=grounded?.095:max(0,coyote-dt);
   jumpBuffer=max(0,jumpBuffer-dt);
   const moving=hypot(input.x,input.z);
   const speed=(wet?3.65:crouch?1.84:input.boost?7.16:4.89)/max(1,moving);
   const sliding=grounded&&!wet&&!crouch&&get(floor(p.x),floor(p.y-.01),floor(p.z))===B.glass&&!mine.onRoad(p.x,p.y,p.z);
   const factor=1-exp(-dt*(sliding?moving?5.2:2.7:grounded?22:wet?14:6.2));
   vx+=(speed*(cos(yaw)*input.x-sin(yaw)*input.z)-vx)*factor;
   vz+=(speed*(-sin(yaw)*input.x-cos(yaw)*input.z)-vz)*factor;
   if((input.jump||jumpBuffer>0)&&(coyote>0||wet)){
     vy=wet?6.5:8.18;grounded=false;jumpBuffer=coyote=0;
   }
   if(wet&&!input.jump&&vy<3){
     const force=input.crouch?-13:clamp((waterLevel-1.39-p.y)*27,-11,17);
     vy+=(force-6.1*vy)*dt
   }else vy=max(-26,vy-(wet?11:24)*dt);
   const dx=vx*dt,dz=vz*dt,dy=vy*dt;
   // Test the next position at the height of the rail underneath it.
   // Otherwise the old head height catches the next beam going down.
   const deck=grounded&&dy<0?mine.railFloor(p.x+dx,p.z,radius):null;
   const step=deck!=null&&abs(deck-p.y)<.18?deck:p.y;
   const edge=(x,z)=>crouch&&!wet&&grounded&&mine.railFloor(x,z,radius)==null&&!blocked(x,p.y-.09,z,true);
   const bump=grounded&&!crouch&&moving>.2&&blocked(p.x+dx,step,p.z+dz)&&!blocked(p.x+dx,p.y+1.01,p.z+dz);
   if(bump&&mine.onRoad(p.x,p.y,p.z)&&mine.onRoad(p.x+dx+Math.sign(dx)*radius,p.y+1,p.z+dz+Math.sign(dz)*radius)){
     p.y++;stepHeight=min(1.27,stepHeight+.98)
   }
   obstacle=bump?obstacle+dt:0;
   if(obstacle>.11&&input.touch&&input.z>0)jumpBuffer=.13;
   if(!blocked(p.x+dx,bump?p.y:step,p.z,crouch)&&!edge(p.x+dx,p.z)&&!crowd.obstructs(p,dx,0,radius)){
     p.x+=dx;if(!bump)p.y=step
   }else vx=0;
   if(!blocked(p.x,p.y,p.z+dz,crouch)&&!edge(p.x,p.z+dz)&&!crowd.obstructs(p,0,dz,radius))p.z+=dz;else vz=0;
   const rails=mine.railFloor(p.x,p.z,radius);
   const stepOn=rails!=null&&dy<=0&&p.y+dy<=rails&&(p.y>=rails||grounded&&p.y>=rails-1.061)
     &&!blocked(p.x,rails,p.z,crouch);
   if(stepOn||blocked(p.x,p.y+dy,p.z,crouch)){
     if(dy< -dt*3&&!grounded){
       landing=min(1,-vy/10);if(!wet)dig.step(p,.56+landing*.33,false);
       const drop=trauma(-vy);
       if(drop&&!wet&&!sprung&&!onSpringboard())life.damage(drop,'That was a long way down.',true)
     }
     grounded=dy<0;
     if(stepOn){
       if(rails-p.y>.081)stepHeight=min(1.27,stepHeight+rails-p.y);
       p.y=rails
     }else if(grounded)p.y=floor(p.y+.0001);
     vy=0
   }else{p.y+=dy;grounded=false}
   if(wet||grounded)sprung=false;
   if(grounded&&!crouch&&onSpringboard()){
     sprung=true;
     // A tap drops into the skylight. Holding through contact clears the ridge.
     vy=input.jump?21:14.8;grounded=false;coyote=0;api.foley('springboard',input.jump?1:.76)
   }
   if(grounded&&!wet){
     const cx=floor(p.x),cy=floor(p.y-.02),cz=floor(p.z);
     if(get(cx,cy,cz)===EXTRA.chime){
       const cell=at(cx,cy,cz);
       if(cell!==lastChime){lastChime=cell;chimeAt(cx,cy,cz,input.boost?.88:.68)}
     }else lastChime=-1
   }else lastChime=-1;
   if(grounded||wet){
     const travel=hypot(vx,vz)*dt;
     bob+=travel*2;stride+=travel;
     if(stride>1.54){
       stride-=1.54;
       if(!crouch)dig.step(p,input.boost?.62:wet?.54:.39,wet,yaw)
     }
   }
   eye+=((crouch?1.27:1.62)-eye)*(1-exp(-dt*25))
 }
 // The same footprint that stops the fall should compress the spring.
 function onSpringboard(){
   for(let x=floor(p.x-radius);x<=p.x+radius;x++)for(let z=floor(p.z-radius);z<=p.z+radius;z++)
     if(get(x,floor(p.y-.01),z)===15)return true;
   return false
 }
 function aim(){
   // Use the player's eye even on a re-pick after an edit in third person.
   // Head bob, the landing dip and camera clearance must not move the target.
   const origin=sight.copy(p);origin.y+=eye;
   direction.set(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));
   // Traverse voxel faces in order, including at shallow angles and corners.
   let x=floor(origin.x),y=floor(origin.y),z=floor(origin.z);
   const sx=Math.sign(direction.x),sy=Math.sign(direction.y),sz=Math.sign(direction.z);
   const dx=abs(1/direction.x),dy=abs(1/direction.y),dz=abs(1/direction.z);
   let tx=sx?(sx>0?x+1-origin.x:origin.x-x)*dx:Infinity;
   let ty=sy?(sy>0?y+1-origin.y:origin.y-y)*dy:Infinity;
   let tz=sz?(sz>0?z+1-origin.z:origin.z-z)*dz:Infinity;
   while(min(tx,ty,tz)<7.8){
     const px=x,py=y,pz=z;
     if(tx<=ty&&tx<=tz){x+=sx;tx+=dx}
     else if(ty<=tz){y+=sy;ty+=dy}
     else{z+=sz;tz+=dz}
     if(crowd.occupied(x,y,z))return null;
     if(get(x,y,z))return {x,y,z,px,py,pz}
   }
   return null
 }
 function fits({px,py,pz}){
   if(!inside(px,py,pz)||get(px,py,pz)||crowd.occupied(px,py,pz)||wild.occupied(px,py,pz))return false;
   const bea=mine.position;
   if(abs(px+.5-bea.x)<.83&&abs(pz+.5-bea.z)<.83&&py>=bea.y&&py<bea.y+2)return false;
   return !(px+1>p.x-radius&&px<p.x+radius&&py+1>p.y&&py<p.y+1.8&&pz+1>p.z-radius&&pz<p.z+radius)
 }
 function read(){
   details.letter();api.foley('unfold');
   api.discover('valley-letter','A letter from Keith reads “What shall I do today?” A pressed cherry blossom falls out.')
 }
 let mining=null,swingAge=0,gap=0;
 function stop(){
   mining=null;dig.fracture(null)
 }
 function changed(){
   if(!api.has('valley-block'))api.discover('valley-block','The council has approved your renovation.');
   target=aim()
 }
 function swing(){
   swingAge=.225;swipe=1;
   dig.hit(mining, mining.b,false)
 }
 function begin(){
   if(!target||mining)return;
   const {x,y,z}=target,b=get(x,y,z);
   if(y===-depth){api.note('The bedrock holds up the valley.',2);return}
   if(!b||b===14)return;
   const duration=b===EXTRA.lantern?.28:b===EXTRA.chime?.46:([0,.37,.59,.73,.58,.23,.32,.27,.92,.22,.36,.68,.56][b]||.48);
   mining={...target,b,progress:0,duration:duration/pack.pick};
   swing()
 }
 function extract(dt,heldDown){
   gap=max(0,gap-dt);swingAge=max(0,swingAge-dt);
   if(mining&&(!heldDown||!target||target.x!==mining.x||target.y!==mining.y||target.z!==mining.z))stop();
   if(!mining&&!gap&&heldDown&&target?.y>-depth)begin();
   if(!mining)return;
   const {x,y,z,b}=mining;
   mining.progress+=dt/mining.duration;
   if(mining.progress<1){
     dig.fracture(mining,mining.progress);
     if(!swingAge)swing();
     return
   }
   dig.hit(mining,b,true);edit(x,y,z,0);
   dig.add(b,x+.5,y+.51,z+.5);
   if((b===5||b===7)&&(Math.imul(x,31)+y*7+z*3)%5===0)pack.earn(B.fruit);
   gap=.13;stop();changed()
 }
 function action(name){
   if(name==='view'){third=!third;host=null;watching=false;frame=0;return}
   if(name==='reset'){api.stopVoice();mine.cancel();wild.cancel();stop();spawn();return}
   if(mine.riding){if(name==='use'||name==='jump')mine.cancel();return}
   if(name==='primary'||name==='secondary')watching=false;
   if(name==='jump'){jumpBuffer=.15;return}
   if(/^digit[1-9]$/.test(name)){pack.choose(+name.slice(-1)-1);return}
   if(name==='prev'||name==='next'){pack.choose(pack.active+(name==='next'?1:-1));return}
   if(name==='use'){
     if(wild.pet(prompt))return;
     if(prompt==='Talk to Bea'){host=mine.position;watching=!third;frame=0}
     if(prompt==='Lift to the vault'){vaultLiftUsed=true;vaultRunActive=false}
     if(prompt==='Power the lift'&&vaultRunActive&&!vaultLiftUsed)finishVaultRun();
     if(mine.use(prompt,p,warp))return;
     if(prompt==='Read the letter')read();
     else if(prompt==='Ring cedar chime'&&target){chimeAt(target.x,target.y,target.z,.9);swipe=.65}
     else if(prompt==='Back to Arrakis')api.exit();
     else if(prompt==='Pour tea'||prompt==='Drink tea')details.pour();
     else if(tape.prompt&&prompt===tape.prompt&&tape.use())return;
     else if(prompt&&!api.speaking){
       if(prompt==='Talk to Yui'||prompt==='Talk to Moss'){
         host=prompt==='Talk to Moss'?crowd.moss:crowd.yui;
         watching=!third;frame=0
       }
       crowd.use(prompt)
     }
     return
   }
   if(name==='inspect'){
     if(target&&get(target.x,target.y,target.z)===14)read();
     return
   }
   if(name!=='primary'&&name!=='secondary'||details.serving)return;
   if(name==='primary'&&wild.attack(current,yaw,pitch,eye,api.mobile())){stop();return}
   if(name==='secondary'&&meals[current]){life.eat(current);return}
   if(name==='secondary'&&current&&!isPlaceable(current)){api.note(extraInstruction(current,api.mobile())||instruction(current,api.mobile()),1.6);return}
   if(!target){api.note('Aim at the face of a nearby block.',1.5);return}
   const {x,y,z,px,py,pz}=target;
   if(get(x,y,z)===14){read();return}
   if(name==='primary'){begin();return}
   stop();
   if(!current){
     api.note(pack.empty?(api.mobile()?'Hold Break, then walk up to the block.':'Hold X, then walk up to the block.'):'Choose a block from your hotbar.',2);
     return
   }
   if(!fits(target)){api.note('Take a step back to make room.',1.5);return}
   edit(px,py,pz,current);dig.place(px,py,pz,current,px-x,py-y,pz-z);pack.spend();
   if(current===EXTRA.chime)chimeAt(px,py,pz,.72);
   crowd.onBlockPlaced(px,py,pz,current,(bx,by,bz,bb)=>{if(bb===EXTRA.chime)chimeAt(bx,by,bz,.54)});
   swipe=1;changed()
 }
 function update(dt,t,input){
   if(life.revive(dt))return;
   yaw-=input.lookX*.0035;
   pitch=clamp(pitch-input.lookY*.0033,-1.548,1.548);
   input.touch=api.mobile();
   const steps=max(1,Math.ceil(dt*110));
   const ride=mine.advance(dt,p,(dir,y,grade)=>{
     vx=vy=vz=0;grounded=true;stop();
     rideEye=y-p.y-.208;
     yaw+=Math.atan2(sin(-dir*PI/2-yaw),cos(-dir*PI/2-yaw))*(1-exp(-10*dt));
     pitch+=(dir*(.246+.74*grade*api.motion.amount)-pitch)*(1-exp(-dt*9))
   });
   if(!ride){
     for(let n=0;n<steps&&!life.lost;n++)physics(dt/steps,input);
     rideEye*=exp(-dt*15)
   }
   stepHeight*=exp(-dt*14);
   if(life.lost)return;
   caverns();
   landing*=exp(-dt*10);
   const {amount,impacts,speed}=api.motion;
   const lens=(camera.aspect<.85?80:76)+(input.boost&&input.z>0?4*speed:0);
   const fov=!speed||dt===0?lens:camera.fov+(lens-camera.fov)*(1-exp(-dt*9));
   if(camera.near!==.04||camera.far!==200||camera.fov!==fov){
     camera.near=.04;camera.far=200;camera.fov=fov;camera.updateProjectionMatrix()
   }
   const motion=amount*min(1,hypot(vx,vz)/4.89);
   camera.position.copy(p);camera.position.y+=eye-stepHeight+rideEye+sin(bob)*.033*motion-landing*.109*impacts;
   camera.rotation.set(pitch,yaw,0,'YXZ');
   details.followPour(input,third,amount);
   camera.updateMatrixWorld();target=aim();
   if(pickupAge>0&&(pickupAge-=dt)<=0)pack.draw();
   const busy=!!(details.serving||ride||belt.closest('.choosing'));
   const fighting=wild.control(dt,input,current,yaw,pitch,eye,busy);
   fending=max(0,fending-dt);
   if(wild.swing()){swipe=1;fending=.26}
   extract(dt,input.mine&&!busy&&!fighting);dig.update(dt,t,p,third?null:camera);
   life.update(dt,t,hypot(vx,vz),p.y+eye<waterLevel&&liquid(p.x,p.z,p.y+eye),!!mining);
   if(life.lost)return;
   const canine=wild.update(dt,yaw,canReach,ride||details.serving);
   light.lamp.value.copy(wild.lamp);
   const threat=wild.threat;
   life.threat(threat,p,yaw);
   if(life.lost)return;
   if(p.y>2.5){
     if(vaultRunActive||vaultLiftUsed||vaultRunDone)resetVaultRun()
   }else{
     if(!vaultRunActive&&!vaultLiftUsed&&!vaultRunDone&&p.x<=-12.5&&p.y>-1.5){
       vaultRunActive=true;vaultRunTime=0
     }
     if(vaultRunActive&&dt>0){
       vaultRunTime+=dt;
       if(hypot(p.x-16.5,p.y+93,p.z+11.5)<=4)finishVaultRun()
     }
   }
   applyMood();
   border.visible=!photo&&!!target&&!busy&&!weapons.includes(current)&&!fending;
   if(target){
     border.position.set(target.x+.5,target.y+.5,target.z+.5);
     border.material.color.copy(borderDay);
     if(mining)border.material.color.lerp(borderHot,min(1,mining.progress))
   }
   ghost.visible=outline.visible=!photo&&!!(isPlaceable(current)&&target&&!details.serving&&!mining&&get(target.x,target.y,target.z)!==14&&fits(target));
   if(ghost.visible){
     ghost.position.set(target.px+.5,target.py+.5,target.pz+.5);
     outline.position.copy(ghost.position)
   }
   const nearMail=hypot(p.x-.5,p.y-6,p.z+11.5)<3.35&&
     (target&&get(target.x,target.y,target.z)===14||canReach(.5,7.42,-10.9));
   let animal=crowd.update(dt,t,p,yaw,pitch,bob,min(1,hypot(vx,vz)/6),!grounded,sin(PI*swipe),third,{crouch:crouching,holdingFruit:current===B.fruit});
   mine.sit(third);
   const ambient=api.reduced?0:t;
   // A wolf behind the cart should not take a tap aimed at the track.
   const atCart=p.distanceTo(mine.seat.position)<1.14;
   const station=mine.update(dt,ambient,p,revision,!atCart&&(!!canine||!!animal&&crowd.facingPet()));
   if(canine)animal=canine;
   if(station&&(!canine||station!=='Talk to Bea'))animal=station;
   details.update(dt,ambient,p,brook.rings,third,vx,vz);
   motes.update(dt,ambient,p,vx,vz,life.sun);
   // Aiming down at the practice stump is an edit, even if the fox is nearby.
   const drop=dig.nearest;
   if(target?.x===bench.x&&target.z===bench.z&&target.y===bench.y||
      drop&&pitch<-.32&&hypot(drop.x-p.x,drop.z-p.z)<3&&animal!=='Take the bell')animal='';
   const tea=details.table(p);
   const atGate=p.y>4&&p.z>29&&abs(p.x)<10;
   const atChime=target&&get(target.x,target.y,target.z)===EXTRA.chime&&!mining&&!busy;
   tape.update(dt,ambient,p.x,p.y,p.z,yaw);
   // Bea's radio call can play while the lift is running. Don't strand a player next to a live pod.
   const text=ride?'Get out':details.serving||api.speaking&&!mine.liftPrompt(animal)?'':animal==='Take the bell'?animal:inWater?'':nearMail?'Read the letter':atGate&&cos(yaw)<-.35?'Back to Arrakis':tea&&canReach(13.91,7.2,-11.92)?tea:animal||tape.prompt||(atChime?'Ring cedar chime':'');
   if(dt&&p.y>4&&p.z>31.4&&vz>.1)api.cross('dunes',{speed:0,lane:p.x});
   conversation(dt,input,amount);
   if(belt.classList.contains('listening')!==watching)belt.classList.toggle('listening',watching);
   // Keep the bridge in view while crossing. The edit still takes effect
   // on the aimed face when the player places a block on the move.
   const walking=clamp((hypot(vx,vz)-.8)/3.2,0,1);
   if(ghost.visible){
     ghost.material.opacity=.29*(1-walking);
     outline.material.opacity=.92-.84*walking
   }
   // A choice blocks editing. Moss's next line invites the player
   // to break a log and should leave the pickup hint visible.
   const talking=details.serving||watching||api.speaking&&!!belt.closest('.choosing');
   if((animal||talking||walking===1||ride)&&!mining)border.visible=ghost.visible=outline.visible=false;
   held.visible=!photo&&!third&&!details.sipping&&!mine.riding;
   if(third&&mine.riding)mine.follow(camera);
   else if(third){
     camera.getWorldDirection(direction);
     for(let i=1;i<=22;i++){
       probe.copy(camera.position).addScaledVector(direction,-.18);probe.y+=.029;
       if(get(floor(probe.x),floor(probe.y),floor(probe.z)))break;
       camera.position.copy(probe)
     }
     camera.lookAt(p.x+direction.x*5,p.y+1.46+direction.y*5,p.z+direction.z*5)
   }
   if(text!==prompt){prompt=text;api.prompt(text)}
   label.hidden=!!text||talking||walking>.15;
   const touch=input.touch;
   const bow=current===B.bow,armed=weapons.includes(current);
   const close=threat&&hypot(threat.x-p.x,threat.z-p.z)<3.4;
   if(touch){
     const primary=api.root.querySelector('#thumbs [data-control=primary]'),secondary=api.root.querySelector('#thumbs [data-control=secondary]');
     const strike=bow?'Draw':armed||close?'Strike':'Break',place=current===B.tonic?'Drink':meals[current]?'Eat':'Place';
     if(primary&&primary.textContent!==strike)primary.textContent=strike;
     if(secondary){
       if(secondary.textContent!==place)secondary.textContent=place;
       const hide=!!current&&!meals[current]&&!isPlaceable(current);
       if(secondary.hidden!==hide)secondary.hidden=hide
     }
   }
   const help=text||talking?'':mining?'Breaking '+name(mining.b)+'  '+floor(100*mining.progress)+'%':
     inWater?(touch?'Hold Crouch to dive. Jump to climb out.':'Hold C to dive. Space to climb out.'):
     obstacle>.15?(touch?'Tap Jump to climb the step.':'Press Space to jump.'):
     p.z>22&&abs(p.x)<10&&cos(yaw)>.6&&!api.has('valley-block')?'Moss is on the left. Yui’s by the bridge.':
     drop&&hypot(p.x-drop.x,p.z-drop.z)<10?'Walk up to the '+name(drop.b).toLowerCase()+' to pick it up.':
     threat?.fuse?'Get clear of the seedpod!':
     close&&!armed&&!mining?(touch?'Face it and hold Strike.':'Face it and hold X to strike.'):
     bow?(pack.has(B.arrow)?instruction(current,touch)+'  ·  '+pack.amount(B.arrow)+' left':'Make arrows from slate and cedar planks.'):
     walking>.15?'':
     target&&get(target.x,target.y,target.z)===15?(touch?'Run forward. Tap Jump for the skylight or hold for the roof.':'Run forward. Tap Space for the skylight or hold for the roof.'):
     target?.x===7&&target.y===5&&target.z===-10&&current===15?(touch?'Tap Place, then jump onto the springboard.':'Press G, then jump onto the springboard.'):
     current===15&&p.z>=0&&p.z<17?'Turn right at the letterbox across the bridge.':
     current===15&&p.z<0&&p.x<9?'Place the springboard on the green tile by the tea house.':
     target&&get(target.x,target.y,target.z)===14?(touch?'Tap Break to read the letter.':'Click to read the letter.'):
     current===11&&abs(p.x-carpenter.x)<3&&abs(p.z-carpenter.z)<4?
       (touch?'Open Inventory and choose Cedar planks.':'Press E and choose Cedar planks.'):
     life.food<=5?'Eat an apple or make stew in your inventory.':
     current&&!isPlaceable(current)?(extraInstruction(current,touch)||instruction(current,touch)):
     mine.goal(p)?mine.goal(p):
     !target?'':
     !current&&pack.empty?(touch?'Hold Break to dig ':'Hold X or the left mouse button to dig ')+name(get(target.x,target.y,target.z)).toLowerCase():
     !current?'':
     !fits(target)?'Step back to make room.':
     touch?'Tap Place to build'+(pack.canCraft?'  ·  Inventory to craft':''):
     'G to place  ·  Hold G to build'+(pack.canCraft?'  ·  E to craft':'');
   if(help!==hint.textContent)hint.textContent=help;
   swipe=max(0,swipe-5*dt);
   const digging=!!mining||swingAge>0||!armed&&!!fending;
   pick.visible=pack.pick>1&&digging;
   block.visible=isPlaceable(current)&&!digging&&!details.sipping&&!crowd.petting;
   const swing=api.reduced?0:sin(PI*swipe),ratio=min(1,camera.aspect/1.24);
   const bounce=sin(bob)*.021*motion+clamp(-vy*.006,-.056,.054)*amount-landing*.047*impacts;
   held.position.set((.517-(digging?.227:.095)*swing)*ratio,-.385+(digging?.18:.084)*swing+bounce-.41*frame,-.52-.12*swing);
   if(armed){
     held.position.x=bow?.057+ratio*(.33-.122*wild.drawn):(.08+.376*ratio)*(1-.7*swing);
     held.position.y+=bow?.141+.09*wild.drawn:.005;
     held.position.z-=bow?.25:.137
   }
   held.position.applyQuaternion(camera.quaternion).add(camera.position);
   held.quaternion.copy(camera.quaternion);
   held.rotateY(bow?.54:.27+swing*.46);
   held.rotateX(bow?-.61:-.22+swing*(pick.visible?-1.25:.25));
   held.scale.setScalar(.77+.23*ratio);
   tools.update(digging||details.sipping||crowd.petting||ride?0:current,third,swing,wild.drawn,ratio);
   elbow.visible=pat.visible=false;
   if(!photo&&!third&&crowd.petting&&!digging)crowd.petHand(camera,held,elbow,pat,tips,thumb);
   light.clock.value=ambient;light.torch.value=pack.has(B.lamp)?1:0;
   const h=camera.position.y,k=clamp((5-h)/8,0,1);
   cave.color.lerpColors(air.color,dusk,Math.sqrt(k));cave.density=.0144+.058*k;
   scene.fog=h<waterLevel&&liquid(camera.position.x,camera.position.z,h)?submerged:k?cave:air;
   brook.update(dt,ambient,p,yaw,revision,vx,vz)
 }
 return {get gateDistance(){return p.y>4?31.4-p.z:Infinity},get caught(){return life.lost},get portrait(){return crowd.model},update,action,inventory,chart,listener,arrive,atmosphere,photoMode,preparePeople,pauseFilm(){wild.lower();stop()},preview(on,fromSand){
   if(fromSand)scene.fog=on?approachFog:air;
   crowd.preview(on);held.visible=elbow.visible=false;border.visible=ghost.visible=outline.visible=false
 },recover(){api.stopVoice();life.recover();mine.cancel();wild.cancel();stop();spawn();api.note('Back on the garden path.',1.4)},dispose(){linking?.return();linking=null;tape.dispose();details.dispose();motes.dispose();mesher.dispose();tools.dispose();life.dispose();dig.dispose();brook.dispose();light.dispose();border.geometry.dispose();border.material.dispose();ghost.material.dispose();outline.material.dispose();sky.geometry.dispose();sky.material.dispose();vapour.dispose();belt.remove()}}
}
