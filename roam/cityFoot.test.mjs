import test from 'node:test';
import assert from 'node:assert/strict';
import {cityFoot} from './cityFoot.js';
import {simulationClock} from './simulation.js';

const sprint={x:0,z:1,boost:true};
function street(wall=-Infinity){
 const feet=cityFoot(),p={x:0,z:0};
 const road={move(p,x,z){p.x+=x;p.z+=z;const hit=p.z<wall;if(hit)p.z=wall;return {wall:hit}}};
 const counts={hits:0,falls:0,landings:0};
 function walk(frames,keys=sprint){
   for(let i=0;i<frames;i++){
     feet.step(1/60,keys,0,p,road);
     if(feet.hit)counts.hits++;
     if(feet.thump)counts.falls++;
     if(feet.land)counts.landings++;
   }
 }
 return {p,feet,walk,counts}
}

test('walking, jogging and sprinting have different speeds and a planted reversal',()=>{
 const {feet,walk}=street();
 walk(60,{x:0,z:1,crouch:true});assert.equal(feet.speed,1.62);
 walk(60,{x:0,z:1});assert.equal(feet.speed,5.25);
 walk(60);assert.equal(feet.speed,9);
 walk(4,{x:0,z:-1});assert.ok(feet.dz<0&&feet.plant>.3);
 walk(45,{x:0,z:-1});assert.ok(feet.dz>5);
});

test('the running jump loads, carries forwards on release and lands once',()=>{
 const {feet,walk,p,counts}=street();
 walk(52);feet.jump();
 walk(4);assert.ok(!feet.alt&&feet.load>0);
 walk(4);const start=p.z;assert.ok(feet.alt>0);
 walk(35,{x:0,z:0});
 assert.ok(start-p.z>3);assert.equal(feet.alt,0);
 assert.equal(counts.landings,1);assert.equal(counts.falls,0);
});

test('a second press in the air produces one thump, followed by a full recovery',()=>{
 const {feet,walk,counts}=street();
 walk(50);feet.jump();walk(14);feet.jump();
 walk(4);assert.ok(feet.fall>0);assert.equal(counts.falls,0);
 walk(109);assert.equal(counts.falls,1);assert.equal(feet.fall,0);
 assert.ok(feet.speed>1);
});

test('running at a wall is different from glancing off it or jogging up to it',()=>{
 for(const [keys,hits] of [[sprint,1],[{x:.97,z:.23,boost:true},0],[{x:0,z:1},0]]){
   const {p,feet,walk,counts}=street(-6);
   walk(360,keys);assert.equal(counts.hits,hits);assert.equal(counts.falls,hits);
   assert.ok(p.z>=-6&&p.z<-5.97);assert.equal(feet.fall,0);
 }
});

test('on-foot motion and wall contact replay at the same position on different displays',()=>{
 const replay=hz=>{
   const clock=simulationClock(),{p,walk,counts}=street(-8);
   for(let frame=0;frame<hz*5;frame++){
     const input={...sprint,lookX:0,lookY:0};
     if(frame>=hz*3){input.x=1;input.z=0}
     clock.advance(1/hz,input,(_,keys)=>walk(1,keys))
   }
   return {p,counts}
 };
 for(const hz of [30,90,120])assert.deepEqual(replay(hz),replay(60))
})
