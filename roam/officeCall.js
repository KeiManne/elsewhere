// Grace sits across from Anish. Keep the private joke independent of the
// ferry take so a returning player can still get him back.
const key='km.fastlane.call';
export function officeCall(api){
 let done=api.storage.getItem(key)==='1',phase='',time=0,heard;
 function stop(){phase='';time=0;heard=null}
 function say(part,name,line,button,run){
   phase=part;time=0;
   heard=api.speak(name,line,button,run,false,'',button?1.82:0)
 }
 function send(){
   api.stopVoice();api.clear();api.foley('keys',.94);
   say('share','Anish','Dude, I’m sharing my screen!')
 }
 function talk(name){
   if(phase)return true;
   if(name==='Grace'){
     if(done)say('cable',name,'He’s on Ethernet.');
     else say('fork',name,'I went to get a fork. That’s how long I was gone.','Get Anish back',send);
     return true
   }
   if(done&&name==='Anish'){
     api.speak(name,'They’ve asked for a copy of that slide.');
     return true
   }
   return false
 }
 function tick(interrupt){
   if(!phase)return;
   const name=phase==='fork'||phase==='cable'?'Grace':'Anish';
   if(interrupt){
     if(api.speaker===name||phase==='fork')api.stopVoice();
     stop();return
   }
   if(!api.speaking){
     if(heard?.()){
       if(phase==='share'){
         say('back','Anish','Oh, sorry guys. My Wi-Fi dropped out. Can you hear me?');
         return
       }
       if(phase==='back'){
         done=true;api.storage.setItem(key,'1')
       }
     }
     stop();return
   }
   // The pause before he opens the lid belongs to the recording. A slow
   // download holds the current shot, and silent playback uses the same cue.
   const t=api.spokenTime(name);
   if(t<0)return;
   if(phase==='share'&&time<2.32&&t>=2.32)api.foley('laptop',1);
   time=t
 }
 return {talk,stop,tick,get phase(){return phase},get time(){return time},get done(){return done}}
}
