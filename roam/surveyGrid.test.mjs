import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {surveyGrid} from './surveyGrid.js';
import {surveyTerrain,sites} from './surveyTerrain.js';

function build(height){
 const steps=surveyGrid(T,height);
 let s;
 do s=steps.next();while(!s.done);
 return s.value
}

test('moving across a cell samples just its new edges and keeps the same surface at the boots',()=>{
 let reads=0;
 const evaluate=(x,z)=>{reads++;return .3*x-.42*z+5};
 const {ground,move,geometry:g}=build(evaluate);
 const n=g.attributes.position.count;
 assert.equal(reads,n);
 assert.ok(n<65535);
 reads=0;assert.ok(!move(0,.17));assert.ok(move(.61,.65));assert.ok(reads<.1*n,reads);
 for(const [x,z] of [[-2.7,53.111],[190,-620.5],[-10347,5712.1],[0,0]]){
   move(x,z);
   for(const [a,b] of [[x,z],[x+.316,z+.611],[x-211,z+318]]){
     assert.ok(Math.abs(ground(a,b)-evaluate(a,b))<.001)
   }
   const v=new T.Vector3(-.3,1,.42).normalize();
   for(let i=0;i<n;i+=21)assert.ok(new T.Vector3().fromBufferAttribute(g.attributes.normal,i).distanceTo(v)<.002)
 }
});

test('the near field has no seams when moving in either direction or returning home',()=>{
 for(const key in sites){
   const {height}=surveyTerrain(key);
   const {move,ground}=build(height);
   const path=Array.from({length:50},(_,i)=>[182.588+i*.635,-413.24-i*.275]);
   const before=path.map(([x,z])=>{move(x,z);return ground(x+.166,z+.88)});
   move(10301.9,7004);
   for(let i=49;i>=0;i--){
     const [x,z]=path[i];move(x,z);
     assert.equal(ground(x+.166,z+.88),before[i]);
   }
   move(0,0);assert.equal(Math.abs(ground(0,0)),0)
 }
});
