import sprites from './sfx/sprites.json' with {type:'json'};
import {bytes} from './portable.js';

const packs={},ends={};
for(const [pack,cuts] of Object.entries(sprites)){
 for(const [name,marks] of Object.entries(cuts)){
   packs[name]=pack;
   ends[pack]=Math.max(ends[pack]||0,marks.at(-2)+marks.at(-1))
 }
}

// Warm only the contacts and loops likely in the next room. Less common
// actions request their own bank on first use. Even with WebKit padding,
// each set, including the shared objects, fits in the decoded cache.
export const rooms={
 dunes:['ground','tools','action','weather'],house:['soles','tools','water'],
 city:['soles','tools','motor','river'],shop:['soles','deck','tools','water'],
 melbourne:['soles','tools','motor','river'],nyc:['soles','tools','motor','audience','water'],
 taqueria:['soles','tools','water'],penthouse:['soles','tools','motor','audience'],
 liner:['deck','tools','action','weather'],cantina:['deck','tools','water','audience'],
 valley:['wild','soles','tools','action'],gym:['deck','soles','tools','action'],
 circuit:['tools','action','motor','grid'],orbit:['tools','action','motor'],
 arcade:['tools','action','audience'],
 moon:['space','soles','tools','action'],ice:['space','tools','action','weather'],
 survey:['space','soles','tools','action'],sulphur:['space','ground','tools','action'],jazz:['soles','deck','tools','water'],
 pressing:['soles','deck','tools','water'],lounge:['soles','deck','tools','water']
};
// One decoder for the whole visit. Decoding through the playback context
// would silently upsample every mono sprite to the phone's hardware rate.
export function sampleBank(ctx,urls=SFX,budget=4*1024*1024){
 const decoded=new Map(),pending=new Map(),failed=new Map(),next={};
 let decoder,used=0,active=false;
 function trim(){
   for(const [id,entry] of decoded){
     if(used<=budget)break;
     if(entry.loops)continue;
     decoded.delete(id);used-=entry.size
   }
 }
 function read(id){
   const entry=decoded.get(id);
   if(entry){decoded.delete(id);decoded.set(id,entry)}
   return entry
 }
 async function decode(id,signal){
   const url=urls[id];
   let data;
   if(url.startsWith('data:')){
     // Also yield on the single-file build. The first step or button
     // press never pays for base64 decoding in its animation frame.
     await new Promise(resolve=>setTimeout(resolve,0));
     if(signal.aborted)return;
     data=bytes(url.slice(url.indexOf(',')+1)).buffer
   }else{
     const response=await fetch(url,{signal});
     if(!response.ok)throw Error('Missing sound bank');
     data=await response.arrayBuffer()
   }
   if(signal.aborted)return;
   decoder??=new OfflineAudioContext(1,1,24000);
   const buffer=await decoder.decodeAudioData(data);
   if(signal.aborted)return;
   // LAME's gapless length includes 55 ms of silence after the last cut.
   // WebKit returns whole MP3 frames, retaining one extra frame at the
   // front. Use decoded length, never a user-agent test.
   const extra=buffer.duration*1000-ends[id]-55;
   if(buffer.numberOfChannels!==1||extra< -2||extra>80)throw Error('Invalid sound bank');
   const entry={buffer,pad:extra>20?.024:0,size:4*buffer.length,loops:0};
   decoded.set(id,entry);used+=entry.size;trim();
   return entry
 }
 function request(id){
   if(!active||!urls[id]||failed.get(id)>Date.now())return;
   if(pending.has(id))return pending.get(id).promise;
   const request=new AbortController(),timer=setTimeout(()=>request.abort(),9000);
   const promise=decode(id,request.signal).catch(()=>{
     // Keep the immediate material sound on flaky connections. Don't
     // start a new request on every step.
     if(active&&pending.get(id)?.request===request)failed.set(id,Date.now()+30000)
   }).finally(()=>{
     clearTimeout(timer);
     if(pending.get(id)?.request===request)pending.delete(id)
   });
   pending.set(id,{promise,request});return promise
 }
 function warm(id){if(active)return read(id)||request(id)}
 function hit(name){
   const id=packs[name];
   if(!active||!id)return;
   const entry=read(id);
   if(!entry){request(id);return}
   const marks=sprites[id][name];
   // Advance even when successive hits have exactly the same velocity.
   const i=next[name]??2*Math.floor(Math.random()*marks.length/2);
   next[name]=(i+2)%marks.length;
   return {buffer:entry.buffer,offset:marks[i]/1000+entry.pad,length:marks[i+1]/1000}
 }
 // Loop only the selected cut. Its owning room controls its gain and
 // lifetime, even if the player leaves before the first decode finishes.
 function loop(name,to,volume,hz,rate=1){
   const id=packs[name];
   let stopped=false,source,pinned;
   function release(){
     if(pinned){pinned.loops--;pinned=null;trim()}
   }
   async function play(){
     const entry=await warm(id);
     if(!entry||stopped||!active)return;
     const [start,length]=sprites[id][name],now=ctx.currentTime;
     source=ctx.createBufferSource();
     const low=ctx.createBiquadFilter(),gain=ctx.createGain();
     low.type='lowpass';low.frequency.value=hz;low.Q.value=.37;
     gain.gain.value=0;gain.gain.setTargetAtTime(volume,now,.18);
     source.buffer=entry.buffer;source.loop=true;
     source.loopStart=start/1000+entry.pad;source.loopEnd=source.loopStart+length/1000;
     source.playbackRate.value=rate;
     source.connect(low);low.connect(gain);gain.connect(to);
     pinned=entry;entry.loops++;
     source.onended=()=>{gain.disconnect();release()};
     source.start(now,source.loopStart)
   }
   play();
   return {
     rate(value){rate=value;source?.playbackRate.setTargetAtTime(rate,ctx.currentTime,.074)},
     // The source retains its own short fade. Don't evict the new room's
     // sounds to keep the previous room in the cache until that fade ends.
     stop(when=ctx.currentTime){stopped=true;source?.stop(when);release()}
   }
 }
 function enable(on,area){
   active=on;
   const wanted=on&&area&&area!=='silence'?['objects',...(rooms[area]||['soles'])]:[];
   for(const [id,{request}] of pending)if(!wanted.includes(id)){
     request.abort();pending.delete(id)
   }
   for(const id of wanted)warm(id)
 }
 return {enable,hit,loop,warm,missing:id=>failed.has(id)&&!decoded.has(id),get size(){return used}}
}
