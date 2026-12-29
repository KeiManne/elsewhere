// Photographs belong to the traveller on this browser. Keep the large
// JPEGs out of localStorage so a full album can't crowd out a game save.
const prints=new Map();
async function photograph(key,value,remove=false){
 const db=await new Promise((resolve,reject)=>{
   const r=indexedDB.open('km.elsewhere.photos',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('prints');
   r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result)
 });
 try{
   return await new Promise((resolve,reject)=>{
     const txn=db.transaction('prints',value||remove?'readwrite':'readonly');
     const rows=txn.objectStore('prints'),r=remove?rows.delete(key):value?rows.put(value,key):rows.get(key);
     txn.oncomplete=()=>resolve(r.result);
     txn.onabort=txn.onerror=()=>reject(txn.error)
   })
 }finally{db.close()}
}

export async function readPrint(ref){
 if(!ref)return;
 let file=await prints.get(ref);
 if(!file)try{file=await photograph(ref)}catch{}
 if(file instanceof Blob&&file.type==='image/jpeg')return file
}

export async function writePrint(key,blob){
 if(!key||!blob)return;
 prints.set(key,blob);
 await photograph(key,blob)
}

export async function deletePrint(key){
 if(!key)return;
 prints.delete(key);
 try{await photograph(key,null,true)}catch{}
}

function openPrint(api,url,name,title,body){
 api.read({title,kicker:'Your photographs',image:url,body,button:'Download photo',run(){
   const a=document.createElement('a');
   a.href=url;a.download='Elsewhere-'+name+'.jpg';a.click()
 }})
}

// A fresh print in the cabinet at home. If its file is missing, leave
// the gallery just as the player found it.
export function homePrint(T,api,scene){
 const ref=api.storage.getItem('km.print.last');
 if(!ref)return;
 const tex=new T.Texture();
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mount=new T.Mesh(new T.PlaneGeometry(.581,.444),new T.MeshBasicMaterial({map:tex}));
 mount.position.set(-5.075,1.044,-1.55);
 mount.rotation.set(-.216,Math.PI/2,0,'YXZ');
 mount.visible=false;scene.add(mount);
 let dead=false,url='';
 tex.addEventListener('dispose',()=>{
   dead=true;if(url)URL.revokeObjectURL(url);
   if(tex.image?.tagName==='CANVAS')tex.image.width=tex.image.height=0
 });
 readPrint(ref).then(file=>{
   if(!file||dead)return;
   const photo=new Image();
   photo.onload=()=>{
     if(dead)return;
     const c=document.createElement('canvas');c.width=688;c.height=526;
     const ctx=c.getContext('2d'),scale=Math.min(634/photo.width,452/photo.height);
     const w=photo.width*scale,h=photo.height*scale;
     ctx.fillStyle='#fff2dc';ctx.fillRect(0,0,688,526);
     ctx.drawImage(photo,(688-w)/2,(496-h)/2,w,h);
     tex.image=c;tex.needsUpdate=true;mount.visible=true
   };
   photo.src=url=URL.createObjectURL(file)
 });
 return {get ready(){return mount.visible},open(){
   api.foley('paper',.52);
   openPrint(api,url,'home','Your last shot','You left this one on the cabinet.')
 }}
}

export function printCamera(api,views,develop){
 const frame=document.createElement('div');
 frame.className='finder';frame.hidden=true;
 frame.innerHTML='<i></i><i></i><i></i><i></i><small></small>';
 api.hud.append(frame);
 const tag=frame.lastElementChild;
 const key=view=>'km.print.'+view.id;
 let active,point,age=0,take=false,serial=0,link;
 function cancel(){
   if(!active&&!take)return false;
   active=null;take=false;frame.hidden=true;
   return true
 }
 function update(dt,p,input){
   point=views.find(v=>v.near(p));
   if(!active)return;
   if(point!==active||input.x||input.z||input.jump){cancel();return}
   if(age===1)return;
   if(input.lookX||input.lookY){age=1;return}
   age=api.reduced||!api.motion.amount?1:Math.min(1,age+dt/.732);
   const mix=age*age*(3-2*age);
   return [startYaw+delta*mix,startPitch+(active.pitch-startPitch)*mix]
 }
 let startYaw,startPitch,delta;
 function use(heading,pitch,p){
   if(active){if(age===1)take=true;return}
   if(!point)return;
   active=point;age=0;take=false;
   api.note('');api.clear();
   startYaw=heading;startPitch=pitch;
   const at=active.target;
   const angle=(at?Math.atan2(p.x-at.x,p.z-at.z):active.yaw)-heading;
   delta=Math.atan2(Math.sin(angle),Math.cos(angle));
   frame.hidden=false;tag.textContent=active.name
 }
 // Called immediately after the world draw, before WebGL releases this
 // frame. The overlay and touch controls never enter the exposure.
 function expose(canvas){
   if(!take)return;
   const view=active;
   cancel();
   const sample=document.createElement('canvas');
   const factor=Math.min(1,1280/Math.max(canvas.width,canvas.height));
   sample.width=Math.round(canvas.width*factor);sample.height=Math.round(canvas.height*factor);
   const g=sample.getContext('2d');
   if(!g){api.note('Couldn’t take that photo. Try again.');return}
   g.drawImage(canvas,0,0,sample.width,sample.height);
   api.foley('shutter',.88);
   const ticket=++serial,code=key(view),owner=api.player;
   const previous=api.storage.getItem(code),last=api.storage.getItem('km.print.last');
   const id=previous||view.id+'-'+crypto.getRandomValues(new Uint32Array(3)).join('.');
   // Inventory and the cabinet can open while the browser is still encoding.
   // Reserve the slot now and let both views wait on the same exposure.
   const before=prints.get(id);
   const pending=new Promise(done=>sample.toBlob(done,'image/jpeg',.91));
   prints.set(id,pending);
   api.storage.setItem(code,id);api.storage.setItem('km.print.last',id);
   pending.then(async file=>{
     if(prints.get(id)!==pending)return;
     if(!file||file.type!=='image/jpeg'){
       if(before)prints.set(id,before);else prints.delete(id);
       if(api.player===owner&&api.storage.getItem('km.print.last')===id){
         if(!previous)api.storage.setItem(code,'');
         api.storage.setItem('km.print.last',last||'')
       }
       if(ticket===serial)api.note('Couldn’t take that photo. Try again.');
       return
     }
     prints.set(id,file);
     develop?.(view,file);
     try{
       await photograph(id,file);
       if(ticket===serial)api.note('Photo saved to Inventory.',2.7)
     }catch{
       if(ticket===serial)api.note('Photo in Inventory for this session. Download it to keep it.')
     }
   });
   return id
 }
 function items(){
   return views.filter(v=>api.storage.getItem(key(v))).map(v=>({
     id:v.id,name:v.name,icon:'sun',action:'View photo',description:v.caption
   }))
 }
 async function show(id){
   const view=views.find(v=>v.id===id);
   if(!view)return;
   const ref=api.storage.getItem(key(view)),ticket=++serial;
   const file=await readPrint(ref);
   if(ticket!==serial)return;
   if(!file){
     api.note('The photo isn’t on this device. You can take another.');return
   }
   if(link)URL.revokeObjectURL(link);
   link=URL.createObjectURL(file);
   openPrint(api,link,view.id,view.name,view.caption)
 }
 return {use,update,expose,items,show,cancel,
   get active(){return !!active},
   get prompt(){return active?(age===1?'Take photo':''):point?'Photograph '+point.label:''},
   dispose(){serial++;if(link)URL.revokeObjectURL(link);frame.remove()}
 }
}
