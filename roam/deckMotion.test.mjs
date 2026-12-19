import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bend,footfall,jolt,rattle,deckContacts,shavings} from './deckMotion.js';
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

test('a sprint follows the planted side and never erases a heavier landing',()=>{
 const waves=new Float32Array(12),scar=new Float32Array([0,0,0,5]);
 const hits=deckContacts({bumps:{value:waves},scar:{value:scar}});
 hits.sprint(0,0,6.85,0,1);assert.equal(hits.impact,null);
 hits.sprint(0,0,0,-12,1);assert.equal(hits.impact.x,.18);
 assert.ok(hits.impact.force<.2);
 hits.land(1,2,-16,true,Math.PI/2,true);
 assert.ok(Math.abs(scar[0]-.264)<.001&&Math.abs(scar[1]-1.887)<.001);
 hits.tick(.12);hits.sprint(1,1,0,-12,-1);
 assert.equal(hits.impact.force,1);assert.equal(hits.impact.age,.12);
 assert.ok(waves[8]<1&&waves[11]>.1);
 assert.equal(waves[3],1);
 hits.tick(2);assert.equal(hits.impact,null);
 assert.equal(waves[3]+waves[7]+waves[11],0);
 hits.land(1,2,-10,true,0,false);assert.ok(scar[3]>2)
});

test('shavings skim the plate, stop at contact and disappear',()=>{
 const room=new T.Group(),scar=[1,-11,.3,0];
 const draw=shavings(T,room,scar);
 const streaks=room.children[0],p=streaks.geometry.attributes.position;
 draw(false);assert.ok(!streaks.visible);
 for(let i=0;i<29;i++){
   scar[3]=i/60;draw(true);
   assert.ok(streaks.visible);
   for(let j=0;j<p.count;j+=2){
     assert.ok(p.getY(j)>=0&&p.getY(j)<.36);
     assert.ok(Math.hypot(p.getX(j)-p.getX(j+1),p.getZ(j)-p.getZ(j+1))<.135)
   }
 }
 scar[3]=.49;draw(true);assert.ok(!streaks.visible)
});
