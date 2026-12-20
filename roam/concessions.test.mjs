import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {human} from './cityPeople.js';
import {counter} from './concessions.js';

for(const ice of [false,true]){
 const job=ice?'wiping the counter':'waxing the board';
 test(job+' keeps the palm on the tool and the other hand planted',()=>{
   const actor=human(T,ice?'vendor':'surf',false),{root,limbs,head}=actor;
   root.position.set(-24.84,.033,ice?8.93:1.23);root.rotation.y=-Math.PI/2;
   const tool=new T.Group(),work=counter(T,actor,ice,tool);
   const gaze=[],palm=new T.Vector3(),anchor=new T.Vector3(),v=new T.Vector3();
   const visitor={x:-23.76,z:root.position.z+.65};
   let first;
   for(let i=0;i<12*60;i++){
     const p=i>=240&&i<400?visitor:null;
     work(1/60,i/60,false,p);root.updateMatrixWorld();
     // Right palm centre, just below the fingers' first joint.
     palm.set(0,-.08,0).applyMatrix4(limbs[1].wrist.matrixWorld);
     assert.ok(Math.hypot(tool.position.x-palm.x,tool.position.z-palm.z)<.006);
     const top=tool.position.y+(ice?.026:.043);
     assert.ok(palm.y-top>.025&&palm.y-top<.032);
     if(!i)limbs[0].wrist.getWorldPosition(anchor);
     assert.ok(limbs[0].wrist.getWorldPosition(v).distanceTo(anchor)<.001);
     if(i===225||i===360||i===570)gaze.push(head.getWorldDirection(v).clone().negate());
     if(i===50)first=tool.position.clone();
     if(i===205)assert.ok(first.distanceTo(tool.position)>.02)
   }
   assert.ok(gaze[0].y<-.5&&gaze[2].y<-.5);
   assert.ok(gaze[1].dot(v.set(1.08,0,.65).normalize())>.98);
   work(1/60,0,true,null);first.copy(tool.position);
   for(let i=0;i<120;i++)work(1/60,0,true,visitor);
   assert.ok(first.equals(tool.position))
 })
}
