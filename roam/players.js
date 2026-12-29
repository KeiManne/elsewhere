// A pre-profile save stays with Guest until the player chooses it.
// Later players have their own world edits, items, best lap and story.
export const SPOT_KEY='km.spot.v1';
export const OUTDOOR_AREAS=new Set(['dunes','city','valley','melbourne','nyc','liner']);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const inRange=(n,lo,hi)=>finite(n)&&n>=lo&&n<=hi;

// Validate a persisted or freshly captured outdoor spot. Reject anything
// indoors, mid-race, mid-crash, out of bounds, or structurally corrupt.
export function validateSpot(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 if(raw.v!==1||typeof raw.id!=='string'||!OUTDOOR_AREAS.has(raw.id))return null;
 if(raw.caught||raw.locked||raw.airborne||raw.entering||raw.upstairs)return null;
 const savedAt=finite(raw.savedAt)&&raw.savedAt>0?Math.round(raw.savedAt):0;
 if(raw.id==='dunes'){
   if(!inRange(raw.x,-310,310)||!inRange(raw.z,-310,310)||!finite(raw.heading)||typeof raw.ride!=='boolean')return null;
   if(raw.crossed)return null;
   return {v:1,id:'dunes',x:raw.x,z:raw.z,heading:raw.heading,ride:raw.ride,savedAt}
 }
 if(raw.id==='city'){
   if(!inRange(raw.x,-45,80)||!inRange(raw.z,-75,70)||!finite(raw.yaw))return null;
   if(!Array.isArray(raw.cars)||raw.cars.length<1||raw.cars.length>32)return null;
   const cars=[];
   for(const entry of raw.cars){
     if(!Array.isArray(entry)||entry.length!==3||!inRange(entry[0],-45,80)||!inRange(entry[1],-75,70)||!finite(entry[2]))return null;
     cars.push([entry[0],entry[1],entry[2]])
   }
   if(!Number.isInteger(raw.seat)||raw.seat<-1||raw.seat>=cars.length)return null;
   const berth=raw.berth===0||raw.berth===1?raw.berth:0;
   const fare=!!raw.fare;
   let guest=null;
   if(fare&&raw.guest!=null){
     if(!Array.isArray(raw.guest)||raw.guest.length!==2||!inRange(raw.guest[0],-45,80)||!inRange(raw.guest[1],-75,70))return null;
     guest=[raw.guest[0],raw.guest[1]]
   }
   const side=raw.side===-1||raw.side===1?raw.side:undefined;
   return {v:1,id:'city',x:raw.x,z:raw.z,yaw:raw.yaw,berth,fare,guest,side,seat:raw.seat,cars,savedAt}
 }
 if(raw.id==='melbourne'){
   if(raw.stop!=null){
     const s=raw.stop;
     if(!s||typeof s!=='object'||Array.isArray(s))return null;
     if(!inRange(s.x,-500,500)||!inRange(s.z,-950,250)||!finite(s.yaw)||!inRange(s.pitch,-1.4,1.4))return null;
     const name=typeof s.name==='string'&&s.name.trim()?s.name.trim().slice(0,60):'Melbourne';
     return {v:1,id:'melbourne',stop:{x:s.x,z:s.z,yaw:s.yaw,pitch:s.pitch,name},savedAt}
   }
   return {v:1,id:'melbourne',savedAt}
 }
 return {v:1,id:raw.id,savedAt}
}

export function captureSpot(id,level,state={}){
 if(!level||!OUTDOOR_AREAS.has(id))return null;
 if(state.cover||state.busy||state.crossing||state.arcade||state.guide||state.film)return null;
 if(level.caught||level.locked||level.entering||level.airborne||level.upstairs||level.berthing)return null;
 const now=Date.now();
 if(id==='dunes'){
   if(level.soundArea&&level.soundArea!=='dunes')return null;
   const snap=level.snapshot?.();
   if(!snap||snap.crossed)return null;
   return validateSpot({v:1,id:'dunes',x:snap.x,z:snap.z,heading:snap.heading,ride:!!snap.ride,savedAt:now})
 }
 if(id==='city'){
   if(level.soundArea&&level.soundArea!=='city')return null;
   if(level.chart?.()?.hide)return null;
   const snap=level.snapshot?.();
   if(!snap)return null;
   return validateSpot({v:1,id:'city',x:snap.x,z:snap.z,yaw:snap.yaw,berth:snap.berth,fare:!!snap.fare,guest:snap.guest??null,side:snap.side,seat:snap.seat,cars:snap.cars,savedAt:now})
 }
 if(id==='melbourne'){
   if(level.wheel===null)return null;
   const c=level.chart?.();
   if(!c||c.hide)return null;
   let name='Melbourne';
   if(Array.isArray(c.points)&&c.points.length&&finite(c.x)&&finite(c.z)){
     let best=Infinity;
     for(const pt of c.points){
       if(!finite(pt.x)||!finite(pt.z)||!pt.name)continue;
       const d=Math.hypot(pt.x-c.x,pt.z-c.z);
       if(d<best){best=d;name=pt.name}
     }
     if(best>90)name='Melbourne'
   }
   return validateSpot({v:1,id:'melbourne',stop:{x:c.x,z:c.z,yaw:c.yaw??0,pitch:.02,name},savedAt:now})
 }
 if(id==='liner'){
   if(level.soundArea==='orbit'||level.chart?.()?.hide)return null;
   return validateSpot({v:1,id:'liner',savedAt:now})
 }
 if(id==='nyc'){
   if(level.chart?.()?.hide)return null;
   return validateSpot({v:1,id:'nyc',savedAt:now})
 }
 return validateSpot({v:1,id:'valley',savedAt:now})
}

