import test from 'node:test';
import {buildSync} from 'esbuild';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sandBed} from './sandBed.js';
import {wildlife} from './worm.js';
import {border,coords,turnout,orchardBank,orchardWidth,slideOrchard} from './terrain.js';

test('a district exit keeps its lane on both rotated roads and at the city',()=>{
 for(const [name,gate] of Object.entries(border)){
   for(const lane of [-2.31,0,1.9]){
     const {x,z}=turnout(name,lane);
     const p=coords(name,x,z);
     assert.ok(Math.abs(p.x-lane)<1e-6,name);
     assert.ok(Math.abs(p.z-gate.depth-3)<1e-6,name)
   }
   const p=turnout(name,110);
   assert.ok(Math.abs(coords(name,p.x,p.z).x)<8,'return within the verges')
 }
});

test('the same terrain survives disposal without carrying footprints or a worm into another visit',async()=>{
 // The sky module also imports photographs. The ground test needs only the sun vector.
 const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['sand.js'],
   bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}});
 const {desertFloor}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
 function visit(touchAuto=false){
   const scene=new T.Scene();
   scene.userData.touchAuto=touchAuto;
   const floor=desertFloor(T,scene,new T.Texture(),{twilight:{value:0},lightAxis:{value:new T.Vector3()}});
   const tiles=scene.children.filter(o=>o.geometry?.attributes.lee).map(o=>o.geometry);
   return {floor,geometry:tiles[0],tiles}
 }
 const a=visit();
 a.floor.bed.shade.z=1;a.floor.bed.set(0,3,8,2,4);
 a.floor.soleA.value.set(1,2,3,4);
 a.geometry.dispose();
 const b=visit();
 for(const name of ['position','normal','lee']){
   const x=a.geometry.attributes[name],y=b.geometry.attributes[name];
   assert.notEqual(x,y);
   assert.equal(x.array,y.array)
 }
 assert.notEqual(a.geometry.index,b.geometry.index);
 assert.equal(a.geometry.index.array,b.geometry.index.array);
 assert.notEqual(a.floor.soleA.value,b.floor.soleA.value);
 assert.equal(b.floor.bed.lift(3,8),0);
 assert.equal(a.floor.bed.lift(3,8),2);
 assert.equal(a.floor.surfaceY(12,47),b.floor.surfaceY(12,47));
 // Every original cell must be drawn exactly once. Reversing its diagonal
 // would put the rendered sand at a different height from the footsteps.
 const mobile=visit(true),reference=b.geometry.index.array,seen=new Set();
 assert.ok(mobile.tiles.length>1);
 const p=new T.Vector3();
 for(const tile of mobile.tiles){
   for(const name of ['position','normal','lee']){
     assert.equal(tile.attributes[name].array,b.geometry.attributes[name].array);
     assert.equal(tile.attributes[name],mobile.geometry.attributes[name])
   }
   const index=tile.index.array;
   for(let i=0;i<index.length;i+=6){
     const cell=index[i],offset=(cell-Math.floor(cell/371))*6;
     seen.add(cell);
     for(let k=0;k<6;k++){
       if(index[i+k]!==reference[offset+k])assert.fail('different cell at '+cell);
       if(!tile.boundingSphere.containsPoint(p.fromBufferAttribute(tile.attributes.position,index[i+k])))assert.fail('bad bounds at '+cell)
     }
   }
   tile.dispose()
 }
 assert.equal(seen.size,370*370);
 assert.equal(mobile.tiles.reduce((count,t)=>count+t.index.count,0),reference.length);
 const grains=scene=>scene.children.find(o=>o.isPoints&&!o.geometry.isInstancedBufferGeometry).geometry.attributes.position.count;
 const deskScene=new T.Scene(),touchScene=new T.Scene(),lowScene=new T.Scene();
 touchScene.userData.touchAuto=true;lowScene.userData.lowPower=true;
 for(const s of [deskScene,touchScene,lowScene])desertFloor(T,s,new T.Texture(),{twilight:{value:0},lightAxis:{value:new T.Vector3()}});
 assert.equal(grains(deskScene),4300);
 assert.ok(grains(touchScene)<2000&&grains(lowScene)<grains(touchScene));
 assert.ok(lowScene.children.filter(o=>o.geometry?.attributes.lee).length>1);
 b.geometry.dispose()
});

