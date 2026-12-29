import test from 'node:test';
import assert from 'node:assert/strict';
import {COMBO_DECAY,COUNTER_WINDOW,PERFECT_GUARD_WINDOW,createRopeSprings,createSparState} from './gymSpar.js';

const dt=1/60;

test('fresh guard triggers perfect guard counter window while held guard stays a normal block',()=>{
 const spar=createSparState();
 // Raise guard 0.1 s before Phil lands.
 for(let i=0;i<6;i++)spar.tick(dt,true);
 assert.ok(spar.guardAge<=PERFECT_GUARD_WINDOW);
 const perfect=spar.onIncoming(true);
 assert.equal(perfect.outcome,'perfect');
 assert.equal(perfect.perfectCount,1);
 assert.equal(spar.counterWindow,COUNTER_WINDOW);

 // Holding guard continuously well past PERFECT_GUARD_WINDOW acts as a regular block (smoke.cjs safe).
 for(let i=0;i<90;i++)spar.tick(dt,true);
 assert.equal(spar.counterWindow,0);
 assert.ok(spar.guardAge>PERFECT_GUARD_WINDOW);
 const held=spar.onIncoming(true);
 assert.equal(held.outcome,'blocked');
 assert.equal(spar.counterWindow,0);

 // Taking a clean hit drops active streak and counter window.
 spar.tick(dt,false);
 spar.onPlayerStrike({philBlocked:false});
 assert.equal(spar.streak,1);
 const taken=spar.onIncoming(false);
 assert.equal(taken.outcome,'hit');
 assert.equal(spar.streak,0)
});

test('counter-strike breaks Phil block and scales multiplier from x2 to x3 on a streak',()=>{
 const spar=createSparState();
 // Normal strike against Phil's guard is blocked and awards 0 points.
 const blocked=spar.onPlayerStrike({philBlocked:true});
 assert.equal(blocked.landed,false);
 assert.equal(blocked.points,0);

 // Perfect guard opens counter window: counter-strike breaks Phil's block for +2 points.
 spar.tick(dt,true);
 assert.equal(spar.onIncoming(true).outcome,'perfect');
 const counter1=spar.onPlayerStrike({philBlocked:true});
 assert.equal(counter1.landed,true);
 assert.equal(counter1.counter,true);
 assert.equal(counter1.points,2);
 assert.equal(counter1.multiplier,2);
 assert.equal(spar.counterWindow,0,'counter window is consumed on hit');

 // Chain another clean hit then a second perfect guard counter -> reaches x3 (+3 points).
 const jab=spar.onPlayerStrike({philBlocked:false});
 assert.equal(jab.landed,true);
 assert.equal(jab.points,1);
 assert.equal(spar.streak,2);

 spar.tick(dt,false);
 spar.tick(dt,true);
 assert.equal(spar.onIncoming(true).outcome,'perfect');
 const counter2=spar.onPlayerStrike({philBlocked:true});
 assert.equal(counter2.counter,true);
 assert.equal(counter2.multiplier,3);
 assert.equal(counter2.points,3);
 assert.equal(spar.streak,3);

 // Streak decays after COMBO_DECAY seconds with no hits.
 for(let i=0;i<Math.ceil((COMBO_DECAY+.2)/dt);i++)spar.tick(dt,false);
 assert.equal(spar.streak,0)
});

test('ring ropes flex outward on all four sides when fighters press or bounce into them and rebound cleanly',()=>{
 const ring={x:-.65,z:-11.4,half:3.28};
 const springs=createRopeSprings(ring);
 const edges=[
   [0,ring.x+.5,ring.z+ring.half-.45], // South (+Z)
   [1,ring.x+ring.half-.45,ring.z-.4], // East (+X)
   [2,ring.x-.6,ring.z-ring.half+.45], // North (-Z)
   [3,ring.x-ring.half+.45,ring.z+.5]  // West (-X)
 ];
 for(const [face,fx,fz] of edges){
   springs.reset();
   let maxBow=0,maxTwang=0;
   for(let i=0;i<24;i++){
     const res=springs.step([{x:fx,z:fz,push:i<4?.3:0}],dt,false);
     maxBow=Math.max(maxBow,res.walls[face].bow);
     maxTwang=Math.max(maxTwang,res.twang);
     // Opposite wall remains flat.
     assert.equal(res.walls[(face+2)%4].bow,0)
   }
   assert.ok(maxBow>.08,'wall '+face+' bows outward under fighter contact: '+maxBow);
   assert.ok(maxTwang>.3,'wall '+face+' registers rope twang on knockback impact');

   // Step back to centre of ring: ropes spring back to zero.
   for(let i=0;i<90;i++)springs.step([{x:ring.x,z:ring.z,push:0}],dt,false);
   assert.ok(Math.abs(springs.walls[face].bow)<.001,'wall '+face+' settles back to rest')
 }
});
