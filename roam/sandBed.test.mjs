import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sandBed} from './sandBed.js';
import {wildlife} from './worm.js';
import {border,coords,turnout} from './terrain.js';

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

function run(reduced=false,floor=()=>0){
 const bed=sandBed(T),scene=new T.Scene(),audio=[],events=[];
 const api={reduced,audible:true,foley(...a){audio.push(a)},discover(k){events.push(k)}};
 const worm=wildlife(T,scene,api,floor,null,bed);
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
