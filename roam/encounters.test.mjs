import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {replies,recall} from './encounters.js';
import {stampOrder} from './post.js';
const bank=JSON.parse(readFileSync(new URL('./voices/lines.json',import.meta.url)));
const memory=()=>{
 const values=new Map();
 return {getItem:id=>values.get(id),setItem:(id,v)=>values.set(id,v)}
};
test('each return line has a single recorded cue and recorded response',()=>{
 for(const [name,cue,reply] of replies){
   const from=Object.keys(bank).filter(x=>x.startsWith(cue));
   assert.equal(from.length,1,name+' '+cue);
   assert.ok(bank[reply],reply)
 }
});
test('a dropped conversation does not count, memory stays with the listener and topic',()=>{
 const storage=memory(),found=new Set(),line=Object.keys(bank).find(x=>x.startsWith('I’m practising'));
 const talk=()=>recall(storage,found,'Idris',line);
 talk();assert.equal(talk().line,line);
 talk().heard();
 assert.notEqual(talk().line,line);
 assert.equal(recall(memory(),found,'Idris',line).line,line);
 assert.equal(recall(storage,found,'Idris','Other question').line,'Other question')
});
test('changing the state of the world can change a line without replaying it first',()=>{
 for(const [name,cue,reply,flag] of replies){
   if(!flag)continue;
   const line=Object.keys(bank).find(x=>x.startsWith(cue));
   assert.equal(recall(memory(),new Set(),name,line).line,line);
   assert.equal(recall(memory(),new Set([flag]),name,line).line,reply)
 }
});
test('mail keeps the first stamp from each world, in order, even for an old save',()=>{
 const flags=new Set(['jazz','podium','valley-block','circuit-box','altima','valley-letter','liner-pin','answer']);
 assert.deepEqual(stampOrder(flags).map(q=>q.id),['circuit','valley','city','liner'])
});
