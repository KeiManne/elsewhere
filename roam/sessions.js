// Session data is separate from local saves and runs only on the live site.
export function sessions($,profiles,progress){
 const enabled=location.origin==='https://keithjmenezes.com'&&!!crypto.randomUUID;
 const setting='km.elsewhere.stats.off';
 let blocked=navigator.globalPrivacyControl===true?'Global Privacy Control is on.':navigator.doNotTrack==='1'?'Do Not Track is on.':'';
 let off=false,playing=false,listening=false;
 try{off=localStorage.getItem(setting)==='1'}catch{blocked='This browser blocks local storage.'}
 function preference(input){
   input.defaultChecked=input.checked=!off;
   input.onchange=()=>{
     off=!input.checked;
     try{localStorage.setItem(setting,off?'1':'0')}catch{}
     if(off)data=null;
     else if(playing)start()
   }
 }
 let data,lastInput=0,lastSave=-1,lastPayload='',time=0;
 function send(){
   if(!data)return;
   const seconds=Object.fromEntries(Object.entries(data.areas).map(([area,s])=>[area,Math.round(s)]));
   const payload=JSON.stringify({...data,areas:seconds,...progress()});
   if(lastPayload===payload)return;
   lastPayload=payload;lastSave=time;
   fetch('/api/play',{method:'POST',headers:{'Content-Type':'application/json'},body:payload,keepalive:true,credentials:'omit',referrerPolicy:'origin'})
    .then(res=>{if(!res.ok&&lastPayload===payload)lastPayload=''}).catch(()=>{if(lastPayload===payload)lastPayload=''})
 }
 function start(){
   playing=true;
   if(!enabled||blocked||off||data)return;
   const key='km.elsewhere.stats',player=profiles.storage.getItem(key)||crypto.randomUUID();
   profiles.storage.setItem(key,player);
   data={player,session:crypto.randomUUID(),name:profiles.name,start:Date.now(),areas:{dunes:0},initial:progress()};
   const active=()=>{lastInput=performance.now()};active();
   send();
   if(listening)return;
   listening=true;
   for(const event of ['keydown','pointerdown','pointermove','wheel'])addEventListener(event,active,{passive:true});
   addEventListener('pagehide',send);
   addEventListener('blur',send);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});
   document.querySelectorAll('[data-site]').forEach(link=>link.addEventListener('click',send));
 }
 function tick(area,dt,input){
   if(!data||dt<=0||dt>.25)return;
   if(input.x||input.z||input.jump||input.mine||input.lookX||input.lookY)lastInput=performance.now();
   if(performance.now()-lastInput>30000)return;
   data.areas[area]=(data.areas[area]||0)+dt;
   time+=dt;
   if(time-lastSave>=60)send()
 }
 return {start,send,tick,enabled,blocked,preference}
}
