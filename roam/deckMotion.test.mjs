import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bend,footfall,jolt,rattle} from './deckMotion.js';
import {spool,packet} from './linerParcels.js';

test('regular steps, landings and hard drops transmit different forces along the floor',()=>{
 assert.equal(footfall(1,5,-4,false),null);
 const jump=footfall(1,5,-10,false),slam=footfall(1,5,-18,true);
 jump.age=slam.age=.1;
 assert.ok(jolt(slam,1,5)>jolt(jump,1,5));
 assert.ok(jolt(jump,2,5)>0);
 assert.equal(jolt(jump,4,5),0);
 slam.age=.21;
 assert.ok(rattle(slam,4,5)>0);
 assert.equal(jolt(slam,10,5),0);
 slam.age=1.49;
 assert.ok(Math.abs(rattle(slam,4,5))<.001)
});

test('flowers bend away from the runner, overshoot, then stop updating',()=>{
 const stem={x:3.35,z:70,across:{},along:{}};
 const tick=(x,vz,hit)=>bend(stem,1/60,x,70,0,vz,hit);
 assert.equal(tick(-2,12),false);
 for(let i=0;i<13;i++)tick(2.25,12);
 assert.ok(stem.across.lift>.11&&stem.along.lift>.11);
 let back=false;
 for(let i=0;i<180;i++){
   tick(0,0);
   if(stem.across.lift<0)back=true
 }
 assert.ok(back);
 assert.equal(stem.across.lift,0);
 assert.equal(tick(0,0),false);
 const slam=footfall(-1,70,-18,true);
 slam.age=.29;
 assert.ok(tick(0,0,slam)&&stem.across.lift>0)
});

test('the film can has six open cutouts around a solid hub',()=>{
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide}),flange=new T.Mesh(spool(T),mat);
 function solid(angle,r){
   const ray=new T.Raycaster(new T.Vector3(Math.cos(angle)*r,1,Math.sin(angle)*r),new T.Vector3(0,-1,0));
   return ray.intersectObject(flange).length>0
 }
 assert.ok(solid(0,.067));
 for(let i=0;i<6;i++){
   assert.equal(solid(i*Math.PI/3,.181),false);
   assert.ok(solid((i+.5)*Math.PI/3,.181))
 }
});

test('the printed packet fits between the tray and lid and clears the other two bags',()=>{
 for(const piece of [packet(T),packet(T,true)]){
   piece.computeBoundingBox();
   const {min,max}=piece.boundingBox;
   assert.ok(min.x>-.194&&max.x<.194);
   assert.ok(min.y+1.219>1.033&&max.y+1.219<1.42);
   assert.ok(min.z>-.384&&max.z<.384)
 }
});
