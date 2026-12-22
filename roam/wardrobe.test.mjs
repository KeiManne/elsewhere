import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {garment} from './wardrobe.js';
import {sign} from './civic.js';

test('the back of each garment joins without a gap or a lighting seam',()=>{
 const a=new T.Vector3(),b=new T.Vector3();
 for(const name of ['neck','jacket','raincoat','sleeve','leg','shoe']){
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

async function visitors(people){

 const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['commuters.js'],
   bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}});
 const {joints,pedestrian}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
 const street=new T.Group(),vertices=new T.MeshLambertMaterial({vertexColors:true});
 const build=joints({...T,ImageLoader:class{load(){}}},street,vertices,people);
 let current=build.next();while(!current.done)current=build.next();
 return {bodies:current.value,street,pedestrian}
}

test('the entire street fits the instance buffers at either viewing distance',async()=>{
 const people=625;
 const {bodies,street,pedestrian}=await visitors(people);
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

test('coat folds follow only their own legs through a changing crowd',async()=>{
 const {bodies,street,pedestrian}=await visitors(12);
 const actor=(key,jacket,phase,seat=0)=>({...pedestrian(key),key,scale:new T.Vector3(1,1,1),x:0,y:0,z:0,
   body:0x154323,pants:0x202233,shoes:0x202022,yaw:0,look:0,pace:seat?0:1,phase,seat,jacket});
 function walk(people){
   bodies.begin();
   // Foot placement eases over successive frames. Compare each order
   // on its first frame, starting from the same contact state.
   for(const n of people)bodies.add({...n},1,true);
   bodies.finish();
   const pieces=street.children.filter(m=>m.geometry.hasAttribute('drape'));
   const coat=pieces.find(m=>m.geometry.attributes.uv.getX(0)>5.5);
   assert.equal(coat.count,people.filter(p=>p.jacket).length);
   for(const limb of pieces.filter(m=>m.geometry.attributes.drape.itemSize===1)){
     assert.equal(limb.count,people.length*4);
     for(let i=0;i<limb.count;i++)assert.equal(limb.geometry.attributes.drape.getX(i),1-i%2)
   }
   return [...coat.geometry.attributes.drape.array.slice(0,2*coat.count)]
 }
 const a=actor(1,true,.14),b=actor(2,true,2.6),other=actor(0,false,1);
 const one=walk([a]),two=walk([b]);
 assert.ok(one.every(Number.isFinite)&&two.every(Number.isFinite));
 assert.notDeepEqual(one,two);
 assert.deepEqual(walk([other,b,a]),[...two,...one]);
 const high=walk([actor(1,true,0,.54)]),low=walk([actor(1,true,0,.327)]);
 assert.ok(high.every((v,i)=>v>1.24&&low[i]>v&&low[i]<Math.PI));
 assert.deepEqual(walk([a]),one)
});

test('each commuter drinks from the actual lip line in a moving, scaled pose',async()=>{
 const {bodies,street,pedestrian}=await visitors(12);
 const upper=new T.Vector3(),lower=new T.Vector3(),rim=new T.Vector3(),matrix=new T.Matrix4();
 for(let key=0;key<12;key++){
   bodies.begin();
   const cycle=10.7+2.61*Math.sin(key*7.39);
   const time=1.1+cycle*Math.ceil(key*3.731/cycle)-key*3.731;
   bodies.add({...pedestrian(key),key,cup:true,scale:new T.Vector3(.854+.02*key,.977,1.03),
       x:-7.46,y:2.56,z:key*3.41,body:0xab484e,pants:0x202227,shoes:0x191a1d,
       yaw:.862*key,look:.51,pace:1,phase:key*.39},time,true,4);
   bodies.finish();
   const head=street.children.find(m=>m.count&&m.geometry.hasAttribute('gesture'));
   const cup=street.children.find(m=>m.geometry.name==='Takeaway cup');
   head.getMatrixAt(0,matrix);
   const p=head.geometry.attributes.position;
   upper.fromBufferAttribute(p,13).lerp(lower.fromBufferAttribute(p,14),.5).applyMatrix4(matrix);
   cup.getMatrixAt(0,matrix);
   rim.set(0,.072,.037).applyMatrix4(matrix);
   assert.ok(rim.distanceTo(upper)<.00001,'face '+key)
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
