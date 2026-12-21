import test from 'node:test';
import assert from 'node:assert/strict';
import {blocksFoot,elevation,tread,floor,quay,port,south,stair,steps,landing,paving,clocks,tables,garden} from './riverWalk.js';
import {lanes} from './lanes.js';
import * as T from 'three';
import {masonry} from './civic.js';
import {promenade} from './southbank.js';
import {blockedWalk,passage} from './passage.js';

const road=lanes(blocksFoot);
function walk(x,z,X,Z){
 const n=Math.ceil(Math.hypot(X-x,Z-z)*12);
 for(let i=0;i<=n;i++){
   const a=x+(X-x)*i/n,b=z+(Z-z)*i/n;
   assert.ok(road.safe(a,b),'Blocked at '+a.toFixed(2)+', '+b.toFixed(2))
 }
}

test('stone stores the sRGB paint bytes without truncating shop or grate coordinates',()=>{
 const material=new T.MeshLambertMaterial();
 material.userData.byteDye=true;
 for(const mixed of [false,true]){
   const m=masonry(T,new T.Group(),material);
   m.box(0,0,0,1,1,1,0x2a1288ed);
   if(mixed){
     m.grate(0,.01,0,.5);
     m.window(-3.125,3.125,.12,3,0,6.25,8)
   }
   const {dye}=m.finish().geometry.attributes;
   const at=i=>new T.Vector4().fromBufferAttribute(dye,i).toArray();
   assert.equal(dye.array.BYTES_PER_ELEMENT,mixed?2:1);
   assert.deepEqual(at(0),[18,136,237,128+42]);
   if(mixed){
     assert.deepEqual(at(24),[-1,1,0,46]);
     assert.deepEqual(at(26),[1,-1,0,46]);
     assert.deepEqual(at(28),[-3.125,6.25,0,13])
   }
 }
});

test('Both mouths of the covered walk admit a pedestrian but block the road and side piers',()=>{
 assert.equal(blockedWalk(passage.x,passage.z,true),true);
 for(const s of [-1,1]){
   assert.equal(blockedWalk(passage.x,passage.z+s*2.4,false),true);
   assert.equal(blockedWalk(passage.x,passage.z+s*1.42,false),false);
   assert.equal(blocksFoot(port.x,port.z+s*2.4),true)
 }
 walk(port.x,port.z,-123.5,port.z)
});

test('The river walk reaches the western footpath without breaking through a railing',()=>{
 const z=south(-123.5)+14.13;
 walk(-123.5,z,-13.09,57.42);
 walk(-13.09,57.42,-13.39,-199.42);
 walk(-13.2,-175.5,25,-175.5);
 for(let z=32;z> -146;z-=4)for(const x of [0,-10.55,-15.03])assert.equal(blocksFoot(x,z),true);
 for(const x of [-100,-77,-46,-23])assert.ok(!road.safe(x,south(x)+9.8))
});

test('Southgate keeps feet and the follow camera on the promenade side of the gallery',()=>{
 for(let x=-129;x<-99.5;x+=.22){
   assert.equal(blocksFoot(x,42.91),true,'glass at '+x);
   assert.equal(road.safe(x,42.63),false,'shoulder at '+x)
 }
 for(const x of [-129.402,-120.804,-112.206,-103.608]){
   assert.equal(blocksFoot(x,40.885),true,'pier at '+x);
   assert.equal(road.safe(x+.33,40.885),false)
 }
 // Through the bays behind the pillars, and in front of both trees.
 walk(-124,41.74,-107.5,41.74);
 walk(-123.5,south(-123.5)+14.13,-102.8,south(-102.8)+14.13)
});

test('The light standards stop the camera and leave a clear path past each stone plinth',()=>{
 for(const side of [-1,1])for(const z of [-57.24,-12.48,32.28]){
   assert.ok(!road.safe(side*14.311,z));
   walk(side*13.42,z-1.9,side*13.42,z+1.9)
 }
});

test('the handrail, lines and life rings stay clear of the promenade',()=>{
 const scene=new T.Scene(),material=new T.MeshLambertMaterial();
 const {geometry}=promenade(T,scene,material);
 const p=geometry.attributes.position;
 let closest=0;
 for(let i=0;i<p.count;i++){
   const d=p.getZ(i)-south(p.getX(i));
   if(p.getY(i)>quay+.025)closest=Math.max(closest,d)
 }
 assert.ok(closest>0&&closest+.27<.94);
 assert.equal(scene.children.length,1);
 assert.ok(geometry.index.array instanceof Uint16Array);
 assert.ok(Number.isFinite(geometry.boundingSphere.radius));
 geometry.dispose();material.dispose()
});

test('Both feet can stand flat on every Flinders Street step without moving the camera in jumps',()=>{
 for(let i=0;i<8;i++)for(const u of [-3,-.13,.13,3])for(const shift of [-.13,.13]){
   const v=3.885-.389*i+shift;
   const x=clocks.x+(v-u)*Math.SQRT1_2,z=clocks.z-(v+u)*Math.SQRT1_2;
   assert.equal(tread(x,z),floor+.182*(i+1));
   assert.ok(Math.abs(tread(x,z)-elevation(x,z))<.182)
 }
});

test('Stone treads stay within one riser of the walking plane beside the lower quay',()=>{
 let last=quay;
 for(let i=0;i<=steps*16;i++){
   const x=stair+(landing-stair)*i/(steps*16),y=elevation(x,south(x)+13);
   assert.ok(y>=last);assert.ok(Math.abs(paving(x)-y)<.166);
   assert.equal(elevation(x,south(x)+2),quay);last=y
 }
 assert.equal(last,floor)
});

test('The steps lead to the clocks, not through the wall or the rails',()=>{
 const at=(u,v)=>[clocks.x+(v-u)*Math.SQRT1_2,clocks.z-(v+u)*Math.SQRT1_2];
 walk(...at(0,6),...at(0,1.15));
 assert.equal(elevation(...at(0,5)),floor);
 assert.equal(elevation(...at(0,1)),floor+1.456);
 assert.equal(road.safe(...at(0,.3)),false);
 for(const u of [-1.71,1.71])assert.equal(road.safe(...at(u,2)),false);
 for(const [x,z] of [...tables,...garden])assert.equal(road.safe(x,z),false)
});
