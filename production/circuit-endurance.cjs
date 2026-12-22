// Usage: node production/circuit-endurance.cjs dist /tmp/races 3
// TOUCH=1 drives the on-screen controls. Set WIDTH, HEIGHT and DPR to match.
// Add --returns for repeated mid-race exits. Four web visits cover the
// map, mute, scrolling off screen and a trip through the browser's Back button.
// Use --results with three races to restart, replay and exit after the
// return route has had time to build on each results screen.
// Add --map to test the Arrakis shortcut instead of the track exit.
// Real wall time, WebGL and music. Keep allocation tracking (ALLOC=1)
// separate from timing. It reads WebGL state and can itself stall a frame.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'dist'),out=process.argv[3],count=Number(process.argv[4]||3);
const {ALLOC,WIDTH=1512,HEIGHT=928,DPR=2,CPU=1,TIER,BROWSER_BIN,TOUCH}=process.env;
const touch=TOUCH==='1',web=fs.statSync(root).isDirectory(),origin='https://elsewhere.test';
const returns=process.argv.includes('--returns');
const results=process.argv.includes('--results'),viaMap=results&&process.argv.includes('--map');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function run(){
 const browser=await chromium.launch({channel:'chromium',executablePath:BROWSER_BIN,
   ignoreDefaultArgs:web&&returns?['--disable-back-forward-cache']:[],
   args:['--enable-gpu','--use-angle=metal','--autoplay-policy=no-user-gesture-required']});
 try{
   const page=await browser.newPage({viewport:{width:+WIDTH,height:+HEIGHT},deviceScaleFactor:+DPR,hasTouch:touch,isMobile:touch,offline:!web,
     reducedMotion:process.argv.includes('--reduce')?'reduce':'no-preference'});
   const c=await page.context().newCDPSession(page),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/GL_INVALID|Context Lost|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text().slice(0,300))});
   if(web)await page.route('**/*',async r=>{
     const u=new URL(r.request().url());
     if(u.origin!==origin)return r.abort();
     if(returns&&u.pathname==='/away')return r.fulfill({contentType:'text/html',body:'<title>Away from the race</title>'});
     const file=path.join(root,u.pathname==='/elsewhere'?'elsewhere.html':decodeURIComponent(u.pathname));
     if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
     return r.fulfill({path:file})
   });
   if(ALLOC)await page.addInitScript(require('./allocations.cjs'));
   await page.addInitScript(tier=>{
     let seed=4851;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
     localStorage.setItem('km.mute','no');localStorage.setItem('km.captions','on');
     if(tier)localStorage.setItem('km.graphics.v1',tier);
     const stats=window.sample={frames:[],renders:[],links:0,lost:0,stage:'load',loops:0,raceLoops:0,active:0,played:0};
     window.addEventListener('webglcontextlost',()=>stats.lost++,true);
     for(const cls of [OscillatorNode,AudioBufferSourceNode]){
       const start=cls.prototype.start;
       cls.prototype.start=function(...args){
         const loop=!!this.loop,race=loop&&document.querySelector('#stage')?.dataset.place==='circuit';
         stats.active++;if(loop)stats.loops++;if(race)stats.raceLoops++;
         this.addEventListener('ended',()=>{stats.active--;if(loop)stats.loops--;if(race)stats.raceLoops--},{once:true});
         return start.apply(this,args)
       }
     }
     const play=HTMLMediaElement.prototype.play;
     HTMLMediaElement.prototype.play=function(...a){
       this.addEventListener('playing',()=>stats.played++,{once:true});return play.apply(this,a)
     };
     // A ProMotion display can issue two callbacks per 3D frame. Count
     // the callbacks containing actual WebGL work separately.
     let last,paint,drew=false;
     const gl=WebGL2RenderingContext.prototype,clear=gl.clear,link=gl.linkProgram;
     gl.clear=function(mask){drew=true;return clear.call(this,mask)};
     gl.linkProgram=function(p){stats.links++;return link.call(this,p)};
     function tick(t){
       if(last!=null&&stats.stage)stats.frames.push(+(t-last).toFixed(1));
       if(drew){
         if(paint!=null&&stats.stage)stats.renders.push(+(t-paint).toFixed(1));
         paint=t;drew=false
       }
       last=t;requestAnimationFrame(tick)
     }
     requestAnimationFrame(tick)
   },TIER);
   const report=[];
   async function section(stage){
     const last=await page.evaluate(stage=>{
       const {frames,...state}=sample;
       if(typeof allocation==='function'){
         const {live,peak}=allocation();state.live=live;state.peak=peak
       }
       sample.frames=[];sample.renders=[];sample.links=0;sample.stage=stage;
       return {...state,ms:frames,place:document.querySelector('#stage').dataset.place}
     },stage);
     if(!last.stage||last.stage==='load'||!last.ms.length)return;
     const {ms,renders,...r}=last;
     const sorted=ms.slice().sort((a,b)=>a-b);
     const {usedSize,embedderHeapUsedSize,backingStorageSize}=await c.send('Runtime.getHeapUsage');
     const {nodes,jsEventListeners}=await c.send('Memory.getDOMCounters');
     const mib=v=>+(v/1048576).toFixed(1);
     const times=renders.slice().sort((a,b)=>a-b);
     const quantiles=values=>[.5,.95,.99,1].map(p=>values[Math.ceil(p*values.length)-1]);
     Object.assign(r,{drawn:times.length,renderMs:quantiles(times),frames:ms.length,ms:quantiles(sorted),slow:ms.filter(n=>n>50).length,
       heap:mib(usedSize),external:mib(backingStorageSize),dom:mib(embedderHeapUsedSize),nodes,listeners:jsEventListeners});
     console.log(JSON.stringify(r));
     report.push({...r,intervals:ms,renders});
     if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'races.json'),JSON.stringify({report,errors}))}
     assert.equal(last.lost,0);assert.deepEqual(errors,[])
   }
   const hit=s=>page.locator(s).first()[touch?'tap':'click']({timeout:5000});
   const hold=await require('./salt-ride.cjs').pedals(page,c,touch);
   const press=async key=>{
     if(!touch)return page.keyboard.press(key);
     await hold(key);await pause(70);await hold(key,false)
   };
   // A retained ElementHandle would pin the detached garage and the entire
   // old circuit through its event handlers, distorting memory readings.
   const garage=page.locator('#garage:not([hidden])');
   const on=async key=>page.waitForFunction(k=>document.querySelector('#stage').dataset.place===k&&!document.querySelector('#stage').inert,key,{timeout:30000});
   await page.goto(web?origin+'/elsewhere':pathToFileURL(root).href);
   await hit('#start');await page.locator('#arrival button').first().click({timeout:1200}).catch(()=>{});
   await hit('#map');
   if(+CPU>1)await c.send('Emulation.setCPUThrottlingRate',{rate:+CPU});
   await section('entry');await hit('[data-go=circuit]');await on('circuit');
   await page.waitForTimeout(1200);await page.locator('#arrival button').first().click({timeout:800}).catch(()=>{});
   // Re-enter on the same page. A refresh would hide leaks when the circuit
   // is torn down, and a replay does not exercise the world transition.
   if(returns){
     const progress=()=>page.evaluate(()=>[sample.renders.length,document.querySelector('#racehud .chron').textContent]);
     for(let i=1;i<=count;i++){
       await garage.waitFor();
       await hit('#garage .ride button:'+(i%2?'first':'last')+'-child');
       if(ALLOC)await page.evaluate(()=>{window.oldGarage=new WeakRef(document.querySelector('#garage'))});
       await pause(300);await section('drive '+i);
       await hold('w');await pause(3400);await hold('w',false);
       const check=(i-1)%(web?4:3);
       if(check===3){
         await page.evaluate(()=>{
           window.pauses=[];
           for(const event of ['freeze','resume'])document.addEventListener(event,()=>{
             pauses.push([event,sample.renders.length,document.querySelector('#racehud .chron').textContent])
           },{once:true})
         });
         await page.goto(origin+'/away');await pause(2400);
         await page.goBack({waitUntil:'commit'});await pause(750);
         const [start,end]=await page.evaluate(()=>window.pauses||[]);
         assert.ok(start&&end,'browser reloaded the game instead of restoring it');
         assert.deepEqual(end,['resume',start[1],start[2]],'race advanced in the page cache');
         // Chromium can drop the emulated coarse pointer on a cache
         // restore, even on a blank page. Restore the test device before
         // holding the real accelerator and measuring the return trip.
         if(touch)await c.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
         if(+CPU>1)await c.send('Emulation.setCPUThrottlingRate',{rate:+CPU});
         const [drawn,time]=await progress();
         assert.ok(drawn>start[1]&&time!==start[2],'race did not resume after Back')
       }else if(check===1){
         await hit('#sound');await pause(750);
         assert.equal(await page.evaluate(()=>sample.raceLoops),0,'race still audible after mute');
         await hit('#sound')
       }else{
         const map=check===0;
         if(map)await hit('#map');
         else await page.locator('#stage').evaluate(el=>{el.style.transform='translateY(-200vh)'});
         await pause(600);
         const paused=await progress();await pause(600);
         assert.deepEqual(await progress(),paused,'pause kept drawing or advancing the clock');
         if(map)await (touch?hit('#close'):page.keyboard.press('Escape'));
         else await page.locator('#stage').evaluate(el=>{el.style.transform=''});
         await pause(600);
         const [drawn,time]=await progress();
         assert.ok(drawn>paused[0]&&time!==paused[1],'the race did not resume')
       }
       await hold('w');await pause(950);await hold('w',false);
       await section('return '+i);
       assert.equal(report.at(-1).raceLoops,2,'expected tyre and crowd audio');
       await hit('#exit');await on('dunes');await pause(1250);
       if(ALLOC){
         await c.send('HeapProfiler.collectGarbage');
         assert.equal(await page.evaluate(()=>!!window.oldGarage.deref()),false,'old garage retained after exit, check test handles and listeners')
       }
       await section('entry '+(i+1));
       assert.equal(report.at(-1).raceLoops,0,'race sound stayed alive in the desert');
       if(i<count){await hit('#map');await hit('[data-go=circuit]');await on('circuit');await pause(600)}
     }
     return
   }
   for(let i=1;i<=count;i++){
     await garage.waitFor();
     if(i>1)await hit('#garage .ride button:'+(i%2?'first':'last')+'-child');
     await section('start '+i);
     await hold('w');await pause(1310);await press('Space');
     await pause(1360);
     await section('race '+i);
     const started=Date.now();
     let air=false;
     for(;;){
       const state=await page.evaluate(()=>({
         done:document.querySelector('#racehud').classList.contains('done'),
         item:!document.querySelector('#interact').hidden,
         jump:document.querySelector('#racehud .effect').textContent.startsWith('Tap ')
       }));
       if(state.done)break;
       if(Date.now()-started>=125000){
         await section('timeout');
         assert.fail('race '+i+' timed out after '+Math.round((Date.now()-started)/1000)+' seconds')
       }
       if(state.jump&&!air)await press('Space');
       else if(state.item)await press('e');
       air=state.jump;await pause(117)
     }
     await hold('w',false);await section('finish '+i);
     assert.ok(report.at(-1).raceLoops>0,'race ambience never started');
     if(results){
       await pause(3500);await section('results '+i);await pause(4700);
       await section(i===count?'exit':i%2?'rematch '+i:'replay '+i);
       const idle=report.at(-1);
       assert.equal(idle.links,0,'desert shaders compiled before leaving');
       assert.equal(idle.raceLoops,0,'race audio kept playing on the results screen');
       if(ALLOC)assert.equal(idle.peak,report.at(-2).live,'desert allocated graphics memory before leaving');
       if(i===count)break;
       if(i%2){
         await hit('#interact');await garage.waitFor();await pause(900);
         await section('grid '+i);
         assert.equal(report.at(-1).links,0,'rematch compiled the return scene');
         continue
       }
     }else await pause(2780);
     await hit('.summary .watch');await pause(3550);await hit('#interact');await pause(970);
     await hit('#interact');await pause(990);await hit('.backgrid');await pause(1050);
     await section('grid '+i);await pause(1390);
     assert.equal(report.at(-1).raceLoops,0,'race ambience stayed on after replay')
   }
   // Interrupt a running engine too. The destination starts its own wind loops.
   if(!results){
     await section('restart');await hold('w');await pause(3250);
     await hold('w',false);await section('exit');
     assert.ok(report.at(-1).raceLoops>0)
   }
   if(viaMap){await hit('#map');await hit('[data-go=dunes]')}
   else await hit('#exit');
   await on('dunes');await pause(1600);await section('');
   assert.ok(report.some(r=>r.place==='circuit'&&r.played),'music never played');
   assert.equal(report.at(-1).raceLoops,0,'race loops stayed alive after leaving');
   if(results){
     // The same desert must give two distinct starts. Check the player's
     // distance to a landmark in the real directory, without a debug API.
     await hit('#map');
     const range=await page.locator('#map-names [title="High Dunes"] small').textContent({timeout:3500});
     assert.equal(range,viaMap?'131 m':'298 m','wrong Arrakis arrival')
   }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
