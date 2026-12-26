import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Texture} from 'three';
import {streetPlate,fetchPlates} from './streetPlate.js';
import {reliefMap} from './relief.js';

test('district surfaces use a sharper grazing filter with budget, while preview models stay light',()=>{
 const T={Texture};
 for(const [scene,n] of [[{},4],[{userData:{lowPower:true}},4],[{userData:{lowPower:false}},8]]){
   const map=reliefMap(T,scene,'road.jpg',true);
   assert.equal(map.plate.anisotropy,n);
   assert.equal(reliefMap(T,scene,'road.jpg'),map)
 }
});

test('the station can wait off camera and share one decode between a first sighting and takeoff',async t=>{
 const previous=globalThis.document;
 globalThis.document={};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
 const bitmap=Object.getOwnPropertyDescriptor(globalThis,'createImageBitmap');
 t.after(()=>{if(bitmap)Object.defineProperty(globalThis,'createImageBitmap',bitmap);else delete globalThis.createImageBitmap});
 delete globalThis.createImageBitmap;
 const requests=[];
 const T={Texture,ImageLoader:class{load(url,done){requests.push({url,done})}}};
 const scene={},sky=reliefMap(T,scene,'shell.webp',true);
 assert.equal(requests.length,0);
 sky.load();sky.load();
 assert.equal(requests.length,1);
 assert.equal(sky.loaded.value,0);
 const image={width:1024};
 requests[0].done(image);
 assert.equal(sky.plate.image,image);
 assert.equal(sky.loaded.value,1);
 // The actual hangar needs the same detail immediately, in its own scene.
 const bay=reliefMap(T,{},'shell.webp');
 assert.equal(requests.length,2);
 bay.plate.dispose();requests[1].done(image);
 assert.equal(bay.loaded.value,0);
 sky.plate.dispose()
});

test('a decoded shop window belongs only to the street that requested it',async t=>{
 const queue=[];
 t.mock.method(globalThis,'fetch',async()=>new Response('plate'));
 const previous=Object.getOwnPropertyDescriptor(globalThis,'createImageBitmap');
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'createImageBitmap',previous);else delete globalThis.createImageBitmap});
 globalThis.createImageBitmap=(bytes,options)=>{
   assert.equal(options.imageOrientation,'flipY');
   return new Promise(done=>queue.push(done))
 };
 let calls=0,closed=0;
 const plate=()=>streetPlate({Texture},'shops.webp',new Texture(),()=>calls++);
 const stale=plate(),live=plate();
 await new Promise(setImmediate);
 stale.dispose();
 const picture=()=>({width:512,close(){closed++}});
 queue[0](picture());
 await Promise.resolve();
 assert.equal(closed,1);assert.equal(stale.image,null);assert.equal(calls,0);
 const current=picture();queue[1](current);
 await Promise.resolve();
 assert.equal(live.image,current);assert.equal(live.version,1);assert.equal(calls,1);
 live.dispose();assert.equal(closed,2)
});

test('an unavailable plate is not fetched again and an unused request stops on disposal',async t=>{
 const previous=globalThis.createImageBitmap;
 t.after(()=>{if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap});
 globalThis.createImageBitmap=async()=>assert.fail('a failed request must not reach the decoder');
 let pending;
 const load=t.mock.method(globalThis,'fetch',async(url,{signal})=>{
   if(url==='missing')return new Response(null,{status:503});
   pending=signal;
   return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
 });
 const T={Texture,ImageLoader:class{load(){assert.fail('unexpected second request')}}};
 const stale=streetPlate(T,'leaving');
 stale.dispose();
 assert.ok(pending.aborted);
 const absent=streetPlate(T,'missing');
 await new Promise(setImmediate);
 assert.equal(load.mock.callCount(),2);assert.equal(absent.image,null);
 absent.dispose()
});

test('print a missing ticket sheet once and never print after leaving the street',async t=>{
 const previous=globalThis.createImageBitmap;
 t.after(()=>{if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap});
 globalThis.createImageBitmap=async()=>assert.fail('503 reached the decoder');
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}));
 const paper={width:768,height:512};
 let calls=0,loads=0;
 const order=()=>streetPlate({Texture},'tickets',undefined,()=>loads++,()=>{calls++;return paper});
 const gone=order(),open=order();
 gone.dispose();await new Promise(setImmediate);
 assert.equal(loads,1);assert.equal(calls,1);assert.equal(gone.image,null);
 assert.equal(open.image,paper);assert.equal(open.version,1);open.dispose()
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

