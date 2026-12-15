import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeTraveller} from './rover.js';

test('releasing a walking control settles each boot once, even at high refresh',()=>{
 for(const hz of [30,60,120]){
   const dt=1/hz,walker=makeTraveller(T,()=>0),strikes=[];
   for(let frame=-4;frame<2*hz;frame++){
     const t=frame*dt,rate=t<=0?0:4.7*Math.exp(-14*Math.max(0,t-1));
     walker.root.position.z-=dt*rate;
     walker.update(dt,t,rate);
     for(const c of walker.contacts)if(c.impact){
       assert.ok(c.plant&&t<1.24);
       strikes.push(c.side)
     }
   }
   assert.deepEqual(strikes,[1,-1,1,-1,1,-1]);
   walker.update(dt,2,0,.1,1);
   assert.ok(walker.contacts.every(c=>!c.impact&&!c.plant));
   walker.update(dt,2+dt,0);
   assert.ok(walker.contacts.every(c=>c.impact&&c.weight>1));
   walker.update(dt,2+dt*2,0);
   assert.ok(walker.contacts.every(c=>!c.impact&&c.plant))
 }
});
