// A decoder can finish after fetch has been aborted. Never play a
// recording in another room, even if the next room uses the same context.
export function crowdRecording(ctx,url,seconds,play){
 const request=new AbortController(),{signal}=request;
 const timer=setTimeout(()=>request.abort(),9000);
 async function read(){
   let buffer;
   try{
     const response=await fetch(url,{signal});
     if(!response.ok)return;
     buffer=await ctx.decodeAudioData(await response.arrayBuffer())
   }catch{return}
   finally{clearTimeout(timer)}
   if(!signal.aborted&&buffer.duration>=seconds)play(buffer)
 }
 read();
 return ()=>{request.abort();clearTimeout(timer)}
}
