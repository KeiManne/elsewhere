import {cues as foleyCues} from './foley.js';
import {allRecipes} from './valleyCraft.js';
import {openPassport,showMedalToast} from './passportView.js';

export const MEDAL_NAMES=Object.freeze(['None','Bronze','Silver','Gold']);
export const TOTAL_RECIPES=allRecipes.length;
export const TOTAL_TAPES=8;

export const KEYS=Object.freeze({
 medals:'km.passport.medals.v1',
 records:'km.passport.records.v1',
 goldTrim:'km.skiff.gold.v1',
 tapes:'km.tapes.v1',
 crafted:'km.vale.crafted.v1',
 vaultRun:'km.vale.vaultRun.v1',
 vaultPowered:'km.vale.vault',
 valleyInventory:'km.valley.inventory.v2',
 valleyPlanks:'km.vale.planks',
 saltSplits:'km.salt.splits.v1',
 saltRace:'km.salt.harbour',
 gymSpar:'integr8.hits',
 gymStreak:'km.gym.streak.v1',
 moonSix:'km.sol.oval.v1',
 moonStreak:'km.sol.oval.bestStreak.v1',
 sunjack:'km.arcade.sunjack.v1',
 orbit:'km.arcade.orbit.v1',
 saucers:'km.arcade.saucers.streak.v1'
});

const CRAFTABLE_IDS=new Set(allRecipes.map(r=>r.product));

export const ALBA_POSTSCRIPT=Object.freeze({
 heading:'Postscript from Alba',
 body:'You found all eight reels. Most travellers only chase the loud landmarks and miss the quiet corners where people actually leave their voices behind. I had the dockyard brush gold leaf across the skiff trim while you were out on the ice. It catches the desert sun properly now, and you can spot it from half a crater away. Keep flying well.'
});

export const DEFAULT_TAPES=Object.freeze([
 Object.freeze({
   id:'arrakis',number:1,hub:'dunes',hubName:'Arrakis',
   title:'Tape 01: Red Steps Condenser',
   clue:'Arrakis, Red Steps. Check the shade behind the west condenser pipes.',
   note:'Ama taped forty minutes of desert wind to prove the west valve was whistling. Halfway through side A she gives up on the pipe and starts dictating a mango chutney recipe. Stilgar interrupts twice to ask if the salt is weighed or guessed.'
 }),
 Object.freeze({
   id:'nami',number:2,hub:'city',hubName:'Port Nami',
   title:'Tape 02: Chiefs Late Set',
   clue:'Port Nami, Ocean Drive. Look near the south corner kerb outside Chiefs.',
   note:'Recorded from the pavement outside Chiefs at 1:14 am with the doors propped open on a milk crate. You can hear Ren counting in the tenor solo, a taxi braking too late on wet asphalt, and somebody dropping a pocket full of Mox\'s tokens into the gutter.'
 }),
 Object.freeze({
   id:'salt',number:3,hub:'circuit',hubName:'Salt Circuit',
   title:'Tape 03: Harbour Pit Wall',
   clue:'Salt Circuit, Salt Gallery. Hug the bright outer lane along the stone columns.',
   note:'A pit-wall voice memo from the track surveyor testing the express ferry ramp. The first lap sounds calm and scientific. On lap two he forgets to lift before the gold jump, yells one clean Melbourne swear word, and still beats his own sector split by half a second.'
 }),
 Object.freeze({
   id:'vale',number:4,hub:'valley',hubName:'Blossom Vale',
   title:'Tape 04: Skylight Rain',
   clue:'Blossom Vale, Tea House. Look up toward the skylight timber ledge.',
   note:'Yui left a pocket recorder beside the tea house skylight during a spring storm. Between the rain on the glass and two cedar chimes knocking together in the draught, she notes that anyone who climbs onto the roof just to check a glint has the exact right temperament for the deep mine.'
 }),
 Object.freeze({
   id:'melbourne',number:5,hub:'melbourne',hubName:'Melbourne',
   title:'Tape 05: Little Bourke Gate',
   clue:'Melbourne, Chinatown. Check the footpath just east of the red gate plinth.',
   note:'Tram 86 rattles past Swanston Street while two cooks argue over whether the chilli oil needs another minute on the heat. At the end of the tape a magpie lands on the red gate roof and mimics the pedestrian crossing clicker so accurately that three people step off the kerb early.'
 }),
 Object.freeze({
   id:'nyc',number:6,hub:'nyc',hubName:'Times Square',
   title:'Tape 06: Lyrebird Sleeve Note',
   clue:'Times Square, The Lyrebird. Check the pavement beside the north showcase window.',
   note:'Pressed onto a recycled demo cassette by the night clerk at The Lyrebird. He lists five records worth crossing an ocean to hear in person, then admits the best track in the shop is still the sound of Broadway rain hitting the neon awning at midnight.'
 }),
 Object.freeze({
   id:'liner',number:7,hub:'liner',hubName:'Death Star',
   title:'Tape 07: Bay Two Night Shift',
   clue:'Death Star, Hangar Deck. Walk into empty Bay 02 under the Night Shift strip.',
   note:'Shuttle 02\'s flight log addendum, left wedged beside the bulkhead lights. The pilot confirms the drive core is spotless, the postbags are sorted, and the sole reason the ship is four hours overdue is that Chiefs finally put the baked snapper back on the board.'
 }),
 Object.freeze({
   id:'vesper',number:8,hub:'moon',hubName:'Vesper Ice Shelf',
   title:'Tape 08: Vesper Dish Log',
   clue:'Vesper Ice Shelf. Follow the weather dish sightline west into the cold.',
   note:'Day 841, recorded before the desk blew away. The anemometer hums a steady D major against the blue seracs while the observer reads off wind chill figures and notes that a skiff painted in warm metal is much easier to spot from orbit than plain red.'
 })
]);

