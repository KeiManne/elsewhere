import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clockTrain} from './clockTrain.js';
test('winding, coasting and reversing the key stay on the same tooth across frame rates',()=>{
 const run=hz=>{
   const train=clockTrain();let ticks=0;
   for(let i=0;i<8*hz;i++)ticks+=train.step(1/hz,i>=hz&&i<4*hz,false);
   assert.equal(ticks,Math.floor(train.beats));
   return [train.travel,train.beats,ticks]
 };
 const base=run(60);
 for(const hz of [24,30,120,144])run(hz).forEach((v,i)=>assert(Math.abs(v-base[i])<1e-9))
});
test('a stopped clock moves only on request in reduced motion',()=>{
 const train=clockTrain();
 assert.equal(train.step(.25,false,true),false);assert.equal(train.travel,0);
 train.step(.125,true,true);
 const first=train.travel;train.step(.125,true,true);
 assert(first>.125&&train.travel>first*2);
 const end=train.travel;train.step(.25,false,true);assert.equal(end,train.travel)
})