// Convert a validated spot into the saved-state payload each world builder expects.
export function toSavedState(spot){
 const valid=validateSpot(spot);
 if(!valid)return undefined;
 if(valid.id==='dunes'){
   // buildDunes applies heading = walkYaw = saved.heading + PI for gate returns.
   // Offset by -PI so an outdoor resume faces the player's original direction.
   return {x:valid.x,z:valid.z,heading:valid.heading-Math.PI,ride:valid.ride}
 }
 if(valid.id==='city'){
   return {
     berth:valid.berth,x:valid.x,z:valid.z,yaw:valid.yaw,
     fare:valid.fare,guest:valid.guest?valid.guest.slice():null,
     side:valid.side,seat:valid.seat,cars:valid.cars.map(c=>c.slice())
   }
 }
 if(valid.id==='melbourne'&&valid.stop){
   return {stop:{...valid.stop}}
 }
 return undefined
}

export function loadSpot(storage){
 if(!storage)return null;
 try{
   const raw=storage.getItem(SPOT_KEY);
   if(!raw)return null;
   return validateSpot(JSON.parse(raw))
 }catch{return null}
}

export function saveSpot(storage,spot){
 const valid=validateSpot(spot);
 if(!storage||!valid)return false;
 try{storage.setItem(SPOT_KEY,JSON.stringify(valid));return true}catch{return false}
}

export function clearSpot(storage){
 if(!storage)return;
 try{storage.setItem(SPOT_KEY,'')}catch{}
}

export function players($){
 const directory='km.elsewhere.players.v1',story='km.elsewhere.v1';
 const field=$('#traveller'),caption=$('#saved'),action=$('#start span');
 let active=0,available=true;
 const listeners=[];
 // A full disk may only reject one large item. Don't freeze the other
 // keys at their last local value, another tab can still earn stamps.
 const fallback=new Map(),pending=new Set(),names=[];
 // A slot belongs to this name only after the directory write succeeds.
 // Otherwise another tab could claim the same number with a different name.
 const transient=()=>pending.has(directory);
 const disk=k=>{
   try{return localStorage.getItem(k)}catch{available=false;return fallback.get(k)??null}
 };
 const read=k=>transient()||pending.has(k)?fallback.get(k)??null:disk(k);
 const write=(k,v)=>{
   fallback.set(k,v);
   if(transient())return;
   try{localStorage.setItem(k,v);pending.delete(k)}catch{pending.add(k)}
 };
 const saved=()=>available&&!pending.size;
 function list(raw){
   try{const rows=JSON.parse(raw);if(Array.isArray(rows))return rows.filter(v=>typeof v==='string')}catch{}
   return []
 }
 const key=(k,i=active)=>i?'km.player.'+i+'.'+k:k;
 const storage={getItem:k=>read(key(k)),setItem:(k,v)=>write(key(k),String(v))};
 // The directory only grows. Re-read it at selection time in case
 // a second title screen claimed the next slot while we were open.
 function refresh(){
   const rows=list(read(directory));
   if(!rows.length&&(read(story)||read('km.valley.pack')||read('km.valley.v1')))rows.push('Guest');
   for(const name of rows.slice(names.length)){
     names.push(name);
     const option=document.createElement('option');option.value=name;$('#players').append(option)
   }
 }
 refresh();
 const last=Number(read(directory+'.active'));
 if(names[last]){active=last;field.value=names[last]}
 const clean=()=>field.value.trim().replace(/\s+/g,' ').normalize('NFC')||'Guest';
 const index=()=>names.findIndex(v=>v.toLocaleLowerCase()===clean().toLocaleLowerCase());
 function history(i){
   const k=key(story,i),items=new Set(list(read(k)));
   // Another tab may have saved a different stamp while our write was pending.
   if(pending.has(k)&&!transient())for(const id of list(disk(k)))items.add(id);
   return items
 }
 function spotForInput(){
   refresh();
   const i=index();
   if(i<0)return null;
   return loadSpot({getItem:k=>read(key(k,i))})
 }
 function status(){
   refresh();
   const i=index(),progress=i<0?new Set():history(i);
   action.textContent=progress.has('dunes')?'Continue':'Start playing';
   caption.textContent=!saved()?'This browser can’t save your progress.':progress.has('answer')?'You found the answer on Alba.':progress.has('coordinates')?'Your letter is waiting on Alba.':progress.has('dunes')?'Your stamps are saved on this device.':field.value.trim()?'New journey on this device.':'Leave blank to play as Guest.';
   for(const fn of listeners)fn(spotForInput(),progress)
 }
 field.oninput=status;field.onfocus=()=>field.select();
 function select(loaded){
   refresh();
   let i=index();
   if(i<0){i=names.push(clean())-1;write(directory,JSON.stringify(names))}
   write(directory+'.active',String(i));
   const changed=i!==active;active=i;
   if(changed||!loaded)return changed;
   const latest=history(i);
   return loaded.size!==latest.size||[...latest].some(k=>!loaded.has(k))
 }
 status();
 return {storage,select,key,saved,spotForInput,onStatus(fn){listeners.push(fn);fn(spotForInput(),index()<0?new Set():history(index()))},get transient(){return transient()},get name(){return names[active]||'Guest'},load:()=>history(active),save:items=>storage.setItem(story,JSON.stringify([...new Set([...history(active),...items])])),status}
}
