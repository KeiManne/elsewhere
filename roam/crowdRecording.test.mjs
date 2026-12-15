import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crowdRecording} from './crowdRecording.js';

const next=()=>new Promise(done=>setImmediate(done));
const url='data:audio/mpeg;base64,AQIDBA==';

test('a late crowd track stays silent after the player leaves',async()=>{
 let resolve,started;
 const decoding=new Promise(done=>started=done);
 const ctx={decodeAudioData(){
   started();
   return new Promise(done=>resolve=done)
 }};
 let active=false;
 const stop=crowdRecording(ctx,url,17,()=>active=true);
 await decoding;
 stop();resolve({duration:20});await next();
 assert.equal(active,false)
});

test('unusable audio leaves the procedural street running',async()=>{
 for(const duration of [null,7,30]){
   let finish;
   const ready=new Promise(done=>finish=done);
   const ctx={async decodeAudioData(bytes){
     finish(bytes.byteLength);
     if(!duration)throw Error('Corrupt recording');
     return {duration}
   }};
   let count=0;
   const stop=crowdRecording(ctx,url,29,()=>count++);
   try{assert.equal(await ready,4);await next();assert.equal(count,duration===30?1:0)}
   finally{stop()}
 }
});
