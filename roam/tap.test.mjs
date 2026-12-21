import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tapState} from './tap.js';
test('the sight glass waits for the jet and the valve closes ahead of the last drop',()=>{
 const early=tapState(.05),late=tapState(.95);
 assert(early.head>0&&early.head<1);assert.equal(early.level,0);
 assert.equal(late.valve,0);assert(late.level<1&&late.tail>0&&late.tail<1);
 const end=tapState(1);
 assert.equal(end.level,1);assert.equal(end.tail,1);assert.equal(end.head,1)
});
test('no gaps or backwards water at low or high frame rates',()=>{
 for(const count of [23,45,90,181]){
   let last=0;
   for(let i=0;i<=count;i++){
     const {head,tail,level,needle}=tapState(i/count,true);
     assert(head>=tail&&tail>=0&&head<=1&&level>=last);
     assert.equal(needle,0);
     last=level
   }
 }
})

test('the cantina pressure line feeds the drinking glass before its refill prompt',()=>{
 for(let i=0;i<=66;i++){
   const f=Math.min(1,.001+i*.91/60);
   const flow=tapState(f,false,1/.91);
   assert(flow.level>=0&&flow.level<=1);
   if(i===6)assert(flow.head>0&&flow.level===0);
   if(i===26)assert(flow.needle>.97&&flow.valve===1);
   if(i===64)assert(flow.valve===0&&flow.tail>0&&flow.level<1);
   if(i===66)assert(flow.valve===0&&flow.head===flow.tail&&flow.level===1)
 }
});
