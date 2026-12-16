import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {headShape} from './portFaces.js';
import cast from './pierHeads.json' with {type:'json'};
import {hairCut} from './studioHair.js';
import layout from './namiHeads.json' with {type:'json'};
import {inBay,inRoom,pit,carDistance} from './pitBay.js';
import {climb,length} from './palms.js';

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['office.js'],
 bundle:true,write:false,format:'esm',loader:{'.webp':'empty','.jpg':'empty','.png':'empty','.mp4':'empty'}});
const {walkable}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('Each portrait keeps its own face and hair in the atlas, even with closed lips and eyes',()=>{
 const {columns,rows,heads}=cast;
 assert.equal(heads.length,10);
 assert.equal(new Set(heads).size,10);
 for(let face=0;face<heads.length;face++){
   const geo=headShape(T,{face,cast,skin:0x986543,hair:0x18171b,portrait:true,crown:hairCut(face)});
   const {normal:normals,position,uv,muscle,surface,color}=geo.attributes;
   for(const attribute of [uv,position,muscle,color])assert.ok(attribute.array.every(Number.isFinite));
   for(let j=0;j<uv.count;j++){
     const crown=surface.getZ(j)<0;
     assert.equal(Math.floor(uv.getX(j)*columns),face%columns);
     const row=(1-uv.getY(j))*rows;
     if(crown)assert.equal(Math.floor((row-2)*2),Math.floor(face/columns));
     else assert.equal(Math.floor(row),Math.floor(face/columns))
   }
   for(const [upper,lower] of layout.openings.slice(0,2)){
     const shut=i=>position.getY(i)+muscle.getY(i);
     for(let j=0;j<upper.length;j++)assert.ok(Math.abs(shut(upper[j])-shut(lower[j]))<1e-6)
   }
   const closed=position.getY(13)-position.getY(14);
   assert.ok(closed<.003,'Resting mouth hangs open on portrait '+face);
   assert.ok(closed+muscle.getX(13)-muscle.getX(14)>.01);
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
