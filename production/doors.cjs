// node production/doors.cjs [game.html] [before.html] > /tmp/doors.json
// EW_COLD=1 skips Chromium’s shader disk cache. The host GPU driver can still cache a pipeline.
// EW_FOYER=1 repeats the gym exit and the street door in both directions.
// EW_EXITS=circuit,valley opens each stop by map and uses the Desert button to return.
const foyer=process.env.EW_FOYER==='1',exits=process.env.EW_EXITS;
// Map links isolate the fade and scene handoff. rooms.cjs checks activity inside.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
async function visit(browser,game,touch){
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch,
   deviceScaleFactor:touch?2:1,reducedMotion:'no-preference',offline:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',msg=>{if(/WebGL.*?(?:error|INVALID)|context lost|shader error/i.test(msg.text()))errors.push(msg.text().slice(0,160))});
 p.setDefaultTimeout(10000);
 await p.addInitScript(()=>{
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz','house']));
   let seed=7713;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.intervals=[];
   let last;
   const frame=t=>{
     if(last)intervals.push(+(t-last).toFixed(1));
     last=t;requestAnimationFrame(frame)
   };
   requestAnimationFrame(frame)
 });
 try{
   await p.goto(pathToFileURL(path.resolve(game)).href);
   const hit=s=>touch?p.locator(s).tap():p.locator(s).click();
   const skip=async()=>{if(await p.isVisible('#arrival button'))await hit('#arrival button')};
   await hit('#start');
   await skip();
   await p.waitForTimeout(470);
   const route=[];
   let riding=true;
   const stops=exits?exits.split(',').flatMap(place=>[place,'dunes']):foyer?['gym','city','gym','city','gym','city','gym']:['city','jazz','city','gym','city','jazz','city','gym','city'];
   for(const to of stops){
     const street=foyer&&route.length>0;
     if(!street&&to!=='dunes')await hit('#map');
     const link=to==='dunes'?'#exit':street?(to==='city'?'#exit':'#interact'):'[data-go='+to+']';
     await p.locator(link).waitFor({state:'visible'});
     await p.waitForTimeout(185);
     if(street&&to==='gym')assert.match(await p.locator(link).textContent(),/Integr8/);
     const from=await p.evaluate(()=>{
       window.pivot=performance.now();intervals.length=0;return document.querySelector('#stage').dataset.place
     });
     await hit(link);
     await p.waitForFunction(to=>{
       const stage=document.querySelector('#stage');
       return !stage.inert&&stage.dataset.place===to
     },to);
     const elapsed=await p.evaluate(()=>Math.round(performance.now()-pivot));
     await p.waitForTimeout(540);
     const times=await p.evaluate(()=>intervals);
     assert.ok(times.length>0);
     route.push({from,to,elapsed,frames:times.length,peak:Math.max(...times),over34:times.filter(t=>t>34)});
     await skip();
     if(exits&&to==='dunes'){
       const entry=route.at(-1),names={circuit:'Salt Circuit',valley:'Blossom Vale',city:'Port Nami',liner:'Death Star',house:'Keith’s House'};
       entry.ride=await p.locator('#switch span').textContent();
       assert.equal(entry.ride,riding?'Dismount':'Ride skiff','The desert keeps the last ride on exit from '+from);
       if(names[from]){
         await hit('#map');
         if(await p.locator('#local-map[inert]').count())await hit('#leaf-nav [aria-controls=local-map]');
         await p.locator('#atlas button[aria-label="'+names[from]+'"]').focus();
         entry.gate=await p.locator('.chartnote').textContent();
         assert.match(entry.gate,/\b[0-9] m\b/,'Wrong gate on return from '+from+' '+entry.gate);
         await hit('#close')
       }
       await hit('#switch');riding=!riding
     }
     assert.deepEqual(errors,[])
   }
   return route
 }finally{await p.close()}
}
(async()=>{
 const cold=process.env.EW_COLD==='1';
 const browser=await chromium.launch({channel:'chromium',args:[...(cold?['--disable-gpu-shader-disk-cache']:[]),'--enable-gpu','--use-angle=metal','--autoplay-policy=no-user-gesture-required']});
 const report={shaderDiskCache:!cold,method:(exits?'The map opens each district. The exit returns to its gate in the desert. ':foyer?'The map opens Integr8 once. Then Exit and the front door alternate. ':'')+'Chromium offline with Metal. The touch layout emulates a 390 by 844 screen on the same Mac. Peak is the longest animation frame interval in milliseconds from selecting a destination through 540 ms after control returns. Elapsed includes the fade.'};
 try{
   for(const [key,file] of [['before',process.argv[3]],['after',process.argv[2]||path.join(__dirname,'../roam/index.html')]]){
     if(!file)continue;
     const sha256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
     report[key]={sha256,desktop:await visit(browser,file,false),touch:await visit(browser,file,true)}
   }
   console.log(JSON.stringify(report,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