test('a rejected sheet keeps the vertex colours and a late decode cannot revive a released cast',async()=>{
 const {castMap}=await import('./portFaces.js');
 const previous=globalThis.createImageBitmap;
 let reject;
 class ImageLoader{load(url,done){done({decode:()=>new Promise((resolve,fail)=>{reject=fail})})}}
 const T={Texture,ImageLoader};
 try{
   delete globalThis.createImageBitmap;
   for(const sheet of ['city.webp',null]){
     const cast=castMap(T,sheet);
     if(!sheet)cast.load('steps.webp');
     reject(new Error('bad image'));
     await Promise.resolve();
     assert.equal(cast.ready.value,0);assert.equal(cast.map.image,null);assert.equal(cast.map.version,0);
     cast.map.dispose()
   }
   let finish;
   class Delayed{load(url,done){done({decode:()=>new Promise(resolve=>{finish=resolve})})}}
   const cast=castMap({Texture,ImageLoader:Delayed},'street.webp');
   cast.map.dispose();finish();await Promise.resolve();
   assert.equal(cast.ready.value,0);assert.equal(cast.map.image,null)
 }finally{if(previous!==undefined)globalThis.createImageBitmap=previous}
});

test('reuse only the compressed file on the next street and evict older files above 5 MiB',async t=>{
 const previous=globalThis.createImageBitmap;
 t.after(()=>{if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap});
 // The streets and dining room fit together. An extra file nudges
 // the total over the limit, even though each image fits by itself.
 const files=t.mock.method(globalThis,'fetch',async url=>
   new Response(new Uint8Array(url.endsWith('c.webp')?1024:2.5*1024*1024)));
 let closed=0;
 globalThis.createImageBitmap=async()=>({close(){closed++}});
 const see=async id=>{
   const texture=streetPlate({Texture},'/assets/elsewhere/surfaces/'+id+'.webp');
   await new Promise(setImmediate);
   assert(texture.image);
   const image=texture.image;
   texture.dispose();
   return image
 };
 const first=await see('a');
 await see('b');
 assert.notEqual(await see('a'),first);
 assert.equal(files.mock.callCount(),2);
 await see('c');
 await see('a');
 assert.equal(files.mock.callCount(),3);
 await see('b');
 assert.equal(files.mock.callCount(),4);
 assert.equal(closed,6)
});

test('the walk upstairs warms only bytes, shares an outstanding fetch and honours a cancelled visit',async t=>{
 const previous=globalThis.createImageBitmap;
 t.after(()=>{if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap});
 let resolve,decodes=0;
 const file='/surfaces/room-light.webp';
 const net=t.mock.method(globalThis,'fetch',()=>new Promise(done=>{resolve=done}));
 globalThis.createImageBitmap=async()=>{decodes++;return {close(){}}};
 const door=fetchPlates([file,file,'data:image/webp;base64,AA==']);
 let ready=false;
 const second=fetchPlates([file]).then(()=>{ready=true});
 await new Promise(setImmediate);
 assert.equal(ready,false);
 assert.equal(net.mock.callCount(),1);
 const cancelled=streetPlate({Texture},file);cancelled.dispose();
 const room=streetPlate({Texture},file);
 assert.equal(decodes,0);
 resolve(new Response(new Uint8Array(512)));
 await Promise.all([door,second]);
 assert.equal(ready,true);
 await new Promise(setImmediate);
 assert.equal(decodes,1);assert.equal(cancelled.image,null);assert.ok(room.image);
 room.dispose();fetchPlates([file]);assert.equal(net.mock.callCount(),1)
});

test('the room can still load if the door request failed',async t=>{
 const previous=globalThis.createImageBitmap;
 t.after(()=>{if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap});
 let calls=0;
 const file='/surfaces/bar-lamp.webp';
 t.mock.method(globalThis,'fetch',async()=>++calls===1?new Response(null,{status:503}):new Response(new Uint8Array(512)));
 globalThis.createImageBitmap=async()=>({close(){}});
 fetchPlates([file]);const lamp=streetPlate({Texture},file);await new Promise(setImmediate);
 assert.equal(calls,2);assert.ok(lamp.image);lamp.dispose()
});

test('decoded bitmaps close immediately on GPU upload and respect mobile pixel caps unless exact',async t=>{
 const previous=globalThis.createImageBitmap;
 t.after(()=>{if(previous===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=previous});
 t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array(64)));
 const requests=[];
 globalThis.createImageBitmap=async(_,opts)=>{
   const w=opts.resizeWidth||1536,h=opts.resizeHeight||1536;
   const bm={width:w,height:h,closed:0,close(){this.closed++}};
   requests.push({opts,bm});
   return bm
 };
 const capped=streetPlate({Texture},'/surfaces/big-plate.webp',new Texture(),null,null,768*768);
 await new Promise(setImmediate);
 assert.equal(requests.length,2);
 assert.equal(requests[0].bm.closed,1);
 assert.equal(capped.image.width,768);assert.equal(capped.image.height,768);
 assert.equal(capped.image.closed,0);
 capped.onUpdate(capped);
 assert.equal(capped.image.closed,1);
 capped.dispose();
 assert.equal(capped.image.closed,1);

 const baked=new Texture();baked.userData.exact=true;
 const lightmap=streetPlate({Texture},'/surfaces/light-atlas.webp',baked,null,null,768*768);
 await new Promise(setImmediate);
 assert.equal(lightmap.image.width,1536);assert.equal(lightmap.image.height,1536);
 lightmap.onUpdate(lightmap);
 assert.equal(lightmap.image.closed,1);
 lightmap.dispose()
});
