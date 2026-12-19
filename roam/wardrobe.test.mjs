import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {garment} from './wardrobe.js';
import {sign} from './civic.js';

test('the back of each garment joins without a gap or a lighting seam',()=>{
 const a=new T.Vector3(),b=new T.Vector3();
 for(const name of ['jacket','sleeve','leg','shoe']){
   const geo=garment(T,name),{normal,position,uv}=geo.attributes;
   let first=0,rows=0;
   for(let i=0;i<position.count;i++){
     assert.ok(Math.abs(a.fromBufferAttribute(normal,i).length()-1)<.0001);
     if(i+1<uv.count&&uv.getX(i+1)>uv.getX(i))continue;
     for(const attribute of [normal,position]){
       assert.ok(a.fromBufferAttribute(attribute,first).distanceTo(b.fromBufferAttribute(attribute,i))<1e-6)
     }
     first=i+1;rows++
   }
   assert.ok(rows>=8)
 }
});

test('the entire street fits the instance buffers at either viewing distance',async()=>{
 const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['commuters.js'],
   bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}});
 const {joints,pedestrian}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
 const street=new T.Group(),vertices=new T.MeshLambertMaterial({vertexColors:true});
 const people=625,build=joints({...T,ImageLoader:class{load(){}}},street,vertices,people);
 let current=build.next();while(!current.done)current=build.next();
 const bodies=current.value;
 for(const near of [false,true]){
   bodies.begin();
   for(let i=0;i<people;i++)bodies.add({...pedestrian(i),key:i,scale:new T.Vector3(1,1,1),x:0,y:0,z:0,
     pack:0x111418,body:0x154323,pants:0x202233,shoes:0x202022,yaw:0,look:0,pace:1,phase:i*.39},1,near);
   bodies.finish();
   for(const part of street.children){
     assert.ok(part.count<=part.instanceMatrix.count,street.children.indexOf(part)+': '+part.count+' of '+part.instanceMatrix.count);
     if(part.count)assert.ok(part.instanceMatrix.array.every(Number.isFinite))
   }
 }
});

test('platform posters share their print within a visit and release it on exit',t=>{
 const room=new T.Group();let painted=0;
 globalThis.document={createElement(){return {getContext(){return {}}}}};
 t.after(()=>delete globalThis.document);
 const poster=(parent,id)=>sign(T,parent,3,1,5,2,4,0,()=>painted++,256,id);
 const a=poster(room,'recital'),b=poster(room,'recital');
 assert.notEqual(a,b);
 assert.equal(a.material,b.material);
 assert.equal(a.geometry,b.geometry);
 assert.notEqual(poster(room,'market').material,a.material);
 assert.notEqual(poster(new T.Group(),'recital').material,a.material);
 assert.equal(painted,3)
});
