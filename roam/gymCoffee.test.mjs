import test from 'node:test';
import assert from 'node:assert/strict';
import {spill} from './gymCoffee.js';

test('coffee falls from the lifted cup onto the counter and stays there on a return',()=>{
 for(let i=0;i<14;i++){
   const fresh=spill(i,1.48,{});
   assert.equal(fresh.r,0);
   const settled=spill(i,4,{});
   for(const hz of [30,60,120]){
     let rose=false,fell=false;
     const d={};
     for(let j=0;j<hz;j++){
       spill(i,1.48+j/hz,d);
       assert.ok(d.y>=.001);
       if(d.y>.25)rose=true;
       if(d.y<.04)fell=true;
       assert.ok(d.x-d.r>-.616&&d.z-d.r>-.472&&d.z+d.r<.748,'drop stays on the bench')
     }
     assert.ok(rose&&fell);
     assert.deepEqual(d,settled)
   }
 }
});
