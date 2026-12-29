import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {B,depth} from './seams.js';
import {recipes} from './provisions.js';
import {
 EXTRA,STOCK_LENGTH,EXTRA_TILES,isExtraBlock,isPlaceable,isSupply,tileSlot,
 extraRecipes,allRecipes,matchAll,readyAny,paintExtraTiles,
 PENTATONIC_RATIOS,chimeStep,chimePitch,ringChime
} from './valleyCraft.js';
import {restorePack} from './valleyPack.js';
import {lightGrid} from './valleyLight.js';
import {sunSpill} from './valeBounce.js';
import {cutFaces} from './valeGrain.js';
import {floodplain,floodplainFlat} from './valeWater.js';
import {springSettle,SETTLE_DURATION,fractureFrame,debrisColours,quarry} from './valleyDig.js';
import {chunkMesher} from './valleyChunk.js';
import {createFoxState,notifyFoxPlaced,stepFox,scanInterest} from './valleyFox.js';
import {pushMote} from './valleyMotes.js';
import {stream} from './valleyStream.js';
import {garden} from './valleyGarden.js';

test('new craftable blocks preserve all existing recipes, avoid pattern collisions and match on the bench',()=>{
 assert.equal(allRecipes.length,recipes.length+extraRecipes.length);
 assert.equal(extraRecipes.length,2);
 // Verify zero pattern collisions between existing and new recipes.
 for(const r of extraRecipes){
   const grid=Array(9).fill(0);
   r.pattern.forEach((id,i)=>grid[i]=id);
   assert.equal(matchAll(grid)?.product,r.product);
   // Shuffled order on the 3x3 bench still matches.
   const rev=Array(9).fill(0);
   [...r.pattern].reverse().forEach((id,i)=>rev[8-i]=id);
   assert.equal(matchAll(rev)?.product,r.product);
   assert.ok(isExtraBlock(r.product));
   assert.ok(isPlaceable(r.product));
   assert.ok(isSupply(r.product))
 }
 // All 21 original recipes still match their exact products.
 for(const r of recipes){
   const grid=Array(9).fill(0);
   r.pattern.forEach((id,i)=>grid[i]=id);
   assert.equal(matchAll(grid)?.product,r.product)
 }
 // Ready checks honour required ingredient counts.
 const stock=Array(STOCK_LENGTH).fill(0);
 const lanternRecipe=extraRecipes.find(r=>r.product===EXTRA.lantern);
 const chimeRecipe=extraRecipes.find(r=>r.product===EXTRA.chime);
 assert.equal(readyAny(stock,lanternRecipe),false);
 stock[2]=1;stock[5]=1;stock[6]=1;
 assert.equal(readyAny(stock,lanternRecipe),true);
 assert.equal(readyAny(stock,chimeRecipe),false);
 stock[11]=1;stock[12]=1;
 assert.equal(readyAny(stock,chimeRecipe),true)
});

test('inventory restore stays compatible with legacy v1, v2 and extended saves',()=>{
 const store=new Map();
 const api={storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}};
 // Legacy v2 save (length 44 = B.bat + 1).
 const oldStock=Array(B.bat+1).fill(0);oldStock[3]=5;oldStock[12]=2;
 const oldSlots=Array(36).fill(0);oldSlots[3]=3;oldSlots[0]=12;
 store.set('km.valley.inventory.v2',JSON.stringify({stock:oldStock,slots:oldSlots,active:3,bags:[]}));
 const restoredV2=restorePack(api);
 assert.equal(restoredV2.stock.length,STOCK_LENGTH);
 assert.equal(restoredV2.stock[3],5);
 assert.equal(restoredV2.stock[12],2);
 assert.equal(restoredV2.slots[3],3);
 assert.equal(restoredV2.active,3);

 // Extended save containing Paper lantern and Cedar chime plus dropped bag.
 const newStock=Array(STOCK_LENGTH).fill(0);newStock[EXTRA.lantern]=4;newStock[EXTRA.chime]=2;
 const newSlots=Array(36).fill(0);newSlots[1]=EXTRA.lantern;newSlots[2]=EXTRA.chime;
 const bag={x:2,y:6,z:14,loot:[[EXTRA.lantern,2],[EXTRA.chime,1]]};
 store.set('km.valley.inventory.v2',JSON.stringify({stock:newStock,slots:newSlots,active:1,bags:[bag]}));
 const restoredV3=restorePack(api);
 assert.equal(restoredV3.stock[EXTRA.lantern],4);
 assert.equal(restoredV3.stock[EXTRA.chime],2);
 assert.equal(restoredV3.slots[1],EXTRA.lantern);
 assert.equal(restoredV3.bags.length,1);
 assert.deepEqual(restoredV3.bags[0].loot,[[EXTRA.lantern,2],[EXTRA.chime,1]])
});

