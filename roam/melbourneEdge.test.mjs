import test from 'node:test';
import assert from 'node:assert/strict';
import {lanes} from './lanes.js';
import {blocksFoot} from './riverWalk.js';
import {melbourneStops} from './melbourneStops.js';
import {junctions,littleBourke} from './tramStreets.js';
import {warning,wrongTurn} from './melbourneEdge.js';

const road=lanes(blocksFoot);
test('Each open end has a warning, a hard stop and a safe place to wake up',()=>{
 const routes=[
   [116.96,-832,0,-1,'queue'],[128,-823.4,1,0,'queue'],
   [147,littleBourke,1,0,'avenue'],[6.68,-817,0,-1,'gate'],
   [-157,-213,-1,0,'station'],[85,-213,1,0,'station']
 ];
 for(const [z] of junctions){
   const stop=z< -600?'gate':'town';
   routes.push([-11,z,-1,0,stop]);
   if(z!==littleBourke)routes.push([14,z,1,0,stop])
 }
 for(const [x,z,dx,dz,id] of routes){
   const p={x,z},why=x+', '+z;
   assert.equal(wrongTurn(x,z),undefined,why);
   assert.ok(road.safe(x,z),why);
   let warned=0;
   for(let i=0;i<320;i++){
     const result=road.move(p,dx*.15,dz*.15,null);
     if(wrongTurn(p.x,p.z))warned++;
     if(result.wall)break
   }
   assert.ok(warned>29&&warned<200,why);
   assert.equal(wrongTurn(p.x,p.z)?.stop.id,id,why);
   assert.ok(!road.safe(p.x+dx,p.z+dz),why)
 }
});
test('The tram, every destination, the lantern walk and the queue stay safe',()=>{
 for(const {x,z,name} of melbourneStops){
   assert.ok(road.safe(x,z),name);
   assert.equal(wrongTurn(x,z),undefined,name)
 }
 for(let z=-818;z<40;z+=.1)for(const x of [-10,-4.2,0,6.7,14])assert.equal(wrongTurn(x,z),undefined);
 for(let x=-11;x<149;x+=.1)assert.equal(wrongTurn(x,littleBourke),undefined);
 for(let z=-831;z<littleBourke;z+=.1)assert.equal(wrongTurn(117,z),undefined);
 for(let x=117;x<129.1;x+=.1)assert.equal(wrongTurn(x,-823.42),undefined)
});
test('Turn back or travel to cancel. A second wrong turn gets the full warning.',()=>{
 for(const hz of [30,60,120]){
   const clock=warning(),p={x:117,z:-837};
   for(let n=0;n<3*hz;n++)clock.advance(1/hz,p);
   assert.equal(clock.advance(0,p).left,1);
   assert.equal(clock.advance(0,{...p,z:-834}),undefined);
   for(let n=0;n<4*hz;n++)assert.ok(clock.advance(1/hz,p).left===(n===4*hz-1?0:Math.ceil(4-(n+1)/hz)));
   clock.clear();assert.equal(clock.advance(1/hz,p).left,4)
 }
});
