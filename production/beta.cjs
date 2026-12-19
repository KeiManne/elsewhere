// Run after npm run web. Every URL is intercepted, including the play
// counter and postcard. No network request or message leaves the fixture.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const engine=process.env.EW_BROWSER||'chromium',pw=require('playwright')[engine];
const root=path.resolve(process.env.EW_SITE||path.join(__dirname,'../dist'));
const host='https://keithjmenezes.com',url=host+'/elsewhere',folder=process.argv[2];
const directory='km.elsewhere.players.v1',story='km.elsewhere.v1';
if(folder)fs.mkdirSync(folder,{recursive:true});

// EW_KEYBOARD=1 exercises keyboard activation throughout both desktop
// journeys. Touch still goes through real taps on the compact layout.
const keyboard=process.env.EW_KEYBOARD==='1';
async function desktop(tab,s){
 if(!keyboard)return tab.click(s);
 const control=tab.locator(s).first();
 await control.waitFor({state:'visible'});
 await control.press('Enter')
}
async function play(browser,touch){
 const options={hasTouch:touch,isMobile:touch&&engine!=='firefox',serviceWorkers:'block',
   reducedMotion:'reduce',viewport:touch?{width:390,height:844}:{width:1280,height:720}};
 const ctx=await browser.newContext(options),errors=[],mail=[],stats=[];
 const name=touch?'touch':'desk';
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 ctx.setDefaultTimeout(14500);
 let result=503;
 await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==host)return r.abort();
   if(u.pathname==='/api/play'){stats.push(r.request().postDataJSON());return r.fulfill({status:204})}
   if(u.pathname==='/api/postcard'){
     mail.push(r.request().postDataJSON());return r.fulfill({status:result})
   }
   const file=path.resolve(root,u.pathname==='/elsewhere'?'elsewhere.html':u.pathname.slice(1));
   if(r.request().method()!=='GET'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort();
   return r.fulfill({path:file})
 });
 await ctx.addInitScript(()=>{
   if(location.origin!=='https://keithjmenezes.com')return;
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.copied=s}}});
   localStorage.setItem('km.elsewhere.stats.off','1')
 });
 const p=await ctx.newPage(),other=await ctx.newPage();
 const hit=async (s,tab=p)=>touch?tab.tap(s):desktop(tab,s);
 const shot=async tag=>{if(folder)await p.screenshot({path:path.join(folder,name+'-'+tag+'.jpg'),quality:91})};
 const status=part=>p.waitForFunction(s=>document.querySelector('#post-status').textContent.includes(s),part);
 try{
   // The second title screen predates the first profile.
   await Promise.all([p,other].map(async q=>{await q.goto(url);await q.waitForSelector('#start:enabled')}));
   async function start(q,n){
     await q.bringToFront();await q.fill('#traveller',n);
     assert.equal(await q.innerText('#start span'),'Start playing');
     await hit('#start',q);await hit('#stay',q);
     if(await q.isVisible('#arrival button'))await hit('#arrival button',q)
   }
   await start(other,'Aster');
   await other.evaluate(k=>{
     const stamps=JSON.parse(localStorage.getItem(k));stamps.push('water-run','sand-song');
     localStorage.setItem(k,JSON.stringify(stamps));localStorage.setItem('km.ama.cup','empty')
   },story);
   await start(p,'Rowan');
   const state=()=>p.evaluate(([d,k])=>[JSON.parse(localStorage.getItem(d)),JSON.parse(localStorage.getItem(k)),
     JSON.parse(localStorage.getItem('km.player.1.'+k)),localStorage.getItem('km.ama.cup')],[directory,story]);
   const saved=await state();
   assert.deepEqual(saved,[['Aster','Rowan'],['dunes','water-run','sand-song'],['dunes'],'empty']);
   await other.close();await p.reload();await p.waitForSelector('#start:enabled');
   assert.equal(await p.inputValue('#traveller'),'Rowan');
   await hit('#start');if(await p.isVisible('#arrival button'))await hit('#arrival button');
   await hit('#map');await shot('places');
   await p.fill('#find-place','Chinatown');
   await hit('.return-mail button');await hit('#letter [type=submit]');await status('first');
   assert.equal(mail.length,0);
   await p.keyboard.type('Move me to platform nine.');await p.keyboard.press('Enter');
   await p.keyboard.type('E I M P /');
   const draft=await p.inputValue('#card-text');assert.equal(draft,'Move me to platform nine.\nE I M P /');
   await shot('note');await p.keyboard.press('Escape');
   assert(await p.isVisible('#book.atlas[open]'));
   assert.equal(await p.inputValue('#find-place'),'Chinatown');
   assert(await p.evaluate(()=>document.activeElement.matches('[data-feedback]')));
   await hit('#close');await hit('#post');await shot('mail');
   await hit('.postlinks [data-feedback]');assert.equal(await p.inputValue('#card-text'),draft);
   await hit('#letter [type=submit]');await status('confirm');
   assert.equal(mail.length,1);assert.deepEqual(Object.keys(mail[0]).sort(),['graphics','note','place','touch']);
   assert.equal(mail[0].place,'dunes');assert.equal(mail[0].note,draft);
   await hit('#copy-card');assert((await p.evaluate(()=>window.copied)).includes(draft));
   if(touch)for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
     await p.setViewportSize({width,height});await p.locator('#postcard').evaluate(e=>e.scrollTop=0);
     await shot('note'+width);
     assert(await p.locator('#postcard').evaluate(e=>e.clientWidth>=e.scrollWidth-1));
     assert(await p.locator('#letter [type=submit]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight),width+' send button needs scrolling');
     assert(await p.locator('#postcard button:visible').evaluateAll(buttons=>buttons.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)))
   }
   result=429;await hit('#letter [type=submit]');await status('minute');
   result=204;await hit('#letter [type=submit]');await p.waitForSelector('#sent-title:focus');await shot('sent');
   assert.equal(mail.length,3);assert.deepEqual(mail[2],mail[0]);
   await hit('#sent-card .return');await hit('.postlinks [data-feedback]');
   assert.equal(await p.inputValue('#card-text'),'');
   await hit('#letter .return');await hit('#close');assert(await p.isVisible('#world:focus'));
   assert.deepEqual(await state(),saved);
   // A profile list can be too long for the remaining disk space even
   // while a stamp fits. Don't leave an unclaimed save in slot two.
   await p.reload();await p.waitForSelector('#start:enabled');
   await p.evaluate(key=>{
     const put=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){
       if(k===key)throw new DOMException('full','QuotaExceededError');
       return put.call(this,k,v)
     }
   },directory);
   await start(p,'Kite');await hit('#map');await p.waitForSelector('.unsaved');
   assert.deepEqual(await state(),saved);
   assert.deepEqual(await p.evaluate(key=>[localStorage.getItem(key+'.active'),
     Object.keys(localStorage).filter(k=>k.startsWith('km.player.2.'))],directory),['1',[]]);
   assert.deepEqual(stats,[]);assert.deepEqual(errors,[]);
   console.log('PASS',engine,keyboard&&!touch?'keyboard':name,'two tabs, profile reload, partial quota, travel search, private postcard, failure, copy, retry, focus and opt-out')
 }catch(e){await shot('error').catch(()=>{});console.error(errors);throw e}
 finally{await ctx.close()}
}

async function offline(browser){
 const p=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce'});
 try{
   await p.addInitScript(()=>{Object.defineProperty(Storage.prototype,'setItem',{value:()=>{throw Error('quota')}})});
   await p.goto(pathToFileURL(path.resolve(__dirname,'../roam/index.html')).href);
   await desktop(p,'#start');await desktop(p,'#stay');await desktop(p,'#post');await p.waitForSelector('.unsaved');
   await desktop(p,'.postlinks [data-feedback]');assert(!await p.isVisible('#letter [type=submit]'));
   assert(await p.isVisible('#copy-card'));await p.keyboard.press('Escape');
   assert(await p.isVisible('#book.postbook[open]'));console.log('PASS',engine,'offline warning and copy-only feedback')
 }finally{await p.close()}
}
(async()=>{
 const browser=await pw.launch(engine==='chromium'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{});
 try{for(const touch of [false,true])await play(browser,touch);await offline(browser)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
