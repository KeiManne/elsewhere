import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {counterRoom,counterSize,decals} from './counterRoom.js';

test('shop walls used in the bake cannot move the light on a till key or the worktop',()=>{
 const live=counterRoom(T),baked=counterRoom(T,()=>{});
 assert.ok(baked.rows<=counterSize.height);
 assert.ok(live.surfaces>0);
 assert.equal(live.pieces.length,1);
 const a=live.pieces[0].g,b=baked.pieces[0].g;
 assert.ok(b.attributes.position.count>a.attributes.position.count);
 for(const key of ['position','normal','lampUV']){
   const view=a.attributes[key].array;
   assert.deepEqual(b.attributes[key].array.subarray(0,view.length),view,key)
 }
 const uv=a.attributes.lampUV;
 for(let i=0;i<uv.count;i++){
   assert.ok(uv.getX(i)>0&&uv.getX(i)<1);
   assert.ok(uv.getY(i)>0&&uv.getY(i)<1)
 }
});

test('switching the till readout never samples the adjacent labels',()=>{
 const rows=Object.values(decals);
 for(const [i,[x,y,w,h]] of rows.entries()){
   assert.ok(x>=0&&y>=0&&x+w<=512&&y+h<=512);
   for(const [a,b,c,d] of rows.slice(i+1))
     assert.ok(x+w<=a||y+h<=b||a+c<=x||b+d<=y)
 }
 for(const [i,key] of ['open','copy'].entries()){
   const [x,y,w,h]=decals.cash;
   assert.deepEqual(decals[key],[x,y+(i+1)*76,w,h])
 }
});