const DEFAULT_TAPE_MAP=new Map(DEFAULT_TAPES.map(t=>[t.id,t]));

// Twelve mastery tracks across the six activity families (36 medals total).
// Moon Cricket carry thresholds (220 / 400 / 540 m) match the reconciled
// Tranquillity Oval physics ceiling (~606 m on dead-centre contact).
export const TRACKS=Object.freeze([
 Object.freeze({
   id:'salt_lap',group:'Salt Circuit',hub:'circuit',destination:'circuit',
   title:'Salt Circuit: Best Lap',shortTitle:'Best Lap',
   subtitle:'Fastest clean lap around the harbour ring.',
   direction:'lower',unit:'time',storageKey:KEYS.saltSplits,
   thresholds:Object.freeze([34.0,30.5,27.5])
 }),
 Object.freeze({
   id:'salt_race',group:'Salt Circuit',hub:'circuit',destination:'circuit',
   title:'Salt Circuit: Two-Lap Race',shortTitle:'Two-Lap Race',
   subtitle:'Standing start to chequered flag across both laps.',
   direction:'lower',unit:'time',storageKey:KEYS.saltRace,
   thresholds:Object.freeze([70.0,63.0,57.5])
 }),
 Object.freeze({
   id:'gym_spar',group:'Integr8 MMA',hub:'gym',destination:'gym',
   title:'Integr8 MMA: Thirty-Second Spar',shortTitle:'Thirty-Second Spar',
   subtitle:'Clean shots landed on Phil before the bell.',
   direction:'higher',unit:'hits',storageKey:KEYS.gymSpar,
   thresholds:Object.freeze([12,22,32])
 }),
 Object.freeze({
   id:'gym_streak',group:'Integr8 MMA',hub:'gym',destination:'gym',
   title:'Integr8 MMA: Counter Streak',shortTitle:'Counter Streak',
   subtitle:'Consecutive hits landed without eating an unblocked punch.',
   direction:'higher',unit:'streak',storageKey:KEYS.gymStreak,
   thresholds:Object.freeze([5,10,16])
 }),
 Object.freeze({
   id:'moon_six',group:'Moon Cricket',hub:'moon',destination:'dunes',
   title:'Moon Cricket: Longest Six',shortTitle:'Longest Six',
   subtitle:'Longest carry measured from Tranquillity Oval.',
   direction:'higher',unit:'metres',storageKey:KEYS.moonSix,
   thresholds:Object.freeze([220,400,540])
 }),
 Object.freeze({
   id:'moon_streak',group:'Moon Cricket',hub:'moon',destination:'dunes',
   title:'Moon Cricket: Boundary Streak',shortTitle:'Boundary Streak',
   subtitle:'Straight sixes cleared past twenty-nine metres.',
   direction:'higher',unit:'sixes',storageKey:KEYS.moonStreak,
   thresholds:Object.freeze([3,6,10])
 }),
 Object.freeze({
   id:'vale_craft',group:'Blossom Vale',hub:'valley',destination:'valley',
   title:'Blossom Vale: Workshop Catalogue',shortTitle:'Workshop Catalogue',
   subtitle:'Distinct tools, lanterns, chimes, and blocks crafted.',
   direction:'higher',unit:'recipes',storageKey:KEYS.crafted,
   thresholds:Object.freeze([4,10,16])
 }),
 Object.freeze({
   id:'vale_vault',group:'Blossom Vale',hub:'valley',destination:'valley',
   title:'Blossom Vale: Crystal Vault Run',shortTitle:'Crystal Vault Run',
   subtitle:'West mine mouth to the deep vault terminal with no village lift.',
   direction:'lower',unit:'time',storageKey:KEYS.vaultRun,
   thresholds:Object.freeze([180,115,85])
 }),
 Object.freeze({
   id:'arcade_sunjack',group:'Arcades',hub:'city',destination:'beach',
   title:'Sunjack: Mox\'s Table',shortTitle:'Sunjack',
   subtitle:'Highest banked streak against Mox on Ocean Drive.',
   direction:'higher',unit:'points',storageKey:KEYS.sunjack,
   thresholds:Object.freeze([1200,3500,7500])
 }),
 Object.freeze({
   id:'arcade_orbit',group:'Arcades',hub:'city',destination:'city',
   title:'Low Orbit: Overdrive',shortTitle:'Low Orbit',
   subtitle:'Highest ring score before your thruster clock hits zero.',
   direction:'higher',unit:'points',storageKey:KEYS.orbit,
   thresholds:Object.freeze([1000,2800,5500])
 }),
 Object.freeze({
   id:'arcade_saucers',group:'Arcades',hub:'liner',destination:'liner',
   title:'Last Saucer: Crew Quarters',shortTitle:'Last Saucer',
   subtitle:'Consecutive rounds won against Pax under the shot clock.',
   direction:'higher',unit:'wins',storageKey:KEYS.saucers,
   thresholds:Object.freeze([1,3,5])
 }),
 Object.freeze({
   id:'secrets_tapes',group:'World Secrets',hub:'dunes',destination:null,
   title:'World Secrets: Lost Tapes',shortTitle:'Lost Tapes',
   subtitle:'Pocket reels hidden across all eight worlds.',
   direction:'higher',unit:'tapes',storageKey:KEYS.tapes,
   thresholds:Object.freeze([3,6,8])
 })
]);

