import test from 'node:test';
import assert from 'node:assert/strict';
import {kartDrift,hopTime,tier,driftArc,turboSeconds} from './kartDrift.js';

const step=(d,x=0,jump=true,z=1,bend=0,blocked=false)=>d.step(1/60,{x,jump,z},bend,blocked);
const charge=(d,x,bend,frames)=>{
 for(let i=0;i<frames;i++)step(d,x,true,1,bend)
};

test('Hop commits immediately or waits for steering without choosing the bend',()=>{
 const d=kartDrift();
 step(d,-.31);assert.equal(d.side,-1);assert.equal(d.hop,hopTime);
 step(d,1);assert.equal(d.side,-1);
 step(d,0,false);assert.equal(d.side,0);
 charge(d,.08,.036,12);assert.equal(d.side,0);assert.equal(d.charge,0);
 step(d,-.2);assert.equal(d.side,-1);
 step(d,0,false);charge(d,0,-.04,21);step(d,1);
 assert.equal(d.side,0);assert.equal(d.hop,0);
 step(d,0,false);d.pressed=true;step(d,0,false);
 assert.equal(d.hop,hopTime);assert.equal(d.side,0)
});

test('Countersteer straightens the arc without reversing it, bikes carve more tightly',()=>{
 for(const side of [-1,1]){
   for(const bike of [false,true]){
     const arc=x=>side*driftArc(side,side*x,bike);
     assert.ok(arc(-1)>=0&&arc(-1)<.05);
     for(let i=-10;i<10;i++)assert.ok(arc(i/10)<arc((i+1)/10))
   }
   for(const x of [0,.4,1])assert.ok(side*driftArc(side,side*x,true)>side*driftArc(side,side*x,false))
 }
});

test('Gentle turns earn charge, tight steering and road curvature accelerate it',()=>{
 const gentle=kartDrift(),tight=kartDrift(),corner=kartDrift();
 charge(gentle,.21,0,60);charge(tight,1,0,60);charge(corner,1,.032,60);
 assert.ok(gentle.charge>.32&&gentle.charge<tight.charge&&tight.charge<corner.charge);
 charge(corner,-1,.032,120);
 assert.equal(corner.charge,1.6);assert.equal(1+Math.round(100*corner.charge),161)
});

test('All three tiers release once at full throttle or while coasting',()=>{
 for(const z of [1,0])for(let level=1;level<=3;level++){
   const d=kartDrift();
   for(let i=0;i<180&&tier(d.charge)<level;i++)step(d,.61,true,1,.016);
   assert.equal(tier(d.charge),level);
   assert.equal(step(d,0,false,z),level);
   assert.ok(turboSeconds[level]>turboSeconds[level-1]);
   assert.equal(step(d,0,false,z),0);assert.equal(d.charge,0)
 }
});

test('Spin, airborne, brake and hard rail impact cancel charge until a fresh press',()=>{
 for(const stop of ['spin','air','brake','rail']){
   const d=kartDrift();charge(d,1,.02,80);
   assert.ok(tier(d.charge)>0);assert.equal(d.rail(.17),false);assert.ok(d.charge>0);
   if(stop==='rail')assert.equal(d.rail(.8),true);
   else assert.equal(step(d,1,true,stop==='brake'?-1:1,0,stop!=='brake'),0);
   charge(d,1,.02,60);assert.equal(d.side,0);assert.equal(step(d,1,false),0);
   step(d,1);assert.equal(d.side,1)
 }
});

test('A brief lift preserves a turbo, a long coast or cancelled gesture drops it',()=>{
 for(const reason of ['lift','coast','cancel']){
   const d=kartDrift();charge(d,.5,.018,48);
   for(let i=0;i<(reason==='coast'?22:7);i++)step(d,0,true,0);
   const reward=d.step(1/60,{x:0,z:0,jump:false,cancelJump:reason==='cancel'},0,false);
   assert.equal(reward>0,reason==='lift')
 }
});