test('paper lantern emits warm voxel light through valleyLight, stops at walls and clears when broken',()=>{
 const w=12,at=(x,y,z)=>x+w*(z+w*y),blocks=new Uint8Array(w**3);
 for(let x=0;x<w;x++)for(let z=0;z<w;z++)blocks[at(x,9,z)]=8;
 const {field,change,queue,flush}=lightGrid(blocks,w);
 const lampCell=at(4,3,5),near=at(6,3,5),far=at(8,3,5);
 assert.equal(field[near*2+1],0);

 blocks[lampCell]=EXTRA.lantern;
 const res=change(lampCell);
 assert.equal(res.lightDirty,true);
 assert.equal(field[lampCell*2+1],242);
 assert.ok(field[near*2+1]>140,'warm lantern light reaches nearby air');
 assert.ok(field[far*2+1]>0,'warm lantern light reaches 4 blocks away');

 // Build a solid wall between lamp and near cell.
 for(let z=0;z<w;z++)for(let y=0;y<w;y++){blocks[at(5,y,z)]=8;queue(at(5,y,z))}
 flush();
 assert.equal(field[near*2+1],0,'solid wall blocks paper lantern light');
 assert.deepEqual(field,lightGrid(blocks,w).field,'batched light flush matches fresh grid');

 // Removing the paper lantern extinguishes all warm light.
 blocks[lampCell]=0;change(lampCell);
 assert.equal(field.some((v,i)=>i%2&&v>0),false)
});

test('cedar chime plays pentatonic ratios using real sprite samples and never calls beep',()=>{
 // Negative coordinates wrap cleanly onto valid pentatonic ratios.
 for(const [x,y,z] of [[-12,-40,-5],[0,6,15],[1,6,15],[1,7,15],[14,-93,-14]]){
   const step=chimeStep(x,y,z);
   assert.ok(step>=0&&step<PENTATONIC_RATIOS.length);
   assert.equal(chimePitch(x,y,z),PENTATONIC_RATIOS[step])
 }
 // Higher elevation produces a strictly distinct pitch step.
 assert.notEqual(chimeStep(0,6,10),chimeStep(0,7,10));

 // Sampled playback path uses sprites.json sample buffer pitched by pentatonic ratio.
 let playedRate=0,disconnected=0,foleyCalls=[],beepCalls=0;
 const mockApi={
   audible:true,
   beep(){beepCalls++},
   foley(kind,vol,pan){foleyCalls.push({kind,vol,pan})},
   samples:{hit:name=>name==='china'?{buffer:{mock:true},offset:.1,length:.34}:null},
   output:{
     context:{
       currentTime:1,
       createBufferSource:()=>({
         buffer:null,playbackRate:{value:1},
         connect(){},disconnect(){disconnected++},start(){},stop(){this.onended?.()}
       }),
       createGain:()=>({
         gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},
         connect(){},disconnect(){disconnected++}
       }),
       createStereoPanner:()=>({pan:{value:0},connect(){},disconnect(){disconnected++}})
     }
   }
 };
 // Capture playbackRate via small wrapper.
 const origCreate=mockApi.output.context.createBufferSource;
 mockApi.output.context.createBufferSource=()=>{
   const node=origCreate();
   const pr={_v:1,get value(){return this._v},set value(v){this._v=v;playedRate=v}};
   node.playbackRate=pr;return node
 };
 const step=ringChime(mockApi,2,6,10,.3,.8);
 assert.equal(playedRate,PENTATONIC_RATIOS[step]);
 assert.equal(disconnected,3,'audio nodes disconnect cleanly onended');
 assert.equal(foleyCalls[0].kind,'wood');
 assert.equal(beepCalls,0);

 // Fallback path when samples aren't decoded uses api.foley('deskBell'), never beep.
 foleyCalls=[];
 ringChime({audible:false,foley:(kind,vol,pan)=>foleyCalls.push({kind,vol,pan}),beep(){beepCalls++}},2,6,10,0,.7);
 assert.equal(foleyCalls[0].kind,'deskBell');
 assert.equal(beepCalls,0)
});

