import test from 'node:test';
import assert from 'node:assert/strict';
import {players} from './players.js';

const directory='km.elsewhere.players.v1',story='km.elsewhere.v1';
function device(t,seed={}){
 const data=new Map(Object.entries(seed));
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
 Object.defineProperty(globalThis,'localStorage',{value:store,configurable:true});
 const document=globalThis.document;
 globalThis.document={createElement:()=>({})};
 t.after(()=>{
   if(original)Object.defineProperty(globalThis,'localStorage',original);
   else delete globalThis.localStorage;
   if(document)globalThis.document=document;else delete globalThis.document
 });
 function tab(){
   const field={value:''},button={},saved={},options=[];
   const nodes={'#traveller':field,'#saved':saved,'#start span':button,'#players':{append:v=>options.push(v.value)}};
   const p=players(k=>nodes[k]),initial=p.load();
   function type(name){field.value=name;field.oninput()}
   return {p,button,saved,options,type,start(name){if(name!=null)type(name);return p.select(initial)}}
 }
 return {data,store,tab}
}

test('starting from an older title screen cannot reassign another player’s slot',t=>{
 const {tab,data}=device(t);
 const a=tab(),b=tab();
 a.start('Aster');a.p.save(['dunes','water-run']);a.p.storage.setItem('km.ama.cup','empty');
 b.type('Rowan');
 assert.equal(b.button.textContent,'Start playing');
 b.start();b.p.save(['dunes','sand-song']);
 assert.deepEqual(JSON.parse(data.get(directory)),['Aster','Rowan']);
 assert.equal(b.p.storage.getItem('km.ama.cup'),null);
 assert.deepEqual([...tab().p.load()],['dunes','sand-song']);
 const back=tab();back.start('  aSTEr  ');
 assert.equal(back.p.storage.getItem('km.ama.cup'),'empty');
 assert.deepEqual([...back.p.load()],['dunes','water-run'])
});

test('refresh the same player’s discoveries before the opening scene',t=>{
 const {tab}=device(t,{[story]:'["dunes"]'});
 const a=tab(),b=tab();
 a.start();a.p.save(['dunes','sand-song']);
 assert.equal(b.start(),true);
 assert.deepEqual([...b.p.load()],['dunes','sand-song']);
 b.p.save(['water-run']);a.p.save(['mint-watered']);
 assert.deepEqual([...tab().p.load()],['dunes','sand-song','water-run','mint-watered'])
});

test('a quota failure in one key cannot hide a later stamp from another tab',t=>{
 const {tab,store}=device(t,{[story]:'["dunes"]'});
 const a=tab(),b=tab();a.start();b.start();
 a.p.save(['water-run']);
 const write=store.setItem;
 store.setItem=()=>{throw Error('full')};
 a.p.storage.setItem('km.ama.cup','full');
 assert.equal(a.p.storage.getItem('km.ama.cup'),'full');
 store.setItem=write;
 b.p.save(['sand-song']);a.p.save(['mint-watered']);
 assert.deepEqual([...tab().p.load()],['dunes','water-run','sand-song','mint-watered'])
});

test('a failed stamp write merges with the other tab once space is available',t=>{
 const {tab,store}=device(t,{[story]:'["dunes"]'});
 const a=tab(),b=tab();a.start();b.start();
 const write=store.setItem;
 store.setItem=()=>{throw Error('full')};
 a.p.save(['mint-watered']);assert.equal(a.p.saved(),false);
 store.setItem=write;
 b.p.save(['sand-song']);a.p.save(['jazz']);
 assert.equal(a.p.saved(),true);
 assert.deepEqual([...tab().p.load()].sort(),['dunes','jazz','mint-watered','sand-song'])
});

test('when a new name cannot be saved its unclaimed slot stays private to the tab',t=>{
 const {tab,store,data}=device(t);
 const first=tab();first.start('Sky');first.p.save(['dunes','sand-song']);
 const write=store.setItem;
 store.setItem=(k,v)=>{if(k===directory)throw Error('full');write(k,v)};
 const lost=tab();lost.start('Kite');lost.p.save(['dunes','mint-watered']);
 lost.p.storage.setItem('km.ama.cup','empty');
 assert.equal(lost.p.saved(),false);
 assert.equal(lost.p.transient,true);
 assert.equal(data.get(directory+'.active'),'0');
 store.setItem=write;
 const next=tab();next.start('Ferry');
 assert.equal(next.p.transient,false);
 assert.deepEqual([...next.p.load()],[]);
 assert.equal(next.p.storage.getItem('km.ama.cup'),null);
 next.p.save(['dunes','jazz']);next.p.storage.setItem('km.ama.cup','full');
 next.p.storage.setItem('km.elsewhere.stats','ferry');
 assert.deepEqual([...lost.p.load()],['dunes','mint-watered']);
 assert.equal(lost.p.storage.getItem('km.ama.cup'),'empty');
 assert.equal(lost.p.storage.getItem('km.elsewhere.stats'),null);
 lost.p.save(['dunes','answer']);
 assert.deepEqual([...tab().p.load()],['dunes','jazz'])
});

test('old saves stay with Guest and blocked storage still permits play',t=>{
 const {tab,store}=device(t,{[story]:'["dunes","jazz","answer"]'});
 const guest=tab();guest.start('  ');assert.equal(guest.p.name,'Guest');
 const next=tab();next.start('Ana   M');assert.deepEqual(next.p.load(),new Set());
 assert.equal(next.p.name,'Ana M');
 const back=tab();back.start('Guest');assert.ok(back.p.load().has('answer'));
 store.getItem=store.setItem=()=>{throw Error('storage blocked')};
 const temp=tab();temp.start();
 assert.match(temp.saved.textContent,/can’t save/);
 temp.p.save(['dunes']);temp.p.save(['sand-song']);
 assert.deepEqual([...temp.p.load()],['dunes','sand-song'])
});