export const TOTAL_MEDALS=TRACKS.length*3;

const TRACK_MAP=new Map(TRACKS.map(t=>[t.id,t]));
const SCALAR_KEYS=new Set([
 'salt_race','gym_spar','gym_streak','moon_six','moon_streak',
 'vale_vault','arcade_sunjack','arcade_orbit','arcade_saucers'
]);
const COLLECTION_TRACKS=new Set(['vale_craft','secrets_tapes']);
const STREAK_TRACKS=new Set(['gym_streak','moon_streak']);

export function getTrack(trackOrId){
 if(!trackOrId)return null;
 if(typeof trackOrId==='string')return TRACK_MAP.get(trackOrId)||null;
 if(typeof trackOrId==='object'&&trackOrId.id)return TRACK_MAP.get(trackOrId.id)||trackOrId;
 return null
}

function fmtInt(n){
 return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',')
}

function fmtTime(seconds){
 const cs=Math.round(seconds*100);
 if(cs>=6000){
   const mins=Math.floor(cs/6000);
   const secs=Math.floor((cs%6000)/100);
   const frac=cs%100;
   return mins+':'+String(secs).padStart(2,'0')+'.'+String(frac).padStart(2,'0')
 }
 return (cs/100).toFixed(2)+' s'
}

export function evaluateTier(trackOrId,value,meta={}){
 const track=getTrack(trackOrId);
 if(!track)return 0;
 const [bronze,silver,gold]=track.thresholds;
 const hasNumber=typeof value==='number'&&Number.isFinite(value);
 if(track.direction==='lower'){
   let tier=0;
   if(hasNumber&&value>0){
     if(value<=gold)tier=3;
     else if(value<=silver)tier=2;
     else if(value<=bronze)tier=1
   }
   if(track.id==='vale_vault'&&meta?.vaultPowered&&tier<1)tier=1;
   return tier
 }
 if(!hasNumber||value<0)return 0;
 if(value>=gold)return 3;
 if(value>=silver)return 2;
 if(value>=bronze)return 1;
 return 0
}