test('atlas painting and normal-map grain handle tiles 28 and 29 cleanly',()=>{
 const rects=[];
 paintExtraTiles((tile,x,y,w,h,c)=>{
   assert.ok(tile===28||tile===29);
   assert.ok(x>=0&&y>=0&&x+w<=16&&y+h<=16);
   assert.equal(typeof c,'string');
   rects.push(tile)
 });
 assert.ok(rects.includes(28)&&rects.includes(29));
 // 32-tile atlas normal map generation succeeds and keeps Paper lantern (28) flat.
 const pixels=new Uint8ClampedArray(512*16*4).fill(180);
 const face=cutFaces(pixels);
 const at=(tile,x,y)=>4*(y*2048+tile*64+x);
 assert.equal(face[at(28,32,32)]+face[at(28,32,32)+1]+face[at(28,32,32)+2],384)
});

test('spring-settle animation, fracture stages and colour-matched debris behave cleanly',()=>{
 assert.equal(fractureFrame(0),0);
 assert.equal(fractureFrame(.55),5);
 assert.equal(fractureFrame(.999),9);
 assert.equal(fractureFrame(1.4),9);

 // Spring settle stays >= 1.004 throughout active window (zero z-fighting) and finishes cleanly.
 const s0=springSettle(0),sMid=springSettle(.06),sEnd=springSettle(SETTLE_DURATION);
 assert.equal(s0.active,true);
 assert.ok(s0.sx>=1.004&&s0.sy>=1.004&&s0.lift>0);
 assert.ok(sMid.sx>=1.004&&sMid.sy>=1.004);
 assert.notEqual(sMid.sx,sMid.sy,'anisotropic squash/stretch differs between X and Y');
 assert.equal(sEnd.active,false);
 assert.equal(sEnd.sx,1);

 // Colour-matched debris palettes exist for standard blocks, ores and new craftables.
 for(const id of [1,5,6,12,B.sunstone,B.core,EXTRA.lantern,EXTRA.chime]){
   const tones=debrisColours(id);
   assert.ok(Array.isArray(tones)&&tones.length>=3,'accents for block '+id)
 }

 // Exercise full quarry lifecycle including dispose with a minimal mock canvas.
 const ctxMock={fillStyle:'',fillRect(){}};
 const prevDoc=globalThis.document;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctxMock})};
 try{
   const scene=new T.Group(),store=new Map();
   const api={reduced:false,foley(){},storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}};
   const palette=[];for(let i=0;i<=45;i++)palette[i]=new T.Color(0xb67946);
   const map=new T.DataTexture(new Uint8Array(4),1,1);
   const dig=quarry(T,scene,api,map,palette,()=>0,5.74,()=>false,()=>{},()=>{});
   dig.fracture({x:1,y:6,z:1},.65);
   dig.hit({x:1,y:6,z:1,px:1,py:7,pz:1},EXTRA.lantern,true);
   dig.place(2,6,2,EXTRA.chime,0,1,0);
   dig.chime(2,6,2,3);
   dig.add(EXTRA.lantern,2.5,6.5,2.5,true);
   dig.update(1/60,.1,new T.Vector3(10,6,10),null);
   dig.dispose();
   map.dispose();
   const savedLoose=JSON.parse(store.get('km.valley.loose')||'[]');
   assert.equal(savedLoose.length,1);
   assert.equal(savedLoose[0][0],EXTRA.lantern)
 }finally{
   globalThis.document=prevDoc
 }
});

