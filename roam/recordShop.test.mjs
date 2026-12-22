import test from 'node:test';
import assert from 'node:assert/strict';
import {footstepReply} from './recordShop.js';

const roof={x:34.63,z:118.65,nx:-Math.cos(.165),nz:Math.sin(.165),half:6.12,depth:2.646};
function walk(direction=1,reduced=false){
 const glow=new Float32Array(4),shop=footstepReply(roof,glow),reply=[];
 const {x,z,nx,nz}=roof;
 let t=0;
 const api={reduced,foley:(kind,force,pan)=>reply.push({kind,force,pan,t})};
 function frame(u,force=0,blocked=false,v=2.33,speed=0){
   t++;
   shop.step(1/60,{x:x+v*nx+direction*u*nz,z:z+v*nz-direction*u*nx},Math.atan2(nx,nz),speed,force,api,blocked)
 }
 function stay(n,u=0){
   while(n-->0)frame(u)
 }
 function steps(){
   for(const [u,gap] of [[-7.5,0],[-6.62,13],[-4.55,18],[-2.39,15],[-.23,16]]){
     if(gap)stay(gap-1,u);
     frame(u,.66,false,2.33,6)
   }
 }
 return {glow,shop,frame,stay,reply,steps}
}

test('the shop copies the last four real footfalls in order, once per visit',()=>{
 for(const dir of [-1,1]){
   const {glow,shop,stay,reply,steps}=walk(dir);
   assert.equal(shop.point.name,'The Lyrebird');
   steps();stay(32);
   assert.equal(reply.length,0);
   stay(1);
   assert.equal(glow[dir===1?0:3],1);
   stay(49);
   assert.equal(glow[dir===1?3:0],1);
   assert.deepEqual(reply.map(e=>e.t-reply[0].t),[0,18,33,49]);
   for(const [i,e] of reply.entries()){
     assert.equal(e.kind,'shopStep');
     assert.ok(e.force>0&&e.force<.66&&Math.abs(e.pan)<1);
     if(i)assert.ok((e.pan-reply[i-1].pan)*dir>0)
   }
   stay(180);assert.ok(glow.every(v=>v===0));
   stay(1,5.5);stay(90);assert.equal(reply.length,4);
   stay(2,7.4);steps();stay(100);assert.equal(reply.length,8)
 }
});

test('a reduced motion listener gets the same sound with quiet lamps',()=>{
 const {glow,stay,reply,steps}=walk(1,true);
 steps();
 for(let i=0;i<120;i++){stay(1);assert.ok(glow.every(v=>v===0))}
 assert.equal(reply.length,4)
});

test('weapons, leaving the shop, and recovery silence pending steps',()=>{
 for(const stop of [o=>o.frame(0,0,true),o=>o.stay(1,8),o=>o.frame(0,0,false,5),o=>o.shop.clear()]){
   const o=walk();
   o.steps();o.stay(34);assert.equal(o.reply.length,1);
   stop(o);o.stay(90);
   assert.equal(o.reply.length,1);
   assert.ok(o.glow.every(v=>v===0))
 }
});

test('passing by, standing outside, and a few stale steps never trigger a reply',()=>{
 const {frame,stay,reply,steps}=walk();
 steps();
 for(let t=0;t<220;t++)frame(0,0,false,2,4);
 stay(120);
 steps();stay(100,6.4);stay(90);
 frame(0,.6);stay(80);
 for(let i=0;i<3;i++){frame(0,.5);stay(13)}
 stay(120);assert.equal(reply.length,0)
});
