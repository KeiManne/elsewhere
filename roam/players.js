// A pre-profile save stays with Guest until the player chooses it.
// Later players have their own world edits, items, best lap and story.
export function players($){
 const directory='km.elsewhere.players.v1',story='km.elsewhere.v1';
 const field=$('#traveller'),caption=$('#saved'),action=$('#start span');
 let active=0,available=true;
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
 function status(){
   refresh();
   const i=index(),progress=i<0?new Set():history(i);
   action.textContent=progress.has('dunes')?'Continue':'Start playing';
   caption.textContent=!saved()?'This browser can’t save your progress.':progress.has('answer')?'You found the answer on Alba.':progress.has('coordinates')?'Your letter is waiting on Alba.':progress.has('dunes')?'Your stamps are saved on this device.':field.value.trim()?'New journey on this device.':'Leave blank to play as Guest.'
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
 return {storage,select,key,saved,get transient(){return transient()},get name(){return names[active]||'Guest'},load:()=>history(active),save:items=>storage.setItem(story,JSON.stringify([...new Set([...history(active),...items])])),status}
}
