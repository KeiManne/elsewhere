import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {
 TRACKS,MEDAL_NAMES,KEYS,TOTAL_MEDALS,TOTAL_TAPES,TOTAL_RECIPES,DEFAULT_TAPES,ALBA_POSTSCRIPT,
 evaluateTier,formatTrackValue,seedCraftedIds,createPassport
} from './passport.js';
import {showMedalToast} from './passportView.js';
import {IMPACT_TIME,driveBall,lunarPitch} from './lunarPitch.js';
import {surveyTerrain} from './surveyTerrain.js';
import {restoreCrafted} from './valleyPack.js';
import {B} from './seams.js';
import {EXTRA,STOCK_LENGTH} from './valleyCraft.js';

function memoryStorage(initial={}){
 const map=new Map(Object.entries(initial));
 return {
   map,
   getItem:k=>map.has(k)?map.get(k):null,
   setItem:(k,v)=>map.set(k,String(v))
 }
}

function makeSplitsJson(lapMs){
 const rows=Array.from({length:513},(_,i)=>[Math.round(lapMs*i/512),0,0,0]);
 return JSON.stringify({driver:0,bike:false,lap:1,rows})
}

test('TRACKS defines all 12 mastery tracks (36 medals) and evaluates every boundary accurately',()=>{
 assert.equal(TRACKS.length,12);
 assert.equal(TOTAL_MEDALS,36);
 assert.deepEqual(MEDAL_NAMES,['None','Bronze','Silver','Gold']);
 assert.deepEqual(TRACKS.map(t=>t.id),[
   'salt_lap','salt_race','gym_spar','gym_streak',
   'moon_six','moon_streak','vale_craft','vale_vault',
   'arcade_sunjack','arcade_orbit','arcade_saucers','secrets_tapes'
 ]);

 // Lower-is-better time tracks: [id, miss, bronze, justAboveSilver, silver, justAboveGold, gold]
 const lowerCases=[
   ['salt_lap',34.01,34.0,30.51,30.5,27.51,27.5],
   ['salt_race',70.01,70.0,63.01,63.0,57.51,57.5],
   ['vale_vault',180.01,180.0,115.01,115.0,85.01,85.0]
 ];
 for(const [id,miss,b,b2,s,s2,g] of lowerCases){
   assert.equal(evaluateTier(id,null),0,id+' null');
   assert.equal(evaluateTier(id,0),0,id+' zero');
   assert.equal(evaluateTier(id,-5),0,id+' negative');
   assert.equal(evaluateTier(id,miss),0,id+' miss');
   assert.equal(evaluateTier(id,b),1,id+' bronze');
   assert.equal(evaluateTier(id,b2),1,id+' above silver');
   assert.equal(evaluateTier(id,s),2,id+' silver');
   assert.equal(evaluateTier(id,s2),2,id+' above gold');
   assert.equal(evaluateTier(id,g),3,id+' gold')
 }

 // Blossom Vale vaultPowered fallback grants Bronze even without a fast run.
 assert.equal(evaluateTier('vale_vault',null,{vaultPowered:true}),1);
 assert.equal(evaluateTier('vale_vault',240,{vaultPowered:true}),1);
 assert.equal(evaluateTier('vale_vault',110,{vaultPowered:true}),2);
 assert.equal(evaluateTier('vale_vault',82,{vaultPowered:true}),3);

 // Higher-is-better tracks: [id, miss, bronze, belowSilver, silver, belowGold, gold]
 const higherCases=[
   ['gym_spar',11,12,21,22,31,32],
   ['gym_streak',4,5,9,10,15,16],
   ['moon_six',219,220,399,400,539,540],
   ['moon_streak',2,3,5,6,9,10],
   ['vale_craft',3,4,9,10,15,16],
   ['arcade_sunjack',1199,1200,3499,3500,7499,7500],
   ['arcade_orbit',999,1000,2799,2800,5499,5500],
   ['arcade_saucers',0,1,2,3,4,5],
   ['secrets_tapes',2,3,5,6,7,8]
 ];
 for(const [id,miss,b,b2,s,s2,g] of higherCases){
   assert.equal(evaluateTier(id,null),0,id+' null');
   assert.equal(evaluateTier(id,-1),0,id+' negative');
   assert.equal(evaluateTier(id,miss),0,id+' miss');
   assert.equal(evaluateTier(id,b),1,id+' bronze');
   assert.equal(evaluateTier(id,b2),1,id+' below silver');
   assert.equal(evaluateTier(id,s),2,id+' silver');
   assert.equal(evaluateTier(id,s2),2,id+' below gold');
   assert.equal(evaluateTier(id,g),3,id+' gold')
 }
});

