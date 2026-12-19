import {unpackMusic} from './portable.js';
import {places} from './places.js';

// Links open the artist or label's player. The mixer uses the room's
// recording from the build unless this profile has its own file.
const youtube='https://www.youtube.com/watch?v=';
const records=[
 ['dunes','Welcome to Arrakis',null,.17],
 ['orbit','Calm Open World Mix',null,.55],
 ['valley','Sweden · C418',youtube+'5w3rRFWzjcM',.21],
 ['circuit','Mario Kart Stadium · Nintendo Music','https://share.music.nintendo.com/en-US/US/officialPlaylists/7d8fb81d-6bab-43a0-87d4-fed64772f75d',.25],
 ['liner','The Death Star and the Stormtroopers · John Williams',null,.115],
 ['cantina','Cantina Band · John Williams',youtube+'EsvfptdFXf4',.24],
 ['lounge','Tenderly · Ben Webster',youtube+'rFK4wpShs5g',.23]
];
const title=id=>id==='orbit'?'Space flight':id==='cantina'?'Cantina':places[id==='lounge'?'jazz':id].name;
const volumeKey='km.music.volume';
const label=id=>'km.record.'+id;

function record(key,file){
 return new Promise((resolve,reject)=>{
   const req=indexedDB.open('elsewhere-records',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('files');
   req.onerror=req.onblocked=reject;
   req.onsuccess=()=>{
     const db=req.result;
     try{
       const tx=db.transaction('files',file===undefined?'readonly':'readwrite');
       const files=tx.objectStore('files');
       const op=file===undefined?files.get(key):file?files.put(file,key):files.delete(key);
       tx.onabort=()=>reject(tx.error);tx.oncomplete=()=>resolve(op.result)
     }catch(err){reject(err)}finally{db.close()}
   }
 })
}
async function store(key,file){
 try{await record(key,file)}
 catch(err){
   // Private WebKit databases can store bytes but reject Blob and File.
   if(!file||!['UnknownError','DataCloneError'].includes(err?.name))throw err;
   await record(key,{type:file.type,data:await file.arrayBuffer()})
 }
}
function playable(file){
 return new Promise(resolve=>{
   const audio=new Audio(),url=URL.createObjectURL(file);
   const timer=setTimeout(()=>done(false),8000);
   function done(ok){
     clearTimeout(timer);audio.onloadedmetadata=audio.onerror=null;
     audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);resolve(ok)
   }
   audio.onerror=()=>done(false);
   audio.onloadedmetadata=()=>done(audio.duration>0&&Number.isFinite(audio.duration));
   audio.preload='metadata';audio.src=url
 })
}

