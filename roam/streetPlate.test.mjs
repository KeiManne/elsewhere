import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Texture} from 'three';
import {streetPlate} from './streetPlate.js';

test('a decoded shop window belongs only to the street that requested it',()=>{
 const previous=globalThis.createImageBitmap;
 const queue=[];
 class ImageBitmapLoader{
   setOptions(options){assert.equal(options.imageOrientation,'flipY');return this}
   load(url,ready){queue.push(ready)}
 }
 const T={Texture,ImageBitmapLoader};
 try{
   globalThis.createImageBitmap=()=>{};
   let calls=0;
   const ready=()=>calls++;
   const stale=streetPlate(T,'shops.webp',new Texture(),ready);
   stale.dispose();
   const live=streetPlate(T,'shops.webp',new Texture(),ready);
   let closed=0;
   const picture=()=>({width:512,close(){closed++}});
   queue[0](picture());assert.equal(closed,1);assert.equal(stale.image,null);assert.equal(calls,0);
   const current=picture();queue[1](current);
   assert.equal(live.image,current);assert.equal(live.version,1);assert.equal(calls,1);
   live.dispose();assert.equal(closed,2)
 }finally{
   if(previous===undefined)delete globalThis.createImageBitmap;
   else globalThis.createImageBitmap=previous
 }
});

test('the fallback loads and decodes the original image when bitmaps are unavailable',async()=>{
 const previous=globalThis.createImageBitmap;
 let decoded=false;
 const face={decode:async()=>{decoded=true}};
 class ImageLoader{load(url,done){assert.equal(url,'slab.jpg');done(face)}}
 try{
   delete globalThis.createImageBitmap;
   const texture=streetPlate({Texture,ImageLoader},'slab.jpg');
   assert.equal(texture.image,null);assert.ok(decoded);
   await Promise.resolve();assert.equal(texture.image,face);texture.dispose()
 }finally{if(previous!==undefined)globalThis.createImageBitmap=previous}
});
