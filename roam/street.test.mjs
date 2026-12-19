// Run node --test street.test.mjs. No browser, beacon or user profile is involved.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streetWater} from './streetWater.js';
import {streetProps} from './streetProps.js';
import {human,walkResidents} from './cityPeople.js';
import {trunkMap} from './portPalms.js';
import {driveContact} from './roadContact.js';
import {streetActions} from './streetActions.js';
import {bay,garage} from './garage.js';
import {lanes,overlap} from './lanes.js';
import {motorPool,signalLimit} from './cars.js';
import {avenueLight} from './night.js';
import {runningGear,sampleRoad} from './roadBed.js';
import {driveView} from './driveView.js';

const dt=1/60;
const body={width:1.04,length:2.145};
function withCanvas(make){
 // Only the texture artwork requires a DOM.
 global.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})})})};
 try{return make(T,new T.Scene())}finally{delete global.document}
}
const cars=()=>withCanvas(motorPool);

test('the view from the Volga clears an Altima parked outside, even across its roof',()=>{
 const car={...body,roof:1.395,root:{position:{x:2.947,z:-40.236},rotation:{y:.021}}};
 const road=lanes(()=>false,[car]);
 const eye={x:-.43,y:1.986,z:-40.12},p={x:4.49,z:-40.24};
 const height=road.aboveCars(eye,p);
 const jacket=1.061,edge=car.root.position.x+.74;
 assert.ok(jacket+(height-jacket)*(p.x-edge)/(p.x-eye.x)>car.roof);
 assert.equal(road.aboveCars({...eye,x:7.59},p),eye.y);
 assert.equal(road.aboveCars({...eye,y:4.11},p),4.11);
 assert.equal(lanes(()=>false,[],[car]).aboveCars(eye,p),eye.y);
 let previous=height;
 for(let i=1;i<60;i++){
   eye.z+=.05;p.z+=.05;
   const next=road.aboveCars(eye,p);
   assert.ok(Math.abs(next-previous)<.14);
   previous=next
 }
 assert.equal(previous,eye.y)
});

test('kerb props have different weights, settle and survive a return trip',()=>{
 for(const [kind,speed,min,max] of [['cone',19,.9,1],['bin',19,.9,1],['post',3,0,0],['post',12,.45,.6],['pole',22,0,0],['parasol',17,.92,1]]){
   const props=streetProps(T,new T.Scene());
   const item=props.snapshot().find(p=>p.kind===kind);
   const p={x:item.x,z:item.z+body.length+item.r-.04};
   const impact=props.step(p,body,0,speed,dt);
   assert.ok(impact.hit&&impact.velocity>=speed*min&&impact.velocity<=speed*max,kind);
   for(let n=0;n<150;n++)props.step(p,null,0,0,dt);
   const saved=props.snapshot();
   const result=saved.find(p=>p.kind===kind);
   assert.equal(result.fallen,max>0);
   assert.equal(result.height,0);
   if(max>0)assert.equal(result.tilt,Math.PI/2);
   assert.deepEqual(streetProps(T,new T.Scene(),saved).snapshot(),saved)
 }
});

test('a flying fixture rests on its lowest contact through the whole fall and after a reload',()=>{
 for(const kind of ['cone','bin','post','parasol']){
   const scene=new T.Scene(),props=streetProps(T,scene);
   const item=props.snapshot().find(q=>q.kind===kind),p={x:item.x,z:item.z+body.length+item.r-.04};
   props.step(p,body,0,14,dt);
   for(let j=0;j<86;j++){
     props.step(p,null,0,0,dt);
     const state=props.snapshot().find(q=>q.kind===kind);
     const batch=scene.children.filter(q=>q.castShadow&&q.geometry.attributes.finishID)[['cone','bin','post','parasol'].indexOf(kind)];
     const pos=batch.geometry.attributes.position.array,m=new T.Matrix4();
     batch.getMatrixAt(0,m);
     let base=Infinity;
     const v=new T.Vector3();
     for(let i=0;i<pos.length;i+=3)base=Math.min(base,v.fromArray(pos,i).applyMatrix4(m).y);
     assert.ok(Math.abs(base-state.height)<.001,kind+' clearance '+(base-state.height));
     if(j===85){
       const next=new T.Scene();
       streetProps(T,next,props.snapshot());
       const restored=next.children.filter(q=>q.castShadow&&q.geometry.attributes.finishID)[['cone','bin','post','parasol'].indexOf(kind)];
       assert.deepEqual(restored.instanceMatrix.array,batch.instanceMatrix.array)
     }
   }
 }
});

