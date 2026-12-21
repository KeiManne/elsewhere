import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedTray} from './seedTray.js';

test('the library cradle folds under the top before the slides retract',()=>{
 for(let i=0;i<=500;i++){
   const {z,pitch}=seedTray(i/500);
   // The cabinet is 78.452 to 79.546 in Z. The back of the packet and
   // the two brass clips are the last points to leave it.
   const front=z-.336;
   assert(z-.523>77.42);
   for(const h of [.62,.695]){
     const high=7.777+h*Math.sin(pitch)+.037;
     const far=front+h*Math.cos(pitch)+.028;
     assert(high<7.889||far<78.452)
   }
 }
 assert(seedTray(1).pitch>1.2)
});
