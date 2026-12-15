import test from 'node:test';
import assert from 'node:assert/strict';
import {climb,sill,rise,count,bend,landing,lip,finish,length,storey,workplace,fastlaneDoor,frontage} from './palms.js';
import {swing,takeFor,boatTravel,atSea,mugZ,boatZ} from './deskFan.js';
import * as T from 'three';

function near(actual,expected){assert.ok(Math.abs(actual-expected)<1e-7,actual+' vs '+expected)}

test('Both stair turns follow the built treads and return to the same kerb',()=>{
 const start=fastlaneDoor.x-frontage;
 const root=workplace(T);
 const point=d=>{
   const {x,y,z}=climb(d);
   return root.localToWorld(new T.Vector3(x,y-storey,z))
 };
 const a=point(start),b=point(length);
 near(a.x,fastlaneDoor.x);near(a.z,fastlaneDoor.z);near(a.y,sill);
 near(b.x,frontage+bend);near(b.z,fastlaneDoor.z+finish);near(b.y,storey);
 near(climb(length).yaw,-Math.PI);
 near(climb(length-((finish-lip)*Math.PI/2)).z,-landing);
 for(const pace of [2.284,3.53]){
   let d=start;
   while(d<length){
     const next=Math.min(d+pace/60,length);
     const step=point(next).sub(point(d)),run=Math.hypot(step.x,step.z);
     assert.ok(run<=pace/60+1e-8&&run>(next-d)*.999);
     assert.ok(step.y>=-1e-8&&step.y<=rise*.22);
     assert.ok(Math.abs(climb(next).yaw-climb(d).yaw)<.08);
     d=next
   }
 }
 near(climb(length+1).step,2*count)
});

test('Both fan outcomes are available at walking speed and the boat stops clear of the mug',()=>{
 for(const hz of [24,30,60,120]){
   const results=new Set();
   for(let i=Math.ceil(.28*hz);i<=2.5*hz;i++)results.add(takeFor(swing(i/hz)));
   assert.deepEqual(results,new Set(['spin','straight']));
   let p=boatZ;
   for(let i=0;i<=4*hz;i++){
     const next=atSea(boatTravel(i/hz));
     assert.ok(next<=p&&next-mugZ>.207+.086);
     p=next
   }
   near(p,mugZ+.298)
 }
 assert.equal(takeFor(swing(1.99)),'straight');
 assert.equal(takeFor(swing(1.01)),'spin')
});
