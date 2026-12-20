import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {flock} from './flock.js';

function plaza(count=1,pigeon=false,reduced=false,y=0){
 const scene=new T.Scene(),sound=[],splashes=[];
 const tick=flock(T,scene,{reduced,foley:(...a)=>sound.push(a)},[[0,y,0,1.44,count]],pigeon);
 const wet={tap:(...a)=>splashes.push(a)};
 const origin=new T.Matrix4();
 const spot=(x,z)=>({x,y,z});
 function step(t,p,uses=0,people=[]){
   tick(t,p,.55,0,uses,people,wet)
 }
 function part(k=0,idx=0){
   scene.children[k].getMatrixAt(idx,origin);return origin
 }
 function at(index=0){return new T.Vector3().setFromMatrixPosition(part(0,index))}
 return {scene,step,part,spot,at,sound,splashes}
}

test('a flock takes off in sequence, circles occupied pavement and lands once the player leaves',()=>{
 for(const fps of [30,60,120]){
   const {step,at,spot,sound,splashes}=plaza(4,true);
   const heights=[0,0,0,0],dt=1/fps;
   let previous,first=false,late=false;
   for(let i=0;i<fps*22;i++){
     const t=i*dt;
     step(dt,spot(t>8?8:1,0));
     const p=at();
     assert.ok(p.y>=.08);
     if(previous)assert.ok(p.distanceTo(previous)<9*dt,'jump in orbit');
     if(t>1&&t<8)assert.ok(p.y>1.68);
     if(p.y>.3&&at(3).y<.19)first=true;
     if(t>17&&p.y<.15)late=true;
     previous=p;
     for(let j=0;j<4;j++)heights[j]=Math.max(heights[j],at(j).y)
   }
   assert.ok(heights.every(h=>h>1.7));assert.ok(first&&late);
   assert.ok(sound.length>=1&&sound.length<=3);
   assert.equal(splashes.length,4);
   assert.ok(sound.every(([key,volume,pan])=>key==='wing'&&volume>0&&Math.abs(pan)<=1))
 }
});
test('a shot or passerby scatters birds without repeated launch sounds on a held input',()=>{
 const {step,at,spot,sound,scene}=plaza();
 for(let i=0;i<60;i++)step(1/60,spot(6,1),1);
 assert.ok(at().y>2&&sound.length===1);
 for(let i=0;i<330;i++)step(1/60,spot(6,1),1);
 assert.ok(at().y<.2&&sound.length===1);
 const others=[{root:{visible:true,position:spot(0,.2)}}];
 for(let i=0;i<60;i++)step(1/60,spot(6,1),1,others);
 assert.ok(at().y>2&&sound.length===2);
 step(1/60,spot(70,0),1,others);
 assert.ok(scene.children.every(c=>!c.visible))
});
test('gulls and pigeons touch the ground with their beaks and leave their toes on the paving',()=>{
 for(const pigeon of [false,true]){
   const {step,spot,part}=plaza(1,pigeon,false,2.56);
   let minimum=1,foot=1;
   for(let i=0;i<490;i++){
     step(1/60,spot(6,1));
     const bill=new T.Vector3(pigeon?.084:.122,-.009,0).applyMatrix4(part(1));
     minimum=Math.min(minimum,bill.y-2.56);
     for(const k of [4,7]){
       const toe=new T.Vector3(.043,-.094,0).applyMatrix4(part(k));
       foot=Math.min(foot,toe.y-2.56)
     }
   }
   assert.ok(minimum>=-.002&&minimum<.012,'bill '+minimum);
   assert.ok(foot>-.001&&foot<.003,'toe '+foot)
 }
});
test('reduced motion keeps the birds still and quiet',()=>{
 const {step,at,spot,sound,splashes}=plaza(1,true,true);
 step(1/60,spot(6,0));const origin=at();
 for(let i=0;i<210;i++)step(1/60,spot(2,1),i);
 assert.deepEqual(at(),origin);assert.equal(sound.length+splashes.length,0)
});