test('pressure lifts and excavates the bed without a discontinuity at the edge',()=>{
 const bed=sandBed(T);
 bed.shade.z=1;
 bed.set(0,3,8,2,4);bed.set(1,3,8,-3,2);
 assert.equal(bed.lift(3,8),-1);
 assert.ok(bed.lift(5,8)>0);
 assert.ok(bed.lift(6.999,8)<1e-8);
 assert.equal(bed.lift(7,8),0);
 bed.clear();
 assert.equal(bed.lift(3,8),0);
 assert.ok(bed.uniforms.lobes.value.every(l=>!l.w))
});

function run(reduced=false,floor=()=>0,motion,blocked=null){
 const bed=sandBed(T),scene=new T.Scene(),audio=[],events=[];
 const api={reduced,motion,audible:true,foley(...a){audio.push(a)},discover(k){events.push(k)}};
 const worm=wildlife(T,scene,api,floor,blocked,bed);
 const player=new T.Vector3(-81,0,-45);
 const grains=scene.children[0].children.find(o=>o.material?.uniforms?.elapsed);
 return {worm,player,bed,grains,events,audio}
}

test('the leading crest moves with the head and shed sand runs on simulation seconds',()=>{
 for(const hz of [30,60,120]){
   const {worm,player,bed,grains,events,audio}=run();
   assert.ok(worm.canCall(player));
   worm.summon(player,0);
   assert.ok(!worm.canCall(player));
   let previous,travel=0,deep=0;
   for(let i=1;i<=16*hz;i++){
     worm(1/hz,i/hz,player);
     const [wave,trough]=bed.uniforms.lobes.value;
     if(wave.w>.2){
       assert.ok(trough.w<0);
       if(previous)travel+=Math.hypot(wave.x-previous.x,wave.y-previous.y);
       previous=wave.clone();deep=Math.max(deep,wave.w)
     }else previous=null;
     if(i===3*hz){
       const {elapsed,poses}=grains.material.uniforms;
       assert.ok(Math.abs(elapsed.value-3)<1e-6);
       assert.ok(poses.value.image.data.some(v=>v!==0))
     }
   }
   assert.ok(deep>1&&travel>8,'a moving ridge precedes the breach');
   assert.equal(bed.shade.z,0);
   assert.ok(worm.canCall(player));
   assert.deepEqual(events,['sand-song']);
   assert.deepEqual(audio.map(a=>a[0]),['burrow','breakSand','breakSand']);
   assert.ok(audio[1][2]*audio[2][2]<0,'impact sounds cross the stereo field')
 }
});

test('the boundary responds to terrain and clears its deformation on return',()=>{
 function strike(slope){
   const {worm,player,bed,grains,audio}=run(false,(x,z)=>(z+45)*slope);
   const camera=new T.PerspectiveCamera(68,.46,.04,500);
   camera.position.copy(player);camera.position.y+=2;camera.position.z+=8;
   let first;
   for(let i=1;i<=130;i++){
     worm.eat(1/60,i/60,player,0,camera);
     if(audio.length===2)first??=i;
     assert.ok(camera.position.toArray().every(Number.isFinite))
   }
   assert.ok(first>0&&first<123);
   assert.equal(audio.length,3);
   assert.ok(Math.abs(grains.material.uniforms.elapsed.value-130/60)<1e-6);
   worm.reset();
   assert.equal(bed.shade.z,0);
   assert.ok(!grains.parent.visible);
   return first
 }
 assert.notEqual(strike(0),strike(.21))
});

test('the song saves at the first nearby breach and the camera sees the lane beyond a wall',()=>{
 for(const hz of [30,60,120]){
   const {worm,player,events,audio}=run(false,()=>0,undefined,(x,z)=>z< -58);
   const goal=new T.Vector3();
   worm.summon(player,0);
   assert.equal(worm.breach(goal,1),true);
   assert.ok(goal.z>=-58);
   assert.deepEqual(events,[]);
   for(let i=1;i<=2*hz;i++){
     worm(1/hz,i/hz,player);
     if(audio.some(([cue])=>cue==='breakSand'))break;
     assert.deepEqual(events,[])
   }
   assert.deepEqual(events,['sand-song']);
   worm.reset();
   assert.equal(worm.breach(goal,1),false);
   assert.deepEqual(events,['sand-song'])
 }
});

