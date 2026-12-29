import test from 'node:test';
import assert from 'node:assert/strict';
import {players,SPOT_KEY,captureSpot,validateSpot,toSavedState,loadSpot,saveSpot,clearSpot} from './players.js';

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

test('safe outdoor checkpoints validate, round-trip and stay isolated per player',t=>{
 const {tab}=device(t);
 const aster=tab();aster.start('Aster');aster.p.save(['dunes','city']);
 const cars=[[-1.68,10,0],[9.5,-22,1.57],[30,-10,0]];
 const cityLevel={
   soundArea:'city',upstairs:false,caught:false,locked:false,entering:false,
   chart:()=>({x:12,z:-8,yaw:.4,hide:false}),
   snapshot:()=>({berth:1,x:12,z:-8,yaw:.4,fare:true,guest:[14,-7],side:-1,seat:2,cars})
 };
 const citySpot=captureSpot('city',cityLevel);
 assert.ok(citySpot);
 assert.equal(saveSpot(aster.p.storage,citySpot),true);
 const loadedCity=loadSpot(aster.p.storage);
 assert.equal(loadedCity.id,'city');
 assert.equal(loadedCity.seat,2);
 assert.equal(loadedCity.berth,1);
 assert.deepEqual(loadedCity.guest,[14,-7]);
 assert.deepEqual(toSavedState(loadedCity).cars,cars);

 // Dunes snapshot heading is offset by -PI in toSavedState so buildDunes's +PI restores original facing.
 const dunesSpot=captureSpot('dunes',{
   soundArea:'dunes',caught:false,locked:false,airborne:false,
   snapshot:()=>({x:88.5,z:41.2,heading:1.25,ride:false,crossed:null})
 });
 assert.ok(dunesSpot);
 const dunesSaved=toSavedState(dunesSpot);
 assert.equal(dunesSaved.x,88.5);
 assert.equal(dunesSaved.z,41.2);
 assert.equal(dunesSaved.ride,false);
 assert.ok(Math.abs((dunesSaved.heading+Math.PI)-1.25)<1e-12);
 assert.equal('crossed' in dunesSaved,false);

 // Melbourne captures nearest stop label and converts to saved.stop for buildMelbourne.
 const melbSpot=captureSpot('melbourne',{
   caught:false,locked:false,wheel:{},
   chart:()=>({x:19,z:-160,yaw:-1.6,hide:false,points:[{x:18.6,z:-161,name:'Fed Square'}]})
 });
 assert.equal(melbSpot.stop.name,'Fed Square');
 assert.deepEqual(toSavedState(melbSpot).stop,melbSpot.stop);

 // Valley, nyc and liner save clean outdoor area checkpoints.
 for(const area of ['valley','nyc','liner']){
   const spot=captureSpot(area,{caught:false,locked:false,berthing:false,soundArea:area,chart:()=>({hide:false})});
   assert.equal(spot.id,area);
   assert.equal(toSavedState(spot),undefined)
 }

 // Per-profile isolation on the title screen.
 const other=tab();
 assert.equal(other.p.spotForInput().id,'city');
 other.type('Nico');
 assert.equal(other.p.spotForInput(),null);
 other.start();other.p.save(['dunes']);
 assert.equal(loadSpot(other.p.storage),null);
 other.type('Aster');
 assert.equal(other.p.spotForInput().id,'city');

 clearSpot(aster.p.storage);
 assert.equal(loadSpot(aster.p.storage),null)
});

test('checkpoint capture and validation reject unsafe, indoor, mid-race or corrupt snapshots',()=>{
 // Non-outdoor areas must never save or validate.
 for(const indoor of ['circuit','house','jazz','gym','taqueria','moon','unknown']){
   assert.equal(captureSpot(indoor,{snapshot:()=>({x:0,z:0})}),null);
   assert.equal(validateSpot({v:1,id:indoor}),null)
 }

 const safeDunes={soundArea:'dunes',snapshot:()=>({x:10,z:20,heading:0,ride:true})};
 // Unsafe runtime state flags block capture.
 for(const flag of ['cover','busy','crossing','arcade','guide','film']){
   assert.equal(captureSpot('dunes',safeDunes,{[flag]:true}),null)
 }
 for(const flag of ['caught','locked','entering','airborne','upstairs','berthing']){
   assert.equal(captureSpot('dunes',{...safeDunes,[flag]:true}),null)
 }
 // Dunes unsafe locations: orbit soundArea, gate-crossed, or near worm boundary rim.
 assert.equal(captureSpot('dunes',{...safeDunes,soundArea:'orbit'}),null);
 assert.equal(captureSpot('dunes',{soundArea:'dunes',snapshot:()=>({x:10,z:20,heading:0,ride:true,crossed:'city'})}),null);
 assert.equal(captureSpot('dunes',{soundArea:'dunes',snapshot:()=>({x:320,z:0,heading:0,ride:true})}),null);

 // City indoors (shop/penthouse/studio) or invalid cars/seat rejected.
 const cars=[[0,0,0],[5,5,1]];
 assert.equal(captureSpot('city',{soundArea:'shop',snapshot:()=>({x:0,z:0,yaw:0,seat:-1,cars})}),null);
 assert.equal(captureSpot('city',{soundArea:'penthouse',snapshot:()=>({x:0,z:0,yaw:0,seat:-1,cars})}),null);
 assert.equal(captureSpot('city',{soundArea:'city',upstairs:true,snapshot:()=>({x:0,z:0,yaw:0,seat:-1,cars})}),null);
 assert.equal(validateSpot({v:1,id:'city',x:0,z:0,yaw:0,seat:5,cars}),null);
 assert.equal(validateSpot({v:1,id:'city',x:NaN,z:0,yaw:0,seat:-1,cars}),null);
 assert.equal(validateSpot({v:1,id:'city',x:0,z:0,yaw:0,seat:-1,cars:[[999,0,0]]}),null);
 assert.equal(validateSpot({v:1,id:'city',x:0,z:0,yaw:0,seat:-1,cars:[]}),null);

 // Melbourne tram ride / queue / photo mode (wheel === null) and Liner orbit/minigames rejected.
 assert.equal(captureSpot('melbourne',{wheel:null,chart:()=>({x:0,z:0,yaw:0,hide:false})}),null);
 assert.equal(captureSpot('liner',{soundArea:'orbit',chart:()=>({hide:false})}),null);
 assert.equal(captureSpot('liner',{soundArea:'liner',chart:()=>({hide:true})}),null);
 assert.equal(captureSpot('nyc',{chart:()=>({hide:true})}),null);

 // Corrupt JSON and bad schema versions fail cleanly.
 assert.equal(loadSpot({getItem:k=>k===SPOT_KEY?'{bad json':null}),null);
 assert.equal(validateSpot({v:2,id:'dunes',x:0,z:0,heading:0,ride:true}),null);
 assert.equal(validateSpot({v:1,id:'dunes',x:0,z:0,heading:Infinity,ride:true}),null);
 assert.equal(validateSpot({v:1,id:'dunes',x:0,z:0,heading:0,ride:true,caught:true}),null);
 assert.equal(validateSpot({v:1,id:'melbourne',stop:{x:0,z:0,yaw:0,pitch:5,name:'Bad'}}),null)
});
