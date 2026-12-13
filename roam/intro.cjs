// Run node intro.cjs [capture-folder] after building. Real keyboard and touch
// input, native frame clock, no injected saves and no network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const engines=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const folder=process.argv[2],engine=process.env.EW_BROWSER||'chromium';
assert(['chromium','webkit','firefox'].includes(engine));
if(folder)fs.mkdirSync(folder,{recursive:true});

async function visit(browser,label,width,height,destination,file='index.html'){
 const touch=label!=='desktop';
 const p=await browser.newPage({offline:true,viewport:{width,height},isMobile:touch&&engine!=='firefox',hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
 p.setDefaultTimeout(20000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 // The opt-in keyboard run exercises native button activation without a mouse.
 // Keep the default desktop run on actual pointer events.
 const press=async s=>{
   const button=p.locator(s);
   if(touch)return button.tap();
   if(process.env.EW_KEYBOARD!=='1')return button.click();
   await button.focus();await button.press('Enter')
 };
 const focused=s=>p.evaluate(s=>document.activeElement.matches(s),s);
 const guide=p.locator('#departures');
 const choose=async id=>{
   await guide.waitFor({state:'hidden'});
   await p.locator('#stage:not(.cover)[data-place="'+id+'"]').waitFor();
   assert(await focused('#world'),'return control to the player');
   assert.equal(await p.locator('#ui').evaluate(el=>el.inert),false)
 };
 try{
   await p.goto(pathToFileURL(path.join(__dirname,file)).href);
   assert(await guide.isHidden(),'title stays clear');
   if(!touch)await p.fill('#traveller','Aster');
   await press('#start');
   await guide.waitFor();
   assert(await focused('#departures'),'focus starts inside the guide');
   assert.match(await p.innerText('#mission-copy'),/four[\s\S]*Keith’s house[\s\S]*Alba/i);
   const cards=p.locator('[data-depart]');
   assert.equal(await cards.count(),4);
   assert.equal(new Set(await cards.locator('.source').allTextContents()).size,4);
   await cards.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
   await guide.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect.getComputedTiming().endTime)).map(a=>a.finished)));
   if(folder)await p.screenshot({path:path.join(folder,'intro-'+label+'.jpg'),quality:94});
   const layout=await guide.evaluate(el=>{
     const bounds=el.getBoundingClientRect();
     const clipped=[...el.querySelectorAll('button')].filter(b=>{
       const r=b.getBoundingClientRect();
       return r.left<bounds.left||r.right>bounds.right||r.width<40||r.height<40||r.top<bounds.top||r.bottom>bounds.top+el.scrollHeight+1
     });
     return {clipped:clipped.map(b=>b.textContent),overflow:el.scrollWidth-el.clientWidth,scroll:el.scrollHeight-el.clientHeight}
   });
   assert.deepEqual(layout.clipped,[],label+' inaccessible choices');
   assert(layout.overflow<=1,label+' horizontal overflow');
   if(!touch){
     for(const key of ['t','r','q','f','w','p','i']){
       await p.keyboard.press(key);
       assert(await guide.isVisible(),key+' must not dismiss the guide')
     }
     for(const [key,s] of [['Tab','[data-depart=city]'],['Tab','[data-depart=valley]'],['Shift+Tab','[data-depart=city]'],['Shift+Tab','#stay'],['Tab','[data-depart=city]'],['ArrowRight','[data-depart=valley]'],['ArrowLeft','[data-depart=city]']]){
       await p.keyboard.press(key);
       assert(await focused(s),key+' should focus '+s)
     }
     await p.keyboard.press('Enter')
   }else await press(destination==='dunes'?'#stay':'[data-depart="'+destination+'"]');
   await choose(destination);
   if(!touch){
     await press('#arrival button');
     await p.locator('#switch span',{hasText:'Steal Altima'}).waitFor();
     await p.keyboard.press('f');
     await p.locator('#post[aria-label*="1 of 4"]').waitFor();
     await p.keyboard.press('p');
     await press('#destinations-link');
     await guide.waitFor();
     assert.match(await p.innerText('#stay'),/Back to the game/i);
     assert.equal(await p.innerText('[data-depart=city] .errand'),'Stamp collected');
     await p.keyboard.press('q');
     assert(await guide.isVisible());
     await press('[data-depart=city]');
     await choose(destination);
     await p.locator('#switch span',{hasText:'Get out'}).waitFor();
     await p.keyboard.press('p');
     await press('#destinations-link');
     await p.keyboard.press('Escape');
     await choose(destination);
     await p.reload();
     assert.equal(await p.inputValue('#traveller'),'Aster');
     assert.equal(await p.innerText('#start span'),'Continue');
     await press('#start');
     await choose('dunes');
     assert.match(await p.getAttribute('#post','aria-label'),/1 of 4/);
     await p.reload();
     await p.fill('#traveller','Rowan');
     await p.focus('#world');
     await p.keyboard.press('Enter');
     await guide.waitFor();
     assert.equal(await p.locator('[data-depart].earned').count(),0,'new player has a separate stamp book');
     await p.reload();
     assert.equal(await p.innerText('#start span'),'Start playing','uncommitted choice');
     await press('#start');
     await guide.waitFor();
     await press('#stay');
     await choose('dunes')
   }else if(label==='small'||label==='phone'){
     await press('#post');
     assert(await p.locator('#book').evaluate(b=>b.scrollWidth<=b.clientWidth+1),'missions fit');
     await press('#destinations-link');
     await guide.waitFor();
     await press('#stay');
     await choose(destination)
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',label,touch?'touch':process.env.EW_KEYBOARD==='1'?'keyboard':'mouse',width+'x'+height,destination,'scroll',layout.scroll+'px')
 }catch(e){if(errors.length)console.error(errors);throw e}finally{await p.close()}
}
(async()=>{
 const b=await engines[engine].launch(engine!=='chromium'?{}:process.platform==='darwin'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 try{
   await visit(b,'desktop',1440,900,'city');
   await visit(b,'phone',390,844,'valley');
   await visit(b,'landscape',844,390,'liner');
   await visit(b,'compact',375,720,'circuit');
   await visit(b,'small',320,568,'dunes');
   await visit(b,'embed',960,552,'dunes','inline.html');
   await visit(b,'embed-phone',390,635,'city','inline.html')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
