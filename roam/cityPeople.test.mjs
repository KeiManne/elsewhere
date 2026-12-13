import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {resident,walkResidents,alarmStreet,knockDown} from './cityPeople.js';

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
 assert.ok(tick(15)===zia);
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
 assert.ok(tick(1)===zia)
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

test('one witness calls out, people clear the pavement and dialogue resumes later',()=>{
 for(const reduced of [false,true]){
   const {people,tick}=street(reduced);
   const [zia,ari]=people,calls=[],api={speak:(...args)=>calls.push(args)};
   zia.name='Zia';ari.name='Ari';
   const p={x:0,z:0};
   alarmStreet(people,p,6,api);alarmStreet(people,p,6,api);
   assert.ok(tick(2)===null);
   assert.deepEqual(calls,[['Zia','Get down!']]);
   assert.equal(people[3].fright,0);
   tick(42);assert.ok(zia.root.position.z< -4);
   tick(610);assert.ok(tick(1)===zia);
   assert.ok(Math.abs(zia.root.position.z+2)<.12)
 }
});

test('one contact interrupts the local, a second can end their visit, and a fresh visit resets it',()=>{
 for(const reduced of [false,true]){
   const {people,tick}=street(reduced),[zia]=people;
   knockDown(zia,1);knockDown(zia,1);
   assert.ok(tick(34)!==zia);
   assert.equal(zia.down.fatal,false);
   assert.ok(zia.body.position.y<.32);
   tick(215);assert.equal(zia.down,null);
   assert.ok(zia.pause>0&&zia.body.position.y>.48);
   tick(406);assert.ok(tick(1)===zia);
   knockDown(zia,-1);tick(30);
   assert.equal(zia.down.fatal,true);
   assert.ok(zia.body.position.y<.32);
   assert.ok(tick(640)!==zia);
   assert.ok(zia.body.position.y<.32);
   const next=street(reduced);
   assert.ok(next.tick(4)===next.people[0]);
   assert.equal(next.people[0].hurt,false)
 }
});
