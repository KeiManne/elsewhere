import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {droidKit} from './linerDroids.js';

test('mounting two panels copies the finished shape without rebuilding its bevels',()=>{
 let builds=0;
 class Panel extends RoundedBoxGeometry{
   constructor(){super(1,1,1,1,.16);builds++}
 }
 const shape=new Panel(),position=shape.attributes.position.clone();
 const kit=droidKit(T,null,new T.MeshStandardMaterial());
 for(const x of [2,-2])kit.part(shape,0x657788,x,0,0,2,1,1);
 const {geometry}=kit.mount(new T.Group()).children[0];
 assert.equal(builds,1);
 assert.deepEqual(shape.attributes.position.array,position.array);
 const {position:p,machining}=geometry.attributes;
 assert.equal(p.count,position.count*2);
 for(let i=0;i<p.count;i++){
   const x=position.getX(i%position.count);
   assert.equal(p.getX(i),Math.fround(x*2+(i<position.count?2:-2)));
   assert.equal(machining.getX(i),x)
 }
});
