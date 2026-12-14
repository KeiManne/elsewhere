// JPEG decoding can stall the first WebGL upload even after image.onload.
// Flip on the decode thread because WebGL ignores UNPACK_FLIP_Y for bitmaps.
export function streetPlate(T,url){
 const tex=new T.Texture();
 let disposed=false;
 function ready(image){
   if(disposed){image.close?.();return}
   tex.image=image;tex.needsUpdate=true
 }
 function fallback(){
   if(!disposed)new T.ImageLoader().load(url,image=>{
     image.decode?.().catch(()=>{});
     ready(image)
   })
 }
 tex.addEventListener('dispose',()=>{
   disposed=true;tex.image?.close?.()
 });
 if(typeof createImageBitmap==='function'){
   const opts={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};
   if(url.startsWith('data:')&&Uint8Array.fromBase64){
     const bytes=Uint8Array.fromBase64(url.slice(url.indexOf(',')+1));
     const blob=new Blob([bytes],{type:url.slice(5,url.indexOf(';'))});
     createImageBitmap(blob,opts).then(ready,fallback)
   }else new T.ImageBitmapLoader().setOptions(opts).load(url,ready,undefined,fallback)
 }else fallback();
 return tex
}
