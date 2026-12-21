// Play the two laps with the same physical inputs at desktop and phone widths.
// The smoke clock suppresses draws between photos. Record at normal speed
// with sirocco-reel.cjs separately. No coordinates or save edits to win.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const setup=require('../roam/smoke.cjs'),{pedals}=require('./salt-ride.cjs');
const url=pathToFileURL(path.resolve(process.env.EW_GAME||path.join(__dirname,'../roam/index.html'))).href;
const folder=process.argv[2],steady=process.argv.includes('--steady');
if(folder)fs.mkdirSync(folder,{recursive:true});
async function drive(browser,touch){
 const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
   viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:steady?'reduce':'no-preference'});
 const cd=await page.context().newCDPSession(page),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,680))});
 await page.addInitScript(setup);
 await page.addInitScript(quiet=>{
   if(quiet){localStorage.setItem('km.captions','on');localStorage.setItem('km.mute','yes')}
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
   let seed=7647;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 },process.argv.includes('--radio'));
 const tick=n=>page.evaluate(n=>tick(n,1000/60),n);
 const press=async selector=>{
   const b=await page.locator(selector).boundingBox();assert(b,selector);
   const x=b.x+b.width/2,y=b.y+b.height/2;
   if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
 };
 const hold=await pedals(page,cd,touch),tap=async k=>{await hold(k);await hold(k,false);await tick(2)};
 const label=sel=>page.locator(sel).textContent({timeout:950});
 async function photo(id){
   assert.deepEqual(errors,[],id+' '+errors[0]);
   await page.evaluate(()=>{
     drawNow=true;tick(1,1000/60);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'WebGL context')
   });
   if(folder){
     await page.waitForTimeout(65);
     await page.screenshot({path:path.join(folder,(touch?'touch-':'desk-')+id+'.jpg'),quality:95})
   }
   assert.deepEqual(errors,[],id)
 }
 const moveTo=async dest=>{
   // Let the first real draw populate the static shadow map. The smoke
   // clock skips draw calls and Three otherwise caches an empty texture.
   await page.evaluate(()=>drawNow=true);
   if(dest==='dunes')await press('#exit');
   else {await press('#map');await press('[data-go='+dest+']')}
   for(let i=0;i<70&&await page.evaluate(()=>at())!==dest;i++){
     await page.waitForTimeout(39);await tick(1)
   }
   await page.waitForTimeout(320);
   if(await page.locator('#arrival button').isVisible()){
     if(dest==='circuit'&&process.argv.includes('--intro')){
       await tick(21);await photo('intro-stands');await tick(112);await photo('intro-wave')
     }
     await press('#arrival button')
   }
   await tick(6);await page.evaluate(()=>drawNow=false);
   assert.equal(await page.evaluate(()=>at()),dest)
 };
 async function enter(){
   if(page.url()===url)await page.reload();else await page.goto(url);
   await tick(3);await press('#start');await tick(2);
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(34);await moveTo('circuit')
 }
 const save=()=>page.evaluate(()=>({
   total:+localStorage.getItem('km.salt.harbour'),driver:+localStorage.getItem('km.salt.driver'),
   ghost:JSON.parse(localStorage.getItem('km.salt.splits.v1')),stamps:found()
 }));
 const speed=async()=>Number(await label('#racehud .velocity span'));
 const effect=()=>label('#racehud .effect');
 const power=new Set();
 const radio=async words=>{
   if(!process.argv.includes('--radio'))return;
   if(!words){assert(!await page.locator('#subtitles').isVisible(),'Stale race call');return}
   assert(await page.locator('#subtitles').isVisible());
   assert.equal(await label('#subtitles b'),'Race control');
   assert.match(await label('#subtitles span'),words)
 };
 const slide=async on=>{
   const b=await page.locator(on?'[data-control=jump]':'[data-control=drive]').boundingBox();
   await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]});
   assert.equal(await page.locator('#thumbs[data-slide]').count(),Number(on))
 };
 async function clearCall(id){
   if(!process.argv.includes('--radio'))return;
   const covered=await page.evaluate(()=>{
     const a=document.querySelector('#subtitles');
     if(!a.checkVisibility({opacityProperty:true}))return [];
     const r=a.getBoundingClientRect(),out=[];
     if(r.left<0||r.right>innerWidth||r.top<=1||r.bottom>innerHeight)out.push('outside');
     for(const b of document.querySelectorAll('.summary,.timing,.gearbox,.place,#interact,#ui>header')){
       if(!b.checkVisibility())continue;
       const c=b.getBoundingClientRect();
       if(c.width&&c.height&&c.left<r.right&&c.right>r.left&&c.top<r.bottom&&c.bottom>r.top)out.push(b.className||b.tagName)
     }
     return out
   });
   assert.deepEqual(covered,[],id+' caption')
 }
 async function rotate(id){
   if(!touch)return;
   for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
     await page.setViewportSize({width,height});
     // Let ResizeObserver fit the lens before advancing the replay clock.
     await page.waitForFunction(({width,height})=>{
       const canvas=document.querySelector('#world canvas');
       return innerWidth===width&&innerHeight===height&&Math.abs(canvas.width/canvas.height-width/height)<.006
     },{width,height},{polling:16,timeout:4500});
     await tick(2);await photo(id+'-'+width);
     const overlaps=await page.evaluate(()=>{
       const a=$('#interact'),b=$('#toast');
       if(!a.checkVisibility()||!b.checkVisibility())return false;
       const s=a.getBoundingClientRect(),r=b.getBoundingClientRect();
       return r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom
     });
     assert(!overlaps,id+' prompt and toast '+width);
     const hidden=await page.evaluate(()=>[...document.querySelectorAll('#exit,#map,#garage button,.summary button,.backgrid,#interact,[data-control=drive]')].filter(button=>{
       const b=button.getBoundingClientRect();
       if(!b.width||!b.height||!button.checkVisibility())return false;
       if(button.closest('.rematch')){
         const text=document.createRange();text.selectNodeContents(button);
         const r=text.getBoundingClientRect();
         if(r.left<b.left||r.right>b.right)return true;
         for(const x of [b.left+5,b.right-5])for(const y of [b.top+5,b.bottom-5]){
           if(!button.contains(document.elementFromPoint(x,y)))return true
         }
       }
       return !button.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5))
     }).map(v=>v.textContent));
     assert.deepEqual(hidden,[],id+' '+width);
     await clearCall(id+' '+width)
   }
 }
 async function race(ride){
   await press('#garage .ride button:'+(ride==='kart'?'first':'last')+'-child');await tick(3);
   await photo(ride+'-grid');
   await hold('w');await tick(78);await tap('Space');await tick(6);
   assert.equal(await effect(),'Ready!');await photo(ride+'-ready');
   await tick(42);assert.ok(await speed()>95,'launch');await photo(ride+'-launch');await radio(/^Go!$/);
   await tick(88);
   assert.ok((await save()).stamps.includes('circuit-box'),'stamp before finish');
   assert.equal(await label('#interact span'),'Boost');power.add('Boost');await tap('e');
   await tick(9);assert.equal(await label('#interact span'),'');
   if(touch)await slide(true);else await hold('Space');
   await tick(10);await hold('d');await tick(14);await hold('d',false);await tick(27);
   await photo(ride+'-drift');assert.match(await effect(),/Release|Super|Hoop/);
   if(touch)await slide(false);else await hold('Space',false);
   await tick(13);await photo(ride+'-grip');
   await hold('a');await tick(53);await photo(ride+'-rail');await hold('a',false);
   await hold('w',false);
   if(touch){await press('#map');await press('#rescue')}else await page.keyboard.press('r');
   await tick(touch?6:5);assert.match(await label('#toast'),/racing line/);
   await hold('w');await tick(29);await photo(ride+'-rescue');
   let shoot=0,lap=1,jumps=0;
   for(let i=0;i<70;i++){
     const state=await page.evaluate(()=>{
       for(let n=0;n<185;n++){
         tick(1,1000/60);
         const t=$('#toast');
         if(prompted()||(!t.hidden&&t.textContent.includes('midair'))||$('.lap b').textContent[0]=== '2'&&!window.lastLap)break
       }
       if($('.lap b').textContent[0]==='2')window.lastLap=true;
       return {prompt:prompted(),lap:window.lastLap?2:1,ramp:!$('#toast').hidden&&$('#toast').textContent.includes('midair')}
     });
     if(state.prompt==='Race again')break;
     if(state.lap!==lap){
       lap=2;await tick(36);await radio(ride==='kart'?/^Final lap\.$/:/^Last lap\. Bring it home\.$/);await photo(ride+'-lap');await clearCall(ride+' bell');assert.ok((await save()).ghost);
       assert.equal(await page.locator('#racehud .gap').isVisible(),true)
     }
     if(state.ramp){
       jumps++;await tick(17);await photo(ride+'-ramp'+lap);
       await page.evaluate(()=>{
         for(let n=0;n<126;n++){
           tick(1,1000/60);
           if($('.effect').textContent.startsWith('Tap '))return
         }
         throw Error('No jump prompt')
       });
       await tap('Space');await tick(15);await photo(ride+'-air'+lap);
       assert.equal(await effect(),'Air spin');
       await tick(25);await photo(ride+'-apex'+lap);
       await tick(32);await photo(ride+'-land'+lap);assert.match(await label('#toast'),/Clean landing/)
     }else if(state.prompt){
       power.add(state.prompt);await tap('e');await tick(5)
     }else if(++shoot<=4)await photo(ride+'-sector'+shoot)
   }
   assert.equal(await label('#interact span'),'Race again');
   await hold('w',false);await tick(78);
   await radio(/^(First place!|And that’s the finish\.|That’s a new record!|You won it by a whisker!|Oh, that was close\.)$/);
   await photo(ride+'-flag');await clearCall(ride+' flag');
   if(ride==='kart')assert.notEqual(await label('.summary b'),'New race record');
   await tick(process.argv.includes('--radio')?6:54);await photo(ride+'-result');
   assert.equal(jumps,2);
   if(ride==='bike')await rotate('results');
   const result=await save(),rows=result.ghost.rows;
   assert.equal(result.ghost.moves.length,513);
   assert.ok(result.ghost.moves.some(v=>v?.[1]>0),'spin saved');
   assert.ok(Math.abs(await page.evaluate(()=>{
     const cells=[...document.querySelectorAll('.summary span strong')].map(o=>{
       const [minutes,seconds]=o.textContent.split(':').map(Number);return 60*minutes+seconds
     });
     return cells[0]+cells[1]+cells[2]-cells[4]
   }))<.021,'lap splits include the standing start');
   assert.equal(rows.length,513);assert(rows.every((r,i)=>i===0?r[0]===0:r[0]>rows[i-1][0]));
   assert.equal(result.stamps.filter(k=>k==='podium').length,1);assert(result.total>0);
   console.log(touch?'touch':'desk',ride,result.driver,await label('.place'),(await label('.summary')).trim(),rows.at(-1)[0],Array.from(power));
   return result
 }
 async function freeRide(){
   assert.equal(await label('#interact span'),'Free ride');
   const box=await page.locator('#interact').boundingBox();
   assert(box&&box.height<=62,'a compact Free ride control after returning to the grid')
 }
 await enter();
 if(process.argv.includes('--cruise')){
   await rotate('grid');await photo('grid');
   const go=async()=>{await tap('e');await tick(3)};
   for(const ride of ['kart','bike']){
     if(ride==='bike')await press('#garage .ride button:last-child');
     await tick(3);await freeRide();
     const stored=await save();
     await go();
     assert.equal(await label('#interact span'),'Back to grid');
     assert(await page.locator('.timing').isHidden());assert(await page.locator('.gearbox').isHidden());
     await photo(ride+'-start');
     await hold('w');await tick(213);assert(await speed()>83);
     await photo(ride+'-sea');await tick(580);await hold('w',false);
     await tick(389);assert.equal(await speed(),0);
     await photo(ride+'-park');
     if(touch){
       for(let i=0;i<=5;i++)await cd.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{id:6,x:50+50*i,y:370}]});
       await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }else{await hold('l');await tick(49);await hold('l',false)}
     await tick(36);await photo(ride+'-look');
     if(ride==='kart')await rotate('park');
     await hold('w');await tick(222);await photo(ride+'-harbour');
     await tick(112);await hold('w',false);await tick(180);await photo(ride+'-boat');
     await tick(150);await photo(ride+'-sail');await hold('w');
     for(let i=0;i<6;i++)await tick(600);
     assert(await speed()>60);assert(await page.locator('.summary').isHidden());
     await photo(ride+'-third');assert.deepEqual(await save(),stored);
     if(ride==='kart'){
       await go();await tick(8);await hold('w',false)
     }else{
       await hold('w',false);await page.evaluate(()=>drawNow=true);
       await press('#bag');await tick(2);await photo('pit');
       await press('.inspect .action')
     }
     await tick(8);await photo(ride+'-back');assert(await page.locator('#garage').isVisible());assert.deepEqual(await save(),stored)
   }
   await hold('w');await tick(240);await hold('w',false);await photo('race');
   assert((await save()).stamps.includes('circuit-box'),'grid starts a real race after the ride');
   await page.close();return 'Untimed'
 }
 if(process.argv.includes('--intro')){
   await photo('intro-skip');assert(await page.locator('#garage').isVisible());
   assert(!await page.locator('#arrival button').isVisible());
   await hold('w');await tick(218);assert(await speed()>0);await photo('intro-launch');
   await hold('w',false);await page.close();return 'intro'
 }
 if(process.argv.includes('--spray')){
   const bike=process.argv.includes('--bike');
   if(bike)await press('#garage .ride button:last-child');
   await hold('w');
   // Stay in the pack. Keep the item in hand for the sunlit causeway.
   for(const [label,start,count,step] of [['wake',203,12,14],['inlet',735,18,19]]){
     await tick(start);
     for(let n=0;n<count;n++){
       await photo(label+'-'+n);
       if(n+1<count)await tick(step-1)
     }
     assert.ok(await speed()>45,'Moving through '+label)
   }
   await hold('w',false);
   assert.deepEqual(errors,[]);await page.close();return 'spray'
 }
 if(process.argv.includes('--coast')){
   await photo('lineup');
   for(let k=0;k<7;k++){
     await press('#garage [aria-label="Next driver"]');await tick(23);
     if(k<6)await photo('driver-'+k)
   }
   if(touch)await press('#garage .ride button:last-child');
   await hold('w');await tick(78);await tap('Space');await tick(6);await photo('starting');
   await tick(131);await tap('e');
   // Sample at a fixed cadence through the bend, with no item over the driver.
   for(let n=0;n<19;n++){await tick(n?24:134);await photo('bend-'+n)}
   // The last turn sees the back of the houses the starting grid looks at.
   for(let n=0;n<15;n++){await tick(n?18:touch?958:1014);await photo('quay-'+n)}
   await hold('w',false);
   assert.deepEqual(errors,[]);await page.close();return 'coast'
 }
 await press('#garage [aria-label="Next driver"]');await tick(4);assert.match(await label('#garage output'),/Kit/);
 await press('#garage [aria-label="Previous driver"]');await tick(4);assert.match(await label('#garage output'),/Keith/);
 const first=await race('kart');
 assert.equal(first.driver,12);
 await press('#interact');await tick(1);await radio();await tick(18);await freeRide();await photo('rematch');
 await press('#garage .echo');assert.equal(await page.locator('#garage .echo').getAttribute('aria-pressed'),'false');
 await press('#garage .echo');await press('#garage .pro');
 assert.equal(await page.locator('#garage .pro').getAttribute('aria-pressed'),'true');
 await page.evaluate(()=>{window.lastLap=false});
 const second=await race('bike');
 assert.equal(second.driver,13);assert(second.total<=first.total);
 await press('.summary .watch');await tick(1);await radio();await tick(145);await photo('watch');
 await rotate('playback');
 const clock=()=>label('#racehud .chron span');
 assert.equal(await label('#interact span'),'Pause');await press('#interact');await tick(5);
 const paused=await clock();await tick(60);assert.equal(await clock(),paused);
 assert.equal(await label('#interact span'),'Resume');await press('#interact');await tick(180);
 assert.notEqual(await clock(),paused);
 const apex=second.ghost.rows.find((r,i)=>second.ghost.moves[i]?.[1]>59&&second.ghost.moves[i]?.[1]<77);
 assert.ok(apex);
 const [min,sec]=String(await clock()).split(':').map(Number);
 await tick(Math.round((apex[0]/1000-min*60-sec)*60));await photo('watch-jump');
 await tick(Math.ceil(second.ghost.rows.at(-1)[0]*.06));
 assert.equal(await label('#interact span'),'Play again');
 const endTime=await clock();await photo('watch-end');
 await press('#interact');await tick(18);assert.notEqual(await clock(),endTime);
 await press('.backgrid');await tick(5);assert.equal(await page.locator('#garage').isVisible(),true);
 assert.deepEqual(await save(),second,'watching leaves the race and driver saves untouched');
 await press('#interact');await tick(3);assert.equal(await label('#interact span'),'Back to grid');
 await hold('w');for(let n=0;n<4;n++)await tick(580);
 await hold('w',false);await press('#interact');await tick(6);
 assert.deepEqual(await save(),second,'free ride never rewrites the fastest lap');
 assert.equal(await page.locator('#garage .echo').getAttribute('aria-pressed'),'true');
 await press('#garage .echo');
 await moveTo('dunes');await photo('exit');await enter();
 assert.equal(await page.locator('#garage .pro').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#garage .echo').getAttribute('aria-pressed'),'false');
 assert.deepEqual((await save()).ghost,second.ghost);
 assert.equal(await page.locator('#garage .ride button:last-child').getAttribute('aria-pressed'),'true');
 assert.match(await label('#garage .watch'),new RegExp(endTime));
 await rotate('lineup');await photo('return');await press('#garage .watch');await tick(97);
 await press('.backgrid');await tick(4);
 assert.deepEqual(await save(),second);
 // Leaving a paused replay through Desert must not trap the next visit
 // in playback, award another stamp or reset the driver's best.
 await press('#garage .watch');await tick(30);await press('#interact');await tick(4);
 assert.equal(await label('#interact span'),'Resume');
 await moveTo('dunes');await moveTo('circuit');await photo('after-pause');
 assert.equal(await page.locator('#garage').isVisible(),true);
 assert.equal(await page.locator('.backgrid').isVisible(),false);
 assert.deepEqual(await save(),second);
 assert.equal(power.size,6);
 if(process.argv.includes('--radio')){
   await hold('w');await tick(103);await hold('w',false);
   await radio(/^Go!$/);
   if(touch){await press('#map');await press('#rescue')}else await page.keyboard.press('r');
   await tick(1);await radio();await photo('recovery');
   assert(await page.locator('#racehud .drop').isHidden(),'Clear the starting signal on recovery');
   assert.match(await label('#toast'),/Back on the racing line/);
   assert.deepEqual(await save(),second)
 }
 await page.close();
 return {items:[...power].sort(),best:second.total}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
   const desktop=await drive(browser,false),touch=await drive(browser,true);
   console.log({desktop,touch});assert.deepEqual(touch,desktop)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
