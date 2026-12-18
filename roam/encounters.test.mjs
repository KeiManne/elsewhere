import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {replies,recall,teaReply,coffee,receiptKey,lunch,lunchKey} from './encounters.js';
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
test('the lookout remembers the old topic even when Lou uses the same opening words',()=>{
 const storage=memory(),found=new Set(),line=Object.keys(bank).find(x=>x.startsWith('You didn’t see us'));
 storage.setItem('km.talk.Lookout.You didn’t','1');
 assert.equal(recall(storage,found,'Lookout',line).line,'Good news. They moved the gate.');
 assert.equal(recall(storage,found,'Lou',lunch.again).line,lunch.again)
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
   const saved=memory();
   if(flag.startsWith('km.'))saved.setItem(flag,'1');
   assert.equal(recall(saved,new Set([flag]),name,line).line,reply)
 }
});
test('Yui remembers the last reply she finished and can try either one again',()=>{
 const saved=memory();
 for(const tea of ['full','empty','full']){
   const answer=teaReply[tea],talk=()=>recall(saved,new Set(),'Yui',answer);
   assert.ok(bank[answer]);
   assert.equal(talk().line,answer);
   assert.notEqual(saved.getItem('km.yui.tea'),tea);
   talk().heard();
   assert.equal(saved.getItem('km.yui.tea'),tea)
 }
});
test('a market pitch is remembered only if the player took the offer',()=>{
 for(const [name,cue,reply,flag] of replies.filter(r=>['Rook','Vell','Taro'].includes(r[0]))){
   const line=Object.keys(bank).find(x=>x.startsWith(cue)),local=memory();
   local.setItem('km.talk.'+name+'.'+cue,'1'); // An earlier release counted hearing the pitch.
   const talk=()=>recall(local,new Set(),name,line);
   talk().heard?.();
   assert.equal(talk().line,line);
   local.setItem(flag,'1');
   assert.equal(talk().line,reply);
   assert.equal(recall(memory(),new Set(),name,line).line,line)
 }
});
test('mail keeps the first stamp from each world, in order, even for an old save',()=>{
 const flags=new Set(['jazz','podium','valley-block','circuit-box','altima','valley-letter','liner-pin','answer']);
 assert.deepEqual(stampOrder(flags).map(q=>q.id),['circuit','valley','city','liner']);
 assert.deepEqual(stampOrder(flags).map(q=>q.title),['Mario Kart','Minecraft','GTA 5.5','Death Star'])
});

test('Mae gets her own cup only after she finishes correcting the Y',()=>{
 const storage=memory(),found=new Set();
 for(const line of Object.values(coffee))assert.ok(bank[line]);
 const hear=line=>recall(storage,found,'Mae',line);
 hear(coffee.first).heard?.();
 hear(coffee.thanks);
 assert.equal(storage.getItem('km.mae.cup'),undefined);
 hear(coffee.thanks).heard();
 assert.equal(storage.getItem('km.mae.cup'),'1');
 assert.equal(found.size,0)
});

test('the clerk honours a handoff even if Keith left before the last word',()=>{
 const saved=memory(),first='Keep the receipt. I’ve got a copy.';
 const talk=()=>recall(saved,new Set(),'Clerk',first);
 assert.equal(talk().line,first);
 saved.setItem(receiptKey,'2');
 assert.match(talk().line,/third receipt/);
 assert.equal(recall(memory(),new Set(),'Clerk',first).line,first)
});

test('Lou and Rita remember a delivered message only once it has played',()=>{
 const profile=memory(),other=memory();
 for(const line of Object.values(lunch))assert.ok(bank[line],line);
 profile.setItem(lunchKey,'opened');
 for(const [actor,line,before,after] of [['Lou',lunch.open,'opened','message'],['Rita',lunch.message,'message','saved']]){
   const hear=()=>recall(profile,new Set(),actor,line);
   hear();assert.equal(profile.getItem(lunchKey),before);
   hear().heard();
   assert.equal(profile.getItem(lunchKey),after);
   assert.equal(other.getItem(lunchKey),undefined)
 }
});