test('the suspension carries driver weight, responds on the struck side and settles',()=>{
 const car=cars().cars.at(-1),{chassis}=car;
 // Level asphalt, away from the gutter beside the garage.
 car.root.position.set(0,0,20);car.root.rotation.y=0;
 car.door(-1,1);car.door(-1,0);
 const update=()=>car.update(dt,0,0,0,true,false);
 update();assert.ok(chassis.position.y<0&&chassis.rotation.z>0);
 for(let i=0;i<80;i++)update();
 car.impact(1,1,1);update();
 assert.ok(chassis.rotation.x<0&&chassis.rotation.z<0&&chassis.position.y<-.016);
 for(let n=0;n<60;n++)update();
 assert.ok(Math.abs(chassis.position.y+.016)<.0003&&Math.abs(chassis.rotation.x)<.0003);
 assert.ok(Math.abs(chassis.rotation.z-.005)<.0003)
});

test('the parked Altima settles towards the wet gutter with both nearside tyres lower',()=>{
 const car=cars().cars.at(-1),{tyres:t,chassis}=car;
 for(let i=0;i<90;i++)car.update(dt,0,0,0,false,false);
 assert.deepEqual(t.wheels.map(w=>w.wet>0),[false,false,true,true]);
 assert.ok(t.wet>.3&&t.wet<.5&&t.grip<.93&&t.grip>.8);
 assert.ok(chassis.rotation.z<-.004&&chassis.position.y<-.003);
 assert.ok(Math.abs(chassis.position.y-t.heave)<.0001&&Math.abs(chassis.rotation.x-t.pitch)<.0001);
 assert.equal(t.jolt,0)
});

test('a drain loads front and rear separately. Teleporting to sand cannot kick the car',()=>{
 const tyres=runningGear();
 assert.equal(tyres.probe(.334,8.2,0,10).jolt,0);
 tyres.probe(.334,7.683,0,10);
 assert.equal(tyres.wheels[2].cover,1);assert.equal(tyres.cover,.25);
 assert.ok(tyres.pitch<0&&tyres.roll<0&&tyres.jolt<-.016&&tyres.bleed>0);
 tyres.probe(.334,6.4,0,10);
 assert.equal(tyres.cover,0);assert.ok(tyres.jolt>.016);
 tyres.probe(.334,5.117,0,10);
 assert.equal(tyres.wheels[3].cover,1);assert.ok(tyres.pitch>0&&tyres.roll<0);
 tyres.probe(-16,-36,0);
 assert.equal(tyres.jolt,0);assert.ok(tyres.grip<.7&&tyres.sand===1);
 assert.equal(sampleRoad(-15,41).sand,0);
 assert.ok(sampleRoad(-12,11).y>.024);
 assert.ok(Math.abs(sampleRoad(4.36,-4).y-.116)<.00001);
 assert.equal(sampleRoad(4.37,20).wet,0)
});

test('a nudge moves a parked car under a metre, and a rear shunt clears',()=>{
 const pool=cars(),p={x:-40,z:-40},road=lanes(()=>false,pool.cars,pool.traffic);
 pool.start(road,p,null);
 const car=pool.cars[0],oldZ=car.root.position.z;
 pool.shunt(car,0,1,2.1,road,null);
 for(let n=0;n<85;n++)pool.update(dt,road,p,null);
 assert.ok(oldZ>car.root.position.z&&oldZ-car.root.position.z<1);
 const b=pool.traffic[1],start=b.travel;
 pool.shunt(b,Math.sin(b.yaw),Math.cos(b.yaw),10,road,null);
 pool.update(dt,road,p,null);assert.ok((b.travel-start)*b.direction>0&&b.pace===0);
 for(let n=0;n<100;n++)pool.update(dt,road,p,null);
 assert.ok(b.pace>0&&b.pause===0)
});

