// The web build gives each side trip its own entry point. Reserving one
// during a walk to the door does not build a scene or allocate textures.
export const venues={};
const modules=JSON.parse(document.getElementById('elsewhere-game').dataset.venues);
const pending=new Map(),retries=new Map();

export function reserve(id){
 if(venues[id])return;
 if(pending.has(id))return pending.get(id);
 const attempt=retries.get(id)||0;
 // Browsers remember failed module URLs for the lifetime of this page.
 const url=new URL(modules[id],document.baseURI);
 if(attempt)url.searchParams.set('retry',attempt);
 let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(reject,10000)});
 const job=Promise.race([import(url.href),timeout]).then(async room=>{
   if(typeof room[id]!=='function')throw Error('Missing room');
   // A map jump skips the walk through the door. Give the surfaces
   // visible at entry a head start, never wait on the rest of the room.
   const entrance=room.bookRoom?.();
   if(entrance){
     clearTimeout(timer);
     await Promise.race([entrance,new Promise(done=>{timer=setTimeout(done,480)})])
   }
   venues[id]=room[id];
   return true
 }).catch(()=>{
   retries.set(id,attempt+1);
   return false
 }).finally(()=>{clearTimeout(timer);pending.delete(id)});
 pending.set(id,job);
 return job
}
