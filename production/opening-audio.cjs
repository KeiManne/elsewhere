// Run after building. Listen to the game mix inside Web Audio, without a microphone.
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
async function check(browser,touch){
 const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1280,height:720}});
 await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(target,...args){
     if(target===this.context.destination&&!window.mix){
       const ctx=this.context,a=ctx.createAnalyser();
       a.fftSize=4096;a.smoothingTimeConstant=0;
       connect.call(this,a);
       const bins=new Float32Array(a.frequencyBinCount);
       window.mix=()=>{
         a.getFloatFrequencyData(bins);
         const energy=[0,0];
         for(let i=0;i<bins.length;i++)energy[Number(i*ctx.sampleRate/a.fftSize>=1700)]+=10**(bins[i]/10);
         return energy
       }
     }
     return connect.call(this,target,...args)
   };
 });
 try{
   await page.goto(pathToFileURL(path.resolve(process.env.EW_GAME||'roam/index.html')).href);
   const use=s=>touch?page.tap(s):page.click(s);
   await use('#start');await page.waitForSelector('#departures');
   await page.waitForFunction(()=>window.mix);
   const listen=()=>page.evaluate(async()=>{
     const sum=[0,0];
     for(let i=0;i<20;i++){
       await new Promise(r=>setTimeout(r,70));
       mix().forEach((value,i)=>sum[i]+=value/20)
     }
     return sum.map(v=>10*Math.log10(Math.max(v,1e-12)))
   });
   const title=await listen();
   await use('#stay');await page.waitForTimeout(650);
   const sand=await listen();
   for(const [place,[low,high]] of Object.entries({title,sand})){
     console.log(touch?'Touch':'Desktop',place,'below / above 1.7 kHz (dB)',low.toFixed(1),high.toFixed(1));
     assert(low>-65,'The opening is silent');
     assert(high<low-18,'Broadband noise is competing with the opening score');
   }
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
