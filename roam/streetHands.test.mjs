import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {hold,streetArms,drink} from './streetHands.js';
import {stepAt} from './streetWalk.js';

test('the grip touches the sleeve, screen or handle without entering it',()=>{
 for(const kind of ['coffee','handset','brolly','strap']){
   const {position:p}=hold(T,kind).attributes;
   let front=0,back=0;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     const space=kind==='handset'?Math.max(Math.abs(x)-.039,Math.abs(z)-.007,Math.abs(y)-.077):
       Math.hypot(x,z)-(kind==='coffee'?.0388+.082*y:kind==='strap'?.022:.016);
     assert.ok(space>=-1e-7,kind+' penetrates at '+i);
     if(space<.001){if(z>0)front++;else back++}
   }
   assert.ok(front>=8&&back>=8,kind+' needs contact on both sides')
 }
});

test('cup follows a turning head and the rim stays on the mouth as the drink tips',()=>{
 const arm=streetArms(T),mouth=new T.Vector3(),lip=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3();
 for(const kind of ['coffee','handset','brolly'])for(const seat of [0,.327])for(let i=0;i<=240;i++){
   const t=i/60,k=i%12,look=.71*Math.sin(t*3),a=drink({key:0},t);
   mouth.set(.001,.649,-.115).applyAxisAngle(new T.Vector3(0,1,0),look);
   const n={key:k,phase:t*5,pace:seat?0:1,seat};
   const photo=seat?0:.5+.5*Math.sin(3*t);
   arm.carry(kind,n,t,.453,mouth,look,a,.94*(1-photo),photo);
   elbow.set(0,-.31,0).applyMatrix4(arm.upper);wrist.set(0,-.31,0).applyMatrix4(arm.lower);
   assert.ok(elbow.distanceTo(lip.setFromMatrixPosition(arm.lower))<1e-6);
   assert.ok(wrist.distanceTo(arm.to)<1e-6,kind+' overstretched');
   if(kind==='coffee'&&a===1){
     assert.ok(lip.set(0,.072,.037).applyMatrix4(arm.item).distanceTo(mouth)<1e-6)
   }
 }
});

test('a planted foot stays on the ground through a turn at different frame rates',()=>{
 for(const hz of [30,60,120]){
   const n={key:4,yaw:.5,x:4,y:0,z:9,scale:new T.Vector3(.86,1.02,1.02),phase:0,pace:1};
   let x,z;
   for(let i=0;i<=hz;i++){
     const t=i/hz;
     n.phase=t*Math.PI;n.yaw=.5+.12*t;
     n.x=4-.655*t*1.02*Math.sin(n.yaw);n.z=9-.655*t*1.02*Math.cos(n.yaw);
     const f=stepAt(n,-1,-.096,0,1,()=>.07);
     if(!i){x=f.contactX;z=f.contactZ}
     assert.ok(Math.hypot(f.contactX-x,f.contactZ-z)<1e-7);
     const heel=f.pitch>0?.079:-.207;
     const sole=f.height-.086*Math.cos(f.pitch)-heel*Math.sin(f.pitch);
     assert.ok(Math.abs(sole*1.02-.07)<1e-7)
   }
 }
});
