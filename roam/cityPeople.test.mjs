import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {resident,walkResidents,alarmStreet,knockDown,witnessLine} from './cityPeople.js';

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

test('a loud interruption gets the block moving, then one witness remembers it',()=>{
 for(const reduced of [false,true]){
   const {people,tick}=street(reduced);
   const [zia,ari]=people,calls=[];
   zia.name='Zia';ari.name='Ari';
   const origin={x:0,z:0},api={speak:name=>calls.push(name)};
   alarmStreet(people,origin,34,api,true);
   origin.z=-6;tick(6);
   for(let i=0;i<10;i++){alarmStreet(people,origin,34,api,true);tick(6)}
   assert.deepEqual(calls,['Zia']);
   tick(149);
   assert.ok(zia.root.position.z< -10&&ari.root.position.z< -10);
   assert.ok(Math.abs(zia.root.position.z-ari.root.position.z)>.35);
   assert.equal(tick(1530),zia);
   assert.match(witnessLine(ari),/sister/);
   assert.equal(witnessLine(ari),undefined)
 }
});

test('a fall respects walls and ends in the same place after the camera turns away',()=>{
 for(const z of [1,-1]){
   let rest;
   for(const hz of [30,60,120]){
     const {people}=street(),actor=people[0],{root}=actor;
     root.rotation.y=0;
     knockDown(actor,1,{damage:1,x:.45,z});
     const pier={deck:()=>false,collision:x=>x>.084};
     const go=(n,p)=>{for(let i=0;i<n;i++)
       walkResidents(people,1/hz,i/hz,{x:0,z:p},null,0,false,pier,()=>true)
     };
     go(hz,72);go(2*hz,0);
     assert.ok(actor.down.fatal&&actor.down.resting);
     assert.ok(root.position.x<.085);
     assert.ok((root.position.z+2)*z>.5);
     if(rest)assert.ok(root.position.distanceTo(rest)<.021);
     rest=root.position.clone();
     root.updateMatrixWorld();
     for(const part of [actor.head,...actor.feet]){
       const y=new T.Box3().setFromObject(part,true).min.y;
       assert.ok(y>-.045&&y<.085,'ground clearance '+y)
     }
     const head=actor.head.matrixWorld.clone();
     go(10*hz,0);root.updateMatrixWorld();
     assert.ok(actor.head.matrixWorld.equals(head));
     assert.ok(!root.userData.footfall)
   }
 }
});

test('a shopper holds the door clear from both approaches without walking into the courier',()=>{
 const door={x:5.05,z:-6.45},pier={collision:()=>false,deck:()=>false};
 for(const direction of [-1,1]){
   const shopper=resident(T,new T.Scene(),4.44,door.z+.54*direction,12,false);
   const p={x:4.54,z:0};
   for(let i=0;i<150;i++){
     p.z=door.z+direction*Math.max(0,4-i/15);
     walkResidents([shopper],1/60,i/60,p,null,0,false,pier,()=>true,0,null,door);
     const a=shopper.root.position;
     assert.ok(Math.hypot(a.x-p.x,a.z-p.z)>.76);
     if(i>=51)assert.ok((door.z-a.z)*direction>1.17)
   }
 }
});

test('Eli keeps his walking route even when the rest of the street is still loading',()=>{
 const pier={collision:()=>false,deck:()=>false},scene=new T.Scene();
 const alone=resident(T,scene,2,0,9,true),all=Array.from({length:10},(_,i)=>resident(T,scene,2,0,i,true));
 for(let i=0;i<300;i++){
   for(const list of [[alone],all])walkResidents(list,1/60,i/60,{x:0,z:18},null,0,false,pier,()=>true)
 }
 assert.ok(Math.abs(alone.root.position.z)>1);
 assert.equal(alone.root.position.z,all[9].root.position.z)
});

test('passing walkers make room between the kerb and the windows in both directions',()=>{
 const pier={collision:()=>false,deck:()=>false};
 for(const dir of [-1,1])for(const x of [4.36,4.66,4.89,5.12]){
   const mae=resident(T,new T.Scene(),4.44,-8.55,12,false);
   const people=[mae],p=new T.Vector3();
   let closest=Infinity;
   for(let i=0;i<227;i++){
     p.set(x,0,-8.55+dir*(i-113)*1.62/60);
     walkResidents(people,1/60,i/60,p,null,0,false,pier,px=>px<5.38);
     const a=mae.root.position;
     assert.ok(a.x>4.23&&a.x<5.3);
     closest=Math.min(closest,Math.hypot(p.x-a.x,p.z-a.z))
   }
   assert.ok(closest>.425,'pedestrian clearance '+closest)
 }
});

test('small changes of course on the pavement do not send Mae back and forth',()=>{
 const pier={collision:()=>false,deck:()=>false};
 const mae=resident(T,new T.Scene(),4.44,-8.55,12,false);
 const p=new T.Vector3(4.74,0,-9.34);
 for(let i=0;i<54;i++){
   p.x=i%2?4.77:4.74;
   walkResidents([mae],1/60,i/60,p,null,0,false,pier,px=>px<5.38);
 }
 assert.ok(mae.root.position.x>5.19);
 // A newly obstructed side must not remain her target.
 walkResidents([mae],1/60,1,p,null,0,false,pier,px=>px<5.225);
 assert.equal(mae.aside,0)
});
