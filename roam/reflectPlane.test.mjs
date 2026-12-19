import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mirrorFrame,clipMirror} from './reflectPlane.js';

test('a quiet reflection keeps its own projection between updates',()=>{
 for(const rate of [30,60,90,120]){
   const eye=new T.PerspectiveCamera(68,.46,.04,500),frame=mirrorFrame(T,24,1.1);
   let count=0;
   for(let i=0;i<2*rate;i++){
     eye.position.set(i/rate,1.72,0);eye.updateMatrixWorld();
     const view=frame(eye,i/rate);
     if(!view)continue;
     count++;
     assert.deepEqual(view.matrixWorld,eye.matrixWorld);
     assert.equal(view.projectionMatrix.elements[0],eye.projectionMatrix.elements[0]/1.1)
   }
   assert.equal(count,48)
 }
});
test('camera cuts, water edits, rotation and clock resets refresh the reflection immediately',()=>{
 const eye=new T.PerspectiveCamera(),frame=mirrorFrame(T,24,1.16);
 assert.ok(frame(eye,1,0));
 assert.equal(frame(eye,1.005,0),undefined);
 assert.ok(frame(eye,1.006,1));
 eye.rotation.y=.2;eye.updateMatrixWorld();assert.ok(frame(eye,1.007,1));
 eye.position.x=4;eye.updateMatrixWorld();assert.ok(frame(eye,1.008,1));
 eye.aspect=.46;eye.updateProjectionMatrix();assert.ok(frame(eye,1.009,1));
 assert.ok(frame(eye,0,1))
});

test('the shop reflection cuts exactly at the glass, including the sloped theatre frontage',()=>{
 for(const angle of [0,.22,-.61]){
   const mirror=new T.PerspectiveCamera(70,1.7,.04,600);
   const near=new T.Plane(new T.Vector3(Math.sin(angle),0,-Math.cos(angle)),-3);
   assert(clipMirror(mirror,near,new T.Vector4()));
   for(const x of [-.68,0,.68]){
     const edge=(-3+x*Math.sin(angle))/Math.cos(angle);
     const depth=dz=>new T.Vector3(x,0,edge+dz).applyMatrix4(mirror.projectionMatrix).z;
     assert(Math.abs(depth(0)+1)<1e-6);
     assert(depth(.07)<-1&&depth(-.07)>-1)
   }
 }
});
