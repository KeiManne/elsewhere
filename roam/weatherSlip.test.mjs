import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {releaseTime,printPose} from './weatherSlip.js';

const sheet=()=>new T.Mesh(new T.PlaneGeometry(.366,.475,6,22));
const floor=()=>0;
test('the printer feeds paper at a constant print size through the six steps',()=>{
 const slip=sheet();
 const {position,uv}=slip.geometry.attributes;
 for(let i=0;i<72;i++){
   printPose(slip,i/60,i/60,14,true,false,floor);
   const a=new T.Vector3(),b=new T.Vector3();
   let height=0;
   for(let j=0;j<22;j++){
     const k=j*7+3;
     height+=a.fromBufferAttribute(position,k).distanceTo(b.fromBufferAttribute(position,k+7))
   }
   assert.ok(Math.abs(height-uv.getY(3)*.475)<1e-6);
   assert.equal(uv.getY(157),0);
   assert.equal(position.getY(3),0)
 }
});
test('the loose log blows across the shelf and settles, the tied and reduced versions stay put',()=>{
 for(const [free,reduced] of [[true,false],[false,false],[true,true]]){
   const receipt=sheet();
   const origin=receipt.position;
   for(const hz of [30,60,120]){
     for(let i=0;i<5*hz;i++){
       const t=i/hz;
       const hit=printPose(receipt,t,t,12,free,reduced,floor);
       if(t<=releaseTime||!free||reduced)assert.equal(origin.x,-.132);
       if(t>4){
         assert.equal(hit,free&&!reduced?1:0);
         if(hit===1){
           assert.ok(origin.x>10&&origin.x<12);
           assert.ok(Math.abs(origin.y-.014)<1e-7)
         }
       }
     }
   }
 }
})
