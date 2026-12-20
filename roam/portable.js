// Only the single-file game carries media as base64 strings. Long data
// URLs can tie up a frame in the media loader or CSS style resolution.
export function bytes(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
 const s=atob(text),out=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)out[i]=s.charCodeAt(i);
 return out
}
export function chartImage(dialog,src){
 if(!src.startsWith('data:'))return src;
 const blob=new Blob([bytes(src.slice(src.indexOf(',')+1))],{type:src.slice(5,src.indexOf(';'))});
 const url=URL.createObjectURL(blob);
 dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
 return url
}
export async function unpackMusic(src,current){
 // Keep MP3s compressed. A Blob of small Blobs shares the chunks without
 // copying the entire mix into one buffer on the last frame.
 const parts=[],size=Uint8Array.fromBase64?1048576:262144;
 let until=performance.now()+3;
 for(let i=src.indexOf(',')+1;i<src.length;i+=size){
   if(performance.now()>=until){
     await new Promise(resolve=>setTimeout(resolve,0));
     if(!current())return null;
     until=performance.now()+3
   }
   parts.push(new Blob([bytes(src.slice(i,i+size))]))
 }
 return new Blob(parts,{type:'audio/mpeg'})
}
