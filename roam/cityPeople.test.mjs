import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {resident,walkResidents} from './cityPeople.js';

function street(reduced=false,blocked=false){
 const scene=new T.Scene(),people=[0,1,2,3].map(i=>resident(T,scene,2*i,-2,i,reduced));
 const pier={collision:()=>false,deck:()=>false};
 let frame=0;
 function tick(count,z=0){
   let near;
   while(count--)near=walkResidents(people,1/60,frame++/60,{x:0,z},null,0,false,pier,x=>!blocked||x<=6);
   return near
 }
 return {people,tick}
}

test('a burst interrupts idle poses once, leaves Zia available and lets walkers return',()=>{
 const {people,tick}=street(),[zia,,,walker]=people;
 tick(8);assert.ok(zia.wave>0);
 for(const n of people)n.startled=true;
 assert.equal(tick(15),zia);
 assert.equal(zia.startled,false);
 assert.ok(zia.body.position.y<.88&&zia.wave===0&&zia.checking===0);
 tick(14);
 assert.ok(walker.root.position.x>7);
 const stop=walker.root.position.clone();
 tick(18);assert.ok(stop.distanceTo(walker.root.position)<.01);
 for(let i=0;i<140;i++){walker.startled=true;tick(1,17)}
 assert.equal(walker.pause,0);
 assert.ok(walker.root.position.x<6.5);
 assert.ok(zia.body.position.y>.95);
 assert.equal(tick(1),zia)
});

test('the retreat respects walls and reduced motion',()=>{
 for(const reduced of [true,false]){
   const {people,tick}=street(reduced,true),[zia,,,walker]=people;
   walker.startled=zia.startled=true;
   tick(20);assert.ok(walker.root.position.x<=6);
   if(reduced){
     assert.ok(zia.body.position.y>.95);
     assert.equal(walker.pause,0);
     assert.equal(walker.root.position.z,-2)
   }
 }
});
