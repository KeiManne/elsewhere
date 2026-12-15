import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogue} from './dialogue.js';
import cues from './voices/mouth.json' with {type:'json'};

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
 voices.speak('Phil',line);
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
 voices.speak('Phil',line);
 x=6;
 voices.tick(.2);
 assert.equal(voices.speaking,false);
 assert.equal(voices.line,'');
 assert.equal(voices.spokenTime('Phil'),-1);
 assert.equal(get('#subtitles').hidden,true)
});

test('muting a finished line keeps the reply without replaying the face',async t=>{
 const noop=()=>{};
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 const nodes={},line='Easy round, yeah?';
 const get=key=>nodes[key]??={getAttribute:()=> 'true',remove:noop,querySelector:get,classList:{add:noop,remove:noop}};
 get('#voice-bank').textContent=JSON.stringify({[line]:'/test.mp3'});
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:noop}));
 let source,replies=0;
 const context={currentTime:1,state:'running',decodeAudioData:async()=>({sampleRate:44100,getChannelData:()=>new Float32Array(900).fill(.11)}),
   createBufferSource:()=>source={context,connect:noop,start:noop,disconnect:noop,stop:noop},createGain:()=>({connect:noop,disconnect:noop})};
 const voices=dialogue(get,{duck:noop,output:{context}},{getItem:noop},()=>null,noop,new Set());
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
 voices.tick(.5);
 assert.equal(replies,1);
 assert.equal(get('#reply').disabled,true);
 voices.tick(.11);
 assert.equal(get('#reply').disabled,false);
 get('#later').onclick();
 assert.equal(voices.speaking,false);
 assert.equal(replies,1)
});
