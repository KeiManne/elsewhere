import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {streetArms,wristAt} from './streetHands.js';
import {boarding,stepHeight} from './boarding.js';
import {buildSync} from 'esbuild';
import {advance,departing,platform} from './tramLine.js';

const {outputFiles}=buildSync({stdin:{contents:"export {trams} from './tram.js';export {handholds} from './tramCabin.js'",resolveDir:import.meta.dirname},
 bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}});
const {trams,handholds}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

function coaches(){
 const saved=globalThis.document,ink=new T.MeshBasicMaterial(),scene=new T.Scene();
 try{
   globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
   return trams(T,scene,{},ink,false).fleet
 }finally{if(saved)globalThis.document=saved;else delete globalThis.document}
}

test('opposite trams share the coach and windows but have independent doors, grips and stop lights',()=>{
 const [a,b]=coaches();
 const shell=car=>car.rig.children.filter(o=>o.isMesh).sort((x,y)=>y.geometry.attributes.position.count-x.geometry.attributes.position.count)[0];
 assert.ok(shell(a).geometry===shell(b).geometry,'Each tram uploaded its own coach');
 assert.notEqual(a.doors[0],b.doors[0]);
 assert.ok(a.doors[0].geometry===b.doors[0].geometry);
 assert.ok(a.doors[0].children[0].geometry===b.doors[0].children[0].geometry);
 const grips=car=>car.rig.children.find(o=>o.isInstancedMesh);
 assert.notEqual(grips(a).instanceMatrix,grips(b).instanceMatrix);
 a.signal.material.color.setScalar(2.42);
 assert.equal(b.signal.material.color.r,.083)
});

const place=()=>({x:0,z:0,yaw:0});
test('each handhold stays on its own pivot under braking and the standing rider follows it',()=>{
 const group=new T.Group(),lean=handholds(T,group,new T.MeshBasicMaterial());
 const row=group.children.find(o=>o.isInstancedMesh);
 const hinge=new T.Matrix4(),grip=new T.Vector3();
 const car=departing(-1),rider=place(),move=boarding(car,rider,[place(),place(),place()]);
 lean(car,0);
 let peak=0;
 for(let i=1;i<=360;i++){
   car.speed=Math.max(0,car.speed-3/60);
   lean(car,1/60);move(1/60);
   for(let j=0;j<14;j++){
     row.getMatrixAt(j,hinge);
     assert.ok(Math.abs(hinge.elements[13]-2.796)<.00001);
     assert.ok(Math.abs(hinge.elements[14]-[-1.449,-.466,-.021,.431,.88,1.329,1.778][j%7])<.00001)
   }
   row.getMatrixAt(7,hinge);
   grip.set(0,-.296,0).applyMatrix4(hinge);
   peak=Math.max(peak,Math.abs(rider.sway));
   assert.ok(Math.abs(grip.z+1.449+rider.sway)<.001);
   assert.ok(Math.abs(grip.y-2.5-rider.lift)<.001)
 }
 assert.ok(peak>.09)
});
test('the held grip settles first, with no slip between the wrist and the bar in either direction',()=>{
 for(const s of [-1,1])for(const hz of [30,60,120]){
   const rig=new T.Group(),tilt=handholds(T,rig,new T.MeshBasicMaterial());
   const row=rig.children.find(o=>o.isInstancedMesh),v=new T.Vector3(),m=new T.Matrix4();
   const chest=new T.Matrix4(),car=departing(s),passenger=place(),arms=streetArms(T);
   const mount=boarding(car,passenger,[place(),place(),place()]),wrist=wristAt(T,'strap',1);
   let free=0,held=0;
   for(let i=0;i<=hz*3;i++){
     const dt=i?1/hz:0;
     if(i<=hz)car.speed-=3*dt;
     car.z+=s*car.speed*dt;
     tilt(car,dt);
     rig.position.set(car.x,10.44,car.z);
     rig.rotation.set(.006*Math.cos(i/hz),s<0?0:Math.PI,0,'YXZ');
     rig.updateMatrixWorld();car.handle.premultiply(rig.matrixWorld);
     mount(dt);
     row.getMatrixAt(0,m);
     free=Math.max(free,Math.abs(m.elements[6]));
     row.getMatrixAt(7,m);
     held=Math.max(held,Math.abs(m.elements[6]));
     const bar=new T.Vector3(0,-.296,0).applyMatrix4(m).applyMatrix4(rig.matrixWorld);
     chest.makeRotationY(passenger.yaw).scale(v.set(.87,1,1)).setPosition(passenger.x,12.242,passenger.z);
     arms.hang(passenger.rail,chest,1);
     assert.ok(v.setFromMatrixPosition(arms.item).applyMatrix4(chest).distanceTo(bar)<1e-5);
     assert.ok(v.set(0,-.31,0).applyMatrix4(arms.lower).distanceTo(wrist.clone().applyMatrix4(arms.item))<1e-6)
   }
   assert.ok(held<.9*free&&held>.299);
   assert.ok(Math.abs(car.swayZ)<.003);
   car.z+=440;tilt(car,1/hz);
   assert.equal(Math.abs(car.swayZ),0);
   car.speed=0;tilt(car,1/hz,true);
   assert.equal(Math.abs(car.swayZ),0)
 }
});

