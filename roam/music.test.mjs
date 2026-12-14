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
 let decodes=0,played=0,rate,start;
 const noop=()=>{};
 const ctx={
   async decodeAudioData(data){decodes++;assert.ok(data.byteLength>0);return {}},
   createBufferSource(){
     return {connect:noop,playbackRate:{setValueAtTime:r=>rate=r,linearRampToValueAtTime:r=>rate=r},
       start(at,offset){start=at;assert.ok(offset>=0&&offset<slots);played++},
       stop(end){assert.ok(end>start&&(end-start)*rate<.98)}}
   },
   createGain:()=>({connect:noop,gain:{setValueAtTime:noop,linearRampToValueAtTime:noop}})
 };
 let slots=0;
 for(const [voice,notes] of Object.entries(takes))for(const [i,[root]] of notes.entries()){
   assert.deepEqual(table[voice][i],[root,slots++])
 }
 const band=session(ctx);
 assert.equal(band,session(ctx));
 await Promise.resolve();assert.ok(band.ready);assert.equal(decodes,1);
 for(let i=0;i<64;i++)swing(band,{},oddNuts,i,60/141*i,60/141);
 assert.ok(played>400);
 const before=played;
 for(let i=0;i<64;i++)revue(band,{},i,60/tempo*i,60/tempo);
 assert.ok(played-before>400)
});
