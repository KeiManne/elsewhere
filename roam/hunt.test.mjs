import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {B,depth,landings} from './seams.js';
import {hunt} from './hunt.js';
import {wall,contact,groundAt,nextStep} from './tracking.js';

test('a fast arrow crosses voxel boundaries in time order, including negative heights',()=>{
 const brick=(i,j,k)=>i===0&&j===-86&&k===4;
 assert.equal(wall(brick,-4,-85.5,4.5,8,0,0),.5);
 assert.equal(wall(brick,5,-85.5,4.5,-8,0,0),.5);
 assert.equal(wall(brick,0,-85.1,4.1,0,0,0),0);
 assert.equal(wall(brick,-4,-84.99,4.5,8,0,0),1);
 assert.equal(wall(brick,.5,-86,4.1,0,-2,0),0);
 assert.equal(wall(()=>0,-.5,-31.45,4.1,0,0,0),1);
 const player={x:2,y:-86,z:4.5};
 assert.ok(contact(-4,-85.5,4.5,8,0,0,player)>.5);
 assert.equal(contact(-4,-85.5,3,8,0,0,player),Infinity);
 assert.equal(contact(2,-85,4,0,0,1,player,.25),.25);
 assert.equal(contact(2,-82,4,0,0,1,player),Infinity)
});

test('a hunter routes around a two-block wall, takes new steps and avoids a shaft',()=>{
 let standing=true;
 const get=(x,y,z)=>y<-3||y===-1&&!(x===0&&z===1)||standing&&x===1&&z===0&&y>=0&&y<2;
 const a={x:.5,y:0,z:.5},b={x:3.5,y:0,z:.5};
 assert.equal(groundAt(get,1.5,0,.5),null);
 assert.equal(groundAt(get,1.5,1,.5),2);
 assert.equal(groundAt(get,39.8,0,.5),null);
 assert.equal(groundAt(()=>false,2,-depth+1,1),null);
 assert.deepEqual(nextStep(get,a,b),{x:.5,z:-.5,y:0});
 assert.deepEqual(nextStep(get,a,b,true),{x:1.5,z:.5,y:2});
 standing=false;
 assert.deepEqual(nextStep(get,a,b),{x:1.5,z:.5,y:0})
});

function range(data=new Map()){
 const kit={cube:new T.BoxGeometry(),material:new T.MeshLambertMaterial(),
   joint(o,x,y,z){const b=new T.Group();b.position.set(x,y,z);o.add(b);return b},
   add(o,c,x,y,z,w,h,d){
     const b=new T.Mesh(kit.cube,new T.MeshBasicMaterial({color:c}));
     b.position.set(x,y,z);b.scale.set(w,h,d);o.add(b);return b
   }
 };
 const fx=[],hits=[],blasts=[],stock=new Map();
 const api={storage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},foley:k=>fx.push(k),note(){}};
 const pack={pick:1,earn(b,_,n=1){stock.set(b,(stock.get(b)||0)+n)},has:b=>stock.get(b)>0,
   amount:b=>stock.get(b)||0,consume(b){if(!this.has(b))return false;stock.set(b,stock.get(b)-1);return true}};
 const life={sun:1,day:1,damage:(n,msg)=>{hits.push([n,msg]);return true}};
 const p=new T.Vector3(.5,6,20.5);
 let fence=()=>false;
 const floors=new Set([5,...landings.slice(1).map(([,y])=>y-1)]);
 const get=(x,y,z)=>floors.has(y)||fence(x,y,z)?1:0;
 const h=hunt(T,new T.Scene(),api,kit,get,()=>false,p,life,pack,{burst(){}},(...q)=>blasts.push(q),()=>{});
 const step=(frames=1,id=0,held=false,yaw=0,pitch=0)=>{
   let prompt;
   for(let i=0;i<frames;i++){
     h.control(1/60,{mine:held},id,yaw,pitch,1.62,false);
     prompt=h.update(1/60,yaw,()=>true,false)
   }
   return prompt
 };
 step(122);
 return {step,h,fx,hits,blasts,pack,p,life,set wall(v){fence=v}}
}

test('bow draw is released once. Opening a panel lowers a nocked arrow',()=>{
 const {step,h,pack,p,fx}=range();
 pack.earn(B.arrow,false,4);
 p.set(-20.5,-14,-11.5);
 step(20,B.bow,true);assert.ok(h.drawn>0);h.lower();
 step(1,B.bow);
 assert.equal(pack.amount(B.arrow),4);
 step(45,B.bow,true,0,-.54);
 step(9,B.bow,false,0,-.54);
 assert.equal(fx.filter(x=>x==='bowstring').length,1);
 assert.equal(pack.amount(B.arrow),3)
});

test('a wall dropped in front of a flying sentry arrow catches the shot',()=>{
 const q=range();
 q.p.set(10.5,-34,-4.5);
 q.step(121);
 assert.ok(q.fx.includes('bowstring'));
 assert.equal(q.hits.length,0);
 q.wall=(x,y,z)=>z===-7&&y>=-34&&y<=-31;
 q.step(240);assert.equal(q.hits.length,0);
 q.wall=()=>false;
 q.step(110);
 assert.equal(q.hits[0][0],4);
 assert.match(q.hits[0][1],/arrow/)
});

test('seedpods disarm out of range and can only excavate once a day per profile',()=>{
 const data=new Map(),q=range(data);
 q.p.set(16.5,-34,-12.8);
 q.step(68);assert.ok(q.fx.includes('fuse'));assert.equal(q.blasts.length,0);
 q.p.set(29.5,-34,-12.5);
 q.step(80);assert.equal(q.blasts.length,0);
 q.p.set(16.5,-34,-12.8);
 q.step(116);assert.equal(q.blasts.length,1);assert.ok(q.hits.some(([n,s])=>n>5&&s.includes('seedpod')));
 const reloaded=range(data);
 reloaded.p.copy(q.p);reloaded.step(106);assert.equal(reloaded.blasts.length,0);
 reloaded.life.day++;reloaded.step(122);assert.equal(reloaded.blasts.length,1)
});

test('a bone tames the wolf once, and it defends the player on a return visit',()=>{
 const data=new Map(),q=range(data);
 q.p.set(-7.5,6,17.72);assert.equal(q.step(),'Meet the wolf');
 q.pack.earn(B.bone);assert.ok(q.h.pet(q.step()));
 assert.equal(q.pack.amount(B.bone),0);assert.equal(q.step(),'Pet your wolf');
 const next=range(data);next.p.copy(q.p);assert.equal(next.step(98),'Pet your wolf');
 next.p.set(-26.5,-14,-11.86);
 next.step(290);
 assert.equal(next.pack.amount(B.hide),1);
 assert.equal(next.pack.amount(B.meat),1)
});