test('moon_six thresholds (220 / 400 / 540 m) calibrate directly to driveBall() on Tranquillity Oval',()=>{
 const {site,height,fieldY}=surveyTerrain('luna');
 const centre=driveBall(IMPACT_TIME,height,site,fieldY);
 const sweetOff=driveBall(IMPACT_TIME+0.03,height,site,fieldY);
 const cleanRim=driveBall(IMPACT_TIME+0.08,height,site,fieldY);
 const wallHit=driveBall(IMPACT_TIME+0.12,height,site,fieldY);

 assert.ok(centre.carry>=560&&centre.carry<=665,'dead-centre carry stays in reconciled range: '+centre.carry);
 assert.equal(evaluateTier('moon_six',centre.carry),3,'dead-centre earns Gold');
 assert.equal(evaluateTier('moon_six',sweetOff.carry),2,'off-centre middled shot earns Silver ('+sweetOff.carry+' m)');
 assert.equal(evaluateTier('moon_six',cleanRim.carry),1,'rim-clearing clean strike earns Bronze ('+cleanRim.carry+' m)');
 assert.equal(evaluateTier('moon_six',wallHit.carry),0,'inner crater wall strike earns no medal ('+wallHit.carry+' m)')
});

test('formatTrackValue formats times, distances, streaks, points and empty marks cleanly',()=>{
 assert.equal(formatTrackValue('salt_lap',null),'No mark set yet');
 assert.equal(formatTrackValue('salt_lap',27.14),'27.14 s');
 assert.equal(formatTrackValue('salt_race',63.0),'1:03.00');
 assert.equal(formatTrackValue('vale_vault',115),'1:55.00');
 assert.equal(formatTrackValue('vale_vault',null,{vaultPowered:true}),'Vault lit');
 assert.equal(formatTrackValue('gym_spar',24),'24 hits');
 assert.equal(formatTrackValue('gym_streak',10),'10 in a row');
 assert.equal(formatTrackValue('moon_six',554),'554 m');
 assert.equal(formatTrackValue('moon_streak',6),'6 sixes');
 assert.equal(formatTrackValue('vale_craft',10),'10 / '+TOTAL_RECIPES);
 assert.equal(formatTrackValue('arcade_sunjack',7500),'7,500 pts');
 assert.equal(formatTrackValue('arcade_saucers',1),'1 win');
 assert.equal(formatTrackValue('arcade_saucers',5),'5 wins');
 assert.equal(formatTrackValue('secrets_tapes',8),'8 / 8')
});

test('submit prevents regression, fires medal upgrades strictly once, and falls back foley gracefully without beep',()=>{
 const storage=memoryStorage();
 const sounds=[],events=[];
 let beepCalls=0;
 const api={
   storage,
   foley:(cue,vol)=>sounds.push({cue,vol}),
   beep(){beepCalls++}
 };
 // Default hasCue checks live foley.js (which registers medalBronze and medalGold).
 const passport=createPassport(api,{onCelebrate:ev=>events.push(ev)});

 // First run jumps straight from None -> Silver on Salt Circuit Best Lap.
 const r1=passport.submit('salt_lap',30.12);
 assert.equal(r1.ok,true);
 assert.equal(r1.newBest,true);
 assert.equal(r1.prevTier,0);
 assert.equal(r1.tier,2);
 assert.equal(r1.newTier,2);
 assert.equal(r1.cue,'medalBronze','dispatches registered medalBronze cue');
 assert.equal(events.length,1);
 assert.match(events[0].message,/Silver medal in Salt Circuit: Best Lap\. 30\.12 s\./);

 // Slower lap does not regress PB or re-trigger celebration.
 const r2=passport.submit('salt_lap',31.85);
 assert.equal(r2.newBest,false);
 assert.equal(r2.best,30.12);
 assert.equal(r2.newTier,0);
 assert.equal(r2.tier,2);
 assert.equal(events.length,1);

 // Faster Silver lap sets a PB without re-firing Silver medal.
 const r3=passport.submit('salt_lap',28.4);
 assert.equal(r3.newBest,true);
 assert.equal(r3.best,28.4);
 assert.equal(r3.newTier,0);
 assert.equal(r3.tier,2);
 assert.equal(events.length,2);
 assert.equal(events[1].kind,'pb');
 assert.match(events[1].message,/New personal best in Salt Circuit: Best Lap\. 28\.40 s\. Gold at 27\.50 s\./);

 // Breaking into Gold fires Gold medal once.
 const r4=passport.submit('salt_lap',27.1);
 assert.equal(r4.newBest,true);
 assert.equal(r4.newTier,3);
 assert.equal(r4.tier,3);
 assert.equal(events.length,3);
 assert.equal(events[2].kind,'medal');

 // Repeating Gold does not fire Gold again; faster Gold only fires PB.
 const r5=passport.submit('salt_lap',27.2);
 assert.equal(r5.newBest,false);
 assert.equal(r5.newTier,0);
 assert.equal(events.length,3);

 const r6=passport.submit('salt_lap',26.8);
 assert.equal(r6.newBest,true);
 assert.equal(r6.newTier,0);
 assert.equal(events.length,4);
 assert.equal(events[3].kind,'pb');
 assert.equal(beepCalls,0,'never calls api.beep()');

 // Verify fallback to stamp when a custom host omits medalBronze / medalGold.
 const fallbackCues=[];
 const pFallback=createPassport(
   {storage:memoryStorage(),foley:c=>fallbackCues.push(c),beep(){beepCalls++}},
   {onCelebrate(){},hasCue:()=>false}
 );
 assert.equal(pFallback.submit('gym_spar',14).cue,'stamp');
 assert.equal(pFallback.submit('gym_spar',34).cue,'stamp');
 assert.deepEqual(fallbackCues,['stamp','stamp']);

 // Verify registered medalBronze / medalGold cues dispatch cleanly.
 const cuesWithMedals=[];
 const p2=createPassport(
   {storage:memoryStorage(),foley:c=>cuesWithMedals.push(c),beep(){beepCalls++}},
   {onCelebrate(){},hasCue:name=>name==='medalBronze'||name==='medalGold'}
 );
 p2.submit('gym_spar',14); // Bronze
 p2.submit('gym_spar',24); // Silver
 p2.submit('gym_spar',34); // Gold
 p2.submit('gym_spar',36); // PB only
 assert.deepEqual(cuesWithMedals,['medalBronze','medalBronze','medalGold','stamp']);
 assert.equal(beepCalls,0)
});

