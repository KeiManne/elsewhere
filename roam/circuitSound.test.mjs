import test from 'node:test';
import assert from 'node:assert/strict';
import {circuitSound} from './circuitSound.js';

function session(){
 const started=new Set(),buffers=[];
 const knob={setTargetAtTime(){},cancelScheduledValues(){}};
 const node=()=>({
   gain:knob,frequency:knob,Q:knob,delayTime:knob,pan:knob,connect(){},disconnect(){},
   start(){assert(!started.has(this));started.add(this)},
   stop(){assert(started.delete(this));this.onended?.()}
 });
 const context={
   currentTime:0,sampleRate:44100,createGain:node,createOscillator:node,createDelay:node,
   createBiquadFilter:node,createBufferSource:node,createStereoPanner:node,
   createBuffer(channels,size){
     const a=Array.from({length:channels},()=>new Float32Array(size));
     const b={a,getChannelData:i=>a[i]};buffers.push(b);return b
   }
 };
 const api={output:{context},audible:true},sound=circuitSound(api);
 function step(){
   context.currentTime+=1/60;
   sound.warm();
   sound.drive({v:21,skid:0,tunnel:0,stand:.4,air:0,rev:0,boost:0,wet:0,bike:false,me:{x:0}})
 }
 return {api,started,sound,buffers,step}
}

test('throttle on arrival starts the kart without blocking on the crowd',()=>{
 const {api,started,sound,buffers,step}=session();
 api.audible=false;step();assert.equal(buffers.length,0);
 api.audible=true;step();
 assert.equal(started.size,3);
 const crowd=buffers[0];
 assert.ok(crowd.a[0].some(v=>v!==0));assert.ok(crowd.a[1].every(v=>!v));
 for(let i=0;i<60;i++)step();
 assert.equal(started.size,4);assert.ok([...started].find(n=>n.buffer===crowd));
 assert.ok(crowd.a[1].some(v=>v!==0));
 sound.stop();step();assert.equal(started.size,4);
 assert.equal(buffers.filter(b=>b.a.length===2).length,1);
 api.audible=false;step();assert.equal(started.size,0)
});

test('a mute during preparation leaves no unstarted sound to stop',()=>{
 const {api,started,sound,step}=session();
 step();api.audible=false;step();assert.equal(started.size,0);sound.stop();
 api.audible=true;for(let i=0;i<80;i++)step();assert.equal(started.size,4);
 sound.stop();assert.equal(started.size,0)
});
