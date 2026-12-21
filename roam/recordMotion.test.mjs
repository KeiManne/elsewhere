import test from 'node:test';
import assert from 'node:assert/strict';
import {motor,stylus} from './recordMotion.js';

test('the player reaches 33 1/3 rpm and coasts the same distance at 30, 60 and 120 Hz',()=>{
 const rpm=2*Math.PI/1.8;
 for(const fps of [30,60,120]){
   let speed=0,angle=0;
   for(let i=0;i<fps*2;i++){
     const p=motor(1/fps,true,speed);
     assert.ok(p.speed>=speed&&p.speed<=1);speed=p.speed;angle+=p.radians
   }
   assert.ok(Math.abs(angle-(2-1/13)*rpm)<1e-8);
   let coast=0;
   for(let i=0;i<fps*5;i++){
     const p=motor(1/fps,false,speed);
     assert.ok(p.speed<=speed&&p.speed>=0);speed=p.speed;coast+=p.radians
   }
   assert.ok(Math.abs(coast-rpm/3.3)<1e-6)
 }
});

test('the diamond clears the rim before swinging in and tracks the grooves without touching the label',()=>{
 function position(cue,elapsed){
   const {yaw,lift}=stylus(cue,elapsed);
   const z=.546*Math.cos(lift)-.07*Math.sin(lift);
   const r=Math.hypot(.554+z*Math.sin(yaw),-.23+z*Math.cos(yaw));
   return {r,y:1.365-.07*Math.cos(lift)-.546*Math.sin(lift)}
 }
 for(const elapsed of [0,89,177,206,420]){
   for(let f=0;f<100;f++){
     const p=position(f/100,elapsed);
     assert.ok(p.y>1.295);
     if(p.r>.325&&p.r<.35)assert.ok(p.y>1.321)
   }
   const {r,y}=position(1,elapsed);
   assert.ok(Math.abs(y-1.295)<1e-7);
   assert.ok(r>=.1379&&r<=.3151)
 }
})
