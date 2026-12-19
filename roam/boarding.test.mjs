import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {boarding,stepHeight} from './boarding.js';
import {buildSync} from 'esbuild';
import {advance,departing,platform} from './tramLine.js';

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['tramCabin.js'],
 bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}});
const {saloon}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const place=()=>({x:0,z:0,yaw:0});
test('each handhold stays on its own pivot under braking and the standing rider follows it',()=>{
 const group=new T.Group(),ink=new T.MeshBasicMaterial();
 const lean=saloon(T,group,ink,ink);
 const row=group.children.find(o=>o.isInstancedMesh);
 const hinge=new T.Matrix4(),grip=new T.Vector3();
 const car=departing(-1),rider=place(),move=boarding(car,rider,[place(),place(),place()]);
 lean(car,0);
 let peak=0;
 for(let i=1;i<=360;i++){
   car.speed=Math.max(0,car.speed-3/60);
   lean(car,1/60);move(1/60);
   for(let j=0;j<14;j++){
     row.getMatrixAt(j,hinge);
     assert.ok(Math.abs(hinge.elements[13]-2.796)<.00001);
     assert.ok(Math.abs(hinge.elements[14]-[-1.449,-.466,-.021,.431,.88,1.329,1.778][j%7])<.00001)
   }
   row.getMatrixAt(7,hinge);
   grip.set(0,-.296,0).applyMatrix4(hinge);
   peak=Math.max(peak,Math.abs(rider.sway));
   assert.ok(Math.abs(grip.z+1.449+rider.sway)<.001);
   assert.ok(Math.abs(grip.y-2.5-rider.lift)<.001)
 }
 assert.ok(peak>.09)
});
test('a regular leaves the saloon before the next boards, in both directions',()=>{
 for(const hz of [30,60,120])for(const s of [-1,1]){
   const car=departing(s),on=place(),off=[place(),place(),place()];
   const people=[on,...off],move=boarding(car,on,off.slice());
   let passenger=on;
   for(const j of s>0?[2,1,0]:[0,1,2]){
     Object.assign(car,{at:j,z:platform(j,s)-s*4,speed:2,wait:0});
     move(0);
     assert.equal(passenger.grip,1);
     const events=[];
     for(let i=0;i<hz*11;i++){
       const old=people.map(n=>n.x);
       advance(car,1/hz,{x:6,z:car.z},false);
       move(1/hz);
       assert.ok(Math.hypot(off[j].x-passenger.x,off[j].z-passenger.z)>.8);
       for(const [k,n] of people.entries()){
         if((old[k]*s-2.928)*(n.x*s-2.928)<0){
           assert.equal(car.open,1);
           assert.ok((n.z-car.z)*s>1);
           events.push(n)
         }
         if(!car.wait)assert.equal(n.speed,0);
         assert.ok(Number.isFinite(n.yaw));
         assert.equal(stepHeight(n.x),n.y)
       }
     }
     assert.equal(events.length,2);
     assert.equal(events[0],passenger);
     assert.equal(events[1],off[j]);
     assert.equal(passenger.y,10.706);
     assert.ok(Math.abs(off[j].y-11.225)<.001);
     passenger=off[j]
   }
 }
});
test('an express cut during boarding completes the exchange and skips no one',()=>{
 const car={...departing(-1),at:0,z:platform(0,-1),wait:4};
 const first=place(),second=place(),third=place(),fourth=place();
 const move=boarding(car,first,[second,third,fourth]);
 move(0);
 Object.assign(car,{z:platform(2,-1),at:2,wait:6.4});
 move(0);
 assert.equal(second.grip,1);assert.equal(first.grip,0);
 assert.ok(Math.abs(first.z-platform(0,-1))<4);
 assert.ok(Math.abs(third.z-platform(1,-1))<4);
 car.wait=0;move(0);
 assert.equal(fourth.grip,1);
 assert.equal(second.grip,0);
 assert.ok(Math.abs(second.z-platform(2,-1))<4)
});
