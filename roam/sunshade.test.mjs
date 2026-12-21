import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sunshade} from './sunshade.js';

test('the eight wedges meet along both seams throughout deployment',()=>{
 let ribs;
 const noop=()=>{};
 const open=sunshade(T,{box:noop,tube:noop,put:noop,gold:0,white:1,black:2,alloy:3,
   weld:n=>ribs=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),n)});
 const sail=ribs.children[0],p=sail.geometry.attributes.position,m=new T.Matrix4();
 function point(sector,i){
   sail.getMatrixAt(sector,m);
   return new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m)
 }
 for(const u of [0,.2,.5,.6,.81,1,.05,0]){
   open(u);
   for(let i=0;i<8;i++){
     const right=(i+1)%8;
     assert.ok(point(i,7*12+5).distanceTo(point(right,0))<1e-6);
     assert.ok(point(i,7*12+2).distanceTo(point(right,1))<1e-6);
     const hinge=point(i,4*12),tip=point(i,4*12+1);
     assert.ok(Math.abs(hinge.distanceTo(tip)-Math.hypot(1.037,.016))<1e-6);
     assert.ok(tip.length()<ribs.boundingSphere.radius);
     if(u===0)assert.ok(tip.y< -1);
     if(u===1)assert.ok(tip.y>0)
   }
 }
})
