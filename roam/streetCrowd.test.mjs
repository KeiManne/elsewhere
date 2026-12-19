import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {alarmStreet,knockDown,human} from './cityPeople.js';
import {streetActions} from './streetActions.js';
import {lanes} from './lanes.js';
import {pedestrians,respond,fallenJoints} from './streetCrowd.js';

const dt=1/60;
const walker=(key,x,z)=>({key,x,z,y:10.48,yaw:0,phase:.9,wait:3,scale:new T.Vector3(1,1,1)});
const road=Object.assign(lanes(()=>false),{ground:()=>10.48});
test('a fatal hit stays on the right street level after the next boarding and walking cycle',()=>{
 const [n]=pedestrians([walker(0,0,-4)]);
 const pose=fallenJoints(T);
 knockDown(n,1,{x:0,z:-1,damage:1});
 for(let i=0;i<1200;i++){
   assert(respond(n,dt,road));
   if(i<72||i===1199){
     const {body,limbs}=pose(n);
     for(const part of [body,...limbs.flatMap(l=>[l.hip,l.knee,l.shoe,l.elbow])])assert(part.matrix.elements.every(Number.isFinite));
     if(i>60)assert(body.position.y<.33)
   }
 }
 assert(n.down.fatal);assert.equal(n.y,10.48);assert(n.z< -4.5)
});
test('a witness keeps the same route and wait time after fleeing around a corner',()=>{
 const [n]=pedestrians([walker(3,0,0)]);
 const street={ground:()=>10.48,blocked:(x,z)=>z>2&&x<2};
 alarmStreet([n],{x:0,z:-3},12,{},true);
 let far=0,previous={...n},steps=0;
 while(respond(n,dt,street)&&steps++<1800){
   far=Math.max(far,Math.hypot(n.x,n.z));
   assert(Math.hypot(n.x-previous.x,n.z-previous.z)<.1);
   previous={...n}
 }
 assert(far>1.8);assert(steps<1800);assert.equal(n.x,0);assert.equal(n.z,0);assert.equal(n.wait,3)
});
test('shelter in a tram, fall and get up on the footpath, and carry the selected item to the next city',()=>{
 const [rider,n]=pedestrians([Object.assign(walker(0,0,-1),{transfer:true}),walker(1,0,-1.6),{car:{}}]);
 assert(!rider.root.visible);
 const storage=new Map(),api={foley(){},storage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
 const make=()=>{
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(),hero=human(T,0,false),p=new T.Vector3(0,10.48,0);
   hero.root.visible=false;hero.root.position.copy(p);camera.position.set(0,12.13,0);scene.add(hero.root);
   return streetActions(T,scene,camera,api,hero,p,road,null,[rider,n])
 };
 const kit=make();kit.pick('bat');kit.trigger();
 for(let i=0;i<15;i++)kit.update(dt,false);
 assert(!rider.down);assert(n.down&&!n.down.fatal);
 for(let i=0;i<640;i++)respond(n,dt,road);
 assert.equal(n.down,null);
 const next=make();assert.equal(next.id,'bat');
 next.pick('ak');next.update(dt,true);
 assert(n.down.fatal);assert(!rider.down)
});
