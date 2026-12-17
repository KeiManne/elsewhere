import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {castMap} from './portFaces.js';
import {cityHero} from './cityHero.js';

test('both sleeves stay closed at the shoulder when a diner lifts a glass',()=>{
 const cast=castMap(T);
 for(const portrait of [false,true]){
   const {limbs}=cityHero(T,false,{cast,local:56,style:'wave',face:9,skin:0xdaa278,
     hair:0x352522,top:0x6796ac,trim:0x6796ac,fit:'shirt',portrait});
   for(const {arm} of limbs){
     const {index,attributes:{position}}=arm.children.find(o=>o.isMesh).geometry;
     // A seam on the upper cap must have a triangle on each side.
     const edges=new Map();
     for(let i=0;i<index.count;i++){
       const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1);
       if(Math.min(position.getY(a),position.getY(b))<.04)continue;
       const key=Math.min(a,b)*position.count+Math.max(a,b);
       edges.set(key,(edges.get(key)||0)+(a<b?1:-1))
     }
     assert.ok(edges.size);
     assert.equal([...edges.values()].filter(x=>x!==0).length,0)
   }
 }
});
