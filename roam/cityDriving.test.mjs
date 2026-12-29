import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {buildMotorPool,detectCutoff,gearbox} from './cars.js';

const {outputFiles}=buildSync({
 absWorkingDir:import.meta.dirname,
 entryPoints:['portGlazing.js'],
 bundle:true,write:false,format:'esm',
 loader:{'.webp':'empty'}
});
const {reflectionBudget}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const dt=1/60;
const coupe=()=>({
 speed:29,
 handling:{lock:.688,grip:10.8,force:15.5,brake:30},
 tyres:{sand:0,wet:0,grip:1,scrub:0,locked:false}
});

function withCanvas(make){
 global.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})})})};
 try{return make()}finally{delete global.document}
}

test('handbrake drift builds slide angle and countersteer recovers faster with higher exit speed',()=>{
 const holdCar=coupe(),counterCar=coupe();
 const holdMotor=gearbox(),counterMotor=gearbox();
 let holdSpeed=20,counterSpeed=20,holdStep,counterStep;
 // Induce the exact same right-hand handbrake drift on both cars.
 for(let i=0;i<26;i++){
   holdStep=holdMotor.step(dt,{x:1,z:0,jump:true,boost:false},holdCar,holdSpeed);
   holdSpeed=holdStep.velocity;
   counterStep=counterMotor.step(dt,{x:1,z:0,jump:true,boost:false},counterCar,counterSpeed);
   counterSpeed=counterStep.velocity
 }
 assert.ok(holdStep.drifting,'handbrake turn enters drift state');
 assert.ok(holdStep.slip>.18,'right-hand drift produces positive slip angle: '+holdStep.slip);
 assert.ok(holdCar.tyres.locked&&holdCar.tyres.scrub>.5,'rear tyres lock and scrub during handbrake drift');

 // Release handbrake and get on throttle: one car keeps turning right, the other countersteers left.
 let peakCountersteer=0,holdSlipAfter=0,counterSlipAfter=0;
 for(let i=0;i<24;i++){
   holdStep=holdMotor.step(dt,{x:.8,z:1,jump:false,boost:false},holdCar,holdSpeed);
   holdSpeed=holdStep.velocity;
   counterStep=counterMotor.step(dt,{x:-.8,z:1,jump:false,boost:false},counterCar,counterSpeed);
   counterSpeed=counterStep.velocity;
   peakCountersteer=Math.max(peakCountersteer,counterStep.countersteer);
   if(i===7){holdSlipAfter=Math.abs(holdStep.slip);counterSlipAfter=Math.abs(counterStep.slip)}
 }
 assert.ok(peakCountersteer>.35,'countersteer engages against active slide');
 assert.ok(counterSlipAfter<holdSlipAfter,'countersteering pulls slip angle back faster');
 assert.ok(counterSpeed>holdSpeed,'countersteer recovery preserves higher corner exit speed')
});

test('brake dive pitches the nose down and launch squat pitches it up',()=>{
 const pool=withCanvas(()=>{
   const gen=buildMotorPool(T,new T.Scene());
   let step;do{step=gen.next()}while(!step.done);
   return step.value
 });
 const car=pool.cars[0],{chassis}=car;
 car.root.position.set(0,0,20);car.root.rotation.y=0;
 for(let i=0;i<40;i++)car.update(dt,i*dt,0,0,true,false);
 // Hard launch from standstill.
 let peakSquat=-Infinity;
 for(let i=0;i<18;i++){
   car.update(dt,i*dt,(i+1)*1.1,0,true,false);
   peakSquat=Math.max(peakSquat,chassis.rotation.x)
 }
 assert.ok(peakSquat>.025,'launch squat lifts the nose: '+peakSquat);
 // Hard braking from speed.
 let peakDive=Infinity,lowestHeave=Infinity;
 for(let i=0;i<18;i++){
   car.update(dt,i*dt,Math.max(0,19.8-(i+1)*1.4),0,true,true);
   peakDive=Math.min(peakDive,chassis.rotation.x);
   lowestHeave=Math.min(lowestHeave,chassis.position.y)
 }
 assert.ok(peakDive<-.035,'hard brake pitches nose down: '+peakDive);
 assert.ok(lowestHeave<-.02,'hard brake compresses front suspension: '+lowestHeave)
});

test('reactive traffic detects cut-offs, blocked lanes and oncoming near-misses with cooldown',()=>{
 const playerCar={root:{rotation:{y:0}}};
 const traffic={x:1.2,z:10,yaw:0,pace:8,honkCooldown:0,stuck:0};
 // Far away does not trigger.
 assert.equal(detectCutoff(traffic,{x:1.2,z:-15},playerCar,8,dt,true),null);
 // Cutting right in front while traffic brakes triggers cutoff.
 assert.equal(detectCutoff(traffic,{x:1.4,z:4},playerCar,6,dt,true),'cutoff');
 // Cooldown prevents horn spam.
 traffic.honkCooldown=6.5;
 assert.equal(detectCutoff(traffic,{x:1.4,z:4},playerCar,6,dt,true),null);
 // Stopped car blocking a waiting driver triggers after 0.65 s.
 const waiting={x:1.2,z:10,yaw:0,pace:.1,honkCooldown:0,stuck:0};
 let reason=null;
 for(let i=0;i<45&&!reason;i++)reason=detectCutoff(waiting,{x:1.3,z:5.5},playerCar,0,dt,true);
 assert.equal(reason,'blocked');
 // Fast oncoming close pass triggers oncoming reaction.
 const oncoming={x:1.2,z:10,yaw:0,pace:7,honkCooldown:0,stuck:0};
 const opposingCar={root:{rotation:{y:Math.PI}}};
 assert.equal(detectCutoff(oncoming,{x:3.1,z:3},opposingCar,16,dt,false),'oncoming')
});

test('staged buildMotorPool yields across steps and precomputes static bounding spheres',()=>{
 withCanvas(()=>{
   const scene=new T.Scene(),gen=buildMotorPool(T,scene);
   let yields=0,step;
   do{step=gen.next();if(!step.done)yields++}while(!step.done);
   assert.ok(yields>=4,'buildMotorPool yields across heavy coachwork and fleet steps: '+yields);
   const pool=step.value;
   assert.equal(pool.cars.length,9);
   for(const car of pool.cars){
     car.root.traverse(o=>{
       if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position.count>20){
         assert.ok(o.geometry.boundingSphere,'precomputed boundingSphere on '+car.name)
       }
     })
   }
 })
});

test('glazing reflection budget scales down cleanly for touchAuto and disables on lowPower',()=>{
 const desktop=reflectionBudget({width:1600,height:1000});
 const balanced=reflectionBudget({balanced:true,width:1600,height:1000});
 const mobile=reflectionBudget({touchAuto:true,width:1170,height:2532});
 const low=reflectionBudget({lowPower:true,width:1170,height:2532});
 assert.equal(low.enabled,false);
 assert.ok(desktop.enabled&&balanced.enabled&&mobile.enabled);
 assert.ok(mobile.hz<balanced.hz&&balanced.hz<desktop.hz);
 assert.ok(mobile.reach<desktop.reach);
 assert.ok(Math.max(mobile.width,mobile.height)<=420,'mobile reflection texture capped <= 420px');
 assert.ok(Math.max(desktop.width,desktop.height)<=768,'desktop reflection texture capped <= 768px')
});
