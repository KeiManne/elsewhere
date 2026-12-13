// node --test contact.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {gearbox} from './cars.js';
import {lanes} from './lanes.js';
import {driveContact,resetContact} from './roadContact.js';

const {abs,sin,cos,PI}=Math;
const car={handling:{lock:.787,grip:13.5,force:12.2,brake:27},length:2.145,width:1.04,speed:22};
const near=(a,b,tolerance=.002)=>assert.ok(abs(a-b)<=tolerance,a+' vs '+b);
function drive(road,p,angle,velocity,dt=1/60,yaw=0){
 const result=driveContact(road,p,car,angle,yaw,0,velocity,dt);
 assert.ok(road.safe(p.x,p.z,car,result.angle),'unsafe pose at '+JSON.stringify(p));
 return result
}

// Match the Altima run in production/contact-before.json. 18 m/s at the
// start, 22 m/s at the wall. Keep full throttle on for 0.3 s of contact.
function replay(degrees,hz){
 const road=lanes((x,z)=>z<=0),p={x:0,z:11.27},dt=1/hz,motor=gearbox();
 let velocity=18,angle=degrees*PI/180,contacts=0,elapsed=0;
 for(let n=0;n<5*hz;n++){
   const step=motor.step(dt,{x:0,z:1},car,velocity);
   const result=drive(road,p,angle,step.velocity,dt);
   if(result.hit){
     near(step.velocity,22);
     near(result.hit.speed,22*cos(degrees*PI/180));
     contacts++
   }
   velocity=result.velocity;angle=result.angle;
   if(contacts&&++elapsed>=.3*hz)break
 }
 assert.equal(contacts,1,'one event over continuous contact');
 return velocity
}

test('flat wall at 30, 60 and 120 updates per second',()=>{
 for(const [angle,lo,hi] of [[0,0,0],[50,.65,.75],[78,.9,1]]){
   const speeds=[30,60,120].map(hz=>replay(angle,hz));
   console.log(angle+' degrees from normal, m/s at 0.3 s:',speeds.map(v=>v.toFixed(3)).join(', '));
   assert.ok(speeds.every(v=>v>=lo*22&&v<=hi*22));
   assert.ok(Math.max(...speeds)-Math.min(...speeds)<.5)
 }
});
test('full-speed stop, reverse, re-arm, reverse impact and recover',()=>{
 const road=lanes((x,z)=>z<=0||z>=10),p={x:0,z:3};
 let result=drive(road,p,0,40,.05);
 near(p.z,car.length);near(result.velocity,0);
 near(result.hit.z,0);near(result.hit.side,0);near(result.hit.twist,0);
 near(result.hit.nz,1);near(result.hit.nx,0);near(result.hit.speed,40);
 for(let i=0;i<60;i++)assert.equal(drive(road,p,0,.2).hit,null);
 for(let i=0;i<5;i++)drive(road,p,0,-6);
 near(drive(road,p,0,20,.05).hit.speed,20);
 for(let i=0;i<60;i++){
   result=drive(road,p,0,-8);
   if(result.hit)break
 }
 near(p.z,10-car.length);near(result.velocity,0);
 near(result.hit.nz,-1);near(result.hit.speed,8);near(result.hit.z,10);
 resetContact(road);
 assert.ok(drive(road,p,0,-3).hit);
 assert.equal(drive(road,p,0,1).wall,false)
});
test('rotated parked cars deflect from both sides without snagging',()=>{
 for(const a of [-.124,.71,1.1])for(const side of [-1,1]){
   const obstacle={width:.93,length:2.23,root:{position:{x:0,z:0},rotation:{y:a}}};
   const road=lanes(()=>false,[obstacle,car]),c=cos(a),s=sin(a);
   const p={x:c*2.7*side+s*3.1,z:-s*2.7*side+c*3.1};
   let angle=side*12*PI/180+a,velocity=22,hits=0;
   for(let i=0;i<31;i++){
     const result=drive(road,p,angle,velocity),h=result.hit;
     if(h){
       hits++;assert.equal(h.material,'car');assert.equal(h.other,obstacle);
       near(h.nx,side*c);near(h.nz,-side*s);near(h.side,-side);
       near(h.speed,22*sin(12*PI/180));near(h.x*c-h.z*s,side*obstacle.width);
       assert.ok(abs(h.twist)<=1&&abs(h.twist)>.3)
     }
     velocity=result.velocity;angle=result.angle
   }
   assert.equal(hits,1);assert.ok(velocity>19.8&&p.z*c+p.x*s< -6)
 }
});
test('sloping garage wall has a tangent even with no yaw change',()=>{
 const a=-.124,c=cos(a),s=sin(a),road=lanes((x,z)=>x*s+z*c<=0),p={x:4*s,z:4*c};
 let angle=a+78*PI/180,velocity=22,hits=0;
 for(let i=0;i<60;i++){
   const result=drive(road,p,angle,velocity);
   if(result.hit){
     hits++;near(result.hit.nx,s,.003);near(result.hit.nz,c,.003)
   }
   velocity=result.velocity;angle=result.angle
 }
 assert.equal(hits,1);assert.ok(velocity>19.8&&-p.x*c+p.z*s>20)
});
test('rear-ending a moving car reports relative speed',()=>{
 const other={x:0,z:0,width:1,length:2,yaw:0,pace:8};
 const road=lanes(()=>false,[car],[other]),p={x:0,z:4.4};
 const result=drive(road,p,0,23);
 assert.equal(result.hit.material,'traffic');assert.equal(result.hit.other,other);
 near(result.hit.speed,15);near(result.velocity,8,.15)
});
test('a pole on the left produces a signed impulse',()=>{
 const road=lanes((x,z)=>abs(z)<.15&&abs(x+.78)<.15);
 const hit=drive(road,{x:0,z:2.52},0,20).hit;
 assert.ok(hit.side<-.6&&hit.twist>0);
 near(hit.z,.15);near(hit.speed,20)
});
test('movement with no obstacle preserves the gearbox arc and zero time holds still',()=>{
 const p={x:0,z:0},road=lanes(()=>false);
 const result=driveContact(road,p,car,.3,.05,.07,21,.05);
 near(result.angle,.35);near(result.velocity,21);
 near(p.z,-cos(.395)*1.05);near(p.x,-sin(.395)*1.05);
 const initial={...p};assert.equal(drive(road,p,.3,23,0,.05).angle,.3);assert.deepEqual(p,initial)
});
test('sliding against a wall still registers a second impact against a parked car',()=>{
 const parked={root:{position:{x:-9.8,z:-25},rotation:{y:-.08}},width:1,length:2.14};
 const road=lanes(x=>x<=-12,[parked]),p={x:0,z:48},motor=gearbox(),hits=[];
 let velocity=0,angle=PI/15;
 for(let i=0;i<300;i++){
   const step=motor.step(1/60,{x:0,z:1},car,velocity);
   const result=drive(road,p,angle,step.velocity);
   if(result.hit)hits.push(result.hit);
   velocity=result.velocity;angle=result.angle
 }
 assert.deepEqual(hits.map(h=>h.material),['wall','car']);
 assert.equal(hits[1].other,parked);
 assert.ok(hits[0].speed<5&&hits[1].speed>21);
 near(velocity,0);
 assert.equal(drive(road,p,angle,-3).wall,false)
});
