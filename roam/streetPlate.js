// JPEG decoding can stall the first WebGL upload even after image.onload.
// Flip on the decode thread because WebGL ignores UNPACK_FLIP_Y for bitmaps.
export function streetPlate(T,url,tex=new T.Texture(),onReady){
 let disposed=false,request;
 function ready(image){
   if(disposed){image.close?.();return}
   tex.image=image;tex.needsUpdate=true;onReady?.()
 }
 function fallback(bytes){
   if(disposed)return;
   const src=bytes?URL.createObjectURL(bytes):url;
   const release=()=>{if(bytes)URL.revokeObjectURL(src)};
   new T.ImageLoader().load(src,image=>{
     release();
     if(image.decode)image.decode().then(()=>ready(image),()=>{});
     else ready(image)
   },undefined,release)
 }
 async function decode(){
   let blob;
   if(url.startsWith('data:')&&Uint8Array.fromBase64){
     try{
       const bytes=Uint8Array.fromBase64(url.slice(url.indexOf(',')+1));
       blob=new Blob([bytes],{type:url.slice(5,url.indexOf(';'))})
     }catch{return}
   }else{
     // An image may be allowed when fetch is blocked. An HTTP error, on
     // the other hand, should leave the underlying material alone.
     request=new AbortController();
     try{
       const response=await fetch(url,{signal:request.signal});
       if(disposed||!response.ok)return;
       blob=await response.blob()
     }catch{return fallback()}
     finally{request=null}
   }
   if(disposed)return;
   let image;
   try{image=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})}
   catch{return fallback(blob)}
   ready(image)
 }
 tex.addEventListener('dispose',()=>{
   disposed=true;request?.abort();tex.image?.close?.()
 });
 if(typeof createImageBitmap==='function')decode();
 else fallback();
 return tex
}
