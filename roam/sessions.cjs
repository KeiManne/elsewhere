// Test the live-origin rules with the local bundle. Nothing leaves the browser.
const assert=require('node:assert/strict'),path=require('node:path');
const engine=require('playwright')[process.env.EW_BROWSER||'chromium'];
const site='https://keithjmenezes.com/elsewhere';

async function visit(browser,touch,privacy){
 const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 try{
   await p.route('**/*',r=>r.request().url()===site?r.fulfill({path:process.env.EW_GAME||path.join(__dirname,'index.html'),contentType:'text/html'}):r.abort());
   await p.addInitScript(require('./smoke.cjs'));
   await p.addInitScript(signal=>{
     Object.defineProperty(navigator,'globalPrivacyControl',{value:signal==='Global Privacy Control'});
     Object.defineProperty(navigator,'doNotTrack',{value:signal==='Do Not Track'?'1':null});
     window.posts=[];
     const realFetch=window.fetch;
     window.fetch=(url,opts)=>{if(url!=='/api/play')return realFetch(url,opts);posts.push(JSON.parse(opts.body));return Promise.resolve({ok:true})}
   },privacy);
   await p.goto(site);
   await p.evaluate(()=>{click('#dedication');click('.stats summary');test(!posts.length,'no sharing before play')});
   if(privacy){
     assert.match(await p.innerText('.stats'),new RegExp(privacy));
     await p.evaluate(()=>{test(!$('.stats input'),'privacy setting explained');click('.tribute .action');tick(4);click('#stay');test(!posts.length,'privacy setting honoured')})
   }else{
     await p.evaluate(()=>{
       const box=$('.stats input');
       test(box.defaultChecked&&box.checked,'sharing starts checked');
       click('.tribute .action');tick(4);if(!$('#departures').hidden)click('#stay');
       test(posts.length===1,'first session starts on Play');
       tap('KeyP');click('#roll');click('.stats summary');click('.stats input');
       dispatchEvent(new Event('blur'));test(posts.length===1,'no post after opting out')
     });
     await p.reload();
     await p.evaluate(()=>{
       click('#dedication');click('.stats summary');test(!$('.stats input').checked,'remember opt-out');
       click('.tribute .action');tick(4);if(!$('#departures').hidden)click('#stay');
       test(!posts.length,'stay off across reload');
       tap('KeyP');click('#roll');click('.stats summary');click('.stats input');
       test(posts.length===1,'resume once during play')
     })
   }
   console.log('PASS',touch?'touch':'desktop',privacy||'checked default, session start, opt-out, reload and resume')
 }finally{await p.close()}
}
(async()=>{
 const b=await engine.launch(engine.name()==='chromium'?{args:['--enable-unsafe-swiftshader']}:{});
 try{
   for(const touch of [false,true])await visit(b,touch);
   await visit(b,false,'Do Not Track');await visit(b,true,'Global Privacy Control')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
