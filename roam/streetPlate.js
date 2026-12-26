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
// Cap mobile plate area to keep unified memory within iOS limits, and close
// decoded bitmaps as soon as Three has uploaded them to the GPU.
export function streetPlate(T,url,tex=new T.Texture(),onReady,redraw,cap){
 let disposed=false,closed=false,request;
 const limit=cap??(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches?768*768:0);
 function releaseBitmap(image){
   if(!closed&&typeof image?.close==='function'){closed=true;image.close()}
 }
 function ready(image){
   if(disposed){image.close?.();return}
   tex.image=image;tex.needsUpdate=true;
   if(typeof image.close==='function'){
     const prev=tex.onUpdate;
     tex.onUpdate=t=>{
       prev?.(t);
       if(t.image===image){releaseBitmap(image);tex.onUpdate=prev}
     }
   }
   onReady?.()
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
   const opts={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};
   let image;
   try{image=await createImageBitmap(blob,opts)}
   catch{return fallback(blob)}
   if(!disposed&&limit&&!tex.userData?.exact&&image.width*image.height>limit){
     const scale=Math.sqrt(limit/(image.width*image.height));
     const resizeWidth=Math.max(1,Math.round(image.width*scale));
     const resizeHeight=Math.max(1,Math.round(image.height*scale));
     try{
       const small=await createImageBitmap(blob,{...opts,resizeWidth,resizeHeight,resizeQuality:'medium'});
       if(disposed){small.close?.();image.close?.();return}
       image.close?.();image=small
     }catch{}
   }
   if(!inline&&!disposed)remember(url,blob);
   ready(image)
 }
 tex.addEventListener('dispose',()=>{
   disposed=true;request?.abort();releaseBitmap(tex.image)
 });
 if(typeof createImageBitmap==='function')decode();
 else fallback();
 return tex
}
