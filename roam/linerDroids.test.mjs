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

test('mixed panels share their corners and preserve every painted triangle',()=>{
 const kit=droidKit(T,null,new T.MeshStandardMaterial());
 const square=new T.BoxGeometry(),bevel=new RoundedBoxGeometry(1,1,1,1,.16);
 const shapes=[square,bevel,square];
 for(const [i,s] of shapes.entries())kit.part(s,0x657788,i,2,-.5,.7,1.1,1.9,.4,.8,-.3);
 const [piece]=kit.mount(new T.Group()).children;
 const geometry=piece.geometry,triangles=geometry.toNonIndexed();
 assert.equal(geometry.attributes.position.count,shapes.reduce((n,s)=>n+s.attributes.position.count,0));
 let offset=0;
 for(const [i,s] of shapes.entries()){
   const matrix=new T.Object3D();matrix.rotation.set(.4,.8,-.3,'YXZ');
   matrix.position.set(i,2,-.5);matrix.scale.set(.7,1.1,1.9);matrix.updateMatrix();
   const source=s.index?s.toNonIndexed():s;
   const expanded=new T.BufferGeometry().copy(source).applyMatrix4(matrix.matrix);
   for(const key of ['position','normal']){
     const values=expanded.attributes[key].array;
     assert.deepEqual(triangles.attributes[key].array.subarray(offset,offset+values.length),values)
   }
   for(let k=0;k<source.attributes.position.count;k++){
     const j=offset/3+k,attr=triangles.attributes.machining;
     assert.equal(attr.getX(j),source.attributes.position.getX(k));
     assert.equal(attr.getW(j),Math.fround(.92));
     assert.equal(triangles.attributes.color.getY(j),Math.fround(new T.Color(0x657788).g))
   }
   offset+=expanded.attributes.position.array.length
 }
});
