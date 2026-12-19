import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {shell,axleMotion,streetFleet,vehicleParts} from './trafficSkin.js';
import {cabins} from './cabins.js';

test('Estate and saloon have four outward-facing panes and stay inside the bumper line',()=>{
 const kit=vehicleParts(T);
 for(const estate of [false,true]){
   const metal=kit.batch(),glass=kit.batch();shell(metal,estate,glass);
   const hull=metal.geometry(),panes=glass.geometry();
   hull.computeBoundingBox();
   assert.ok(hull.boundingBox.min.z>=-2.023&&hull.boundingBox.max.z<=2.023);
   const {position,normal}=panes.attributes;
   const walls=new Set();
   for(let i=0;i<normal.count;i++){
     const n=new T.Vector3().fromBufferAttribute(normal,i);
     const p=new T.Vector3().fromBufferAttribute(position,i);
     assert.ok(p.x*n.x+p.z*n.z>.2);
     walls.add(Math.abs(n.x)>.6?Math.sign(n.x):2*Math.sign(n.z))
   }
   assert.equal(walls.size,4);
   panes.dispose();hull.dispose()
 }
 kit.dispose()
});

test('Stopped drivers look at the kerb, then return their eyes to the road',()=>{
 const kit=vehicleParts(T);
 for(const hand of [-1,1]){
   const cabin=cabins(T,kit.batch,1,hand);
   assert.equal(Math.sign(cabin.mesh.material.uniforms.hand.value),hand);
   const {part,position}=cabin.mesh.geometry.attributes;
   const xs=[];
   for(let i=0;i<part.count;i++)if(part.getX(i)===1)xs.push(position.getX(i));
   assert.ok(xs.length&&xs.every(x=>x*hand>.2));
   const car={x:0,z:0,yaw:Math.PI/2,speed:0,cab:true};
   const m=new T.Matrix4(),viewer={x:-1,z:-2};
   cabin.place(0,m,2,car,.5,viewer);
   assert.ok(car.glance<-.68&&car.glance>=-.85);
   assert.equal(cabin.mesh.instanceColor.getZ(0),1);
   car.speed=4;
   cabin.place(0,m,2,car,1,viewer);
   assert.ok(Math.abs(car.glance)<.01);
   cabin.mesh.dispose();cabin.mesh.geometry.dispose();cabin.mesh.material.dispose()
 }
 kit.dispose()
});

test('Body pitches under brakes, rolls away from the corner and settles without moving a wheel',()=>{
 for(const hz of [30,60,120])for(const direction of [-1,1]){
   const car={speed:7,travel:0,yaw:Math.PI-.01,direction};
   axleMotion(car,0);
   for(let i=0;i<hz/2;i++){
     car.speed-=4/hz;car.travel+=direction*car.speed/hz;
     car.yaw+=car.speed/hz*.12;
     if(car.yaw>Math.PI)car.yaw-=2*Math.PI;
     axleMotion(car,1/hz)
   }
   assert.ok(car.pitch<-.025&&car.pitch>-.036);
   assert.ok(car.roll<-.013&&car.roll>-.046);
   assert.ok(car.steer>.27&&car.steer<.293);
   const frozen={...car};axleMotion(car,0);assert.deepEqual(car,frozen);
   for(let i=0;i<2*hz;i++)axleMotion(car,1/hz);
   for(const key of ['pitch','roll','steer'])assert.ok(Math.abs(car[key])<1e-5)
 }
});

test('Wheel contact stays on the road, inner wheel steers further and distant cabins retire',()=>{
 const kit=vehicleParts(T);
 const {convoy,pose}=streetFleet(T,kit.batch,new T.MeshStandardMaterial(),new T.MeshBasicMaterial(),2);
 const [interior,...parts]=convoy.children;
 const wheels=parts.at(-1),car={speed:5,direction:1,travel:0,yaw:0,x:0,z:0,pitch:-.04,roll:.03,steer:.35,lastYaw:0};
 const m=new T.Matrix4();
 for(const x of [2,105]){
   for(let i=0;i<2;i++)pose(i,m,{...car},true,0,{x,z:0});
   assert.equal(interior.count,x===2?2:0);
   const turn=[];
   for(let i=0;i<4;i++){
     const wheel=new T.Matrix4();wheels.getMatrixAt(i,wheel);
     assert.ok(Math.abs(wheel.elements[13]-.321)<1e-6);
     turn.push(Math.abs(wheel.elements[2]))
   }
   assert.ok(turn[0]>turn[2]&&turn[2]>.06);
   assert.ok(turn[1]<1e-6&&turn[3]<1e-6)
 }
 kit.dispose()
});
