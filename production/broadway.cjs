module.exports=async function broadway({page,phone,resize,tick,act,turn,use,stop}){
 await tick(15);
 if(process.env.EW_STUDY){
   for(const [label,...pose] of JSON.parse(process.env.EW_STUDY)){
     await page.evaluate(pose=>window.placeView(...pose),pose);
     await tick(7);await page.evaluate(()=>{drawNow=true;frames60(8);drawNow=false});await stop(label);
     if(process.argv.includes('--memory')){
       const {live,peak,texture,buffer,renderbuffer,unknown}=await page.evaluate(()=>window.allocation());
       if(unknown.length)throw Error('Unknown format '+unknown);
       console.log(label,'MiB',[live,peak,texture,buffer,renderbuffer].map(x=>+(x/1048576).toFixed(2)))
     }
   }
   return
 }
 await stop('arrival')
}