test('a steady boundary camera stays fixed and impact shake can be disabled separately',()=>{
 function strike(amount,impacts){
   const {worm,player}=run(false,()=>0,{amount,impacts});
   const camera=new T.PerspectiveCamera(68,.46,.04,500),track=[];
   camera.position.set(-81,2,-37);
   for(let i=1;i<=131;i++){
     worm.eat(1/60,i/60,player,0,camera);
     track.push([...camera.position,...camera.quaternion,camera.fov])
   }
   return track
 }
 const steady=strike(0,1),sweep=strike(1,0),shake=strike(1,1);
 assert.ok(steady.every(row=>row.every((x,i)=>x===steady[0][i])));
 assert.notDeepEqual(sweep[0],sweep[124]);
 assert.ok(Math.abs(sweep[124][1]-shake[124][1])>.01);
 assert.equal(sweep[124][0],shake[124][0])
});

test('a skiff meets either side of the rising shoulder and can reverse clear',()=>{
 const free=()=>false;
 for(const reduced of [false,true])for(const hz of [30,60,120])for(const sign of [-1,1]){
   const {worm,player}=run(reduced);
   worm.summon(player,0);
   for(let i=1;i<=2*hz;i++)worm(1/hz,i/hz,player);
   const p=new T.Vector3(-110,0,-77+12*sign),yaw=sign===1?0:Math.PI;
   let hits=0;
   for(let i=1;i<=hz;i++){
     p.z-=sign*26/hz;
     worm(1/hz,2+i/hz,p,yaw);
     if(worm.separate(p,0,yaw,true,free))hits++;
     assert.ok(sign*(p.z+77)>4.5,'stayed on the approach side');
     assert.ok(!worm.occludes(p.x,1,p.z),'clear of the skin')
   }
   assert.ok(hits>0);
   const end=p.z;
   for(let i=1;i<=hz;i++){
     p.z+=sign*7/hz;worm(1/hz,3+i/hz,p,yaw);
     worm.separate(p,0,yaw,true,free)
   }
   assert.ok((p.z-end)*sign>6.9)
 }
});

test('the raised arch has clearance, the falling tail pushes a walker and reset clears the passage',()=>{
 const {worm,player}=run(),free=()=>false;
 worm.summon(player,0);
 const p=new T.Vector3(-81,0,-72);
 let contact=false;
 for(let i=1;i<=510;i++){
   worm(1/60,i/60,player);
   if(i===235){
     assert.ok(worm.occludes(p.x,14,p.z));
     assert.equal(worm.separate(p,0,0,true,free),false);
     assert.equal(worm.occludes(p.x,2,p.z),false)
   }
   if(worm.separate(p,0,0,false,free)){contact=true;break}
 }
 assert.ok(contact&&Math.abs(p.z+72)>.01);
 assert.ok(worm.occludes(-81,1.39,-72)||worm.occludes(-81,1.7,-72));
 worm.reset();
 assert.equal(worm.occludes(-81,1.7,-72),false);
 assert.equal(worm.separate(p.set(-81,0,-72),0,0,false,free),false)
});
test('the Vale shoulders slide into clear lanes and keep the ridge solid in both directions',()=>{
 const g=border.valley;
 for(const sign of [-1,1]){
   let x=g.x+31,z=g.z+sign*13;
   for(let step=0;step<125;step++){
     const next=x-.25;
     z=slideOrchard(x,z,next);x=next;
     assert.equal(orchardBank(x,z),false);
     assert.ok(orchardBank(x,g.z+sign*(orchardWidth(x-g.x)+1)));
   }
   assert.ok(Math.abs(coords('valley',x,z).x)<g.halfWidth);
   assert.ok(orchardBank(g.x,g.z+sign*12));
   const out=turnout('valley',35*sign);
   for(let d=0;d<32;d+=.25)assert.equal(orchardBank(out.x+d,out.z),false);
   const outside=g.z+sign*18;
   assert.equal(slideOrchard(g.x+8,outside,g.x+7.6),outside);
 }
});
