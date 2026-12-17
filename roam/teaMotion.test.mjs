import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {villager} from './desertPeople.js';
import {cupGrip} from './teaHands.js';
import {brassTray,beatCopper,flaskBody} from './teaVessels.js';
import {rim,seat,front,pourEnd,sipEnd,swallow,pourPose,drinkPose} from './teaMotion.js';

test('Ama keeps the kettle above the tray and pours into the guest cup',()=>{
 const vessel=new T.Group(),metal=new T.MeshStandardMaterial();
 const vertices=beatCopper(T,vessel,metal).geometry.attributes.position;
 const bail=new T.Group();vessel.add(bail);bail.position.y=.297;
 const actor=villager(T,0),palm=actor.root.getObjectByName('Ama grip');
 const point=new T.Vector3(),handle=new T.Vector3();
 for(const rate of [30,60]){
   actor.root.rotation.y=Math.PI;
   let poured=false;
   for(let i=0;i<=pourEnd*rate;i++){
     const t=i/rate,p=pourPose(t),s=Math.sin(p.tilt),c=Math.cos(p.tilt);
     vessel.position.set(p.x,p.y,front);vessel.rotation.z=p.tilt;
     actor.pose(1/rate,t,0,Math.PI-.184,.67);actor.hold(bail,p.hand);
     if(p.hand===1){
       palm.localToWorld(point.set(0,-.039,.075));
       assert.ok(point.distanceTo(bail.getWorldPosition(handle))<.004,'palm slipped off the handle at '+t)
     }
     let low=Infinity;
     for(let n=0;n<vertices.count;n++)low=Math.min(low,p.y+vertices.getX(n)*s+vertices.getY(n)*c);
     assert.ok(low>rim-.0001,'kettle went through the tray at '+t);
     if(p.flow){
       poured=true;
       assert.equal(p.hand,1);
       assert.ok(Math.abs(p.tipX-seat)<.054&&p.tipY>rim+.119,'missed the cup at '+t)
     }
   }
   assert.ok(poured)
 }
 assert.deepEqual(pourPose(pourEnd),pourPose(0))
});

test('the cup stays in hand while raised and comes to rest clear of the note',()=>{
 const start=drinkPose(0,false),end=drinkPose(0,true);
 assert.equal(start.x,seat);assert.equal(start.z,front);assert.equal(start.drunk,0);
 assert.deepEqual(drinkPose(sipEnd,true),end);
 assert.equal(end.drunk,1);
 assert.ok(end.z-front>.16);
 assert.ok(Math.hypot(end.x-.472,end.z-.537)+.072<.451);
 assert.ok(drinkPose(swallow,false).tilt>.31);
 let amount=0;
 for(let i=1;i<sipEnd*120;i++){
   const state=drinkPose(i/120,false);
   if(state.up>0)assert.equal(state.grip,1);
   assert.ok(state.y>=rim&&state.drunk>=amount);
   amount=state.drunk
 }
 assert.equal(amount,1)
});

test('the guest grip clears the glazed bowl and the flask shares the service material',()=>{
 const board=new T.Group(),metal=new T.MeshStandardMaterial();
 const {cup}=brassTray(T,board,metal);
 const hand=cupGrip(T,cup,metal),points=hand.children[0].geometry.attributes.position;
 let contact=0;
 for(let i=0;i<points.count;i++){
   const y=points.getY(i);
   if(y<.045||y>.11)continue;
   const r=Math.hypot(points.getX(i),points.getZ(i));
   assert.ok(r>.054);
   if(r<.075)contact++
 }
 assert.ok(contact>50);
 const flask=flaskBody(T,metal);board.add(flask);
 assert.equal(flask.clone().geometry,flask.geometry);
 board.traverse(part=>{
   if(!part.geometry)return;
   assert.equal(part.material,metal);
   const {position,normal,finish}=part.geometry.attributes;
   for(const channel of [position,normal,finish]){
     assert.equal(channel.count,position.count);
     assert.ok(channel.array.every(Number.isFinite))
   }
 })
});
