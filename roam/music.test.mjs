import {trio,reply,tempo as clubTempo,horn} from './music/chiefs.js';
import {revue,tempo} from './music/volga.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {oddNuts} from './scores.js';
import table from './music/players.json' with {type:'json'};
import takes from '../production/players.json' with {type:'json'};

const {outputFiles}=buildSync({
 absWorkingDir:import.meta.dirname,entryPoints:['music/session.js'],bundle:true,write:false,
 loader:{'.mp3':'dataurl'},format:'esm'
});
const {session,swing}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('every played note stays inside its recorded slot, including the harmony on the last four bars',async()=>{
 let decodes=0,played=0,rate,start,span;
 const length=new Map();
 const noop=()=>{};
 const ctx={
   async decodeAudioData(data){decodes++;assert.ok(data.byteLength>0);return {}},
   createBufferSource(){
     return {connect:noop,playbackRate:{setValueAtTime:r=>rate=r,linearRampToValueAtTime:r=>rate=r},
       start(at,offset){start=at;span=length.get(Math.round(offset));assert.ok(span);played++},
       stop(end){assert.ok(end>start&&(end-start)*rate<span-.02)}}
   },
   createGain:()=>({connect:noop,gain:{setValueAtTime:noop,linearRampToValueAtTime:noop}})
 };
 let slots=0;
 for(const [voice,notes] of Object.entries(takes))for(const [i,[root]] of notes.entries()){
   const [pitch,offset,size=1]=table[voice][i];
   assert.deepEqual([pitch,offset],[root,slots]);
   length.set(offset,size);slots+=size
 }
 const band=session(ctx);
 assert.equal(band,session(ctx));
 await Promise.resolve();assert.ok(band.ready);assert.equal(decodes,1);
 for(let i=0;i<64;i++)swing(band,{},oddNuts,i,60/141*i,60/141);
 assert.ok(played>400);
 const before=played;
 for(let i=0;i<64;i++)revue(band,{},i,60/tempo*i,60/tempo);
 assert.ok(played-before>400);
 for(const [key] of table.tenor)band.play({},'tenor',key,0,2.1,.15)
});

test('the soloist repeats the piano phrase after the needle lifts, then rejoins on the next bar',()=>{
 const keys=[{key:60,at:7},{key:65,at:7.24},{key:72,at:7.395},{key:67,at:8.45}];
 const beat=60/clubTempo,answer=reply(keys,9),solo=[];
 assert.equal(answer.end,4);
 assert.equal(reply(keys.slice(0,1),9),undefined);
 assert.equal(reply(keys,17),undefined);
 const band={play(room,instrument,k,t){if(instrument==='tenor')solo.push([k,t])}};
 for(let i=0;i<5;i++)trio(band,null,i,10+i*beat,beat,[38,53,60,64,69],false,answer);
 assert.deepEqual(solo.map(([k])=>k),[60,65,72,67,62]);
 keys.forEach(({at},i)=>assert.ok(Math.abs(solo[i][1]-10-(at-7))<1e-8));
 assert.ok(horn(.51,answer)>horn(3.6,answer));
 assert.equal(horn(5,answer),horn(5))
});

test('the horn leans into a sustained note and settles during the rest',()=>{
 for(let i=-120;i<32*120;i++){
   const lean=horn(i/120);
   assert.ok(lean>=0&&lean<.62);
   assert.ok(Math.abs(lean-horn((i+1)/120))<.011)
 }
 assert.equal(horn(11),0);
 assert.ok(horn(2.5)>.5)
});
