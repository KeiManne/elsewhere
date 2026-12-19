import test from 'node:test';
import assert from 'node:assert/strict';
import {B,depth,haulRoad,landings,trackY,digSeams} from './seams.js';
import {match,ready,recipes,validSupply,worn,validBag} from './provisions.js';

test('damaged pack entries cannot prevent a good pack from loading',()=>{
 const good={x:1,y:-85,z:2,loot:[[B.blade,1],[B.core,2]]};
 for(const item of [null,1,[B.coat,1],[-1,4],[B.core,-3],[B.core,0],['21',1]]){
   assert.deepEqual([{...good,loot:[item]},good].filter(validBag),[good])
 }
});

function mine(){
 const ix=(x,y,z)=>x+40+80*(z+40)+6400*(y+depth);
 const cells=new Uint8Array(6400*(44+depth));
 cells.fill(8,6400*depth,6400*(depth+6));
 const get=(x,y,z)=>cells[ix(x,y,z)];
 for(const _ of digSeams(get,(x,y,z,b)=>{cells[ix(x,y,z)]=b})){}
 return {cells,get}
}

test('the cart, every step to the vault, and the lift have uninterrupted headroom and footing',()=>{
 const {get,cells}=mine();
 assert.deepEqual(cells,mine().cells);
 assert.ok(cells.subarray(0,6400).every(b=>b===B.root));
 function safe(x,y,z){
   assert.ok(get(x,y-1,z),'missing floor at '+[x,y,z]);
   for(let h=0;h<3;h++)assert.equal(get(x,y+h,z),0,'clearance at '+[x,y,z,h])
 }
 for(let x=-5;x>=-26;x--)safe(x,trackY(x),17);
 let last;
 for(const {x,y,z} of haulRoad()){
   safe(x,y,z);
   if(last)assert.ok(Math.abs(y-last.y)<=1&&Math.hypot(x-last.x,z-last.z)<=1);
   last={x,y,z}
 }
 assert.deepEqual([last.x,last.y,last.z],landings.at(-1).slice(0,3));
 safe(16,-93,-12);
 assert.equal(get(-29,2,17),B.sunstone);
 for(const b of [B.iron,B.coal,B.sunstone,B.cap,B.core,B.copper,B.glass])assert.ok(cells.includes(b),'seam '+b)
});

test('one slot for every loose stack, including the old starter inventory',()=>{
 let stacks=0;
 for(let b=1;b<=B.bat;b++)if(validSupply(b)&&!worn.includes(b))stacks++;
 assert.ok(stacks<=36);
 assert.ok(!validBag({x:0,y:6,z:2,loot:[[23,1]]}));
 assert.ok(!validBag({x:0,y:6,z:2,loot:[[0,1]]}));
 assert.ok(!validBag({x:0,y:6,z:2,loot:[[13,1]]}));
 assert.ok(validBag({x:1.5,y:-92,z:2,loot:[[2,4],[B.fang,1]]}))
});

test('recipes consume counted ingredients in any order and respect existing tools',()=>{
 for(const r of recipes){
   assert.equal(match(r.pattern.slice().reverse()),r);
   assert.ok(r.pattern.length<=9);
   const stock=Array(B.bat+1).fill(0);
   assert.ok(!ready(stock,r));
   for(const [b,n] of r.cost){assert.ok(validSupply(b));stock[b]=n}
   if(r.needsBench){assert.ok(!ready(stock,r));stock[B.bench]=1}
   assert.ok(ready(stock,r));
   stock[r.product]=1;
   if(worn.includes(r.product))assert.ok(!ready(stock,r));
   stock[r.cost[0][0]]--;
   assert.ok(!ready(stock,r))
 }
 assert.equal(match([]),undefined)
})
