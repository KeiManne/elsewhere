import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeSkiff} from '../sun/skiff.js';
import {wash,flutter} from './skiffWake.js';

test('the rider reaches a stand after the villagers flinch but before the wake',()=>{
 assert.equal(wash(6,1,26,0),0);
 assert.ok(wash(6,1,26,0,true)>.5);
 assert.ok(wash(-3,1,26,0)>.96);
 assert.equal(wash(-3,1,26,0),wash(-1,-3,0,26));
 assert.equal(wash(-3,1,26,0),wash(3,-1,-26,0));
 assert.equal(wash(0,0,0,0,true),0);
 assert.equal(wash(0,0,4,0),0);
 assert.equal(wash(-24,0,26,0),0);
 assert.equal(wash(-2,7,26,0),0)
});
test('a loose hem catches the wake and rings down independently of frame rate',()=>{
 let reference;
 for(const hz of [30,60,120]){
   const cloth={},samples=[];
   for(let i=0;i<2*hz;i++){
     const y=flutter(cloth,1/hz,i<hz/5?1:0);
     if((i+1)%(hz/30)===0)samples.push(y)
   }
   assert.ok(Math.max(...samples)>1&&Math.min(...samples)<-.1);
   reference??=samples;
   assert.ok(samples.every((s,i)=>Math.abs(s-reference[i])<1e-9));
   assert.ok(Math.abs(cloth.lift)<.001)
 }
});
test('the Elsewhere skiff carries no sand into orbit or onto the moon',()=>{
 for(const original of [true,false]){
   const s=makeSkiff(T,new T.Scene(),null,{dust:original});
   s.update(.1,10,22,1);
   const dust=[];s.root.traverse(n=>{if(n.isPoints&&n.visible)dust.push(n)});
   assert.equal(dust.length,original?1:0);
   const nacelles=s.root.children[0].children.filter(p=>p.isGroup&&p.position.z===-1.19);
   assert.equal(nacelles.length,2);
   const start=nacelles[0].rotation.z;
   s.update(1/60,586,0,0);
   assert.ok(Math.abs(start-nacelles[0].rotation.z)<.14);
   assert.equal(nacelles[0].rotation.z,-nacelles[1].rotation.z)
 }
})

test('both gloves stay on the bars through a bank and a hard touchdown',()=>{
 const s=makeSkiff(T,new T.Scene(),()=>new T.Group(),{dust:false});
 const [pilot,legs]=s.rider;
 assert.equal(legs.parent,pilot.parent);
 const sleeves=pilot.children.filter(o=>o.name==='bracer');
 assert.equal(sleeves.length,2);
 for(const tilt of [-.319,-.28,0,.28])for(const heave of [-.21,.02,.21])for(const turn of [-1,0,1]){
   s.update(1,2,25,turn,tilt,heave);
   for(const [i,cuff] of sleeves.entries()){
     const hand=cuff.localToWorld(new T.Vector3(0,-.346,0));
     const grip=new T.Vector3((2*i-1)*.324,1.253,-.378);
     assert.ok(pilot.parent.worldToLocal(hand).distanceTo(grip)<.001)
   }
 }
 for(const o of s.rider)o.visible=false;
 assert.equal(s.plumes.length,2);
 assert.ok(s.plumes.every(p=>p.visible))
})
