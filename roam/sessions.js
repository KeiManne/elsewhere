// Session data is separate from local saves and runs only on the live site.
export function sessions($,profiles,progress){
 const enabled=location.origin==='https://keithjmenezes.com'&&!!crypto.randomUUID;
 const setting='km.elsewhere.stats.off';
 let off=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
 try{off=off||localStorage.getItem(setting)==='1'}catch{off=true}
 function preference(input){
   input.checked=!off;
   input.disabled=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
   input.onchange=()=>{
     off=!input.checked;
     try{localStorage.setItem(setting,off?'1':'0')}catch{}
     if(off)data=null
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
   if(!enabled||off||data)return;
   const key='km.elsewhere.stats',player=profiles.storage.getItem(key)||crypto.randomUUID();
   profiles.storage.setItem(key,player);
   data={player,session:crypto.randomUUID(),name:profiles.name,start:Date.now(),areas:{dunes:0},initial:progress()};
   const active=()=>{lastInput=performance.now()};active();
   for(const event of ['keydown','pointerdown','pointermove','wheel'])addEventListener(event,active,{passive:true});
   addEventListener('pagehide',send);
   addEventListener('blur',send);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)send()});
   document.querySelectorAll('[data-site]').forEach(link=>link.addEventListener('click',send));
   send()
 }
 function tick(area,dt,input){
   if(!data||dt<=0||dt>.25)return;
   if(input.x||input.z||input.jump||input.mine||input.lookX||input.lookY)lastInput=performance.now();
   if(performance.now()-lastInput>30000)return;
   data.areas[area]=(data.areas[area]||0)+dt;
   time+=dt;
   if(time-lastSave>=60)send()
 }
 return {start,send,tick,enabled,preference}
}
