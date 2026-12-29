// In the two spans the deck occupies the surface cell. Water still runs
// underneath unless a block closes the gap immediately below the planks.
export function underBridge(x,z){
 return Math.abs(x)<=2&&z>=3&&z<=7||Math.abs(x+19)<=2&&z>=4&&z<=8
}
export function floodplain(get,inside,at,flooded,sources){
 flooded.fill(0);
 const queue=[];
 function enqueue(x,z){
   if(!inside(x,5,z))return;
   const i=at(x,0,z);
   if(flooded[i])return;
   const b=get(x,5,z);
   if(b&&!(b===2&&underBridge(x,z)&&!get(x,4,z)))return;
   flooded[i]=b?2:1;
   queue.push([x,z])
 }
 for(const [x,z] of sources)enqueue(x,z);
 for(const [x,z] of queue){
   enqueue(x-1,z);enqueue(x+1,z);enqueue(x,z-1);enqueue(x,z+1)
 }
 return queue
}
// Zero-allocation BFS using caller-provided Int16Array buffers for hot-path edits.
export function floodplainFlat(get,inside,at,flooded,sources,qx,qz){
 flooded.fill(0);
 let tail=0;
 function enqueue(x,z){
   if(!inside(x,5,z))return;
   const i=at(x,0,z);
   if(flooded[i])return;
   const b=get(x,5,z);
   if(b&&!(b===2&&underBridge(x,z)&&!get(x,4,z)))return;
   flooded[i]=b?2:1;
   qx[tail]=x;qz[tail++]=z
 }
 for(let s=0;s<sources.length;s++){
   const src=sources[s];
   enqueue(src[0],src[1])
 }
 for(let head=0;head<tail;head++){
   const x=qx[head],z=qz[head];
   enqueue(x-1,z);enqueue(x+1,z);enqueue(x,z-1);enqueue(x,z+1)
 }
 return tail
}
