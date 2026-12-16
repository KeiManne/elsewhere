// Extract individual cues from the same effects module the game bundles.
// Usage from the repo root: node production/film/foley.cjs /tmp/score
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const kinds='glass stamp ignition car-open car-shut shutter paper skiffLand skiffBrush breakSand burrow rattle flyby gust squall releaseAir windup corona vane seal lid receipt pour cup mint windClock shopBell liftRide liftSlide bell sleeve boards metal sand grass stone wood edit grate switch clutch card fan ferry keys mooring iceStep pressure tea swim drip glove cloud postRun gear clap swing bodywork moonBoot passing plating scrape'.split(' ');
async function bounce(kind){
 let seed=59;
 const random=Math.random;
 Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
 try{
   const rate=48000;
   const context=new OfflineAudioContext(1,rate*5,rate),noise=context.createBuffer(1,rate*5,rate);
   const values=noise.getChannelData(0);
   for(let j=0;j<values.length;j++)values[j]=Math.random()*2-1;
   const bus=context.createGain();bus.connect(context.destination);
   const play=effects(bus,noise);
   // Footsteps have a minimum interval. Wait for the time of the first step.
   const ready=context.suspend(.4),result=context.startRendering();
   await ready;
   const at=Math.round(context.currentTime*rate);
   play(kind,1,0);
   await context.resume();
   const data=(await result).getChannelData(0);
   let n=data.length;
   while(n>at&&Math.abs(data[n-1])<1e-7)n--;
   const bytes=new Uint8Array(data.buffer,at*4,(n-at)*4);
   let output='';
   for(let j=0;j<bytes.length;j+=24576)output+=String.fromCharCode(...bytes.subarray(j,j+24576));
   return btoa(output)
 }finally{Math.random=random}
}
(async()=>{
 const out=process.argv[2],script=fs.readFileSync('roam/foley.js','utf8');
 const details={source:crypto.createHash('sha256').update(script).digest('hex'),rate:48000,frames:{}};
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   await page.addScriptTag({content:script.replaceAll('export function ','function ')});
   for(const kind of kinds){
     const sound=Buffer.from(await page.evaluate(bounce,kind),'base64');
     if(!sound.length)throw Error('Missing '+kind);
     fs.writeFileSync(path.join(out,kind+'.f32'),sound);
     details.frames[kind]=sound.length/4
   }
   fs.writeFileSync(path.join(out,'cues.json'),JSON.stringify(details,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
