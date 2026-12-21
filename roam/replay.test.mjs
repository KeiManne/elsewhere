// node --test replay.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {simulationClock,renderPoses,interval} from './simulation.js';
import {lanes} from './lanes.js';
import {driveContact} from './roadContact.js';
import {gearbox} from './cars.js';

const car={width:1.04,length:2.145,speed:22,handling:{lock:.787,grip:13.5,force:12.2,brake:27}};
// Seconds, throttle, steering, handbrake. The first five seconds scrape the
// kerb, then hit the parked car. Repeat the commands without resetting.
const tape=[
 [5,1],[1,-1],[1,-1,-.8],[1,1],[2,1,1],[2,1],[1,-1],[2,-1,.94],
 [2,1,-1],[1,1],[2,1,-1],[1,0,0,true],[1,-1],[1,-1,-.7],
 [2,1],[3,1,.92],[1,-1],[1,0,0,true]
];

function replay(hz){
 const parked={root:{position:{x:-9.8,z:-25},rotation:{y:-.08}},width:1,length:2.14};
 const road=lanes((x,z)=>x<=-12||x>=39||z<=-61||z>=58,[parked]);
 const motor=gearbox(),clock=simulationClock(),path=[],events=[],p={x:0,z:48};
 let velocity=0,angle=Math.PI/15,ticks=0,metres=0,reversed=0;
 function step(dt,input){
   assert.equal(dt,1/60);
   const {x,z}=p;
   const drive=motor.step(dt,input,car,velocity);
   const result=driveContact(road,p,car,angle,drive.yaw,drive.slip,drive.velocity,dt);
   angle=result.angle;velocity=result.velocity;
   assert.ok(road.safe(p.x,p.z,car,angle),'intersecting geometry at tick '+ticks);
   const distance=Math.hypot(p.x-x,p.z-z);
   metres+=distance;
   if(velocity<0)reversed+=distance;
   const h=result.hit;
   if(h?.speed>.46)events.push({tick:ticks,kind:h.material,speed:h.speed});
   if(++ticks%60===0)path.push([p.x,p.z,angle,velocity])
 }
 for(let repeat=0;repeat<3;repeat++){
   for(const [duration,z,x=0,jump=false] of tape){
     for(let frame=0;frame<duration*hz;frame++){
       const mix=clock.advance(1/hz,{x,z,jump,lookX:0,lookY:0},step);
       assert.ok(mix>=0&&mix<1)
     }
   }
 }
 console.log(hz+' Hz, x '+p.x.toFixed(3)+' m, z '+p.z.toFixed(3)+' m, heading '+(angle*180/Math.PI).toFixed(2)+'°, '+metres.toFixed(2)+' m travelled, '+events.length+' impacts');
 assert.equal(ticks,90*60);
 assert.ok(metres>500&&reversed>40);
 assert.ok(events[0].kind==='wall'&&events[0].speed<5);
 assert.ok(events[1].kind==='car'&&events[1].speed>21);
 return {path,events,metres,reversed}
}

test('90 seconds on a closed street reproduce the same path, speeds and events at four display rates',()=>{
 const reference=replay(60);
 for(const hz of [30,90,120])assert.deepEqual(replay(hz),reference)
});
test('look input survives frames without ticks and is shared once across a capped catch-up',()=>{
 const clock=simulationClock(),seen=[];
 const next=(dt,lookX,lookY)=>clock.advance(dt,{lookX,lookY},(step,d)=>{seen.push([d.lookX,d.lookY])});
 assert.equal(next(interval/2,8,-3),.5);
 assert.equal(seen.length,0);
 next(.9,12,7);
 assert.deepEqual(seen,Array.from({length:4},()=>[5,1]));
 next(interval,0,0);
 assert.deepEqual(seen.slice(4),[[0,0]]);
 next(interval/2,15,32);clock.reset();
 next(interval,2,4);
 assert.deepEqual(seen.slice(5),[[2,4]]);
 let ticks=0;
 assert.equal(clock.advance(3*interval,{lookX:3,lookY:0},()=>{ticks++;return false}),1);
 assert.equal(ticks,1);
 next(interval,4,1);
 assert.deepEqual(seen.slice(6),[[4,1]])
});
test('interpolated poses are restored before physics, and a teleport or seat change cuts cleanly',()=>{
 const poses=renderPoses(T),camera=new T.PerspectiveCamera();
 const level={character:new T.Object3D(),vehicle:new T.Object3D()};
 const nodes=[camera,level.character,level.vehicle];
 poses.capture(camera,level);
 for(const node of nodes){node.position.set(1,0,-1);node.rotation.y=.6}
 const rotations=nodes.map(node=>node.quaternion.clone());
 poses.draw(camera,level,.25);
 for(const node of nodes){
   assert.deepEqual(node.position.toArray(),[.25,0,-.25]);
   assert.ok(Math.abs(node.rotation.y-.15)<1e-7)
 }
 poses.restore();
 nodes.forEach((node,i)=>{
   assert.deepEqual(node.position.toArray(),[1,0,-1]);assert.ok(node.quaternion.equals(rotations[i]))
 });
 poses.capture(camera,level);
 camera.position.x=100;level.vehicle=new T.Object3D();
 poses.draw(camera,level,.5);
 assert.equal(camera.position.x,100);assert.equal(level.vehicle.position.x,0);
 poses.restore()
});
test('a renderer pass preserves south-facing actors that update yaw alone',()=>{
 const poses=renderPoses(T),camera=new T.PerspectiveCamera(),character=new T.Object3D();
 const level={character};
 for(const yaw of [2.77,3.06,3.14,3.29]){
   poses.capture(camera,level);
   character.rotation.y=yaw;
   poses.draw(camera,level,.67);
   poses.restore();
   assert.deepEqual(character.rotation.toArray(),[0,yaw,0,'XYZ'])
 }
});
test('a slow display gets one HUD update after all accumulated physics steps',()=>{
 const ticks=simulationClock(),seen=[];
 for(const duration of [interval/2,interval/2,2*interval,4*interval]){
   ticks.advance(duration,{lookX:0,lookY:0},(dt,input,last)=>seen.push(last))
 }
 assert.deepEqual(seen,[true,false,true,false,false,false,true])
});
