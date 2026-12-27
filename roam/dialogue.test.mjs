import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogue} from './dialogue.js';
import cues from './voices/mouth.json' with {type:'json'};

const knob=()=>({setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}});
const audioNode=()=>({gain:knob(),frequency:knob(),Q:knob(),connect(){},disconnect(){}});
const recording=()=>({duration:1.03,sampleRate:44100,getChannelData:()=>new Float32Array(900).fill(.11)});

test('muted lines follow the take, close at the end and stop when we leave',t=>{
 let x=0;
 const noop=()=>{};
 globalThis.window=new EventTarget();
 globalThis.document=new EventTarget();
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 const nodes={};
 const get=key=>nodes[key]??={textContent:'{}',getAttribute:()=> 'false',remove:noop,querySelector:get,classList:{remove:noop}};
 let requests=0;
 t.mock.method(globalThis,'fetch',async()=>{requests++;throw Error('offline')});
 const voices=dialogue(get,{duck:noop,output:{context:{state:'running'}}},{getItem:noop},()=>({x,z:0}),noop,new Set());
 t.after(voices.stop);
 const line='Easy round, yeah?';
 const heard=voices.speak('Phil',line);
 const values=Array.from(cues[line],(_,i)=>{
   if(i)voices.tick(.05);
   assert.equal(voices.speaker,'Phil');
   assert.equal(voices.line,line);
   if(i===8)voices.mute();
   assert.equal(voices.mouth('Ren'),0);
   assert.equal(voices.spokenTime('Ren'),-1);
   assert.ok(Math.abs(voices.spokenTime('Phil')-i*.05)<.0001);
   return voices.mouth('Phil')
 });
 assert.equal(requests,0);
 assert.deepEqual(values,Array.from(cues[line],x=>parseInt(x,16)/15));
 assert.ok(Math.max(...values)>.4);
 assert.equal(Math.min(...values),0);
 assert.equal(get('span').textContent,line);
 voices.tick(.11);
 assert.equal(voices.mouth('Phil'),0);
 voices.tick(3);
 assert.equal(voices.speaker,null);
 assert.equal(voices.speaking,false);
 assert.equal(heard(),true);
 const interrupted=voices.speak('Phil',line);
 x=6;
 voices.tick(.2);
 assert.equal(voices.speaking,false);
 assert.equal(interrupted(),false);
 assert.equal(voices.line,'');
 assert.equal(voices.spokenTime('Phil'),-1);
 assert.equal(get('#subtitles').hidden,true)
});

test('two drivers share the caption and use their own audio and silent mouth tracks',async t=>{
 const noop=()=>{},nodes={},requests=[];
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 const get=key=>nodes[key]??={getAttribute:()=> 'true',remove:noop,querySelector:get,classList:{remove:noop}};
 const line='Still on rails, mate.',south='Flinders / '+line;
 get('#voice-bank').textContent=JSON.stringify({[line]:'/north.mp3',[south]:'/south.mp3'});
 t.mock.method(globalThis,'fetch',async url=>{requests.push(url);return {ok:false}});
 const voices=dialogue(get,{duck:noop,output:{context:{state:'running'}}},{getItem:noop},()=>null,noop,new Set());
 t.after(voices.stop);
 for(const take of [line,south]){
   voices.speak('Driver',line,null,null,false,'',0,take);
   await new Promise(setImmediate);
   assert.equal(get('span').textContent,line);
   assert.equal(voices.line,line);
   for(const level of cues[take]){
     assert.ok(Math.abs(voices.mouth('Driver')-parseInt(level,16)/15)<.0001);
     voices.tick(.05)
   }
 }
 assert.deepEqual(requests,['/north.mp3','/south.mp3'])
});

