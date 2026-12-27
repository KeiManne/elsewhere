import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {effects,cues,floors} from './foley.js';
import {sampleBank,rooms} from './samples.js';
import sprites from './sfx/sprites.json' with {type:'json'};

const file=name=>new URL(name,import.meta.url);
const soundFiles=Object.keys(sprites);
const duration=id=>Math.max(...Object.values(sprites[id]).map(m=>m.at(-2)+m.at(-1)))+55;

test('each effect has a cut, the four footfalls are distinct and each room fits the phone cache',()=>{
 const index={};
 let total=0;
 for(const [id,cuts] of Object.entries(sprites)){
   const bytes=statSync(file('sfx/'+id+'.mp3')).size;
   assert.ok(bytes>0&&bytes<120000,id);total+=bytes;
   let last=0;
   for(const [name,marks] of Object.entries(cuts)){
     assert.ok(!index[name],name);index[name]=marks;
     assert.equal(marks.length%2,0);
     for(let i=0;i<marks.length;i+=2){
       assert.ok(marks[i]>=last+54&&marks[i+1]>40,id+' '+name);
       last=marks[i]+marks[i+1]
     }
   }
 }
 assert.ok(total<800000);
 for(const [cue,layers] of Object.entries(cues)){
   for(const [name,level,rate=1] of layers)assert.ok(index[name]&&level>0&&rate>0,cue+' '+name)
 }
 for(const name of Object.keys(floors))assert.equal(index[name].length,8,name);
 for(const [area,ids] of Object.entries(rooms)){
   // Whole-frame decoders keep the MP3 priming and final frame.
   const size=['objects',...ids].reduce((n,id)=>n+Math.ceil((duration(id)+46)/24)*576*4,0);
   assert.ok(size<=4*1024*1024,area+' '+size)
 }
});

test('the game and its arcade contain no raw beep calls or unmapped literal cues',()=>{
 const known=new Set([...Object.keys(cues),...Object.keys(floors),'boards','running','corona','laneReturn']);
 const files=[...readdirSync(file('./')).filter(name=>name.endsWith('.js')),'../sun/arcade.js'];
 for(const name of files){
   const text=readFileSync(file(name),'utf8');
   assert.doesNotMatch(text,/\bbeep\s*\(/,name);
   for(const [,cue] of text.matchAll(/\bfoley\??\.?\(\s*['"]([^'"]+)['"]/g))
     assert.ok(known.has(cue),name+' '+cue)
 }
});

function fixture(t,{pad=0,decode,request,budget}={}){
 const calls=[],sources=[],warmups=[];
 const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),
   start(at,offset){sources.push(this);this.offset=offset},stop(at){this.end=at}});
 const ctx={currentTime:0,createBufferSource:node,createGain:node,createBiquadFilter:node,createStereoPanner:node};
 const urls=Object.fromEntries(soundFiles.map(id=>[id,'/'+id]));
 t.mock.method(globalThis,'fetch',async(url,{signal})=>{
   calls.push({id:url.slice(1),signal});
   if(request)return request(url,signal);
   return {ok:true,arrayBuffer:async()=>url.slice(1)}
 });
 globalThis.OfflineAudioContext=class {
   constructor(...args){assert.deepEqual(args,[1,1,24000])}
   async decodeAudioData(id){
     warmups.push(id);
     if(decode)await decode(id);
     const ms=duration(id)+pad;
     return {numberOfChannels:1,length:ms*24,duration:ms/1000}
   }
 };
 t.after(()=>{delete globalThis.OfflineAudioContext});
 const bank=sampleBank(ctx,urls,budget);
 t.after(()=>bank.enable(false));
 return {calls,sources,ctx,bank,warmups}
}
const flush=()=>new Promise(setImmediate);