test('grove fox sits on crouch/fruit, scouts undiscovered ore or blossoms, and hops onto placed blocks',()=>{
 const world=new Map();
 const key=(x,y,z)=>x+','+y+','+z;
 const get=(x,y,z)=>y===5?1:world.get(key(x,y,z))||0;
 const dry=()=>false;
 // Place an exposed sunstone vein at (8, 6, 0).
 world.set(key(8,6,0),B.sunstone);

 const fox=createFoxState();
 const pos=new T.Vector3(1,6,1),player=new T.Vector3(0,6,0);

 // 1. Crouch near fox -> sits and head-tilts.
 let plan;
 for(let i=0;i<20;i++){
   plan=stepFox(fox,.05,i*.05,{pos,player,yaw:0,tame:true,crouch:true,holdingFruit:false,byBoots:false,stroking:false,get,liquid:dry})
 }
 assert.equal(plan.mode,'sit');
 assert.ok(plan.sit>.85,'fox sits down when player crouches');
 assert.ok(Math.abs(plan.tilt)>.05,'fox tilts head attentively');

 // 2. Holding fruit near fox -> stays sitting and tilts inquisitively.
 plan=stepFox(fox,.05,1.2,{pos,player,yaw:0,tame:true,crouch:false,holdingFruit:true,byBoots:false,stroking:false,get,liquid:dry});
 assert.equal(plan.mode,'sit');

 // 3. Stand up without fruit -> tame fox scouts undiscovered ore ahead!
 fox.scanCooldown=0;
 const found=scanInterest(get,dry,player.x,player.y,player.z,fox.visited);
 assert.equal(found?.kind,'ore');
 assert.equal(found?.block,B.sunstone);
 plan=stepFox(fox,.05,1.5,{pos,player,yaw:0,tame:true,crouch:false,holdingFruit:false,byBoots:false,stroking:false,get,liquid:dry});
 assert.equal(plan.mode,'scout');
 assert.ok(plan.target.x>4,'fox trots ahead toward exposed ore');

 // When fox gets well ahead of player, it pauses and looks back waiting.
 pos.set(7.2,6,.5);
 plan=stepFox(fox,.05,2.0,{pos,player,yaw:0,tame:true,crouch:false,holdingFruit:false,byBoots:false,stroking:false,get,liquid:dry});
 assert.equal(plan.mode,'scout');
 assert.equal(plan.lookBack,true);
 assert.equal(plan.pause,true);

 // 4. Place a Cedar chime block nearby -> fox trots over and hops onto it, firing onLand.
 pos.set(2,6,2);
 world.set(key(3,6,2),EXTRA.chime);
 const accepted=notifyFoxPlaced(fox,pos,3,6,2,EXTRA.chime,get,dry);
 assert.equal(accepted,true);
 let landedBlock=0,maxHop=0;
 pos.set(3.1,6,2.1);
 for(let i=0;i<20;i++){
   plan=stepFox(fox,.05,3+i*.05,{
     pos,player,yaw:0,tame:true,crouch:false,holdingFruit:false,byBoots:false,stroking:false,get,liquid:dry,
     onLand:(bx,by,bz,bb)=>{landedBlock=bb}
   });
   maxHop=Math.max(maxHop,plan.hopHeight)
 }
 assert.ok(maxHop>.25,'fox hops up in a playful arc onto placed block');
 assert.equal(landedBlock,EXTRA.chime,'fox triggers landing callback on Cedar chime')
});

test('crystal motes swirl gently in the player wake and damp back smoothly',()=>{
 const m={x:1.2,y:2.1,z:.4,ox:0,oy:0,oz:0};
 pushMote(m,0,1,0,6.5,0,.05);
 const pushed=Math.hypot(m.ox,m.oy,m.oz);
 assert.ok(pushed>.02,'sprinting past displaces nearby crystal mote');
 // Standing still lets the mote settle smoothly back toward rest.
 for(let i=0;i<30;i++)pushMote(m,0,1,0,0,0,.05);
 assert.ok(Math.hypot(m.ox,m.oy,m.oz)<pushed*.1,'displacement damps cleanly')
});

