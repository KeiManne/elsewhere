import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sites} from './surveyTerrain.js';
import {downwash} from './downwash.js';

function landing(place){
 const root=new T.Group(),rig=new T.Group(),hits=[],sounds=[];
 const ground=(x,z)=>.08*x-.06*z;
 const soil={jets:[0,1].map(()=>({value:new T.Vector4()}))};
 const site=sites[place],stones={kick:(...args)=>hits.push(args)};
 const step=downwash(T,root,{ground,site,stones,soil},new T.Vector3(1,0,0),(...args)=>sounds.push(args));
 const geometry=root.getObjectByName('Jet wash').geometry;
 rig.position.set(17,ground(17,-9)-.11,-9);
 rig.rotation.set(0,Math.PI/2,0,'YXZ');
 return {step,soil,rig,geometry,ground,hits,sounds}
}

test('Lift engines kick the ground under the actual hull and wash stops outside their range',()=>{
 const {step,soil,rig,geometry,ground,hits,sounds}=landing('mars');
 rig.position.y+=19;
 for(let i=0;i<120;i++)step(1/60,rig,1,122);
 assert.equal(geometry.instanceCount,0);
 assert.equal(hits.length+sounds.length,0);
 rig.position.y-=19;
 for(let i=0;i<270;i++){
   step(1/60,rig,1,122);
   assert.ok(geometry.instanceCount<=geometry.attributes.shape.count);
 }
 assert.equal(sounds.length,1);
 for(const [i,p] of soil.jets.entries()){
   const {x,y,z,w}=p.value;
   assert.ok(Math.abs(x-17.57)<.001);
   assert.ok(Math.abs(z+9+(i?1:-1)*.684)<.001);
   assert.equal(y,ground(x,z));
   assert.ok(w>.99);
   assert.deepEqual(hits[i],[x,z,w*4])
 }
 for(let i=0;i<150;i++)step(1/60,rig,0);
 assert.equal(geometry.instanceCount,0);
 for(const p of soil.jets)assert.equal(p.value.w,0);
 step(1/60,rig,1);
 assert.equal(sounds.length,2)
});

test('Lunar grit travels in a ballistic arc without atmospheric drag',()=>{
 const {step,rig,geometry}=landing('luna');
 const tick=1/60,point=geometry.attributes.origin;
 step(tick,rig,1);
 const at=[];
 for(let i=0;i<3;i++){
   assert.ok(geometry.instanceCount>0);
   at.push(new T.Vector3().fromBufferAttribute(point,0));
   step(tick,rig,0)
 }
 const a=at[2].add(at[0]).addScaledVector(at[1],-2).multiplyScalar(1/tick**2);
 assert.ok(Math.abs(a.y+sites.luna.gravity)<.002);
 assert.ok(Math.hypot(a.x,a.z)<.02)
});
