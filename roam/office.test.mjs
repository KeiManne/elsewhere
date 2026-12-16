import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {headShape} from './portFaces.js';
import cast from './pierHeads.json' with {type:'json'};
import {inBay,inRoom,pit,carDistance} from './pitBay.js';
import {climb,length} from './palms.js';

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['office.js'],
 bundle:true,write:false,format:'esm',loader:{'.webp':'empty','.jpg':'empty','.png':'empty','.mp4':'empty'}});
const {walkable}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('The ten faces have a light direction at both corners of the mouth, including closed lips',()=>{
 for(let face=0;face<10;face++){
   const geo=headShape(T,{face,cast,skin:0x986543});
   const normals=geo.attributes.normal;
   for(let i=0;i<normals.count;i++){
     const r=Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i));
     assert.ok(Math.abs(r-1)<.001,'Missing normal on face '+face+' vertex '+i)
   }
   geo.dispose()
 }
});

test('The rear wing, sidepods and front wheels block the player at the angle of the car',()=>{
 for(const [a,b] of [[-2.53,0],[-1.72,.966],[0,-.78],[1.63,.93],[2.57,-.9]]){
   const {x,z}=inRoom(a,b),{u,v}=inBay(x,z);
   assert.ok(Math.abs(u-a)+Math.abs(v-b)<1e-6);
   assert.equal(carDistance(x,z),0);assert.ok(!walkable(x,z))
 }
});

test('Walk from the top of the stairs, around the car and back between it and the rail',()=>{
 let {x,z}=climb(length);
 for(const [u,v] of [[x,-8.09],[x,-11.37],[3,-11.74],[-3.01,-11.93],[-3.01,-9.1],
                     [-1.46,-8.58],[pit.x,-8.2],[4.54,-8.2],[4.54,-5.44]]){
   const n=Math.ceil(Math.hypot(u-x,v-z)*24);
   for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
     assert.ok(walkable(a,b),'Blocked at '+a+', '+b)
   }
   x=u;z=v
 }
});