test('the bell rings once on the downstroke and a cancelled reach leaves no hand in the aisle',()=>{
 const group=new T.Group(),tilt=handholds(T,group,new T.MeshBasicMaterial());
 const car=departing(-1);
 const hand=group.children.find(n=>n.geometry.attributes.position.usage===T.DynamicDrawUsage);
 tilt(car,0);
 assert.ok(hand&&!hand.visible);
 car.pull=.82;
 let rings=0;
 for(let i=1;i<=60;i++){
   tilt(car,1/60);
   if(car.ringing){assert.ok(hand.visible&&i===19);rings++;car.ringing=false}
 }
 assert.equal(rings,1);assert.equal(hand.visible,false);
 car.pull=.82;tilt(car,1/60);assert.equal(hand.visible,true);
 car.pull=0;tilt(car,0);assert.equal(hand.visible,false);
 car.pull=.504;tilt(car,1/60,true);assert.equal(hand.visible,false)
});

test('a regular leaves the saloon before the next boards, in both directions',()=>{
 for(const hz of [30,60,120])for(const s of [-1,1]){
   const car=departing(s),on=place(),off=[place(),place(),place()];
   const people=[on,...off],move=boarding(car,on,off.slice());
   let passenger=on;
   for(const j of s>0?[2,1,0]:[0,1,2]){
     Object.assign(car,{at:j,z:platform(j,s)-s*4,speed:2,wait:0});
     move(0);
     assert.equal(passenger.grip,1);
     const events=[];
     for(let i=0;i<hz*11;i++){
       const old=people.map(n=>n.x);
       advance(car,1/hz,{x:6,z:car.z},false);
       move(1/hz);
       assert.ok(Math.hypot(off[j].x-passenger.x,off[j].z-passenger.z)>.8);
       for(const [k,n] of people.entries()){
         if((old[k]*s-2.928)*(n.x*s-2.928)<0){
           assert.equal(car.open,1);
           assert.ok((n.z-car.z)*s>1);
           events.push(n)
         }
         if(!car.wait)assert.equal(n.speed,0);
         assert.ok(Number.isFinite(n.yaw));
         assert.equal(stepHeight(n.x),n.y)
       }
     }
     assert.equal(events.length,2);
     assert.equal(events[0],passenger);
     assert.equal(events[1],off[j]);
     assert.equal(passenger.y,10.706);
     assert.ok(Math.abs(off[j].y-11.225)<.001);
     passenger=off[j]
   }
 }
});
test('an express cut during boarding completes the exchange and skips no one',()=>{
 const car={...departing(-1),at:0,z:platform(0,-1),wait:4};
 const first=place(),second=place(),third=place(),fourth=place();
 const move=boarding(car,first,[second,third,fourth]);
 move(0);
 Object.assign(car,{z:platform(2,-1),at:2,wait:6.4});
 move(0);
 assert.equal(second.grip,1);assert.equal(first.grip,0);
 assert.ok(Math.abs(first.z-platform(0,-1))<4);
 assert.ok(Math.abs(third.z-platform(1,-1))<4);
 car.wait=0;move(0);
 assert.equal(fourth.grip,1);
 assert.equal(second.grip,0);
 assert.ok(Math.abs(second.z-platform(2,-1))<4)
});