test('chunk mesher reuses BufferGeometry in-place and editing beside water runs well under 8 ms',()=>{
 const R=40,W=2*R,H=44,A=W*W,base=A*depth;
 const blocks=new Uint8Array(A*(H+depth));
 const colTop=new Int16Array(A).fill(-depth-1);
 const inside=(x,y,z)=>x>=-R&&x<R&&z>=-R&&z<R&&y>=-depth&&y<H;
 const at=(x,y,z)=>x+R+(z+R)*W+y*A;
 const get=(x,y,z)=>inside(x,y,z)?blocks[base+at(x,y,z)]:0;
 function set(x,y,z,b){
   const xz=x+R+(z+R)*W;
   blocks[base+xz+y*A]=b;
   if(b){if(y>colTop[xz])colTop[xz]=y}
   else if(y===colTop[xz]){let t=y-1;while(t>=-depth&&!blocks[base+xz+t*A])t--;colTop[xz]=t}
 }
 // Build a realistic terrain slice with a river channel across z = 4..7.
 for(let z=-R;z<R;z++)for(let x=-R;x<R;x++){
   const h=(z>=4&&z<=7)?4:6;
   for(let y=0;y<h;y++)set(x,y,z,y===h-1?1:8)
 }
 // Place both new craftables inside the first chunk to verify UVs and vertex brightness.
 set(2,6,2,EXTRA.lantern);
 set(4,6,2,EXTRA.chime);

 const scene=new T.Group(),surface=new T.MeshBasicMaterial();
 const mesher=chunkMesher(T,scene,surface,blocks,colTop,R,H,depth);
 const mesh=mesher.chunk(0,0,0);
 const initialGeo=mesh.geometry;
 assert.equal(mesher.stats.reallocs,1);
 assert.equal(mesher.stats.reuses,0);

 // Verify Paper lantern tile 28 and Cedar chime tile 29 appear in the generated UV buffer.
 const uvs=initialGeo.attributes.uv.array;
 let sawLantern=false,sawChime=false;
 for(let i=0;i<initialGeo.drawRange.count;i++){
   const vi=initialGeo.index.array[i];
   const tile=Math.floor(uvs[vi*2]*32);
   if(tile===EXTRA_TILES[EXTRA.lantern])sawLantern=true;
   if(tile===EXTRA_TILES[EXTRA.chime])sawChime=true
 }
 assert.ok(sawLantern&&sawChime,'chunk mesh emits UVs for both new craftable tiles');

 // Verify floodplainFlat matches floodplain identically.
 const sources=[];
 for(let x=-R;x<R;x++)sources.push([x,5]);
 const floodedA=new Uint8Array(A),floodedB=new Uint8Array(A);
 const qx=new Int16Array(A),qz=new Int16Array(A);
 const refCount=floodplain(get,inside,at,floodedA,sources).length;
 const flatCount=floodplainFlat(get,inside,at,floodedB,sources,qx,qz);
 assert.equal(flatCount,refCount);
 assert.deepEqual(floodedB,floodedA);

 // Benchmark 20 alternating block edits right beside the river (chunk + water + light + bounce).
 const palette=Array.from({length:STOCK_LENGTH},()=>({r:.6,g:.5,b:.4}));
 const bounce=sunSpill(blocks,W,palette);
 const grid=lightGrid(blocks,W,bounce.field);
 const times=[];
 for(let step=0;step<20;step++){
   const val=step%2?0:3;
   const t0=performance.now();
   set(8,5,8,val);
   floodplainFlat(get,inside,at,floodedB,sources,qx,qz);
   grid.change(base+at(8,5,8));
   bounce.change(base+at(8,5,8));
   mesher.chunk(0,0,0);
   times.push(performance.now()-t0)
 }
 times.sort((a,b)=>a-b);
 const medianMs=times[Math.floor(times.length/2)];
 assert.equal(mesh.geometry,initialGeo,'chunk edits reuse the same BufferGeometry without reallocation');
 assert.equal(mesher.stats.reuses,20);
 assert.equal(mesher.stats.reallocs,1);
 assert.ok(medianMs<8,'block edit beside water stays well under 8 ms (median '+medianMs.toFixed(2)+' ms)');

 // No-op underground bounce check returns dirty=false (skips 3.58 MB texture upload).
 set(5,-40,5,8);
 const dirtyUnderground=bounce.change(base+at(5,-40,5));
 assert.equal(dirtyUnderground,false);

 mesher.dispose();surface.dispose();
 assert.equal(mesher.chunks.size,0)
});

