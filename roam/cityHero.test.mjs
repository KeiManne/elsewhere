import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {castMap} from './portFaces.js';
import {cityFoot} from './cityFoot.js';
import {timesStreet} from './timesStreet.js';
import {elevation,tread} from './riverWalk.js';
import {cityHero} from './cityHero.js';

test('both sleeves stay closed at the shoulder when a diner lifts a glass',()=>{
 const cast=castMap(T);
 for(const portrait of [false,true]){
   const {limbs}=cityHero(T,false,{cast,local:56,style:'wave',face:9,skin:0xdaa278,
     hair:0x352522,top:0x6796ac,trim:0x6796ac,fit:'shirt',portrait});
   for(const {arm} of limbs){
     const {index,attributes:{position}}=arm.children.find(o=>o.isMesh).geometry;
     // A seam on the upper cap must have a triangle on each side.
     const edges=new Map();
     for(let i=0;i<index.count;i++){
       const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1);
       if(Math.min(position.getY(a),position.getY(b))<.04)continue;
       const key=Math.min(a,b)*position.count+Math.max(a,b);
       edges.set(key,(edges.get(key)||0)+(a<b?1:-1))
     }
     assert.ok(edges.size);
     assert.equal([...edges.values()].filter(x=>x!==0).length,0)
   }
 }
});

test('boots clear each riser while the hips follow the grade in either direction',()=>{
 // Only the jacket patch needs a drawing context.
 const blank=new Proxy({},{get:()=>()=>{}});
 let rig;
 try{
   globalThis.document={createElement:()=>({getContext:()=>blank})};
   globalThis.Path2D=class {};
   rig=cityHero(T,false)
 }finally{delete globalThis.document;delete globalThis.Path2D}
 const dt=1/60,{ground,sole}=timesStreet(),probe=new T.Vector3();
 for(const city of ['nyc','melbourne'])for(const speed of [1.62,5.25,9])for(const sign of [1,-1]){
   const river=city==='melbourne',floor=river?tread:sole,body=river?elevation:ground;
   const yaw=(river?-Math.PI/2-.205:0)+(sign<0?Math.PI:0);
   const feet=cityFoot(floor);
   const {root,limbs,pelvis}=rig,p=root.position;
   p.x=river?(sign>0?-102.9:-82.1):-21;
   p.z=river?(sign>0?38.3:42.7):(sign>0?-127:-143);
   root.rotation.y=yaw;feet.reset(yaw);
   let old,contacts=0;
   const frames=Math.round((river?20.6:15.7)/(dt*speed));
   for(let i=0;i<frames;i++){
     p.y=body(p.x,p.z);
     rig.update(dt,i*dt,speed,0,0,0,0,0,feet);
     root.updateMatrixWorld(true);
     const hip=p.y+pelvis.position.y;
     if(i>15){
       assert.ok(Math.abs(hip-old)<.097,'a riser must not snap the hips');
       for(const {s,shoe} of limbs){
         let gap=Infinity;
         for(const z of [.083,-.072,-.225]){
           probe.set(0,-.089,z).applyMatrix4(shoe.matrixWorld);
           gap=Math.min(gap,probe.y-floor(probe.x,probe.z))
         }
         assert.ok(gap>-.012,`${city} sole hit the step at ${p.toArray()}`);
         if(root.userData.footfall&&s===feet.leading){
           assert.ok(gap<.081,`missed ${city} step by ${gap}`);
           assert.ok(Math.hypot(feet.stepX-p.x,feet.stepZ-p.z)<.62);
           contacts++
         }
       }
     }
     old=hip;p.x-=Math.sin(yaw)*speed*dt;p.z-=Math.cos(yaw)*speed*dt
   }
   assert.ok(contacts>=5)
 }
});