test('the first cold step plays immediately, concurrent hits share one fetch and never replay',async t=>{
 const {calls,bank,sources,ctx,warmups}=fixture(t);
 const grain={},play=effects({context:ctx},grain,bank);
 assert.equal(bank.hit('sand'),undefined);assert.equal(calls.length,0);
 bank.enable(true);
 play('sand');
 assert.equal(sources.length,2);
 assert.ok(sources.every(s=>s.buffer===grain));
 bank.hit('salt');bank.hit('sand');
 await bank.warm('ground');
 assert.equal(calls.filter(c=>c.id==='ground').length,1);
 assert.equal(warmups.filter(id=>id==='ground').length,1);
 assert.equal(sources.length,2);
 ctx.currentTime=.2;play('sand');play('sand');
 assert.equal(sources.length,3);
 assert.notEqual(sources[2].buffer,grain);
 ctx.currentTime=.21;play('scoop');
 assert.ok(sources.length>3,'digging is independent of the step limiter')
});

test('four alternating soles and four switches cycle through actual takes with speed variation',async t=>{
 const {ctx,bank,sources}=fixture(t,{pad:58});
 bank.enable(true);
 await Promise.all(['soles','objects'].map(bank.warm));
 const play=effects({context:ctx},{},bank);
 for(let i=0;i<5;i++){ctx.currentTime+=.3;play('stone')}
 const marks=sprites.soles.stone.filter((_,i)=>i%2===0).map(ms=>ms/1000+.024);
 assert.deepEqual(sources.slice(0,4).map(s=>s.offset).sort(),marks.sort());
 assert.equal(sources[4].offset,sources[0].offset);
 assert.ok(new Set(sources.map(s=>s.playbackRate.value)).size>2);
 assert.equal(new Set(Array.from({length:4},()=>bank.hit('click').offset)).size,4);
 const old=sources.length;
 play('sand',0);play('stone',NaN);play('switch',-1);
 assert.equal(sources.length,old)
});

test('muting, leaving a room or stopping a pending loop cannot resurrect a source',async t=>{
 let resume;
 const pending=new Promise(resolve=>resume=resolve);
 const {bank,calls,sources}=fixture(t,{decode:()=>pending});
 bank.enable(true,'dunes');
 const loop=bank.loop('breeze',{},1,1700);
 await flush();loop.stop();bank.enable(true,'city');
 const early=calls.find(c=>c.id==='weather');
 assert.ok(early.signal.aborted);
 assert.ok(!calls.find(c=>c.id==='objects').signal.aborted);
 bank.loop('engine',{},1,2800);
 bank.enable(false);resume();await flush();
 assert.ok(calls.every(c=>c.signal.aborted));
 assert.equal(bank.size,0);
 assert.equal(sources.length,0);
 assert.equal(bank.hit('sand'),undefined);
 bank.enable(true);
 const stopped=bank.loop('engine',{},1,2800);
 stopped.stop();await flush();
 assert.equal(sources.length,0);
 assert.ok(bank.hit('engine'))
});

test('a playing loop pins its buffer, release allows eviction and the cache stays bounded',async t=>{
 const budget=1100000;
 const {bank,sources}=fixture(t,{budget});
 bank.enable(true);
 const loop=bank.loop('breeze',{},.07,1140,.8);
 await flush();
 assert.equal(sources.length,1);
 const [wind]=sources;
 assert.equal(wind.loopStart,.08);
 assert.equal(wind.loopEnd,.08+5.61);
 await bank.warm('ground');await bank.warm('soles');
 assert.ok(bank.size<=budget);
 assert.equal(bank.hit('breeze').buffer,wind.buffer);
 loop.stop(.3);assert.equal(wind.end,.3);
 await bank.warm('soles');await bank.warm('ground');
 assert.ok(bank.hit('stone'),'a fading wind loop leaves room for the new steps');
 wind.onended();
 assert.ok(bank.size<=budget);
 assert.equal(bank.hit('breeze'),undefined)
});

test('an HTTP failure stays on the immediate fallback without a request storm',async t=>{
 const {bank,calls}=fixture(t,{request:async()=>({ok:false})});
 bank.enable(true);
 await bank.warm('objects');
 assert.equal(bank.missing('objects'),true);
 for(let i=0;i<25;i++)assert.equal(bank.hit('click'),undefined);
 assert.equal(bank.size,0);assert.equal(calls.length,1)
});
