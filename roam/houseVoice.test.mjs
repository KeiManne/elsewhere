import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enunciate} from './houseVoice.js';
import conversations from './voices/conversations.json' with {type:'json'};
import counter from './voices/counter.json' with {type:'json'};
import kitchen from './voices/supper.json' with {type:'json'};
import checkout from './voices/checkout.json' with {type:'json'};
import volume from './voices/mouth.json' with {type:'json'};
import recordings from './voices/lines.json' with {type:'json'};

test('every timed line resolves from its own recording and returns to silence',()=>{
 const cue=enunciate();
 assert.equal(Object.keys(counter).length,8);
 assert.equal(Object.keys(kitchen).length,11);
 assert.equal(Object.keys(checkout).length,3);
 const takes=[counter,kitchen,checkout,conversations].flatMap(book=>Object.entries(book));
 assert.equal(new Set(takes.map(([line])=>line)).size,takes.length);
 for(const [line,script] of takes){
   assert.ok(recordings[line]);
   const end=volume[line].length*.05;
   let last=-1;
   assert.match(script,/^(?:\d+[A-HX])+$/);
   for(const [,start] of script.matchAll(/(\d+)[A-HX]/g)){
     assert(+start>last&&+start*.01<end);
     last=+start;
     assert(cue(line,last*.01).every(Number.isFinite))
   }
   assert.deepEqual(cue(line,end),[0,0,0,0]);
   assert.deepEqual(cue(line,-1),[0,0,0,0])
 }
});

test('the pause after Man, the M closure and the Japanese greeting follow the voice clock',()=>{
 const cue=enunciate(),first=Object.keys(counter).find(line=>line.startsWith('Man,')),hello='Welcome back. The usual?';
 assert.ok(cue(first,.26)[0]>.5);
 assert.equal(cue(first,.87)[0],0);
 assert.equal(cue(first,1.53)[0],0);
 assert.ok(cue(first,2.33)[1]>.9);
 assert.equal(cue(hello,1.64)[0],0);
 assert.ok(cue(hello,.43)[0]>.5);
 assert.equal(cue(first,.87)[0],0);
 assert.equal(cue('Another speaker',.4)[0],0)
});