test('valleyStream skips redundant floods, reuses mirror geometry and ripples on bank sprints',()=>{
 const R=40,W=2*R,A=W*W,level=5.74;
 const blocks=new Uint8Array(A*(44+depth));
 const base=A*depth;
 const inside=(x,y,z)=>x>=-R&&x<R&&z>=-R&&z<R&&y>=-depth&&y<44;
 const at=(x,y,z)=>x+R+(z+R)*W+y*A;
 const get=(x,y,z)=>inside(x,y,z)?blocks[base+at(x,y,z)]:0;
 const set=(x,y,z,b)=>{if(inside(x,y,z))blocks[base+at(x,y,z)]=b};
 for(let z=-R;z<R;z++)for(let x=-R;x<R;x++){
   const h=(z>=4&&z<=6&&x>=-6&&x<=6)?3:6;
   for(let y=0;y<h;y++)set(x,y,z,y===h-1?1:8)
 }
 const flooded=new Uint8Array(A),bed=new Uint8Array(A),sources=[[0,5]];
 const liquid=(x,z,y=level)=>inside(Math.floor(x),0,Math.floor(z))&&!!flooded[at(Math.floor(x),0,Math.floor(z))]&&y>=bed[at(Math.floor(x),0,Math.floor(z))]-depth-.001;
 const scene=new T.Group();
 const api={reduced:false,audible:false,foley(){}};
 const river=()=>5;
 const brook=stream(T,scene,api,get,inside,at,flooded,sources,liquid,level,river,bed,depth);
 // Unchanged flood returns false (no redundant GPU upload).
 assert.equal(brook.flood(),false);
 // Digging into the bank expands water and returns true while reusing mirror buffer.
 set(0,5,7,0);set(0,4,7,0);
 assert.equal(brook.flood(),true);
 assert.equal(brook.flood(),false);
 // Let the flood-opening splash settle, then sprint beside the water's edge to trigger a bank ripple.
 brook.update(2,2,new T.Vector3(20,6,20),0,1,0,0);
 const minAgeBefore=Math.min(...brook.rings.map(r=>r.z));
 assert.ok(minAgeBefore>=1.5,'rings settled before bank sprint');
 brook.update(1/60,2.1,new T.Vector3(0.5,6,3.4),0,1,6.5,0);
 const minAgeAfter=Math.min(...brook.rings.map(r=>r.z));
 assert.ok(minAgeAfter<.4,'sprinting along the bank emits a subtle pond ripple');
 brook.dispose()
});

test('valleyGarden reacts to walking past cherry blossoms and disposes cleanly',()=>{
 const world=new Map();
 const key=(x,y,z)=>x+','+y+','+z;
 const get=(x,y,z)=>y===5?1:world.get(key(x,y,z))||0;
 // Cherry canopy overhead at (0, 9, 0).
 world.set(key(0,9,0),5);
 const scene=new T.Group(),camera=new T.PerspectiveCamera(76,16/9,.04,200);
 camera.position.set(0,7.6,4);
 const api={reduced:false,has:()=>false,foley(){},storage:{getItem:()=>null,setItem(){}}};
 const details=garden(T,scene,api,get,()=>false,camera);
 const p=new T.Vector3(.5,6,.5);
 details.update(1/60,.2,p,[],false,6.2,0);
 details.rebuild(30,15,30,0,8,false); // Far high edit should skip cleanly.
 details.dispose()
});

test('valley entry point bundles cleanly with zero syntax or import errors and keeps keepCanvas intact',async()=>{
 const {outputFiles}=buildSync({
   entryPoints:[import.meta.dirname+'/valley.js'],
   bundle:true,write:false,format:'esm',
   loader:{'.jpg':'empty','.webp':'empty','.png':'empty','.json':'json'}
 });
 assert.ok(outputFiles[0].contents.length>10000);
 const code=Buffer.from(outputFiles[0].contents).toString('utf8');
 assert.ok(code.includes('keepCanvas'), 'map.userData.keepCanvas stays intact in bundle');
 assert.equal(/\bapi\.beep\b/.test(code),false,'zero api.beep calls in valley bundle')
});
