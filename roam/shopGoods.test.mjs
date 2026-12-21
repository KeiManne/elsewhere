import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {stock} from './shopGoods.js';

test('street views keep the shelf labels and restore all bottle and packet details at the door',()=>{
 const ctx=new Proxy({},{get:()=>()=>{}});
 const room=new T.Group(),eye=new T.PerspectiveCamera();
 room.position.set(10.41,0,-6);
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 let goods;
 try{goods=stock(T,room)}finally{
   if(previous)globalThis.document=previous;
   else delete globalThis.document
 }
 goods.drink(1,1,0,0,0);goods.drink(2,2,0,0,0,true);
 goods.packet(3,3,0,0,0);goods.price(4,4,0,0,0);goods.finish();
 function draw(x){
   eye.position.set(x,1.6,-6);
   return room.children.map(mesh=>{
     mesh.onBeforeRender(null,null,eye);
     const {drawRange:{start,count},index,attributes}=mesh.geometry;
     assert.equal(mesh.count,1);
     assert.ok(index.array.slice(start,start+count).every(i=>i<attributes.position.count));
     return count/3
   })
 }
 const inside=draw(10);
 assert.deepEqual(inside,[120,160,144,2]);
 assert.deepEqual(draw(-18),[60,80,24,2]);
 assert.deepEqual(draw(5),inside)
});
