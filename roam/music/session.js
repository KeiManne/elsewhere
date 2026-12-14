import recording from './players.mp3';
import table from './players.json' with {type:'json'};

// The same small recording follows the player home. A missing decoder or
// a suspended audio context must never hold up a door or a conversation.
const bands=new WeakMap();
export function session(ctx){
 if(bands.has(ctx))return bands.get(ctx);
 let buffer;
 const band={
   get ready(){return !!buffer},
   play(bus,voice,key,at,length,volume,bend=0){
     if(!buffer)return;
     const roots=table[voice];
     const [root,slot,span=1]=roots.reduce((a,b)=>Math.abs(a[0]-key)<=Math.abs(b[0]-key)?a:b);
     const rate=2**((key-root)/12),end=at+Math.min((span-.05)/rate,length);
     const src=ctx.createBufferSource(),amp=ctx.createGain();
     src.buffer=buffer;
     src.playbackRate.setValueAtTime(rate*(1-bend),at);
     if(bend)src.playbackRate.linearRampToValueAtTime(rate,at+.052);
     amp.gain.setValueAtTime(volume,at);
     amp.gain.setValueAtTime(volume,end-Math.min(.069,.28*length));
     amp.gain.linearRampToValueAtTime(0,end);
     src.connect(amp);amp.connect(bus);
     src.start(at,slot+.016);src.stop(end+.002)
   }
 };
 bands.set(ctx,band);
 // Keep one handle per context. A later scene can join the same request.
 // The synthesised score keeps playing if the recording is unavailable.
 async function load(){
   if(recording.startsWith('data:')){
     const packed=recording.slice(recording.indexOf(',')+1);
     const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(packed):Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
     buffer=await ctx.decodeAudioData(bytes.buffer);
     return
   }
   const request=new AbortController(),timer=setTimeout(()=>request.abort(),10000);
   try{
     const response=await fetch(recording,{signal:request.signal});
     if(response.ok)buffer=await ctx.decodeAudioData(await response.arrayBuffer())
   }finally{clearTimeout(timer)}
 }
 if(ctx.decodeAudioData)load().catch(()=>{});
 return band
}

// The stage sits a few metres in front of a curved stone wall. The first
// reflections arrive separately. Attenuate the top end on the longer paths.
export function reflections(send,output){
 const ctx=send.context;
 if(!ctx.createConvolver)return;
 const room=ctx.createConvolver(),rate=ctx.sampleRate;
 const impulse=ctx.createBuffer(2,Math.floor(rate*.87),rate);
 let seed=32;
 for(let ear=0;ear<2;ear++){
   const a=impulse.getChannelData(ear);
   let low=0;
   for(let i=Math.round(.028*rate);i<a.length;i++){
     seed=Math.imul(1664525,seed)+1013904223|0;
     low+=.42*(seed/2147483648-low);
     a[i]=low*.024*Math.sqrt(44100/rate)*Math.exp(-6.7*i/rate)
   }
   for(const [ms,strength] of [[14,.156],[26,-.128],[39,.091],[58,.055]])
     a[Math.round(rate*(ms+ear*(ms%3-1)*3)*.001)]+=strength
 }
 room.normalize=false;room.buffer=impulse;
 send.connect(room);room.connect(output);
 return room
}

// Piano answers the horn on the backbeat. The bass walks into the next
// chord before the change, with the occasional pickup on the snare.
export function swing(band,bus,score,step,t,beat){
 const b=step%4,bar=Math.floor(step/4)%score.length,[root,chord,melody]=score[bar];
 const approach=score[(bar+1)%score.length][0];
 const off=t+.626*beat,turn=bar%4===3,phrase=Math.floor(step/16);
 const play=(voice,key,at,len,level,bend)=>band.play(bus,voice,key,at,len,level,bend);
 const bass=[root,root+(bar%2?4:5),root+7,approach+(root<approach?-1:1)];
 play('bass',bass[b],t,.92*beat,b%2?.412:.544);
 if(b%2||turn&&!b)chord.forEach((n,i)=>play('piano',n,t+.009+.006*i,(turn?.92:.76)*beat,.083-i*.009));
 if(!turn&&b===2&&bar%2)play('piano',chord[2]+12,off,.44*beat,.081);
 if(!b||b===2&&turn)play('kick',60,t,.395,.148);
 if(b%2){
   play('foot',60,t,.193,.113);
   play('snare',b===1?59:61,t+.013,.279,b===1?.072:.123);
   play('hat',62,off,.105,.043)
 }
 play(phrase%2?'ride':'open',60+(b%2),t,.573,b%2?.056:.037);
 if(b===3&&turn)play('snare',62,off,.176,.121);
 const lead=['trumpet','mute','reed','trumpet'][phrase%4];
 for(const i of [0,1]){
   const key=melody[2*b+i];
   if(!key)continue;
   const at=(i?off:t)+.003*(bar%3),cut=i?.374:melody[2*b+1]?.626:.975;
   play(lead,key,at,cut*beat,i?.204:.264,i?.002:b?.008:.021);
   if(phrase%4===3&&!i)play('reed',key-12,at+.013,cut*beat,.097)
 }
}