export function formatTrackValue(trackOrId,value,meta={}){
 const track=getTrack(trackOrId);
 if(!track)return 'No mark set yet';
 const hasNumber=typeof value==='number'&&Number.isFinite(value);
 if(track.id==='vale_vault'&&(!hasNumber||value<=0)){
   return meta?.vaultPowered?'Vault lit':'No mark set yet'
 }
 if(!hasNumber||(track.direction==='lower'&&value<=0))return 'No mark set yet';
 const n=Math.round(value);
 switch(track.unit){
   case 'time':return fmtTime(value);
   case 'metres':return n+' m';
   case 'hits':return n+(n===1?' hit':' hits');
   case 'streak':return n+' in a row';
   case 'sixes':return n+(n===1?' six':' sixes');
   case 'recipes':return n+' / '+TOTAL_RECIPES;
   case 'points':return fmtInt(n)+' pts';
   case 'wins':return n+(n===1?' win':' wins');
   case 'tapes':return n+' / '+TOTAL_TAPES;
   default:return String(value)
 }
}

function nextTierInfo(track,tier){
 if(tier>=3)return null;
 const next=tier+1;
 const threshold=track.thresholds[next-1];
 const formatted=formatTrackValue(track,threshold);
 const name=MEDAL_NAMES[next];
 return {tier:next,name,threshold,formatted,hint:name+' at '+formatted}
}

function readJson(storage,key){
 try{
   const raw=storage?.getItem?.(key);
   return raw?JSON.parse(raw):null
 }catch{return null}
}

function writeJson(storage,key,value){
 try{storage?.setItem?.(key,JSON.stringify(value))}catch{}
}

function readPositiveNumber(storage,key){
 try{
   const raw=storage?.getItem?.(key);
   if(raw==null||raw==='')return null;
   const n=Number(raw);
   return Number.isFinite(n)&&n>0?n:null
 }catch{return null}
}

function readSaltLapSeconds(storage){
 const data=readJson(storage,KEYS.saltSplits);
 if(!data||!Array.isArray(data.rows)||!data.rows.length)return null;
 const last=data.rows[data.rows.length-1];
 const ms=Array.isArray(last)?Number(last[0]):NaN;
 return Number.isFinite(ms)&&ms>0?ms/1000:null
}

export function seedCraftedIds(storage){
 const seen=new Set();
 const saved=readJson(storage,KEYS.crafted);
 if(Array.isArray(saved)){
   for(const id of saved)if(Number.isInteger(id)&&CRAFTABLE_IDS.has(id))seen.add(id)
 }
 const inv=readJson(storage,KEYS.valleyInventory);
 if(inv&&Array.isArray(inv.stock)){
   for(const id of CRAFTABLE_IDS){
     const q=inv.stock[id];
     if(Number.isSafeInteger(q)&&q>0)seen.add(id)
   }
 }
 if(inv&&Array.isArray(inv.bags)){
   for(const bag of inv.bags){
     if(!Array.isArray(bag?.loot))continue;
     for(const item of bag.loot){
       if(Array.isArray(item)&&CRAFTABLE_IDS.has(item[0])&&Number.isSafeInteger(item[1])&&item[1]>0){
         seen.add(item[0])
       }
     }
   }
 }
 try{if(storage?.getItem?.(KEYS.valleyPlanks)==='1')seen.add(2)}catch{}
 return [...seen].sort((a,b)=>a-b)
}

function readTapeIdsFromStorage(storage){
 const raw=readJson(storage,KEYS.tapes);
 if(!Array.isArray(raw))return [];
 const out=new Set();
 for(const id of raw)if(typeof id==='string'&&DEFAULT_TAPE_MAP.has(id))out.add(id);
 return [...out]
}