test('bumper taps in traffic do not keep the lead driver stopped',()=>{
 const pool=cars(),p={x:-40,z:-40},road=lanes(()=>false,pool.cars,pool.traffic);
 pool.start(road,p,null);
 const b=pool.traffic[1],start=b.travel;
 pool.shunt(b,Math.sin(b.yaw),Math.cos(b.yaw),10,road,null);
 for(let i=0;i<90;i++){
   if(i%8===0)pool.shunt(b,Math.sin(b.yaw),Math.cos(b.yaw),1,road,null);
   pool.update(dt,road,p,null)
 }
 assert.equal(b.pause,0);
 assert.ok(b.pace>1&&(b.travel-start)*b.direction>1)
});

test('pedestrians step clear or a trapped pedestrian brings the car to rest',()=>{
 const pier={collision:()=>false,deck:()=>false};
 for(const trapped of [false,true])for(let i=0;i<20;i++){
   const yaw=i*.314,car={...body,root:new T.Object3D()},r=car.root.position;
   car.root.rotation.y=yaw;
   const person={x:0,z:-30,root:new T.Object3D(),pause:0,clock:0,attention:0,wave:0,update(){}};
   const props=streetProps(T,new T.Scene());
   person.root.position.z=person.z;const v=5+i*1.31;
   r.set(Math.sin(yaw)*20,0,Math.cos(yaw)*20+person.z);
   const road=lanes(()=>false,[car]);
   let moving=v;
   for(let n=0;n<26/(v*dt)&&moving;n++){
     r.x-=Math.sin(yaw)*moving*dt;r.z-=Math.cos(yaw)*moving*dt;
     moving=props.step(r,car,yaw,moving,dt,[person]).velocity;
     walkResidents([person],dt,0,r,car,moving,false,pier,trapped?()=>false:road.clear);
     const q=person.root.position;
     assert.ok(!overlap(q.x,q.z,0,.3,0,car))
   }
   if(trapped)assert.equal(moving,0);
   else assert.ok(moving>0,'pedestrian made way '+i)
 }
});

test('Ocean Drive keeps the northbound lane clear and leaves a way out of the gym',()=>{
 const pool=cars(),solstice=pool.cars[0],midnight=pool.cars.find(c=>c.name==='Midnight');
 const road=lanes(x=>x>5.38,pool.cars),door={x:4.98,z:35.45};
 for(let z=58;z>23;z-=.2)assert.ok(road.safe(1.25,z,solstice,0),'blocked at '+z);
 assert.ok(road.safe(door.x,door.z,null,0));
 assert.ok(midnight.root.position.distanceTo(new T.Vector3(door.x,0,door.z))<4.6);
 for(const prop of streetProps(T,new T.Scene()).snapshot()){
   assert.ok(!overlap(prop.x,prop.z,0,prop.r,0,midnight),'parked on a '+prop.kind)
 }
});

test('clear the garage on its natural heading, without bumping any props',()=>{
 const props=streetProps(T,new T.Scene()),p={x:bay.x,z:bay.z};
 for(let n=0;n<110;n++){
   p.x-=Math.sin(bay.yaw)*22*dt;p.z-=Math.cos(bay.yaw)*22*dt;
   assert.equal(props.step(p,body,bay.yaw,22,dt).hit,null)
 }
});

test('the door-side spring compresses as Keith sits, then unloads before he shuts the door',()=>{
 for(const side of [-1,1]){
   const car=cars().cars.at(-1);
   car.door(side,1,.78);car.update(dt,0,0,0,false,false);
   assert.ok(car.chassis.rotation.z*side<0&&car.chassis.position.y<0);
   car.door(side,0);
   for(let i=0;i<90;i++)car.update(dt,0,0,0,true,false);
   const before=car.chassis.position.y,tilt=car.chassis.rotation.z;
   car.door(side,1,.26);car.update(dt,0,0,0,true,false);
   assert.ok((car.chassis.rotation.z-tilt)*side>0&&car.chassis.position.y>before)
 }
});

