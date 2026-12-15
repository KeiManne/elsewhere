import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {kerbEdge,footpath,shopDoor,liftDoor,pave} from './footpath.js';

test('shoes, kerb and tyres agree on Ocean Drive including the sloped ends',()=>{
 const road=new T.Group();
 road.rotation.x=-Math.PI/2;
 const pavement=pave(T,road);
 road.updateMatrixWorld();
 const ray=new T.Raycaster();
 ray.ray.direction.set(0,-1,0);
 for(const door of [shopDoor,liftDoor]){
   assert.equal(kerbEdge(door.z),4.16);
   assert.equal(footpath(door.x,door.z),.054);
   assert.ok(Math.abs(footpath(4.44,door.z+2.5)-.116)<1e-6)
 }
 for(let j=0;j<=580;j++){
   const z=-55.017+j*.1,edge=kerbEdge(z);
   if(!Number.isFinite(edge)){assert.equal(footpath(5,z),0);continue}
   assert.equal(footpath(edge,z),0);
   for(const x of [edge+.016,edge+.062,edge+.072,4.44,4.68,5.56]){
     ray.ray.origin.set(x,1,z);
     const hit=ray.intersectObject(pavement,false)[0];
     const error=Math.abs((hit?.point.y||0)-footpath(x,z));
     assert.ok(error<.006,'shoe clearance '+error+' at '+x+', '+z)
   }
 }
});