test('auto-migrates legacy storage keys into earned medals without calling submit()',()=>{
 const invStock=Array(STOCK_LENGTH).fill(0);
 // Five distinct craftable recipe products already in inventory.
 invStock[2]=8;
 invStock[13]=1;
 invStock[B.bench]=1;
 invStock[B.lamp]=1;
 invStock[EXTRA.lantern]=2;

 const storage=memoryStorage({
   [KEYS.saltRace]:'62.4',
   [KEYS.saltSplits]:makeSplitsJson(30200),
   [KEYS.gymSpar]:'24',
   [KEYS.moonSix]:'412',
   [KEYS.moonStreak]:'6',
   [KEYS.vaultPowered]:'1',
   [KEYS.valleyInventory]:JSON.stringify({stock:invStock,slots:Array(36).fill(0),active:0,bags:[]})
 });

 const celebrated=[];
 const passport=createPassport({storage,foley(){}},{onCelebrate:e=>celebrated.push(e)});
 const sum=passport.summary();

 const byId=Object.fromEntries(sum.tracks.map(t=>[t.id,t]));
 assert.equal(byId.salt_race.tier,2,'legacy 62.4s race -> Silver');
 assert.equal(byId.salt_lap.tier,2,'legacy 30.20s split lap -> Silver');
 assert.equal(byId.gym_spar.tier,2,'legacy 24 hits -> Silver');
 assert.equal(byId.moon_six.tier,2,'legacy 412 m carry -> Silver');
 assert.equal(byId.moon_streak.tier,2,'legacy 6 sixes -> Silver');
 assert.equal(byId.vale_vault.tier,1,'legacy lit vault -> Bronze');
 assert.equal(byId.vale_craft.value,5,'auto-seeded 5 crafted items from inventory');
 assert.equal(byId.vale_craft.tier,1,'5 crafted items -> Bronze');
 assert.equal(sum.earned,12);
 assert.equal(sum.total,36);
 assert.equal(celebrated.length,0,'migration never spams historical toasts');

 // Persisted km.passport.medals.v1 prevents re-firing already earned Silver on a new Silver PB.
 const savedMedals=JSON.parse(storage.getItem(KEYS.medals));
 assert.equal(savedMedals.gym_spar,2);
 const nextSpar=passport.submit('gym_spar',26);
 assert.equal(nextSpar.newBest,true);
 assert.equal(nextSpar.newTier,0);
 assert.equal(celebrated.length,1);
 assert.equal(celebrated[0].kind,'pb');

 // Advancing to Gold still fires Gold once.
 const goldSpar=passport.submit('gym_spar',33);
 assert.equal(goldSpar.newTier,3);
 assert.equal(celebrated.length,2);
 assert.equal(celebrated[1].kind,'medal')
});

