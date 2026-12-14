import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dialogue} from './dialogue.js';
import cues from './voices/mouth.json' with {type:'json'};

test('muted lines follow the take, close at the end and stop when we leave',t=>{
 let now=0,x=0;
 const noop=()=>{};
 globalThis.window=new EventTarget();
 globalThis.document=new EventTarget();
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 t.mock.method(performance,'now',()=>now);
 const nodes={};
 const get=key=>nodes[key]??={textContent:'{}',getAttribute:()=> 'false',remove:noop,querySelector:get,classList:{remove:noop}};
 let requests=0;
 t.mock.method(globalThis,'fetch',async()=>{requests++;throw Error('offline')});
 const voices=dialogue(get,{duck:noop,output:{context:{state:'running'}}},{getItem:noop},()=>({x,z:0}),noop,new Set());
 t.after(voices.stop);
 const line='Easy round, yeah?';
 voices.speak('Phil',line);
 const values=Array.from(cues[line],(_,i)=>{
   now=50*i;
   if(i===8)voices.mute();
   assert.equal(voices.mouth('Ren'),0);
   return voices.mouth('Phil')
 });
 assert.equal(requests,0);
 assert.deepEqual(values,Array.from(cues[line],x=>parseInt(x,16)/15));
 assert.ok(Math.max(...values)>.4);
 assert.equal(Math.min(...values),0);
 assert.equal(get('span').textContent,line);
 now+=60;
 assert.equal(voices.mouth('Phil'),0);
 voices.speak('Phil',line);
 x=6;
 voices.tick(.2);
 assert.equal(voices.speaking,false);
 assert.equal(get('#subtitles').hidden,true)
});
