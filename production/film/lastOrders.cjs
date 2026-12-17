// Shoot the same glass just before and after Ren's call from the moon.
// Build a camera copy first with node production/chiefs-study.cjs /tmp/bar --camera.
const {chromium}=require('playwright'),setup=require('../../roam/smoke.cjs');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const room=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
async function take(browser,melted){
 const page=await browser.newPage({offline:true,viewport:{width:1600,height:900}});
 const save='["km.elsewhere.v1",\'["dunes","jazz"]\']';
 const prior=save.replace('"jazz"',melted?'"jazz","moon","ren-call"':'"jazz"')+',["km.chiefs.round","1"]';
 const html=fs.readFileSync(path.join(room,'camera.html'),'utf8');
 if(!html.includes(save))throw Error('Build the Chiefs camera study first');
 const name=melted?'melted':'waiting',file=path.join(out,name+'.mp4');
 await page.route('**/camera.html',r=>r.fulfill({contentType:'text/html',body:html.replace(save,prior)}));
 await page.addInitScript(setup);
 await page.addInitScript(()=>{
   let seed=26;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 });
 await page.goto(pathToFileURL(path.join(room,'camera.html')).href);
 await page.waitForFunction(()=>window.counter,{polling:40});
 await page.evaluate(()=>{
   click('#start');tick(53,1000/60);
   if($('#sound').getAttribute('aria-pressed')==='true')click('#sound');
 });
 await page.waitForTimeout(690);
 const ff=spawn(process.env.FFMPEG||'ffmpeg',['-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',
   '-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-threads','4','-crf','13','-y',file],{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'exit');
 try{
   for(let i=0;i<96;i++){
     const img=await page.evaluate(i=>{
       tick(i?2:150,1000/60);
       const t=i/95,u=t*t*(3-2*t),theta=.305+.27*u;
       // Swing around the coaster at constant focus. Let the bottle and Ren drift behind it.
       const x=-3.101,z=-.472;
       window.drawNow=true;
       counter.render([x+.432*Math.sin(theta),1.298+.035*u,z+.432*Math.cos(theta),x,1.167,z,42,.434,.34]);
       const src=counter.renderer.domElement.toDataURL('image/jpeg',.975);
       window.drawNow=false;
       return src
     },i);
     const bytes=Buffer.from(img.split(',')[1],'base64');
     if(!i||i===48||i===95)fs.writeFileSync(path.join(out,name+'-'+i+'.jpg'),bytes);
     if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');
   }
 }finally{ff.stdin.end();await page.close()}
 if((await done)[0])throw Error('Encode failed');
 console.log(file)
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({args:[process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{await take(browser,false);await take(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
