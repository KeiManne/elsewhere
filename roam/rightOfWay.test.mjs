import test from 'node:test';
import assert from 'node:assert/strict';
import {crossing,warnings} from './rightOfWay.js';
import {advance,departing} from './tramLine.js';
import {traffic} from './seventh.js';

test('Only a shared crossing in space and time makes a driver yield',()=>{
 for(const yaw of [0,1.168,Math.PI/2,Math.PI]){
   const x=Math.sin(yaw),z=Math.cos(yaw);
   const car={x:6,z:-22,speed:10};
   const point=(lead,side)=>({x:car.x+x*lead+z*side,z:car.z+z*lead-x*side});
   const v=(forward,side)=>({dx:x*forward+z*side,dz:z*forward-x*side});
   const check=(lead,side,f,r)=>crossing(car,point(lead,side),v(f,r),x,z,3,1.5);
   assert.ok(Math.abs(check(10,3,0,-4)-7)<.001&&car.urgent);
   assert.ok(check(17,7,0,-5)<15&&car.yielding&&!car.urgent);
   for(const args of [[10,3,0,-9],[10,3,0,0],[10,3,0,6],[10,3,5,0],[-2,2,0,-3],[7,0,10,0]]){
     assert.equal(check(...args),Infinity);assert.ok(!car.yielding&&!car.urgent)
   }
 }
});

test('A driver on Seventh brakes before a runner reaches the lane',()=>{
 const sim=traffic(),ref=traffic();
 const car=sim.fleet.find(c=>c.dz===1&&c.z>8&&c.z<46&&c.speed>5);
 const p={x:car.x+4,z:car.z+car.speed*.68+car.length+1};
 for(let i=0;i<5;i++){
   sim.step(1/60,i/60,p,[],{dx:-6,dz:0});ref.step(1/60,i/60,p);
   p.x-=.1
 }
 assert.ok(car.urgent&&car.brake>0&&car.speed<ref.fleet[car.id].speed)
});

test('The tram brakes for a crossing walker but never its own passenger',()=>{
 for(const hz of [30,60,120])for(const s of [-1,1]){
   const car=departing(s),aboard=departing(s);
   const p={x:car.x+4.8,z:car.z+s*20};
   for(let i=0;i<hz*.29;i++){
     const feet={dx:-5,dz:0};
     advance(car,1/hz,p,false,feet);advance(aboard,1/hz,p,true,feet);p.x-=5/hz
   }
   assert.ok(car.yielding&&car.speed<car.cruise-.85&&Math.abs(p.x-car.x)>2);
   assert.ok(!aboard.yielding&&Math.abs(aboard.speed-aboard.cruise)<.001)
 }
});

test('The nearest threat warns on the correct side, once, respecting mute',()=>{
 const calls=[],api={audible:false,foley(...args){calls.push(args)}};
 const warn=warnings(api),a={x:7,z:5,urgent:true},b={x:-4,z:2,urgent:true};
 const play=t=>warn([a,b],{x:0,z:0},0,t);
 play(0);assert.equal(calls.length,0);
 api.audible=true;play(1);play(2);assert.equal(calls.length,1);
 assert.equal(calls[0][0],'horn');assert.ok(calls[0][2]<-.7);
 b.urgent=false;play(7);assert.ok(calls[1][2]>.7)
});
