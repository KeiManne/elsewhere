import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cityHero} from './cityHero.js';
import {danceStep} from './revue.js';
import {spinResult} from './volgaSalon.js';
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
