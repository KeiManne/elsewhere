import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoom,notice} from './sidestep.js';

test('A passerby watches a pedestrian, shields a cup from a runner, then relaxes',()=>{
 for(const hz of [30,60,120]){
   const dt=1/hz,n={x:0,z:0,yaw:0,cup:true},p={x:.35,z:-1.62},feet={dx:0,dz:0};
   for(let i=0;i<hz;i++)notice(n,p,feet,dt);
   assert.ok(n.attention>.67&&n.glance<0);assert.equal(n.brace,0);
   feet.dz=9;p.z=-5;
   for(let i=0;i<Math.round(.52*hz);i++){notice(n,p,feet,dt);p.z+=feet.dz*dt}
   assert.ok(n.brace>.9);assert.ok(n.glance<-.25);
   for(let i=0;i<Math.round(.32*hz);i++){notice(n,p,feet,dt);p.z+=feet.dz*dt}
   assert.ok(n.brace>.39&&n.attention>.39);
   for(let i=0;i<4*hz;i++){notice(n,p,feet,dt);p.z+=feet.dz*dt}
   assert.equal(n.brace,0);assert.equal(n.attention,0)
 }
});

test('A run in the other direction has no effect, but a heavy landing draws a look',()=>{
 const n={x:1,z:1,yaw:0},feet={dx:0,dz:-8},p={x:0,z:0};
 for(let i=0;i<30;i++)notice(n,p,feet,1/60);
 assert.equal(n.brace,0);
 feet.land=1;notice(n,p,feet,1/60);
 assert.ok(n.brace>0&&n.glance>0)
});

test('a seated visitor looks up to the player but leaves both feet on their step',()=>{
 const n={x:1,y:1,z:3,step:.182,seat:.327,scale:{y:1},yaw:Math.PI,key:3};
 const feet={dx:0,dz:0},p={x:0,y:1.182,z:3.6};
 for(let i=0;i<40;i++)notice(n,p,feet,1/60);
 assert.ok(n.attention>.4&&n.glance<-.75&&n.tilt>.5);
 p.y=.18;
 for(let i=0;i<40;i++)notice(n,p,feet,1/60);
 assert.ok(n.tilt<0);
 p.z=8;
 for(let i=0;i<130;i++)notice(n,p,feet,1/60);
 assert.equal(n.attention,0);
 assert.deepEqual([n.x,n.z,n.yaw],[1,3,Math.PI])
});

test('When a stop puts you exactly on a walker, they move to the clear side',()=>{
 const n={x:0,z:0,yaw:0,speed:0,spaceX:0,spaceZ:0};
 makeRoom(n,{x:0,z:0},{dx:0,dz:0},1/60,{blocked:x=>x>0});
 assert.ok(n.x<-.66)
});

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

test('two commuters anticipate a head-on pass without bouncing between sides',()=>{
 for(const rate of [30,60,120]){
   const dt=1/rate;
   const people=[0,Math.PI].map(yaw=>({x:0,y:0,z:0,yaw,speed:1.48,length:21,spaceX:0,spaceZ:0}));
   let gap=10,turns=0;
   const [a,b]=people;
   for(let i=0;i<6*rate;i++){
     const z=3.91-i*1.48*dt;
     for(const n of people){
       n.x=0;n.z=n===a?z:-z;
       makeRoom(n,{x:7,z:8},{dx:0,dz:0},dt,{blocked:()=>false},people)
     }
     if(a.spaceX<-.001||b.spaceX>.001)turns++;
     gap=Math.min(gap,Math.hypot(a.x-b.x,a.z-b.z))
   }
   assert.ok(gap>.74);
   assert.equal(turns,0);
   assert.ok(Math.abs(a.spaceX)+Math.abs(b.spaceX)<.002)
 }
});