function isBetterValue(track,candidate,current){
 if(candidate==null||!Number.isFinite(candidate))return false;
 if(track.direction==='lower'){
   if(candidate<=0)return false;
   return current==null||candidate<current-1e-6
 }
 if(candidate<=0)return false;
 return current==null||candidate>current
}

function pickBetter(track,a,b){
 const validA=typeof a==='number'&&Number.isFinite(a)&&a>0;
 const validB=typeof b==='number'&&Number.isFinite(b)&&b>0;
 if(!validA&&!validB)return null;
 if(!validA)return b;
 if(!validB)return a;
 return track.direction==='lower'?Math.min(a,b):Math.max(a,b)
}

export function createPassport(api={},options={}){
 const {keepsakes:keepsakesOpt,onCelebrate,onOpen,hasCue}=options;
 const getStorage=()=>api?.storage||null;
 const getKeepsakes=()=>keepsakesOpt||api?.keepsakes||null;

 let awarded={};
 let bestByTrack={};
 let vaultPowered=false;

 function cueAvailable(name){
   if(name==='stamp')return true;
   if(typeof hasCue==='function')return Boolean(hasCue(name));
   return Object.prototype.hasOwnProperty.call(foleyCues,name)
 }

 function playCue(cue,strength){
   if(typeof api?.foley!=='function')return null;
   const resolved=cueAvailable(cue)?cue:'stamp';
   api.foley(resolved,strength);
   return resolved
 }

 function readTapes(){
   const storage=getStorage();
   const ks=getKeepsakes();
   const storedIds=new Set(readTapeIdsFromStorage(storage));
   if(ks&&typeof ks.list==='function'){
     const listed=ks.list();
     if(Array.isArray(listed)&&listed.length){
       return listed.map((item,idx)=>{
         const fallback=DEFAULT_TAPE_MAP.get(item.id)||{};
         const found=Boolean(
           item.found??item.collected??(typeof ks.has==='function'?ks.has(item.id):storedIds.has(item.id))
         );
         return {
           id:item.id,
           number:item.number??fallback.number??(idx+1),
           hub:item.hub??fallback.hub??'dunes',
           hubName:item.hubName??item.world??fallback.hubName??'',
           title:item.title??item.name??fallback.title??('Tape '+String(idx+1).padStart(2,'0')),
           clue:item.clue??item.hint??fallback.clue??'',
           note:item.note??item.lore??item.copy??fallback.note??'',
           found
         }
       })
     }
   }
   return DEFAULT_TAPES.map(t=>({
     ...t,
     found:typeof ks?.has==='function'?Boolean(ks.has(t.id)):storedIds.has(t.id)
   }))
 }

 function readLegacyValue(track,storage,tapes){
   switch(track.id){
     case 'salt_lap':return readSaltLapSeconds(storage);
     case 'salt_race':return readPositiveNumber(storage,KEYS.saltRace);
     case 'gym_spar':return readPositiveNumber(storage,KEYS.gymSpar);
     case 'gym_streak':return readPositiveNumber(storage,KEYS.gymStreak);
     case 'moon_six':return readPositiveNumber(storage,KEYS.moonSix);
     case 'moon_streak':return readPositiveNumber(storage,KEYS.moonStreak);
     case 'vale_craft':{
       const count=seedCraftedIds(storage).length;
       return count>0?count:null
     }
     case 'vale_vault':return readPositiveNumber(storage,KEYS.vaultRun);
     case 'arcade_sunjack':return readPositiveNumber(storage,KEYS.sunjack);
     case 'arcade_orbit':return readPositiveNumber(storage,KEYS.orbit);
     case 'arcade_saucers':return readPositiveNumber(storage,KEYS.saucers);
     case 'secrets_tapes':{
       const count=tapes.filter(t=>t.found).length;
       return count>0?count:null
     }
     default:return null
   }
 }

 function isVaultPowered(storage){
   try{return vaultPowered||storage?.getItem?.(KEYS.vaultPowered)==='1'}catch{return vaultPowered}
 }

 function persistAwarded(){
   writeJson(getStorage(),KEYS.medals,awarded)
 }

 function persistRecords(){
   writeJson(getStorage(),KEYS.records,bestByTrack)
 }

 function syncScalarKey(track,value){
   if(!SCALAR_KEYS.has(track.id))return;
   const storage=getStorage();
   if(!storage?.setItem)return;
   const existing=readPositiveNumber(storage,track.storageKey);
   if(isBetterValue(track,value,existing)){
     const raw=track.unit==='time'?String(Math.round(value*1000)/1000):String(Math.round(value));
     try{storage.setItem(track.storageKey,raw)}catch{}
   }
 }

 // Load state from the active profile's storage and migrate any legacy
 // records into awarded tiers so returning players keep earned medals
 // without re-firing old celebration toasts.
 function reload(){
   const storage=getStorage();
   const savedMedals=readJson(storage,KEYS.medals);
   const savedRecords=readJson(storage,KEYS.records);
   awarded={};
   bestByTrack={};
   vaultPowered=false;
   try{vaultPowered=storage?.getItem?.(KEYS.vaultPowered)==='1'}catch{}

   if(savedMedals&&typeof savedMedals==='object'&&!Array.isArray(savedMedals)){
     for(const track of TRACKS){
       const t=Number(savedMedals[track.id]);
       if(Number.isInteger(t)&&t>=0&&t<=3)awarded[track.id]=t
     }
   }
   const tapes=readTapes();
   let migratedMedals=false;
   for(const track of TRACKS){
     const legacy=readLegacyValue(track,storage,tapes);
     const stored=savedRecords&&typeof savedRecords==='object'?Number(savedRecords[track.id]):NaN;
     const best=pickBetter(track,legacy,Number.isFinite(stored)&&stored>0?stored:null);
     if(best!=null)bestByTrack[track.id]=best;
     const meta=track.id==='vale_vault'?{vaultPowered}:undefined;
     const tier=evaluateTier(track,best,meta);
     if(tier>(awarded[track.id]||0)){
       awarded[track.id]=tier;
       migratedMedals=true
     }
   }
   if(migratedMedals)persistAwarded();
   return summary()
 }

 function isGoldTrimActive(){
   const tapes=readTapes();
   const foundCount=tapes.filter(t=>t.found).length;
   if(foundCount<TOTAL_TAPES)return false;
   const storage=getStorage();
   try{return storage?.getItem?.(KEYS.goldTrim)!=='0'}catch{return true}
 }

 function setGoldTrim(enabled){
   const tapes=readTapes();
   const foundCount=tapes.filter(t=>t.found).length;
   if(foundCount<TOTAL_TAPES)return false;
   const on=Boolean(enabled);
   const storage=getStorage();
   try{storage?.setItem?.(KEYS.goldTrim,on?'1':'0')}catch{}
   const ks=getKeepsakes();
   if(typeof ks?.setGoldTrim==='function')ks.setGoldTrim(on,{silent:true});
   if(typeof api?.onGoldTrimChange==='function')api.onGoldTrimChange(on);
   return on
 }

 function summary(){
   const storage=getStorage();
   const tapes=readTapes();
   const tapesFound=tapes.filter(t=>t.found).length;
   const powered=isVaultPowered(storage);
   let earned=0,bronzeCount=0,silverCount=0,goldCount=0;
   const tracks=TRACKS.map(track=>{
     const live=readLegacyValue(track,storage,tapes);
     const value=pickBetter(track,bestByTrack[track.id]??null,live);
     const meta=track.id==='vale_vault'?{vaultPowered:powered}:undefined;
     const computedTier=evaluateTier(track,value,meta);
     const tier=Math.max(awarded[track.id]||0,computedTier);
     earned+=tier;
     if(tier>=1)bronzeCount++;
     if(tier>=2)silverCount++;
     if(tier>=3)goldCount++;
     return {
       id:track.id,
       group:track.group,
       hub:track.hub,
       destination:track.destination,
       title:track.title,
       shortTitle:track.shortTitle,
       subtitle:track.subtitle,
       direction:track.direction,
       unit:track.unit,
       thresholds:track.thresholds,
       tierTargets:track.thresholds.map(th=>formatTrackValue(track,th)),
       value,
       display:formatTrackValue(track,value,meta),
       tier,
       medalName:MEDAL_NAMES[tier],
       nextTier:nextTierInfo(track,tier),
       earnedCount:tier
     }
   });
   const goldUnlocked=tapesFound>=TOTAL_TAPES;
   return {
     earned,
     total:TOTAL_MEDALS,
     bronzeCount,
     silverCount,
     goldCount,
     tapesFound,
     tapesTotal:TOTAL_TAPES,
     tapes,
     goldUnlocked,
     goldActive:goldUnlocked&&isGoldTrimActive(),
     postscript:ALBA_POSTSCRIPT,
     tracks
   }
 }

 function submit(trackId,value,meta={}){
   const track=getTrack(trackId);
   if(!track){
     return {ok:false,trackId,value:null,prevBest:null,best:null,newBest:false,prevTier:0,tier:0,newTier:0,medalName:'None',display:'No mark set yet',message:'',cue:null}
   }
   const storage=getStorage();
   const powered=track.id==='vale_vault'&&(Boolean(meta?.vaultPowered)||isVaultPowered(storage));
   if(track.id==='vale_vault'&&meta?.vaultPowered)vaultPowered=true;
   const hasNumeric=typeof value==='number'&&Number.isFinite(value);
   const validInput=track.direction==='lower'?hasNumeric&&value>0:hasNumeric&&value>=0;
   const prevBest=bestByTrack[track.id]??null;
   const prevTier=awarded[track.id]||0;

   if(!validInput&&!(track.id==='vale_vault'&&powered)){
     return {
       ok:false,trackId:track.id,value:prevBest,prevBest,best:prevBest,
       newBest:false,prevTier,tier:prevTier,newTier:0,
       medalName:MEDAL_NAMES[prevTier],
       display:formatTrackValue(track,prevBest,{vaultPowered:powered}),
       message:'',cue:null
     }
   }

   const newBest=validInput?isBetterValue(track,value,prevBest):false;
   const best=newBest?value:prevBest;
   if(newBest){
     bestByTrack[track.id]=best;
     persistRecords();
     syncScalarKey(track,best)
   }

   const effectiveMeta=track.id==='vale_vault'?{...meta,vaultPowered:powered}:meta;
   const evaluatedTier=evaluateTier(track,best,effectiveMeta);
   const tier=Math.max(prevTier,evaluatedTier);
   const newTier=tier>prevTier?tier:0;
   if(newTier>0){
     awarded[track.id]=tier;
     persistAwarded()
   }

   const display=formatTrackValue(track,best,effectiveMeta);
   const nextInfo=nextTierInfo(track,tier);
   const shouldCelebratePB=newBest&&!newTier&&!COLLECTION_TRACKS.has(track.id)&&!(STREAK_TRACKS.has(track.id)&&prevBest==null&&best<2);

   let message='';
   let cue=null;
   const suppressCelebrate=Boolean(meta?.silent||(track.id==='secrets_tapes'&&meta?.goldUnlocked));
   if(!suppressCelebrate&&(newTier>0||shouldCelebratePB)){
     if(newTier>0){
       message=MEDAL_NAMES[newTier]+' medal in '+track.title+'. '+display+'.';
       cue=playCue(newTier===3?'medalGold':'medalBronze',newTier===3?.95:.84)
     }else{
       message='New personal best in '+track.title+'. '+display+'.'+(nextInfo?' '+nextInfo.hint+'.':'');
       cue=playCue('stamp',.72)
     }
     const event={
       kind:newTier>0?'medal':'pb',
       trackId:track.id,track,value:best,display,prevBest,newBest,
       prevTier,tier,newTier,medalName:MEDAL_NAMES[tier],nextTier:nextInfo,
       message,cue
     };
     if(typeof onCelebrate==='function')onCelebrate(event);
     else if(typeof document!=='undefined')showMedalToast(api,event);
     else api?.note?.(message,3.6)
   }

   return {
     ok:true,trackId:track.id,value:best,prevBest,best,newBest,
     prevTier,tier,newTier,medalName:MEDAL_NAMES[tier],
     display,nextTier:nextInfo,message,cue
   }
 }

 const instance={
   submit,
   summary,
   open(tab='medals'){
     const norm=tab==='tapes'?'tapes':'medals';
     if(typeof onOpen==='function')return onOpen(norm,instance);
     return openPassport(api,instance,norm)
   },
   setGoldTrim,
   isGoldTrimActive,
   reload
 };

 reload();
 return instance
}
