import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {glider} from './wings.js';

function airborne(){
 const root=new T.Group(),body=new T.Group(),plumes=[new T.Group(),new T.Group()];
 root.add(body);body.add(...plumes);plumes[1].visible=false;
 root.position.set(11000,310,-4054);root.rotation.set(.78,-.9,.35);
 const rig=glider(T,{root,plumes},new T.PerspectiveCamera());
 rig(3.1,1,.93,.22,.52);
 const mount=body.children.at(-1),chips=mount.children.at(-1);
 const paint=mount.children[0].children[0].material;
 function pose(){
   root.updateMatrixWorld();
   return [root,...mount.children.filter(o=>o.isGroup)].map(o=>o.matrixWorld.toArray())
 }
 return {rig,plumes,paint,chips,pose}
}

test('a pass through the atmosphere warms the leading edges and sheds fragments only while hot',()=>{
 const {rig,paint,chips}=airborne();
 assert.equal(chips.visible,false);
 rig.heat(17,.86,true);
 assert.ok(chips.visible&&paint.emissive.r>paint.emissive.g);
 const {position}=chips.geometry.attributes;
 assert.ok(position.array.every(Number.isFinite));
 assert.ok(0<chips.geometry.drawRange.count&&chips.geometry.drawRange.count<=position.count);
 rig.heat(17.1,0,true);
 assert.equal(chips.visible,false);
 assert.equal(paint.emissive.r,0)
});

test('a wing strike looks the same at 30 and 60 Hz and resets before the next launch',()=>{
 const a=airborne(),b=airborne(),before=a.pose();
 for(const [ship,hz] of [[a,30],[b,60]]){
   ship.rig.heat(20,1,true);
   for(let i=0;i<=hz/2;i++)ship.rig.hit(i/hz,true);
   assert.notDeepEqual(ship.pose(),before);
   assert.ok(ship.plumes.every(o=>!o.visible))
 }
 assert.deepEqual(a.pose(),b.pose());
 assert.deepEqual(a.chips.geometry.attributes.position.array,b.chips.geometry.attributes.position.array);
 a.rig.reset();
 assert.deepEqual(a.pose(),before);
 assert.deepEqual(a.plumes.map(o=>o.visible),[true,false]);
 assert.equal(a.chips.visible,false);
 assert.equal(a.paint.emissive.r,0)
});

test('disabling impact motion leaves a stationary silhouette and no spray',()=>{
 const {rig,chips,pose}=airborne(),before=pose();
 rig.heat(7,1,false);rig.hit(0,false);
 assert.deepEqual(pose(),before);
 assert.equal(chips.visible,false)
})