test('muting a finished line keeps the reply without replaying the face',async t=>{
 const noop=()=>{};
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 const nodes={},line='Easy round, yeah?';
 const get=key=>nodes[key]??={getAttribute:()=> 'true',remove:noop,querySelector:get,classList:{add:noop,remove:noop}};
 get('#voice-bank').textContent=JSON.stringify({[line]:'/test.mp3'});
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:noop}));
 const interactions=[];
 let source,replies=0,release;
 const context={currentTime:1,state:'running',decodeAudioData:async()=>recording(),
   createBufferSource:()=>source={context,connect:noop,start:noop,disconnect:noop,stop:at=>release=at},createGain:audioNode,createBiquadFilter:audioNode};
 const voices=dialogue(get,{duck:noop,foley:id=>interactions.push(id),output:{context}},{getItem:noop},()=>null,noop,new Set());
 t.after(voices.stop);
 voices.speak('Phil',line,'Sure',()=>replies++);
 await new Promise(setImmediate);
 assert.ok(voices.mouth('Phil')>.4);
 assert.equal(voices.control('primary'),true);
 assert.equal(replies,0);
 source.onended();voices.mute();voices.tick(.41);
 assert.equal(voices.control('primary'),true);
 assert.equal(replies,0);
 assert.equal(voices.speaker,null);
 assert.equal(voices.spokenTime('Phil'),-1);
 assert.equal(voices.mouth('Phil'),0);
 assert.equal(voices.control('use'),true);
 assert.equal(replies,1);
 assert.equal(voices.speaking,false);
 let unlocked=0;
 document.pointerLockElement={};
 document.exitPointerLock=()=>unlocked++;
 voices.speak('Phil',line,'Sure',()=>replies++,false,'',.6);
 assert.equal(unlocked,1);
 assert.equal(get('#reply').disabled,true);
 for(const cmd of ['use','primary','secondary'])assert.equal(voices.control(cmd),true);
 voices.tick(1.95);
 assert.equal(get('#reply').disabled,true);
 assert.equal(voices.control('use'),true);
 await new Promise(setImmediate);
 voices.tick(.5);
 assert.equal(replies,1);
 assert.equal(get('#reply').disabled,true);
 voices.tick(.11);
 assert.equal(get('#reply').disabled,false);
 get('#later').onclick();
 assert.deepEqual(interactions,['prompt','accept','prompt','reply']);
 assert.equal(release,context.currentTime+.028);
 assert.equal(voices.speaking,false);
 assert.equal(replies,1)
});

test('an audible short race call stays readable through the salute and clears on reset',async t=>{
 const noop=()=>{};
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 const nodes={},line='First place!';
 const get=key=>nodes[key]??={getAttribute:()=> 'true',remove:noop,querySelector:get,classList:{add:noop,remove:noop}};
 get('#voice-bank').textContent=JSON.stringify({[line]:'data:audio/mpeg;base64,SUQz'});
 const fetch=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected request')});
 const context={currentTime:0,state:'running',decodeAudioData:async clip=>{
   assert.deepEqual([...new Uint8Array(clip)],[73,68,51]);return recording()
 },
   createBufferSource:()=>source={context,connect:noop,start:noop,disconnect:noop,stop:noop},createGain:audioNode,createBiquadFilter:audioNode};
 let source,ducked;
 const voices=dialogue(get,{duck:v=>ducked=v,output:{context}},{getItem:()=> 'on'},()=>null,noop,new Set());
 t.after(voices.stop);
 for(let i=0;i<2;i++){
   voices.speak('Race control',line,null,null,true);
   await new Promise(setImmediate);context.currentTime+=1.03;source.onended();
   assert.equal(fetch.mock.callCount(),0);
   assert.equal(ducked,false);
   assert.equal(voices.speaker,null);
   voices.tick(.36);
   assert.equal(get('#subtitles').hidden,false);
   assert.equal(voices.line,line);
   if(i)voices.stop();
   else voices.tick(.71);
   assert.equal(voices.speaking,false);
   assert.equal(get('#subtitles').hidden,true)
 }
});