export function recordPlayer(profiles,setScore){
 const {storage}=profiles,temporary=new Map(),positions=new Map();
 let area,bed,active,generation=0,playing=false,pending=false,distance=1,level,error;
 // The trip picker sits on top of the desert. Leave the wind and engine
 // running, but don't fetch a song for a place the player may skip.
 let waiting=true;
 function setOut(){
   if(!waiting)return;
   waiting=false;
   if(pending)enter(area,bed)
 }
 const key=id=>profiles.key(label(id));
 const name=id=>temporary.has(key(id))?temporary.get(key(id))?.name:storage.getItem(label(id));
 function reload(){
   const n=Number(storage.getItem(volumeKey)??1);
   level=n>=0&&n<=1?n:1;
   mix()
 }
 const score=()=>playing||pending?0:level;
 function mix(){
   setScore(score());
   if(active){
     const {vol,depth}=active;
     vol.gain.setTargetAtTime(playing?depth*distance*level:0,vol.context.currentTime,area==='orbit'?.31:.06)
   }
 }
 function stop(){
   generation++;pending=playing=false;
   if(!active)return;
   const {audio,url,src,vol,slot}=active;
   if(audio.currentTime>0)positions.set(slot,audio.currentTime);
   clearTimeout(active.timer);audio.onerror=audio.onloadedmetadata=null;active=null;
   vol.gain.setTargetAtTime(0,vol.context.currentTime,.024);
   setTimeout(()=>{
     audio.pause();src.disconnect();vol.disconnect();
     audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url)
   },145)
 }
 async function enter(id,out){
   stop();area=id;bed=out;distance=1;error=null;
   const row=records.find(r=>r[0]===area);
   const custom=bed&&row&&name(id),track=SOUNDTRACK[id];
   if(id!=='dunes'||custom)waiting=false;
   pending=!!(bed&&row&&(custom||track)&&level);
   mix();
   if(!pending||waiting)return;
   const token=generation;
   const fail=()=>{
     if(token!==generation)return;
     stop();mix();error=id
   };
   try{
     const k=key(id);
     let file;
     if(custom){
       const saved=temporary.has(k)?temporary.get(k):await record(k).catch(err=>{
         if(!track)throw err;
         return null
       });
       if(token!==generation)return;
       file=saved?.data?new Blob([saved.data],{type:saved.type}):saved;
       if(saved===undefined)storage.setItem(label(id),'')
     }
     if(!file&&!track){pending=false;mix();return}
     const builtIn=!file;
     if(builtIn&&track.startsWith('data:')){
       file=await unpackMusic(track,()=>token===generation);
       if(token!==generation)return
     }
     // Stream long records into the same speech-ducked mix as the band.
     // Decoding a whole album into an AudioBuffer can exhaust a phone.
     const audio=new Audio(),ctx=bed.context,vol=ctx.createGain();
     vol.gain.value=0;
     const src=ctx.createMediaElementSource(audio),url=file&&URL.createObjectURL(file);
     active={audio,src,vol,url,depth:row[3],slot:k,timer:setTimeout(fail,8000)};
     if(id==='orbit'&&builtIn){
       // The first piano notes sit well below the louder passages. Lift the
       // recording and protect the loud sections before mixing in the hull.
       const range=ctx.createDynamicsCompressor();
       range.threshold.value=-19;range.knee.value=12;range.ratio.value=2.13;
       range.attack.value=.007;range.release.value=.48;
       src.connect(range);range.connect(vol)
     }else src.connect(vol);
     vol.connect(bed);audio.loop=true;audio.onerror=fail;
     const resume=positions.get(k);
     if(resume)audio.onloadedmetadata=()=>{if(resume<audio.duration)audio.currentTime=resume};
     audio.src=url||track;
     await audio.play();
     if(token===generation){clearTimeout(active.timer);pending=false;playing=true;mix()}
   }catch{fail()}
 }
 function volume(v){
   level=v;storage.setItem(volumeKey,v);
   if(!level||(!active&&!pending&&(name(area)||SOUNDTRACK[area])))enter(area,bed);
   else mix()
 }
 function stairs(amount){
   if(!active||area!=='lounge')return;
   const value=1-.76*Math.min(1,amount*1.28);
   if(Math.abs(distance-value)>.009){distance=value;mix()}
 }
 function thrust(speed,distress){
   if(!active||area!=='orbit')return;
   const k=distress?.24:1-.33*Math.min(1,Math.max(0,speed-9)/21);
   if(Math.abs(k-distance)>.022){distance=k;mix()}
 }
 function settings(page,back){
   const $=s=>document.querySelector('#inside '+s);
   page('Quick travel',`<div class="sleeve">
      <h2 id="heading">Music</h2>
      <label>Volume <input type="range" min="0" max="100" value="${Math.round(level*100)}"><output></output></label>
     </div>
     <p>You can choose your own music for each stop. Your files stay in this browser.</p>
     <div class="records"></div>
     ${Object.keys(SOUNDTRACK).length?'<p>The included recordings are licensed for Elsewhere. Players may not reuse them.</p>':''}
     <button class="back">← Quick travel</button>`,'soundtrack');
   const slider=$('input'),readout=$('output');
   const reflect=()=>{readout.textContent=slider.value+'%';slider.setAttribute('aria-valuetext',readout.textContent)};
   slider.oninput=()=>{volume(slider.value/100);reflect()};reflect();
   $('.back').onclick=back;
   for(const [id,track,href] of records){
     const row=document.createElement('section');
     row.dataset.record=id;
     const song=href?`<a href="${href}" target="_blank" rel="noopener noreferrer">${track} ↗</a>`:`<i>${track}</i>`;
     const included=!!SOUNDTRACK[id];
     row.innerHTML=`<div><h3>${title(id)}</h3>
       <span>${included?'':'<i>Suggestion · </i>'}${song}</span></div>
       <input type="file" accept="audio/*" hidden>
       <button class="choose"></button><button class="remove" aria-label="${included?'Restore the included music for':'Remove my file from'} ${title(id)}">${included?'Restore':'Remove'}</button>
       <output aria-live="polite"></output>`;
     $('.records').append(row);
     const [input,choose,remove,status]=row.querySelectorAll('input,button,output');
     function draw(){
       const file=name(id);
       row.querySelector('span').hidden=!!file;
       choose.textContent=file?'Replace':included?'Change':'Add file';
       choose.setAttribute('aria-label',choose.textContent+(file||included?' music for ':' for ')+title(id));
       remove.hidden=!file;
       const label=(file||'')+(temporary.get(key(id))?' · This visit only':'');
       status.textContent=[label,error===id?'Playback failed. Try another file.':''].filter(Boolean).join(' · ')
     }
     async function save(file){
       choose.disabled=remove.disabled=true;
       try{
         if(file&&!await playable(file)){
           status.textContent=(name(id)?'Kept '+name(id)+'. ':'')+'Can’t play this file. Try an MP3.';return
         }
         const k=key(id);
         if(profiles.transient)temporary.set(k,file);
         else try{
           await store(k,file);
           temporary.delete(k);storage.setItem(label(id),file?.name||'')
         }catch{
           if(!file&&storage.getItem(label(id))){status.textContent='Couldn’t remove the saved file. Try again.';return}
           temporary.set(k,file)
         }
         if(id===area)stop();
         positions.delete(k);
         if(id===area)await enter(area,bed);
         draw()
       }finally{choose.disabled=remove.disabled=false}
     }
     choose.onclick=()=>input.click();
     input.onchange=()=>{const file=input.files[0];input.value='';if(file)save(file)};
     remove.onclick=async()=>{await save(null);choose.focus()};
     draw()
   }
 }
 return {enter,setOut,stairs,thrust,settings,reload,get band(){return score()}}
}