test('garage shutter clearance is independent of camera preferences',()=>{
 const doors=[withCanvas(garage),withCanvas(garage)];
 const x=bay.x-3.47*Math.sin(bay.yaw),z=bay.z-3.47*Math.cos(bay.yaw);
 for(let i=0;i<30;i++){
   for(const [idx,door] of doors.entries()){
     door.update(dt,bay,idx===1,false);
     assert.equal(door.blocked(x,z),(i+1)*dt*2.27<.72)
   }
 }
});

test('the chase view compresses towards contact and settles within 400 ms',()=>{
 const camera=new T.PerspectiveCamera(),motion={amount:0,impacts:1};
 const view=driveView(camera,motion);
 function frame(clearance=5){
   camera.position.set(0,0,0);camera.rotation.set(0,0,0);
   view.update(dt,0,0);view.apply(0,clearance)
 }
 view.kick(1,1,1);frame();
 assert.ok(camera.position.z<0&&camera.position.y<0&&camera.rotation.z<0);
 for(let i=1;i<24;i++)frame();
 assert.ok(camera.position.length()<.01&&Math.abs(camera.rotation.z)<.001);
 view.reset();view.kick(1,0,-1);frame(0);
 assert.equal(camera.position.z,0,'reverse kick respects wall clearance');
 motion.impacts=0;view.kick(1,1,1);frame();
 assert.equal(camera.position.length(),0);assert.equal(camera.quaternion.angleTo(new T.Quaternion()),0);
 motion.impacts=1;frame();
 assert.equal(camera.position.length(),0,'no delayed kick on re-enable')
});

test('arcade actions move street props, respect walls and clear on a seat change',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),hero=human(T,0,false);
 const props=streetProps(T,scene),bin=props.snapshot().find(q=>q.kind==='bin');
 const p=new T.Vector3(bin.x,0,bin.z+1.3);
 camera.position.set(p.x,1.38,p.z+3);camera.lookAt(bin.x,.68,bin.z);
 hero.root.position.copy(p);scene.add(hero.root);
 const sounds=[],api={foley:kind=>sounds.push(kind)},road=lanes(()=>true);
 const kit=streetActions(T,scene,camera,api,hero,p,road,props,[]);
 function frames(n){
   for(let i=0;i<n;i++){
     hero.update(dt,i*dt);kit.update(dt,false);props.step(p,null,0,0,dt)
   }
 }
 kit.pick('glock');kit.trigger();frames(20);
 assert.ok(!props.snapshot().some(q=>q.fallen),'blocked by scenery');
 road.blocked=()=>false;
 kit.pick('bat');kit.trigger();frames(4);
 assert.ok(!props.snapshot().some(q=>q.fallen),'waits for the swing');
 frames(12);
 assert.ok(props.snapshot().some(q=>q.kind==='bin'&&q.fallen&&q.spin>0));
 assert.ok(sounds.includes('plastic'));
 kit.pick('shotgun');kit.trigger();kit.suspend();frames(2);
 assert.equal(kit.uses,2,'no queued action after changing context')
});

test('a driver waits behind the painted stripe and clears the junction on green',()=>{
 const b={x:1.18,z:29.73,yaw:0,pace:0,length:1.99};
 assert.equal(avenueLight(2,0),0);
 assert.ok(signalLimit(b,0)<.001);
 assert.equal(avenueLight(2,5),2);
 assert.equal(signalLimit(b,5),Infinity);
 b.z=29;b.pace=8;
 assert.equal(signalLimit(b,0),Infinity);
 b.z=-29.73;b.yaw=Math.PI;b.pace=0;
 assert.ok(signalLimit(b,4)<.001)
});

test('both traffic loops keep moving through two minutes of stop lights',()=>{
 const pool=cars(),p={x:-40,z:-40},road=lanes(()=>false,pool.cars,pool.traffic);
 pool.start(road,p,null);
 const start=pool.traffic.map(b=>b.travel);
 let waited=false;
 for(let frame=1;frame<=7200;frame++){
   const t=frame*dt+5;
   pool.update(dt,road,p,null,[],null,t);
   for(const b of pool.traffic){
     if(b.pace<.01&&signalLimit(b,t)<.01)waited=true;
     if(frame%6===0)assert.ok(road.clear(b.x,b.z,b.width,b.length,b.yaw,b))
   }
 }
 assert.ok(waited);
 pool.traffic.forEach((b,i)=>assert.ok((b.travel-start[i])*b.direction>b.distance))
});

