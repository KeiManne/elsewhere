import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoom} from './sidestep.js';

function pass(yaw,speed,walk=0,offset=0,blocked=()=>false,angle=0){
 const dx=Math.sin(angle),dz=Math.cos(angle),dt=1/60;
 const p={x:5*dx,z:5*dz},n={yaw,speed:walk,spaceX:0,spaceZ:0},feet={dx:-speed*dx,dz:-speed*dz};
 let gap=Infinity,peak=0,returning=0,blockedFrames=0;
 for(let i=0;i<(10/speed+2.4)/dt;i++){
   const t=i*dt-5/speed;
   n.x=offset-Math.sin(yaw)*walk*t;n.z=-Math.cos(yaw)*walk*t;
   const ox=n.spaceX,oz=n.spaceZ;
   makeRoom(n,p,feet,dt,{blocked});
   p.x+=feet.dx*dt;p.z+=feet.dz*dt;
   gap=Math.min(gap,Math.hypot(n.x-p.x,n.z-p.z));
   peak=Math.max(peak,Math.hypot(n.spaceX-ox,n.spaceZ-oz)/dt);
   returning=Math.hypot(n.spaceX,n.spaceZ);
   if(blocked(n.x,n.z))blockedFrames++
 }
 return {gap,peak,returning,blockedFrames}
}

test('A person looking across the avenue clears a walker or runner and steps back',()=>{
 for(const speed of [1.62,5.25,9])for(const yaw of [0,1.571,2.7,Math.PI]){
   const {gap,peak,returning}=pass(yaw,speed);
   assert.ok(gap>.72,gap);
   assert.ok(peak<3.7,peak);
   assert.ok(returning<.01,returning)
 }
});

test('Oncoming pedestrians, crossers and people beside a wall leave room',()=>{
 for(const [yaw,speed] of [[Math.PI,1.45],[1.571,1.7],[-1.571,1.7]]){
   assert.ok(pass(yaw,5.25,speed).gap>.72)
 }
 const meet=pass(.91,9,1.42,0,undefined,3.52);
 assert.ok(meet.gap>.75&&meet.peak<3.7,JSON.stringify(meet));
 const {gap,blockedFrames}=pass(2.392,5.25,0,.18,x=>x>.48);
 assert.equal(blockedFrames,0);
 assert.ok(gap>.67,gap)
});
