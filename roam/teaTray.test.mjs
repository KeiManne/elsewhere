import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {garden} from './valleyGarden.js';
import {teaFlow,cupY,pivotX,pivotY,tip} from './teaTray.js';

test('the stream clears the brass lip and reaches the centre of the cup before it starts to fill',()=>{
 const spout=new T.Vector3(.265-.387,-.078+.288,0)
   .applyAxisAngle(new T.Vector3(0,0,1),tip).add(new T.Vector3(pivotX,pivotY,0));
 for(const hz of [30,60,120]){
   let previous=0,attached=false,arrived=false,released=false;
   for(let i=0;i<hz*1.34;i++){
     const water=[],fill=teaFlow(i/hz,(...parts)=>water.push(parts));
     assert(fill>=previous&&fill<=1);
     if(water.length){
       const [x,y,z,w,h,d]=water[0],surface=cupY+.05+.077*fill;
       assert(Math.abs(x-spout.x)<1e-6&&y+h/2<=spout.y+1e-7);
       assert(Math.abs(x-13.69)+w/2<.093&&Math.abs(z+11.51)+d/2<.093);
       assert(y-h/2>=surface-1e-7);
       if(fill===0)attached=true;
       if(fill>0){arrived=true;assert(Math.abs(y-h/2-surface)<1e-7)}
       if(y+h/2<spout.y-.004)released=true
     }else assert(fill===0||fill===1);
     previous=fill
   }
   assert(attached&&arrived&&released);assert.equal(previous,1)
 }
});

test('removing a table block during a pour or sip leaves the previous cup state intact',()=>{
 const storage=new Map(),sounds=[],table={on:true},p=new T.Vector3(13,6,-12);
 const api={has:()=>false,storage:{getItem:key=>storage.get(key),setItem:(k,v)=>storage.set(k,v)},foley:id=>sounds.push(id)};
 const get=(x,y,z)=>y===5?1:y===6&&x>=13&&x<15&&z>=-13&&z<=-12&&table.on?2:0;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 camera.position.set(13,7.6,-12);
 const set=garden(T,scene,api,get,()=>false,camera);
 const step=n=>{for(let i=1;i<=n;i++)set.update(1/60,i/60,p,[],false)};
 function change(on){table.on=on;set.rebuild(13,6,-12);step(1)}
 for(const action of ['Pour tea','Drink tea']){
   step(1);assert.equal(set.table(p),action);
   set.pour();step(33);assert(set.serving);
   change(false);assert.equal(set.table(p),'');assert(!set.serving&&!set.sipping);
   change(true);assert.equal(set.table(p),action);
   set.pour();step(86);assert(!set.serving);assert.notEqual(set.table(p),action)
 }
 assert.equal(storage.get('km.valley.tea'),'empty');
 assert.equal(sounds.filter(id=>id==='glass').length,2)
});
