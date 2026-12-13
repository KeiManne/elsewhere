// A bookmark belongs to the current player. Keep only the article identifier
// and position, never the essay text, the reader's name or a browsing history.
const key='km.elsewhere.bookmark';
export const pages=typeof ARCHIVE==='undefined'?{}:ARCHIVE;
const essays=Object.keys(pages).filter(id=>id.startsWith('essay-'));
export const titles=Object.fromEntries(essays.map(id=>[id,pages[id].match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]||'']));
export function bookmark(storage){
 const raw=storage?.getItem(key);
 if(!raw)return null;
 try{
   const {id,offset,path}=JSON.parse(raw);
   if(Object.hasOwn(titles,id))return {id,offset:Math.min(1,Math.max(0,+offset||0)),
     path:typeof path==='string'&&/^\/writing\/[\w-]+\/?$/.test(path)?path:null}
 }catch{}
 return null
}
export function mark(storage,id,node,path){
 if(!Object.hasOwn(titles,id))return;
 const range=node.scrollHeight-node.clientHeight;
 const offset=range>0?Math.round(10000*node.scrollTop/range)/10000:0;
 storage.setItem(key,JSON.stringify({id,offset,path}))
}
