import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {appendPart,surfaceNormals} from './surfaceNormals.js';

test('packed surface normals match Three at creases, seams and degenerate triangles',()=>{
 const loose=new T.BufferGeometry();
 loose.setAttribute('position',new T.Float32BufferAttribute([
   0,0,0, 3,.2,-1.1, 2,4,.7, -1,.2,5, 8,7,6
 ],3));
 loose.setIndex(new T.Uint32BufferAttribute([2,0,1,3,1,0,3,0,0],1));
 for(const g of [loose,new T.BoxGeometry(2,3,6,3,4,5),new T.SphereGeometry(2,32,17)]){
   const reference=g.clone();
   reference.computeVertexNormals();
   surfaceNormals(T,g);
   assert.deepEqual(g.attributes.normal.array,reference.attributes.normal.array)
 }
});

test('joining painted and plain parts preserves transformed vertices and triangle offsets',()=>{
 const positions=[],colours=[],indices=[],xyz=[],rgb=[],order=[];
 const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.6,.5,.1));
 matrix.scale(new T.Vector3(.2,1.4,-.83)).setPosition(7.2,-.3,1.6);
 const tint=new T.Color(0xb47732),part=new T.BoxGeometry();
 for(const [geo,paint] of [[part,null],[part.toNonIndexed(),true],[part,true]]){
   const source=geo.attributes.position,base=xyz.length/3;
   const tones=paint?Float32Array.from(source.array,x=>.6+x*.7):null;
   for(let i=0;i<source.count;i++){
     const p=new T.Vector3().fromBufferAttribute(source,i).applyMatrix4(matrix);
     xyz.push(p.x,p.y,p.z);
     rgb.push(tint.r*(tones?.[3*i]??1),tint.g*(tones?.[3*i+1]??1),tint.b*(tones?.[3*i+2]??1))
   }
   for(let i=0;i<(geo.index?.count??source.count);i++)order.push(base+(geo.index?.getX(i)??i));
   appendPart(positions,colours,indices,geo,matrix,tint,tones)
 }
 assert.deepEqual(positions,xyz);
 assert.deepEqual(colours,rgb);
 assert.deepEqual(indices,order)
});