test('multi-profile storage remains strictly isolated and reload() switches profiles cleanly',()=>{
 const slotA=memoryStorage();
 const slotB=memoryStorage();
 let active=slotA;
 const api={
   storage:{
     getItem:k=>active.getItem(k),
     setItem:(k,v)=>active.setItem(k,v)
   },
   foley(){}
 };

 const passport=createPassport(api,{onCelebrate(){}});
 passport.submit('arcade_sunjack',7800);
 passport.submit('moon_six',580);
 assert.equal(passport.summary().earned,6);
 assert.equal(slotB.map.size,0,'Profile B storage stays untouched');

 // Switch to Profile B and reload.
 active=slotB;
 const sumB=passport.reload();
 assert.equal(sumB.earned,0);
 assert.equal(sumB.tracks.find(t=>t.id==='arcade_sunjack').value,null);
 assert.equal(sumB.tracks.find(t=>t.id==='moon_six').value,null);

 // Record a different medal on Profile B and switch back to Profile A.
 passport.submit('arcade_saucers',3);
 assert.equal(passport.summary().earned,2);

 active=slotA;
 const sumA=passport.reload();
 assert.equal(sumA.earned,6);
 assert.equal(sumA.tracks.find(t=>t.id==='arcade_saucers').value,null);
 assert.equal(sumA.tracks.find(t=>t.id==='arcade_sunjack').value,7800)
});

test('8 / 8 Lost Tapes unlock Golden Skiff trim and persist toggle state cleanly',()=>{
 const storage=memoryStorage();
 const seven=DEFAULT_TAPES.slice(0,7).map(t=>t.id);
 storage.setItem(KEYS.tapes,JSON.stringify(seven));
 const passport=createPassport({storage,foley(){}},{onCelebrate(){}});

 assert.equal(passport.summary().tapesFound,7);
 assert.equal(passport.summary().tapesTotal,TOTAL_TAPES);
 assert.equal(passport.summary().goldUnlocked,false);
 assert.equal(passport.isGoldTrimActive(),false);
 assert.equal(passport.setGoldTrim(true),false,'cannot enable trim before 8/8');

 // Find the eighth tape.
 const allEight=DEFAULT_TAPES.map(t=>t.id);
 storage.setItem(KEYS.tapes,JSON.stringify(allEight));
 const res=passport.submit('secrets_tapes',8);
 assert.equal(res.newTier,3);
 assert.equal(passport.summary().goldUnlocked,true);
 assert.equal(passport.isGoldTrimActive(),true,'defaults active at 8/8');

 // Toggle off and verify persistence across reload.
 assert.equal(passport.setGoldTrim(false),false);
 assert.equal(storage.getItem(KEYS.goldTrim),'0');
 assert.equal(passport.isGoldTrimActive(),false);
 passport.reload();
 assert.equal(passport.isGoldTrimActive(),false);

 // Toggle back on.
 assert.equal(passport.setGoldTrim(true),true);
 assert.equal(storage.getItem(KEYS.goldTrim),'1');
 assert.equal(passport.isGoldTrimActive(),true)
});

test('lunarPitch submits moon_six and moon_streak to api.passport on landing',()=>{
 const {site,height,fieldY}=surveyTerrain('luna');
 const rig=new T.Group();
 const kit={
   box(){},tube(){},weld(){const m=new T.Group();rig.add(m);return m},
   rig,gold:0xce8735,white:0xece5cc,black:0x1b202b,alloy:0x9da3a8
 };
 const pitch=lunarPitch(T,kit,site,fieldY,height);
 const storage=memoryStorage();
 const celebrations=[];
 const api={
   storage,reduced:false,
   foley(){},
   note(){}
 };
 api.passport=createPassport(api,{onCelebrate:e=>celebrations.push(e)});
 const camera=new T.PerspectiveCamera(60,16/9,.1,2000);
 const game=pitch.begin(api,camera,()=>{});

 // Face and dead-centre middle the ball.
 game.act();
 for(let i=0;i<117;i++)game.step(1/60,i/60);
 game.act();
 for(let i=0;i<600&&game.playing;i++)game.step(1/30,2+i/30);

 const sum=api.passport.summary();
 const sixTrack=sum.tracks.find(t=>t.id==='moon_six');
 const streakTrack=sum.tracks.find(t=>t.id==='moon_streak');
 assert.ok(sixTrack.value>=540,'middled lunar shot reaches Gold carry: '+sixTrack.value);
 assert.equal(sixTrack.tier,3);
 assert.equal(streakTrack.value,1);
 assert.equal(celebrations.length,1,'single Gold medal celebration fires cleanly');
 assert.equal(celebrations[0].trackId,'moon_six')
});

