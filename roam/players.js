// A pre-profile save stays with Guest until the player chooses it.
// Later players have their own world edits, items, best lap and story.
export function players($){
 const directory='km.elsewhere.players.v1',story='km.elsewhere.v1';
 const field=$('#traveller'),caption=$('#saved'),action=$('#start span');
 let names=[],active=0,available=true;
 const fallback=new Map();
 const read=k=>{if(!available&&fallback.has(k))return fallback.get(k);
   try{return localStorage.getItem(k)}catch{available=false;return fallback.get(k)??null}};
 const write=(k,v)=>{fallback.set(k,v);try{localStorage.setItem(k,v)}catch{available=false}};
 function list(k){
   try{const rows=JSON.parse(read(k));if(Array.isArray(rows))return rows.filter(v=>typeof v==='string')}catch{}
   return []
 }
 const key=(k,i=active)=>i?'km.player.'+i+'.'+k:k;
 const storage={getItem:k=>read(key(k)),setItem:(k,v)=>write(key(k),String(v))};
 names=list(directory);
 if(!names.length&&(read(story)||read('km.valley.pack')||read('km.valley.v1')))names.push('Guest');
 const last=Number(read(directory+'.active'));
 if(names[last]){active=last;field.value=names[last]}
 for(const name of names){
   const option=document.createElement('option');option.value=name;$('#players').append(option)
 }
 const clean=()=>field.value.trim().replace(/\s+/g,' ').normalize('NFC')||'Guest';
 const index=()=>names.findIndex(v=>v.toLocaleLowerCase()===clean().toLocaleLowerCase());
 function history(i){return new Set(list(key(story,i)))}
 function status(){
   const i=index(),progress=history(i<0?names.length:i);
   action.textContent=progress.has('dunes')?'Continue':'Start playing';
   caption.textContent=!available?'This browser can’t save your progress.':progress.has('answer')?'You found the answer on Alba.':progress.has('coordinates')?'Your letter is waiting on Alba.':progress.has('dunes')?'Your stamps are saved on this device.':field.value.trim()?'New journey on this device.':'Leave blank to play as Guest.'
 }
 field.oninput=status;field.onfocus=()=>field.select();
 function select(){
   let i=index();
   if(i<0){i=names.push(clean())-1;write(directory,JSON.stringify(names))}
   write(directory+'.active',String(i));
   const changed=i!==active;active=i;
   return changed
 }
 status();
 return {storage,select,key,get name(){return names[active]||'Guest'},load:()=>history(active),save:items=>storage.setItem(story,JSON.stringify([...new Set([...history(active),...items])])),status}
}
