// Use existing voice lines for both private files and a temporary soundtrack.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const engine=process.env.EW_BROWSER||'chromium',out=process.argv.slice(2).find(a=>!a.startsWith('--'));
const shared=process.argv.includes('--shared'),tracks=new Map();
const live=process.argv.includes('--live'),offline=process.argv.includes('--offline'),release=live||offline||process.argv.includes('--release');
assert(!live||!offline&&!shared,'Use --live by itself');
let site=path.resolve(process.env.EW_SITE||__dirname+'/../dist');
const bytes=fs.readFileSync(__dirname+'/../roam/voices/660fa88408a7.mp3');
const origin=live?'https://keithjmenezes.com':'https://elsewhere.test',unavailable=process.argv.includes('--private');
const stops=['valley','circuit','liner','cantina','jazz'];
if(release){
 const {recordings}=require('../roam/build.cjs');
 const all=recordings(b=>offline?'data:'+b.length:'/assets/elsewhere/music/'+require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,16)+'.mp3');
 for(const id of ['dunes','orbit',...stops.slice(0,-1)]){
   assert(all[id],'Missing release track for '+id);tracks.set(id,all[id])
 }
}
async function streaming(request){
 // The CDN can enable CORS on an audio file even with an embedding restriction.
 for(const [id,src] of tracks){
   const res=await request.get(origin+src,{headers:{Range:'bytes=0-127',Origin:'https://different-site.invalid'},maxRedirects:0});
   const h=res.headers();
   assert.equal(res.status(),206,id);
   assert.match(h['content-type'],/^audio\/mpeg/,id);
   assert.match(h['content-range'],/^bytes 0-127\//,id);
   assert.equal((await res.body()).length,128,id);
   assert.equal(h['cross-origin-resource-policy'],'same-origin',id);
   assert.ok(!h['access-control-allow-origin']||h['access-control-allow-origin']===origin,id+' open to other sites');
   await res.dispose()
 }
 console.log('PASS partial playback and cross-origin rules on all six recordings')
}
function pack(dir){
 const base=path.resolve(__dirname,'../roam'),page=path.join(dir,'elsewhere.html');
 fs.copyFileSync(path.join(base,'index.html'),page);
 const clips=[...new Set(Object.values(require('../roam/voices/lines.json')))];
 for(const id of stops){
   const clip=fs.readFileSync(path.join(base,'voices',clips.shift()+'.mp3'));
   const hash=require('node:crypto').createHash('sha256').update(clip).digest('hex').slice(0,16);
   tracks.set(id,'/assets/elsewhere/music/'+hash+'.mp3');
   fs.writeFileSync(path.join(dir,(id==='jazz'?'lounge':id)+'.mp3'),clip)
 }
 require('node:child_process').execFileSync(process.execPath,[path.join(base,'web.cjs'),page],
   {env:{...process.env,EW_SOUNDTRACK:dir}});
 for(const name of tracks.values())assert(fs.existsSync(path.join(dir,name)),'Missing soundtrack file '+name)
}
function monitor(){
 const sizes=new Map(),make=URL.createObjectURL.bind(URL),release=URL.revokeObjectURL.bind(URL);
 URL.createObjectURL=file=>{const url=make(file);sizes.set(url,file.size);return url};
 URL.revokeObjectURL=url=>{sizes.delete(url);release(url)};
 if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1','["dunes","house","jazz","coordinates"]');
 const media=[],open=AudioContext.prototype.createMediaElementSource;
 AudioContext.prototype.createMediaElementSource=function(player){
   const source=open.call(this,player);
   if(player.tagName==='AUDIO'){
     const meter=this.createAnalyser(),signal=new Float32Array(meter.fftSize);
     source.connect(meter);media.push({meter,player,signal})
   }
   return source
 };
 window.notes=()=>media.filter(m=>m.player.getAttribute('src')).map(({player,meter,signal})=>{
   meter.getFloatTimeDomainData(signal);
   const src=player.src;
   const path=sizes.has(src)?'data:'+sizes.get(src):new URL(src).pathname;
   return {time:player.currentTime,samples:signal.some(v=>Math.abs(v)>.001),path,local:src.startsWith('blob:'),loop:player.loop}
 })
}
async function test(b,touch){
 const side=touch?'touch':'desk';
 const p=await b.newPage({hasTouch:touch,isMobile:touch&&engine!=='firefox',viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:'reduce'});
 const errors=[],outside=[],requests=new Set(),songs=new Set(tracks.values());
 const hit=async s=>{
   const el=p.locator(s);
   if(touch)return el.tap();
   if(engine==='webkit'){await el.focus();return p.keyboard.press('Enter')}
   return el.click()
 };
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(live?32000:11000);
 if(live)await p.addInitScript(()=>localStorage.setItem('km.elsewhere.stats.off','1'));
 await p.addInitScript(monitor);
 if(unavailable)await p.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:null}));
 await p.route('**/*',r=>{
   const url=new URL(r.request().url());
   if(url.protocol==='blob:'||offline&&url.protocol==='file:')return r.continue();
   if(songs.has(url.pathname))requests.add(url.pathname);
   if(url.origin!==origin||r.request().method()!=='GET'){
     if(!url.hostname.includes('typekit')&&!url.hostname.includes('vercel')&&!url.hostname.includes('fonts.'))outside.push(url.host);
     return r.abort()
   }
   if(live)return url.pathname.startsWith('/api/')?r.abort():r.continue();
   const file=path.resolve(site,url.pathname==='/elsewhere'?'elsewhere.html':url.pathname.slice(1));
   return file.startsWith(site+path.sep)&&fs.existsSync(file)?r.fulfill({path:file}):r.abort()
 });
 const photo=async name=>{
   if(out)await p.screenshot({path:path.join(out,side+'-'+name+'.jpg'),type:'jpeg',quality:91})
 };
 async function begin(){
   await hit('#start');
   if(await p.isVisible('#stay'))await hit('#stay');
   if(await p.isVisible('#arrival button'))await hit('#arrival button');
   await p.locator('#stage:not([inert]) #map').waitFor()
 }
 async function records(){
   await hit('#map');
   if(await p.isVisible('#leaf-nav'))await hit('[aria-controls=map-tools]');
   await hit('#records');await p.locator('#book.soundtrack[open]').waitFor();
   assert.equal(await p.locator('.records a[target=_blank]').count(),4);
   assert.equal(await p.locator('.records section').count(),7)
 }
 const go=async id=>{
   await hit('#map');
   if(await p.isVisible('#leaf-nav'))await hit('[aria-controls=directory]');
   await hit('[data-go='+id+']');await p.locator('#book').waitFor({state:'hidden'});
   await p.locator('#stage[data-place='+(id==='cantina'?'liner':id)+']:not([inert])').waitFor()
 };
 const playing=(track=null)=>p.waitForFunction(track=>{
   const m=notes();
   return m.length===1&&m[0].time>.08&&m[0].samples&&m[0].loop&&(track?m[0].path===track:m[0].local)
 },track,{polling:41});
 const silent=()=>p.waitForFunction(()=>!notes().length,null,{polling:39});
 const row=id=>p.locator('[data-record='+id+']');
 const choose=async(id,bad=false)=>{
   await row(id).locator('input').setInputFiles({name:bad?'corrupt.mp3':id+' <live>.mp3',mimeType:'audio/mpeg',buffer:bad?Buffer.from('not audio'):bytes});
   await row(id).locator('output').filter({hasText:bad?'Can’t play':id+' <live>.mp3'}).waitFor()
 };
 try{
   await p.goto(offline?require('node:url').pathToFileURL(process.env.EW_GAME||path.join(__dirname,'../roam/index.html')).href:origin+'/elsewhere',{waitUntil:'domcontentloaded'});
   assert.equal(requests.size,0,'Recording downloaded before play');
   await begin();
   if(release){
     const expected=new Set();
     async function check(id){
       const track=tracks.get(id);
       await playing(track);
       expected.add(track);if(!offline)assert.deepEqual(requests,expected);
       console.log(side,id,'playing')
     }
     await p.waitForTimeout(360);
     assert.equal(requests.size,0,'Desert music requested before setting out');
     if(touch)await hit('#switch');else await p.keyboard.down('w');
     await check('dunes');
     if(touch)await hit('#switch');else await p.keyboard.up('w');
     await hit('#launch');await check('orbit');
     await hit('#sound');await silent();await hit('#sound');await check('orbit');
     await hit('#launch');await check('dunes');
     for(const id of stops.slice(0,-1)){await go(id);await check(id)}
     await go('city');await silent();
     await records();
     for(const id of tracks.keys())assert.equal(await row(id).locator('.choose').textContent(),'Change');
     assert.equal(await row('lounge').locator('.choose').textContent(),'Add file');
     assert.match(await row('lounge').textContent(),/Suggestion/);
     await photo('included');await hit('#close');
     assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
     console.log('PASS',engine,offline?'portable':live?'live':'web',side,'soundtrack, takeoff, mute, landing and city');
     return
   }
   if(shared){
     assert.equal(requests.size,0,'Music loaded on Arrakis');
     const expected=new Set();
     for(const [id,track] of tracks){
       await go(id);await playing(track);
       expected.add(track);assert.deepEqual(requests,expected)
     }
     await records();await choose('lounge');await playing();
     assert.equal(await row('lounge').locator('a').isVisible(),false);
     assert.equal(await row('lounge').locator('.remove').textContent(),'Restore');
     await hit('[data-record=lounge] .remove');await playing(tracks.get('jazz'));
     assert.equal(await row('lounge').locator('a').isVisible(),true);
     const volume=p.locator('.sleeve input');
     await volume.fill('0');await silent();await volume.fill('70');await playing(tracks.get('jazz'));
     await hit('#close');await go('dunes');await silent();
     // A failed song must release the player. An old request that finishes
     // after travelling must never replace the new room's song.
     const bad=origin+tracks.get('valley'),late=origin+tracks.get('circuit');
     await p.route(bad,r=>r.fulfill({status:503,body:''}));
     await Promise.all([p.waitForResponse(bad),go('valley')]);await silent();
     let resume;
     const stalled=new Promise(resolve=>resume=resolve);
     await p.route(late,async r=>{await stalled;await r.fulfill({path:path.join(site,tracks.get('circuit'))})});
     await Promise.all([p.waitForRequest(late),go('circuit')]);
     await go('liner');resume();await playing(tracks.get('liner'));
     await go('dunes');await silent();
     assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
     console.log('PASS',engine,side,'room tracks, lazy fetch, private override, restore, mute, failed and late requests');
     return
   }
   await records();await photo('empty');
   await choose('valley');await choose('valley',true);
   assert.equal(await row('valley').locator('.choose').textContent(),'Replace');
   for(const id of ['circuit','liner','cantina','lounge'])await choose(id);
   await silent();await photo('full');
   const volume=p.locator('.sleeve input');await volume.fill('47');
   if(touch){
     for(const [width,height] of [[320,568],[568,320],[390,844]]){
       await p.setViewportSize({width,height});
       await p.waitForFunction(w=>innerWidth===w,width);
       assert(await p.locator('#book').evaluate(b=>b.scrollWidth<=b.clientWidth+1));
       await photo('full-'+width)
     }
   }
   await hit('#book .back');await hit('#close');
   if(!unavailable){
     await p.reload({waitUntil:'domcontentloaded'});await begin();await records();
     assert.equal(await p.locator('.sleeve input').inputValue(),'47');
     assert.equal(await p.locator('.records .remove:visible').count(),5);
     assert.equal(await p.locator('live').count(),0);
     await hit('#close')
   }
   for(const id of stops){
     await go(id);await playing();console.log(side,id,'decoded in the game mix')
   }
   await p.waitForFunction(()=>notes()[0]?.time>.85);
   await hit('#sound');await silent();await hit('#sound');await playing();
   assert(await p.evaluate(()=>notes()[0].time>.77),'Unmute restarted the record');
   await records();await volume.fill('0');await silent();await volume.fill('100');await playing();
   await hit('[data-record=lounge] .remove');await silent();
   await hit('#close');await go('dunes');await silent();
   if(!unavailable){
     // Start from the title with another local traveller. Their record
     // collection and volume must be independent of the previous save.
     await p.reload({waitUntil:'domcontentloaded'});
     await p.fill('#traveller','Lena');
     await begin();await records();
     assert.equal(await p.locator('.sleeve input').inputValue(),'100');
     assert.equal(await p.locator('.records .remove:visible').count(),0);
     await hit('#close');await go('valley');await silent();
     await p.reload({waitUntil:'domcontentloaded'});
     await p.fill('#traveller','Guest');
     await begin();await records();
     assert.equal(await p.locator('.records .remove:visible').count(),4);
     await hit('#close');await go('valley');await playing()
   }
   assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
   console.log('PASS',engine,side,unavailable?'no database':'reload','bad file, volume, mute, removal, exit, no uploads')
 }catch(e){
   console.error(await p.evaluate(()=>[document.querySelector('#stage').dataset.place,notes(),document.querySelector('#book').className]));
   await photo('error');throw e
 }finally{await p.close()}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const browser=await require('playwright')[engine].launch(engine==='chromium'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:engine==='firefox'?{firefoxUserPrefs:{'webgl.force-enabled':true}}:{});
 const temp=shared&&fs.mkdtempSync(path.join(require('node:os').tmpdir(),'elsewhere-music-'));
 try{
   if(live){
     const ctx=await browser.newContext();
     try{await streaming(ctx.request)}finally{await ctx.close()}
   }
   if(shared){pack(temp);site=temp}
   for(const touch of [false,true])await test(browser,touch)
 }finally{
   await browser.close();
   if(temp)fs.rmSync(temp,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1});
