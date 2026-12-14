import test from 'node:test';
import assert from 'node:assert/strict';
import {chorus,duet,twinRig} from './linerTwins.js';
import * as T from 'three';

test('the partners trade the lead and the second one misses the cue by half a beat',()=>{
 for(const bar of [0,16,32]){
   const side=bar===16?1:-1;
   assert.equal(duet(bar+8,side).held,1);
   assert.equal(duet(bar+8,-side).held,0);
   assert.equal(duet(bar+8.5,-side).held,1);
   assert.equal(duet(bar+10,side).peek,1)
 }
});

test('one foot stays planted through the dance, then both settle for a challenge',()=>{
 const scene=new T.Scene(),rig=twinRig(T,scene,{reduced:false,foley(){},spokenTime:()=>-1},null);
 const b={x:0,z:0,floor:5.91,side:-1,hp:3,blink:0,pieces:[]};
 let high=0;
 for(let i=0;i<940;i++){
   const t=i/60;
   rig.begin(t,true);
   rig.pose(b,1/60,t,4,0,0,0,0,i<850?141*t/60:null);
   rig.finish();
   const heights=b.feet.map(f=>f.y);
   assert.ok(Math.abs(Math.min(...heights)-.115)<1e-7);
   high=Math.max(high,...heights);
   for(const p of b.pieces)assert.ok(Number.isFinite(p.at.lengthSq()))
 }
 assert.ok(high>.41);
 for(const foot of b.feet)assert.ok(foot.y<.116)
})

test('a whole phrase counts once, across interruptions and changes of audio clock',()=>{
 for(const hz of [30,60,120]){
   const saved=[],claps=[];
   let wins=0,time=0;
   const dance=chorus({has:key=>saved.includes(key),discover:key=>saved.push(key),foley:sound=>claps.push(sound)},()=>wins++);
   const play=(seconds,free=true)=>{
     for(let i=0;i<Math.round(hz*seconds);i++)dance.update(1/hz,time+=141/(60*hz),free)
   };
   dance.action.run();play(1);play(.1,false);
   assert.equal(dance.active,false);
   dance.action.run();play(.52);dance.action.run();play(.33);
   assert.equal(dance.pose,null);
   assert.deepEqual(saved,[]);
   dance.action.run();play(2);time+=47;play(1);time=0;play(3.6);
   assert.equal(wins,0);play(1);
   assert.equal(wins,1);
   assert.equal(dance.action.label,'Dance again');
   assert.ok(claps.length>=8);
   dance.action.run();play(7.5);
   assert.equal(wins,2);
   assert.deepEqual(saved,['liner-dance'])
 }
});