test('valleyPack restoreCrafted auto-seeds from inventory stock, dropped bags and saved list',()=>{
 const stock=Array(STOCK_LENGTH).fill(0);
 stock[2]=4;
 stock[EXTRA.chime]=1;
 stock[1]=12; // Raw dirt/grass block, not a crafted recipe product.
 const bags=[{x:0,y:6,z:0,loot:[[EXTRA.lantern,2],[B.bat,1]]}];
 const storage=memoryStorage({
   [KEYS.valleyInventory]:JSON.stringify({stock,slots:Array(36).fill(0),active:0,bags}),
   [KEYS.crafted]:JSON.stringify([B.bench,2,999])
 });
 const crafted=restoreCrafted({storage});
 assert.deepEqual(crafted,[2,B.bench,B.bat,EXTRA.lantern,EXTRA.chime]);
 assert.deepEqual(seedCraftedIds(storage),crafted)
});

test('showMedalToast safely falls back in DOM-free environments and Passport files have zero banned dashes or middle dots',()=>{
 const noted=[];
 assert.equal(showMedalToast({note:(m,s)=>noted.push({m,s})},{kind:'medal',newTier:3,message:'Gold medal in Moon Cricket: Longest Six. 604 m.'}),true);
 assert.equal(noted.length,1);
 assert.equal(noted[0].s,3.8);

 const dir=import.meta.dirname;
 const passportFiles=['passport.js','passportView.js','passport.css'];
 for(const file of passportFiles){
   const text=fs.readFileSync(path.join(dir,file),'utf8');
   assert.doesNotMatch(text,/[\u2012\u2013\u2014\u2015]/,file+' contains a banned dash');
   assert.doesNotMatch(text,/\u00b7/,file+' contains an inline middle dot');
   assert.doesNotMatch(text,/\bapi\.beep\b/,file+' calls api.beep')
 }
 for(const file of ['lunarPitch.js','valleyPack.js']){
   const text=fs.readFileSync(path.join(dir,file),'utf8');
   assert.doesNotMatch(text,/[\u2012\u2013\u2014\u2015]/,file+' contains a banned dash');
   assert.doesNotMatch(text,/\bapi\.beep\b/,file+' calls api.beep')
 }
 assert.doesNotMatch(ALBA_POSTSCRIPT.body,/[\u2012\u2013\u2014\u2015\u00b7]/);
 assert.equal(DEFAULT_TAPES.length,8)
});

test('keepsakes adapter normalizes world names, forwards silent setGoldTrim, and avoids duplicate 8/8 chime',()=>{
 const storage=memoryStorage();
 const trimCalls=[],celebrations=[];
 const found=new Set();
 const fakeKeepsakes={
   has:id=>found.has(id),
   list:()=>DEFAULT_TAPES.map(t=>({id:t.id,number:t.number,hub:t.hub,world:t.hubName,title:t.title,clue:t.clue,note:t.note,found:found.has(t.id)})),
   setGoldTrim:(on,opts)=>trimCalls.push({on,opts})
 };
 const passport=createPassport({storage,foley(){}},{keepsakes:fakeKeepsakes,onCelebrate:e=>celebrations.push(e)});
 for(const t of DEFAULT_TAPES)found.add(t.id);
 // When keepsakes.collect already handles the 8/8 celebration, goldUnlocked:true suppresses duplicate toast while awarding Gold.
 const res=passport.submit('secrets_tapes',8,{goldUnlocked:true});
 assert.equal(res.tier,3);
 assert.equal(res.newTier,3);
 assert.equal(celebrations.length,0);
 const sum=passport.summary();
 assert.equal(sum.tapes[0].hubName,'Arrakis');
 assert.equal(sum.goldUnlocked,true);
 passport.setGoldTrim(false);
 assert.deepEqual(trimCalls,[{on:false,opts:{silent:true}}]);

 // Verify Audit P2.5 mobile hotbar CSS in valleyPack.js enforces 44px touch height with square swatches.
 const vp=fs.readFileSync(path.join(import.meta.dirname,'valleyPack.js'),'utf8');
 assert.match(vp,/\.valley-belt button\{width:clamp\(28px,9\.6cqw,46px\);aspect-ratio:auto;min-height:44px/);
 assert.match(vp,/\.valley-belt canvas\{width:84%;height:auto;aspect-ratio:1\}/)
});
