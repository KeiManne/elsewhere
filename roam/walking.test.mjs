import assert from 'node:assert/strict';
import test from 'node:test';
import {PerspectiveCamera} from 'three';
import {walking} from './walking.js';
import {motionSettings} from './motionSettings.js';

function walk(rate,amount,speed=1.63){
 const camera=new PerspectiveCamera(),steps=[];
 const gait=walking((sound,level)=>{assert.equal(sound,'wood');assert(level>0);steps.push(clock)});
 let clock=0,dip=0,roll=0;
 function move(distance){
   camera.position.set(.1,1.61,2);
   camera.rotation.set(-.3,1.2,0,'YXZ');
   gait.step(1/rate,distance,camera,amount);
   assert.equal(camera.rotation.y,1.2);assert.equal(camera.rotation.x,-.3);
   dip=Math.max(dip,1.61-camera.position.y);
   roll=Math.max(roll,Math.abs(camera.rotation.z))
 }
 for(let i=0;i<rate*3;i++){clock=(i+1)/rate;move(speed/rate)}
 const count=steps.length;
 for(let i=0;i<rate*.4;i++)move(0);
 assert.equal(steps.length,count);
 assert.deepEqual(camera.position.toArray(),[.1,1.61,2]);
 assert.equal(camera.rotation.z,0);
 return {steps,dip,roll}
}

test('Chiefs footfalls stay in time with travel and settle against a wall',()=>{
 for(const rate of [30,60,120]){
   const full=walk(rate,1),gentle=walk(rate,.4),steady=walk(rate,0),run=walk(rate,1,2.55);
   assert.equal(full.steps.length,6);
   full.steps.forEach((time,i)=>assert(Math.abs(time-(i+.5)*.77/1.63)<1/rate));
   assert(full.dip>.008&&full.dip<.012);
   assert(run.dip>full.dip&&run.dip<.023&&run.steps.length>full.steps.length);
   assert(full.roll>0&&full.roll<.003);
   assert(Math.abs(gentle.dip-.4*full.dip)<1e-12);
   assert.deepEqual(steady,{steps:full.steps,dip:0,roll:0});
   assert.deepEqual(walk(rate,1,0),{steps:[],dip:0,roll:0})
 }
});

test('profile overrides are independent, otherwise camera settings follow the OS',()=>{
 let stored=null;
 const os={matches:true},settings=motionSettings({getItem:()=>stored},os);
 const values=()=>[settings.amount,settings.impacts,settings.speed];
 assert.deepEqual(values(),[0,0,0]);
 os.matches=false;assert.deepEqual(values(),[1,1,1]);
 stored='{"amount":0.4,"speed":0}';settings.reload();
 assert.deepEqual(values(),[.4,1,0]);
 os.matches=true;assert.deepEqual(values(),[.4,0,0]);
 stored='{"amount":0,"impacts":1,"speed":99}';settings.reload();
 assert.deepEqual(values(),[0,1,0]);
 stored='invalid';settings.reload();assert.deepEqual(values(),[0,0,0])
});
