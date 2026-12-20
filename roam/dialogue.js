import cues from './voices/mouth.json' with {type:'json'};
import {recall} from './encounters.js';
import {bytes} from './portable.js';

// Only the current actor has the floor. The web build fetches one short line
// at a time. The standalone file carries those same MP3s in its voice bank.
export function dialogue($,sound,storage,position,focus,found){
 const bank=JSON.parse($('#voice-bank').textContent);
 $('#voice-bank').remove();
 const panel=$('#conversation'),caption=$('#subtitles'),answer=$('#reply');
 let active=null,check=0;
 const cc=()=>storage.getItem('km.captions')==='on';
 const enabled=()=>$('#sound').getAttribute('aria-pressed')==='true';
 const clean=text=>text.replace(/^[“"]|[”"]$/g,'');
 function stop(){
   if(!active)return;
   const old=active;active=null;
   old.request.abort();clearTimeout(old.timer);
   if(old.source){old.source.onended=null;old.source.stop();old.source.disconnect()}
   old.gain?.disconnect();old.pan?.disconnect()
   sound.duck(false);panel.hidden=true;answer.hidden=true;caption.hidden=true;
   $('#playing').classList.remove('choosing')
 }
 function show(){
   if(!active)return;
   caption.hidden=!active.forced&&!cc()&&enabled();
   if(!caption.hidden){
     caption.querySelector('b').textContent=active.credit?active.name+' quoting '+active.credit:active.name;
     caption.querySelector('span').textContent=active.line
   }
 }
 function finish(){
   if(!active||active.done)return;
   // Short recorded calls end before the driver's salute. Hold only the
   // caption on the game clock. Release the audio mix with the last sample.
   if(active.name==='Race control'&&active.source&&!caption.hidden)
     active.linger=1.85-spokenTime(active.name);
   active.done=true;
   active.gain?.disconnect();active.pan?.disconnect();active.heard?.();active.heard=null;active.source=null;sound.duck(false);
   if(active.linger>0)return;
   if((active.name==='Pip'||active.name==='Oren')&&!active.run){active.timer=setTimeout(stop,1300);return}
   if(!active.run)return stop();
   active.timer=setTimeout(stop,12000)
 }
 function fallback(turn){
   if(active!==turn)return;
   clearTimeout(turn.timer);turn.forced=true;show();
   turn.track=cues[turn.line];
   turn.elapsed??=0;
   const end=turn.track?turn.track.length*50:0;
   turn.until=Math.max(turn.elapsed+900,2900,turn.line.length*61,end)
 }
 function mute(){
   if(!active||active.done||active.until!=null)return;
   active.request.abort();
   if(active.source){
     active.elapsed=Math.max(0,(active.source.context.currentTime-active.start)*1000);
     active.source.onended=null;active.source.stop();active.source.disconnect();active.gain.disconnect();active.pan?.disconnect();active.source=null
   }
   sound.duck(false);clearTimeout(active.timer);fallback(active)
 }
 async function play(turn){
   const dest=sound.output,ref=bank[turn.line];
   if(!dest||!enabled()||!ref)return fallback(turn);
   const {context}=dest;
   try{
     if(context.state!=='running')await context.resume();
     let clip;
     if(ref.startsWith('data:audio/mpeg;base64,')){
       // Fetching the first data URL in a large standalone file can stall
       // the start signal. Decode just this line, straight from the bank.
       clip=bytes(ref.slice(ref.indexOf(',')+1)).buffer
     }else{
       const response=await fetch(ref,{signal:turn.request.signal});
       if(!response.ok)throw Error('Missing voice');
       clip=await response.arrayBuffer()
     }
     const buffer=await context.decodeAudioData(clip);
     if(active!==turn||turn.request.signal.aborted)return;
     clearTimeout(turn.timer);
     sound.duck(true);
     const source=turn.source=context.createBufferSource();
     source.buffer=buffer;
     const gain=turn.gain=context.createGain();source.connect(gain);
     if(turn.origin?.pan!=null&&context.createStereoPanner){
       turn.pan=context.createStereoPanner();turn.pan.pan.value=turn.origin.pan;
       gain.connect(turn.pan);turn.pan.connect(dest)
     }else gain.connect(dest);
     source.onended=()=>{if(active===turn)finish()};turn.start=context.currentTime;source.start()
   }catch{
     if(!turn.request.signal.aborted){clearTimeout(turn.timer);fallback(turn)}
   }
 }
 function speak(name,text,button,run,radio=false,credit='',delay=0){
   stop();
   if(!text||document.hidden)return;
   const turn=active={name,credit,delay,forced:name==='Pip'||name==='Oren'||text==='I asked for one quiet night.',...recall(storage,found,name,clean(text)),run:button&&run,origin:radio?null:position(name),request:new AbortController()};
   panel.hidden=false;
   answer.hidden=!turn.run;
   if(turn.run){
     if(document.pointerLockElement)document.exitPointerLock?.();
     answer.disabled=delay>0;
     $('#playing').classList.add('choosing');
     answer.querySelector('kbd').textContent=$('#interact kbd').textContent;
     answer.querySelector('span').textContent=button
   }
   show();check=0;
   turn.timer=setTimeout(()=>{if(active===turn){turn.request.abort();fallback(turn)}},2700);
   play(turn);
   // A scene may continue after the line, but never after a skip or walk-away.
   return ()=>!!turn.done
 }
 function accept(){
   if(!active?.run)return false;
   if(active.delay>0)return true;
   const {run,source,start}=active;
   active.heard?.();
   // Take an offered item immediately. Give the speaker time to land the
   // last word if the player accepts just before the end of the line.
   if(source&&source.buffer.duration-(source.context.currentTime-start)<1.25){
     active.heard=active.run=null;
     answer.hidden=true;$('#playing').classList.remove('choosing')
   }else stop();
   focus();run();return true
 }
 function control(cmd){
   if(!active)return false;
   if(cmd==='escape'){stop();return true}
   // A stray tap on the scene must not start a new conversation over
   // a pending choice. Only the reply button and Use can accept it.
   if((cmd==='primary'||cmd==='secondary')&&active.run)return true;
   return cmd==='use'&&accept()
 }
 function tick(dt){
   if(active?.linger>0&&(active.linger-=dt)<=0)return stop();
   // Do not spend the reply delay waiting for a recording to download.
   // The gesture begins with the voice or its silent fallback.
   if(active?.delay>0&&(active.source||active.until!=null||active.done)&&(active.delay-=dt)<=0)answer.disabled=false;
   // Silent lines use the game clock. They pause with the scene and keep
   // their place if the player muted halfway through a recording.
   if(active?.until!=null&&!active.done){
     active.elapsed+=dt*1000;
     if(active.elapsed>=active.until)finish()
   }
   if(!active?.origin||(check-=dt)>0)return;
   check=.14;
   const p=position(active.name),q=active.origin;
   if(!p||p.outOfRange||p.deck!==q.deck)return stop();
   const d=Math.hypot(p.x-q.x,p.z-q.z);
   if(d>4.7)return stop();
   if(active.source){
     const gain=active.gain;
     if(active.pan)active.pan.pan.setTargetAtTime(p.pan??0,gain.context.currentTime,.065);
     gain.gain.setTargetAtTime(1/(1+.27*Math.max(0,d-1)**2),gain.context.currentTime,.061)
   }
 }
 // Time from the first sample, including when a web request was slow.
 // A missing actor is different from someone about to speak.
 function spokenTime(name){
   if(!active||active.done||active.name!==name)return -1;
   if(active.source)return Math.max(0,active.source.context.currentTime-active.start);
   return (active.elapsed||0)*.001
 }
 // Read a short window from the line already playing. This keeps a pause
 // in the speech silent on the character's face, even at a low frame rate.
 function mouth(name){
   if(!active||active.done||name!==active.name)return 0;
   if(!active.source){
     const track=active.track;
     if(!track)return 0;
     const f=active.elapsed/50,i=Math.floor(f);
     if(i<0||i>=track.length)return 0;
     const a=parseInt(track[i],16),b=parseInt(track[i+1]||'0',16);
     return (a+(b-a)*(f-i))/15
   }
   const {source,start}=active,buf=source.buffer;
   const offset=Math.max(0,Math.floor((source.context.currentTime-start)*buf.sampleRate));
   const pcm=buf.getChannelData(0),end=Math.min(offset+900,pcm.length);
   let sum=0;
   for(let i=offset;i<end;i+=16)sum+=Math.abs(pcm[i]);
   return Math.min(1,sum*.178)
 }
 function settings(){
   const button=$('#cc');
   function label(){button.setAttribute('aria-pressed',String(cc()));button.textContent=cc()?'Subtitles on':'Subtitles off'}
   button.onclick=()=>{storage.setItem('km.captions',cc()?'off':'on');label()};label()
 }
 answer.onclick=accept;
 $('#later').onclick=()=>{stop();focus()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 return {speak,mouth,spokenTime,stop,control,tick,mute,settings,get captions(){return cc()||!enabled()},get line(){return active?.line||''},get speaking(){return !!active},get speaker(){return active&&!active.done?active.name:null}}
}
