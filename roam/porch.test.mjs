import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {shelter,home} from './terrain.js';
import {frontSteps} from './frontSteps.js';
import {escarpment,outcrops} from './escarpment.js';

test('wind at the last step matches the skiff and picks up beyond the porch',()=>{
 const {x,z,lee}=home;
 assert.equal(shelter(x+7.5,z-2.6),lee);
 let previous=lee;
 for(let i=0;i<=120;i++){
   const next=shelter(x+7.5,z-2.6-.1*i);
   assert.ok(next<=previous&&previous-next<.014);
   previous=next
 }
 assert.equal(previous,0)
});

test('the view from home keeps the riding landmarks and the next placement in the basin',()=>{
 const walls=[],riding=[],window=[],solids=[];
 let chips=0;
 assert.equal(escarpment((...args)=>walls.push(args),0,1),2509270482);
 assert.equal(walls.length,334);
 const next=outcrops((...args)=>riding.push(args),0,1,2,()=>chips++,solids);
 outcrops((...args)=>window.push(args),0,1,2);
 assert.equal(next,3335728115);
 assert.deepEqual(riding,window);
 assert.equal(chips,630);
 assert.equal(solids.length,30)
});

test('side approaches clear the frame, moving leaf, handle and lamp at 30 and 60 Hz',()=>{
 const q=new T.Quaternion(),V=(...a)=>new T.Vector3(...a);
 for(const fps of [30,60])for(const [x,z] of [[0,1.64],[-1.49,.25],[1.32,.24],[0,.22]]){
   const frame=new T.Group(),leaf=new T.Group(),camera=new T.PerspectiveCamera();
   leaf.position.set(.577,0,-.071);frame.add(leaf);
   frame.rotation.y=-Math.PI/2;frame.position.set(5.48,0,1.93);frame.updateMatrixWorld();
   const eye=frame.localToWorld(V(x,1.58,z)),point=V();
   const porch=frontSteps(T,frame,leaf,{box(){},rod(){},light(){}});
   let steps=0;
   const api={motion:{amount:1},foley:type=>{if(type==='wood')steps++}};
   for(let i=0;i<=Math.ceil(2.32*fps);i++){
     porch.walk(Math.min(1,i/(2.32*fps)),eye,q,camera,api);
     frame.worldToLocal(point.copy(camera.position));
     if(point.z<.14&&point.z>-.412)assert.ok(Math.abs(point.x)<.468,'jamb');
     if(point.x<-.87)assert.ok(point.z>-2.015,'lamp');
     leaf.worldToLocal(point.copy(camera.position));
     assert.ok(point.z>.126||point.z<-.126||point.x< -1.236||point.x>.087,'door');
     assert.ok(Math.hypot(point.x+1.074,point.z-.156)>.19,'handle')
   }
   assert.equal(steps,5);
   assert.ok(camera.getWorldDirection(point).z<-.98)
 }
});
