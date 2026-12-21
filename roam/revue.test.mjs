import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cityHero} from './cityHero.js';
import {danceStep} from './revue.js';
import {spinResult,wheelPose} from './volgaSalon.js';
import lines from './voices/lines.json' with {type:'json'};
import {tempo} from './music/volga.js';

test('both performers keep a sole on the stage through the turn and bow',()=>{
 const point=new T.Vector3();
 function floor(shoe){
   let below=Infinity;
   shoe.traverse(o=>{
     if(!o.isMesh)return;
     const pos=o.geometry.attributes.position;
     for(let i=0;i<pos.count;i++){
       point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
       below=Math.min(below,point.y)
     }
   });
   return below
 }
 for(const s of [-1,1]){
   const a=cityHero(T,false,{local:'dancer',slim:true,style:'bob',fit:'tank',top:0x075b59,skin:0xad583d,trim:0xd69d51});
   const marks=a.feet.map(()=>new T.Object3D());
   a.root.scale.set(.92,1.018,1);
   let step=0;
   for(let i=0;i<540;i++){
     const count=i/30,t=count*60/tempo;
     a.update(2/tempo,t,0);
     danceStep(a,s,Math.PI*count,0,0,Math.max(0,1-Math.abs(count-12)),marks);
     a.root.updateMatrixWorld(true);
     const y=a.feet.map(floor);
     assert.ok(Math.abs(Math.min(...y)-.36)<.001,'sole missed the stage at beat '+count);
     step=Math.max(step,...y)
   }
   assert.ok(step>.44)
 }
});

test('the table accepts either colour, pays neither on zero and has a voice for every result',()=>{
 const pockets=new Set();
 for(let i=0;i<37;i++){
   const r=spinResult(i,'red'),b=spinResult(i,'black');
   assert.equal(r.number,b.number);pockets.add(r.number);
   assert.equal(r.colour,b.colour);
   assert.equal(+r.won + +b.won,r.number?1:0);
   assert.equal(r.won,r.colour==='red');
   assert.equal(b.won,r.colour==='black');
   for(const take of [r,b,spinResult(i,'red',true),spinResult(i,'black',true)])assert.ok(lines[take.reply])
 }
 assert.equal(pockets.size,37)
});

test('the rolling ball clears the dividers and settles on every number the dealer calls',()=>{
 const print=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
 for(let i=0;i<37;i++){
   for(const phase of [.798,.822,.975]){
     const {angle,spin,radius,height,visible}=wheelPose(i,phase);
     const slot=(angle-spin)*37/(2*Math.PI);
     assert.equal(print[Math.round(slot)],spinResult(i,'red').number);
     assert.ok(Math.abs(slot-Math.round(slot))<.001);
     assert.ok(visible&&Math.abs(height-.033-1.1835)<1e-6&&Math.abs(radius-.418)<1e-6)
   }
 }
 let previous=wheelPose(0,0);
 for(let frame=1;frame<=1600;frame++){
   const p=wheelPose(0,frame/1600);
   assert.ok(Math.abs(p.height-previous.height)<.003&&Math.abs(p.radius-previous.radius)<.002);
   const spacing=Math.PI*2/37;
   const a=p.angle-p.spin;
   const d=Math.abs(a-spacing*(.5+Math.floor(a/spacing)));
   const gap=Math.hypot(Math.max(0,p.radius*Math.sin(d)-.0025),Math.max(0,p.radius-.532),Math.max(0,p.height-1.2075));
   assert.ok(gap>=.033,'clip at '+frame+', '+gap);
   previous=p
 }
});