test('the palm hitbox follows the visible root in both directions, with room beside it',()=>{
 const trunk=trunkMap([[-6.36,.03,12],[5.09,-54.47,14],[-22.3,43,8]]);
 const road=lanes(trunk);
 for(const [x,z] of [[-6.36,.03],[5.09,-54.47],[-22.3,43]]){
   assert.equal(road.safe(x,z),false);
   assert.equal(road.safe(x+1,z),true);
   assert.equal(road.safe(x+1.7,z,body,0),true);
   for(const yaw of [0,Math.PI,Math.PI/2,-Math.PI/2])for(const hz of [30,60,120]){
     const car={...body},p={x:x+Math.sin(yaw)*5,z:z+Math.cos(yaw)*5};
     let hit;
     for(let i=0;i<hz&&!hit;i++)({hit}=driveContact(road,p,car,yaw,0,0,40,1/hz));
     assert.ok(hit&&hit.speed>35);
     assert.ok(Math.hypot(p.x-x,p.z-z)>car.length);
     assert.ok(road.safe(p.x,p.z,car,yaw));
     const before=Math.hypot(p.x-x,p.z-z);
     driveContact(road,p,car,yaw,0,0,-6,1/hz);
     assert.ok(Math.hypot(p.x-x,p.z-z)>before)
   }
 }
});

test('the passenger window rolls back up in each model without changing the opposite door',()=>{
 for(const car of cars().cars){
   const doors=car.chassis.children.filter(o=>o.isGroup);
   assert.equal(doors.length,2);
   for(const s of [-1,1]){
     const pane=doors[s<0?0:1].children[1],other=doors[s<0?1:0].children[1];
     car.lowerGlass(s,.6);
     assert.equal(pane.scale.y,.4);
     assert.equal(other.scale.y,1);
     car.lowerGlass(s,1);assert.ok(!pane.visible);
     car.lowerGlass(s,0);assert.ok(pane.visible);
     assert.equal(pane.scale.y,1);assert.equal(pane.position.y,0)
   }
 }
})

test('a glancing step past a skewed Altima slides along the body and clears its tail',()=>{
 for(const side of [-1,1]){
   const car={...body,x:2.947*side,z:-40.236,yaw:side*.021};
   const road=lanes(()=>false,[car]),p={x:4.344*side,z:-41.39};
   for(let i=0;i<60;i++){
     const x=p.x,z=p.z;
     road.move(p,0,.091,null);
     assert.ok(road.safe(p.x,p.z));
     assert.ok(Math.hypot(p.x-x,p.z-z)<=.09101)
   }
   assert.ok(p.z>-36,'caught on a parked car');
   const q={x:car.x,z:car.z-3};
   road.move(q,0,4,null);
   assert.ok(q.z<car.z-car.length-.31,'walked through the bonnet')
 }
});


test('tyres and walkers leave world-space rings without displacing the last three steps',()=>{
 const {tap,tick,uniforms:{waterTaps,tapCount}}=streetWater();
 tick(0,true);
 for(let i=0;i<3;i++)tap(2*i,-3,1);
 for(let i=0;i<27;i++)tap(i,2,.46,true);
 assert.equal(tapCount.value,8);
 assert.deepEqual(Array.from(waterTaps.value.slice(0,12)),[0,-3,0,1,2,-3,0,1,4,-3,0,1]);
 tick(.61,true);tap(11,13,.5);tick(.25,true);
 assert.equal(tapCount.value,1);
 tick(0,false);tap(1,1,1);assert.equal(tapCount.value,0);
 tick(.1,true);tap(1,2,1,true);
 assert.equal(waterTaps.value[3],0);
 tick(.86,true);assert.equal(tapCount.value,0)
});
