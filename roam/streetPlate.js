// Keep the shared faces and paving through a return from Melbourne.
// Keep only compressed bytes. Each district closes its own bitmap.
// The portable edition already holds every file.
const recent=new Map();
function remember(url,blob){
 // Both streets and the counter use about 4.6 MiB including the
 // kitchen. Dropping the paving here would fetch it again on the way out.
 const limit=5*1024*1024;
 if(blob.size>limit)return;
 recent.delete(url);recent.set(url,blob);
 let bytes=0;
 for(const file of recent.values())bytes+=file.size;
 for(const [key,file] of recent){
   if(bytes<=limit)break;
   bytes-=file.size;recent.delete(key)
 }
}

// The player has chosen the door. Use the walk to fetch compressed
// surfaces, but do not decode them or allocate GPU textures in the street.
const approaching=new Map();
export function fetchPlates(urls){
 if(typeof createImageBitmap!=='function')return;
 for(const url of urls){
   if(url.startsWith('data:')||recent.has(url)||approaching.has(url))continue;
   const request=new AbortController(),limit=setTimeout(()=>request.abort(),12000);
   const job=fetch(url,{signal:request.signal}).then(r=>r.ok?r.blob():null)
     .then(blob=>{if(blob)remember(url,blob);return blob})
     .catch(()=>null).finally(()=>{clearTimeout(limit);approaching.delete(url)});
   approaching.set(url,job)
 }
 return Promise.all(urls.map(url=>approaching.get(url)))
}

// JPEG decoding can stall the first WebGL upload even after image.onload.
// Flip on the decode thread because WebGL ignores UNPACK_FLIP_Y for bitmaps.
export function streetPlate(T,url,tex=new T.Texture(),onReady,redraw){
 let disposed=false,request;
 function ready(image){
   if(disposed){image.close?.();return}
   tex.image=image;tex.needsUpdate=true;onReady?.()
 }
 function missing(){
   if(!disposed&&redraw)ready(redraw())
 }
 function fallback(bytes){
   if(disposed)return;
   const src=bytes?URL.createObjectURL(bytes):url;
   const release=()=>{if(bytes)URL.revokeObjectURL(src)};
   new T.ImageLoader().load(src,image=>{
     release();
     if(image.decode)image.decode().then(()=>ready(image),missing);
     else ready(image)
   },undefined,()=>{release();missing()})
 }
 async function decode(){
   const inline=url.startsWith('data:');
   let blob=inline?null:recent.get(url);
   if(!blob&&approaching.has(url)){
     blob=await approaching.get(url);
     if(disposed)return
   }
   if(inline&&Uint8Array.fromBase64){
     try{
       const bytes=Uint8Array.fromBase64(url.slice(url.indexOf(',')+1));
       blob=new Blob([bytes],{type:url.slice(5,url.indexOf(';'))})
     }catch{return missing()}
   }else if(!blob){
     // An image may be allowed when fetch is blocked. An HTTP error, on
     // the other hand, should leave the underlying material alone.
     request=new AbortController();
     try{
       const response=await fetch(url,{signal:request.signal});
       if(disposed||!response.ok)return missing();
       blob=await response.blob()
     }catch{return fallback()}
     finally{request=null}
   }
   if(disposed)return;
   let image;
   try{image=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})}
   catch{return fallback(blob)}
   if(!inline&&!disposed)remember(url,blob);
   ready(image)
 }
 tex.addEventListener('dispose',()=>{
   disposed=true;request?.abort();tex.image?.close?.()
 });
 if(typeof createImageBitmap==='function')decode();
 else fallback();
 return tex
}
