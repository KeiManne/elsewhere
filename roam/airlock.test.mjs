import test from 'node:test';
import assert from 'node:assert/strict';
import {steps,well} from './terrain.js';
import {bootHeight,underfoot,headroom,lockWall,lockCamera} from './airlock.js';

test('Boots cross the outside edge, bronze inlay and stone on both courtyards',()=>{
 for(const site of [steps,well]){
   const {x,z}=site,side=site===steps?1:-1;
   assert.equal(underfoot(x,z+side*.2),'sand');
   assert.equal(underfoot(x,z-side*.1),'stone');
   assert.equal(underfoot(x+2.13,z-side*2),'grate');
   assert.equal(underfoot(x+2.58,z-side*2),'sand');
   assert.equal(bootHeight(x,z+side*.2,site.y),site.y);
   assert.equal(bootHeight(x,z-side,site.y),site.y+.017);
   assert.ok(bootHeight(x-2.13,z-side*.30,site.y)>site.y+.05);
   assert.equal(underfoot(x-2.13,z-side*.30),'sand');
   assert.equal(underfoot(x+2.13,z-side*.30),'grate');
   assert.ok(lockWall(x+2.09,z-side*1.42));
   assert.ok(lockWall(x,z-side*4.27));
   assert.ok(!lockWall(x+1.93,z-side*4.18));
   assert.equal(headroom(0,0),Infinity)
 }
});

test('Turning a full circle at the handle clears the shutter and both braces',()=>{
 for(const site of [steps,well])for(const u of [-2,-.9,0,.9,2])for(const d of [.1,2,4.17]){
   const x=site.x+u,z=site.z+(site===steps?-d:d);
   for(const pitch of [-.81,-.11,.25]){
     const reach=lockCamera(),y=site.y+1.79;
     for(let i=0;i<=180;i++){
       const yaw=i*Math.PI/90;
       const a=reach(x,z,y,pitch,yaw,6.6,lockWall,1/60);
       assert.ok(a>=0&&a<=6.6);
       const X=x+Math.sin(yaw)*a,Z=z+Math.cos(yaw)*a;
       assert.ok(!lockWall(X,Z),'wall at '+[u,d,yaw]);
       assert.ok(y-a*Math.sin(pitch)<headroom(X,Z)+.001,'ceiling at '+[u,d,yaw]);
       const side=site===steps?1:-1;
       if((Z-site.z)*side<-.15)assert.ok(Math.abs(X-site.x)<2.12,'missed the opening')
     }
   }
 }
});

test('Leaving the wall eases back out. The same camera leaves the open desert alone.',()=>{
 const reach=lockCamera(),{x,y,z}=steps;
 assert.equal(reach(0,0,1.79,0,0,6.6,lockWall,1/60),null);
 const at=(yaw,dt=1/60)=>reach(x,z-4,y+1.79,0,yaw,6.6,lockWall,dt);
 assert.ok(at(Math.PI)<.18);
 assert.ok(at(0)<1);
 for(let i=0;i<36;i++)at(0);
 assert.ok(at(0)>6.5);
 assert.ok(at(Math.PI)<.18);
 assert.equal(at(0,0),6.6)
});
