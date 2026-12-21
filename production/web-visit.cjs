// Track the union of requested files once per fresh visit. Use gzip on
// the document, count media in full and refuse requests outside the fixture.
const engines=require('playwright'),assert=require('node:assert/strict');
const engine=process.env.EW_BROWSER||'chromium';
assert(['chromium','webkit','firefox'].includes(engine));
const keys=process.env.EW_KEYBOARD==='1';
const path=require('node:path'),fs=require('node:fs'),{gzipSync}=require('node:zlib');
const texture=(name,ext='webp',type='surfaces')=>require('node:crypto').createHash('sha256')
 .update(fs.readFileSync(path.join(__dirname,'../roam/'+type+'/'+name+'.'+ext))).digest('hex').slice(0,16)+'.'+ext;
// --link shares one simulated 20 Mbit/s downlink across the files.
// Add 60 ms latency per request, allowing concurrent requests to overlap.
const link=process.argv.includes('--link'),slowStart=process.argv.includes('--slow-start');
const denyRoom=process.argv.includes('--deny-room'),denyMain=process.argv.includes('--deny-main');
const venue=/\/(jazz|gym|melbourne|taqueria|nyc)-\w+\.js$/;
const chiefs=process.argv.includes('--chiefs');
const studio=process.argv.includes('--studio'),team=texture('pier'),loft=texture('loft'),shell=texture('orbital');
const melbourne=process.argv.includes('--melbourne'),banks=texture('yarra'),sky=texture('yarraSky'),shops=texture('shopfronts'),lane=texture('celestial');
const supper=process.argv.includes('--supper'),kitchen=texture('comal'),host=texture('supper'),hum=texture('supper','mp3','music');
const nyc=process.argv.includes('--nyc'),covers=texture('covers'),playbill=texture('playbill');
const roomSheets=chiefs?['last-call','press','session','oiled','marquetry','hide','landing','rain-street','cut-glass','twill']:
 supper?['comal','inox','fired','masa','tranvia','ice-tea','palm','filling','twill']:nyc?['theatre','tickets']:[];
const lounge=roomSheets.map(file=>texture(file));
const carriage=['oak','brushed','grainLeather'].map(file=>texture(file));
const square=texture('square','mp3','music');
const quiet=process.argv.includes('--reduced'),reel=texture('broadway','mp4');
const faces=texture('nami'),salon=texture('volga'),village=texture('sirocco');
const visitSteps=process.argv.includes('--village'),keeper=process.argv.includes('--keeper');
const denyFetch=process.argv.includes('--deny-fetch');
const faults=process.argv.includes('--faults'),noBitmap=process.argv.includes('--no-bitmap');
const dir=path.resolve(process.argv[2]||'dist'),out=process.argv[3],origin='https://elsewhere.test';
async function run(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},
   deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch&&engine!=='firefox',serviceWorkers:'block'});
 const seen=new Map(),errors=[],sizes={},attempts=[],wire={};
 let sent=0,release,available=0,closed=denyRoom;
 const roomLoads=[];
 async function tryAgain(place,button){
   await page.locator('#toast',{hasText:'Couldn’t open'}).waitFor({timeout:16000});
   assert.equal(await page.locator('#stage').getAttribute('data-place'),place);
   assert.equal(await page.locator('#stage').evaluate(el=>el.inert),false);
   closed=false;
   await hit(button)
 }
 const loading=new Promise(done=>release=done),faceRequests=[];
 if(supper)await page.addInitScript(()=>{
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','melbourne','taqueria-supper']));
   localStorage.setItem('km.sin-nombre.order','pork');localStorage.setItem('km.captions','on')
 });
 if(noBitmap)await page.addInitScript(()=>{delete window.createImageBitmap});
 if(visitSteps&&faults)await page.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype,get=proto.getExtension;
   proto.getExtension=function(name){
     return name==='EXT_color_buffer_float'?null:get.call(this,name)
   }
 });
 page.setDefaultTimeout(18000);
 const hit=async selector=>{
   if(selector.startsWith('[data-go')&&await page.locator('#directory[inert]').count())await hit('#leaf-nav [aria-controls=directory]');
   const button=page.locator(selector).first();
   if(touch)return button.tap();
   if(!keys)return button.click();
   await button.waitFor({state:'visible'});await button.focus();await button.press('Enter')
 };
 const mode=touch?'touch':'desk';
 await page.addInitScript(([faces,salon,team,banks,sky,shops,lane,kitchen,host,hum,covers,playbill,square,lounge])=>{
   if(lounge.length)window.sheets={};
   const lines=new WeakSet(),spoken=new WeakSet(),restaurant=new WeakSet(),street=new WeakSet();
   window.broadwayVoices=0;
   const body=Response.prototype.arrayBuffer,play=AudioBufferSourceNode.prototype.start;
   Response.prototype.arrayBuffer=async function(){
     const data=await body.call(this);
     if(this.url.endsWith(hum))restaurant.add(data);
     if(this.url.endsWith(square))street.add(data);
     if(this.url.includes('/voices/'))lines.add(data);
     return data
   };
   AudioBufferSourceNode.prototype.start=function(...args){
     const result=play.apply(this,args);
     if(this.loop&&restaurant.has(this.buffer))window.heardSupper=true;
     if(this.loop&&street.has(this.buffer)){
       window.broadwayVoices++;
       this.addEventListener('ended',()=>window.broadwayVoices--)
     }
     if(spoken.has(this.buffer))window.talking=this.buffer.duration;
     return result
   };
   // Keep the URL identity through the off-thread decode. Only count the
   // exact cast sheet once it reaches WebGL, even if other bitmaps arrive.
   const pictures=new WeakMap(),bitmaps=new WeakMap();
   const readBlob=Response.prototype.blob,bitmap=window.createImageBitmap;
   Response.prototype.blob=async function(){
     const data=await readBlob.call(this);
     if(this.url.endsWith(faces))pictures.set(data,faces);
     if(this.url.endsWith(team))pictures.set(data,team);
     if(this.url.endsWith(banks))pictures.set(data,banks);
     if(this.url.endsWith(shops))pictures.set(data,shops);
     if(this.url.endsWith(host))pictures.set(data,host);
     if(this.url.endsWith(kitchen))pictures.set(data,kitchen);
     if(this.url.endsWith(lane))pictures.set(data,lane);
     if(this.url.endsWith(covers))pictures.set(data,covers);
     if(this.url.endsWith(playbill))pictures.set(data,playbill);
     if(this.url.endsWith(sky))pictures.set(data,sky);
     if(this.url.endsWith(salon))pictures.set(data,salon);
     for(const file of lounge)if(this.url.endsWith(file))pictures.set(data,file);
     return data
   };
   if(bitmap)window.createImageBitmap=async function(src,...args){
     const image=await bitmap.call(this,src,...args);
     if(pictures.has(src))bitmaps.set(image,pictures.get(src));
     return image
   };
   const tex=WebGL2RenderingContext.prototype.texSubImage2D;
   WebGL2RenderingContext.prototype.texSubImage2D=function(...args){
     const source=args.at(-1),result=tex.apply(this,args);
     const reached=sheet=>source?.src?.endsWith(sheet)&&source.naturalWidth||bitmaps.get(source)===sheet&&source.width;
     if(reached(faces)&&!window.castReady)window.castReady=performance.now();
     if(reached(team))window.officeFaces=true;
     if(reached(banks))window.roofs=true;
     if(reached(shops))window.merchants=true;
     if(reached(host))window.cooks=true;
     if(reached(kitchen))window.roomReady=true;
     if(reached(lane))window.lane=true;
     if(reached(covers))window.covers=true;
     if(reached(playbill))window.playbill=true;
     if(source instanceof HTMLCanvasElement&&source.width===768&&source.height===512){
       const ink=source.getContext('2d')?.getImageData(0,0,768,146).data;
       if(ink){
         const colour=(x,y)=>ink[4*(y*768+x)]-ink[4*(y*768+x)+2];
         if(colour(19,12)>50&&colour(403,12)<-15)window.reprinted=true
       }
     }
     if(reached(sky))window.cloudPlate=true;
     if(source?.width===480&&source?.height===810)window.officeStills=true;
     if(reached(salon))window.coachReady=true;
     for(const file of lounge)if(reached(file))window.sheets[file]??=performance.now();
     if(source?.naturalWidth===2048&&source.naturalHeight===1024)window.atlas=true;
     return result
   };
   const decode=AudioContext.prototype.decodeAudioData;
   AudioContext.prototype.decodeAudioData=function(data,...args){
     const size=data.byteLength,sound=decode.call(this,data,...args);
     if(street.has(data))sound.then(b=>street.add(b),()=>{});
     if(restaurant.has(data))sound.then(b=>restaurant.add(b),()=>{});
     if(lines.has(data))sound.then(b=>spoken.add(b),()=>{});
     if(size>300000)sound.then(b=>window.bandReady=b.duration>0,()=>window.bandFailed=true);
     return sound
   }
 },[visitSteps?village:faces,salon,team,banks,sky,shops,lane,kitchen,host,hum,covers,playbill,square,lounge]);
 if(nyc&&quiet)await page.emulateMedia({reducedMotion:'reduce'});
 if(studio||nyc)await page.addInitScript(()=>{
   const play=HTMLVideoElement.prototype.play;
   window.films=new Set();
   HTMLVideoElement.prototype.play=function(){films.add(this);window.projector=this;return play.call(this)}
 });
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/WebGL:|Shader Error|GL_INVALID|INVALID_OPERATION|Context Lost/.test(m.text()))errors.push(m.text().slice(0,130))});
 await page.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.origin!==origin||r.request().method()!=='GET')return r.abort();
   const name=url.pathname==='/elsewhere'?'elsewhere.html':decodeURIComponent(url.pathname.slice(1));
   const file=path.resolve(dir,name);
   if(!file.startsWith(dir+path.sep)||!fs.existsSync(file)){
     if(!name.startsWith('_vercel')&&name!=='favicon.ico')errors.push('Missing '+name);
     return r.fulfill({status:404,body:''})
   }
   const id=name.match(venue)?.[1];
   if(id)roomLoads.push(id);
   if(denyMain&&name.includes('/main-')||closed&&id===(chiefs?'jazz':'taqueria')){
     attempts.push(name+url.search);return r.fulfill({status:503,body:''})
   }
   if(slowStart&&name.includes('/main-'))await loading;
   const bytes=fs.statSync(file).size;
   if(process.env.EW_REPEAT&&seen.has(name))console.error(mode,'repeat',name,bytes);
   seen.set(name,/\.(html|js)$/.test(name)?gzipSync(fs.readFileSync(file)).length:bytes);
   sent+=seen.get(name);
   if(link){
     available=Math.max(available,performance.now()+60)+seen.get(name)/2500;
     await new Promise(done=>setTimeout(done,Math.max(0,available-performance.now())))
   }
   if(visitSteps&&name.endsWith(village)){
     const via=r.request().resourceType();
     faceRequests.push(via);
     if(denyFetch&&via==='fetch')return r.abort('blockedbyclient')
   }
   if(visitSteps&&name.endsWith(village)||keeper&&name.includes('/voices/'))await loading;
   if(faults&&name.startsWith('assets/elsewhere/')){
     if(lounge.some(id=>name.endsWith(id))){
       attempts.push(name);
       return name.endsWith(lounge[1])?r.fulfill({body:Buffer.alloc(300),contentType:'image/webp'}):r.fulfill({status:503,body:''})
     }
     if(name.endsWith(playbill)){
       attempts.push(name);
       return r.fulfill({body:Buffer.alloc(bytes),contentType:'image/webp'})
     }
     if(name.endsWith(covers)||name.includes('/voices/')||name.endsWith(faces)||name.endsWith(village)||name.endsWith(team)||name.endsWith('.mp4')||name.endsWith(salon)||name.endsWith(banks)||name.endsWith(sky)||name.endsWith(shops)||name.endsWith(lane)||name.endsWith(kitchen)||name.endsWith(host)){
       attempts.push(name);
       return r.fulfill({status:503,body:''})
     }
     if(name.includes('/music/')||name.endsWith('.jpg')&&bytes>400000&&bytes<480000){
       attempts.push(name);
       return r.fulfill({body:Buffer.alloc(bytes),contentType:name.endsWith('mp3')?'audio/mpeg':'image/jpeg'})
     }
     await new Promise(done=>setTimeout(done,390))
   }
   return r.fulfill({path:file})
 });
 async function count(stage){
   await page.waitForLoadState('networkidle');
   wire[stage]=sent;
   sizes[stage]=Array.from(seen.values()).reduce((a,b)=>a+b,0);
   if(out)await page.screenshot({path:path.join(out,mode+'-'+stage+'.jpg'),type:'jpeg',quality:90});
   console.error(mode,stage,sizes[stage],seen.size)
 }
 try{
   if(slowStart){
     await page.goto(origin+'/elsewhere',{waitUntil:'commit'});
     const start=page.locator('#start');
     await start.waitFor();
     assert.ok(await start.isDisabled(),'an early tap must not reload the game');
     assert.ok(await page.locator('#traveller').isDisabled());
     assert.equal(await start.innerText(),'Loading…');
     await start.evaluate(el=>el.click());
     release();
     await page.waitForFunction(()=>!document.querySelector('#start').disabled);
     assert.ok(await page.locator('#traveller').isEnabled());
     assert.equal(await start.innerText(),'Start playing')
   }else await page.goto(origin+'/elsewhere');
   if(denyMain){
     await page.locator('#error',{hasText:'Couldn’t load Elsewhere'}).waitFor();
     assert.equal(attempts.length,1);assert.deepEqual(errors,[]);
     return {mode,attempts}
   }
   await page.locator('#world canvas').waitFor();
   await count('title');
   await hit('#start');
   if(!supper){
     await page.locator('[data-depart]').first().waitFor();
     await page.waitForFunction(()=>[...document.querySelectorAll('[data-depart] img')].filter(i=>i.naturalWidth>0).length===4);
     await page.waitForTimeout(780);await count('choice');
     await hit('#stay')
   }
   await page.locator('#stage:not(.cover)[data-place=dunes]').waitFor();
   if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
   await page.waitForTimeout(650);await count('dunes');
   assert.deepEqual(roomLoads,[],'A side trip loaded in the desert');
   assert(wire.dunes<5_000_000,'First visit exceeded 5 MB');
   assert(![...seen.keys()].some(k=>k.includes('/music/')));
   assert(![...seen.keys()].some(k=>k.includes('/voices/')));
   assert(![...seen.keys()].some(k=>k.endsWith(faces)),'Port cast requested in the dunes');
   assert(![...seen.keys()].some(k=>k.endsWith(village)),'Village faces requested at the ridge');
   if(keeper){
     await hit('#map');await hit('[data-go=valley]');
     await page.locator('#stage[data-place=valley]').waitFor();
     await page.waitForTimeout(560);
     if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
     await count('valley');
     assert(![...seen.keys()].some(k=>k.includes('/voices/')),'Speech loaded before the player asked');
     await page.keyboard.down('d');await page.waitForTimeout(350);await page.keyboard.up('d');
     const yui=page.locator('#interact',{hasText:'Talk to Yui'});
     await page.keyboard.down('w');
     try{await yui.waitFor({timeout:3600})}finally{await page.keyboard.up('w')}
     const request=page.waitForRequest('**/voices/*.mp3');
     await hit('#interact');await request;await page.waitForTimeout(420);
     await hit('#later');release();await page.waitForTimeout(420);
     assert(!await page.evaluate(()=>window.talking||localStorage.getItem('km.yui.gift')),'A cancelled line or gift came back');
     await hit('#interact');
     if(faults)await page.locator('#subtitles b',{hasText:'Yui'}).waitFor();
     else await page.waitForFunction(()=>window.talking>5);
     await page.waitForTimeout(2730);
     await count('speaker');
     assert.equal(!!await page.evaluate(()=>window.talking),!faults,'Yui voice fallback');
     assert.equal(attempts.some(k=>k.includes('/voices/')),faults,'Audio fault exercised');
     await hit('#reply');await page.waitForFunction(()=>localStorage.getItem('km.yui.gift')==='yes');
     assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('km.valley.inventory.v2')).stock[15]),1);
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,attempts,files:Object.fromEntries(seen)}
   }
   if(visitSteps){
     // Keep the image pending until the conversation is in close-up.
     // On the fault run deny floating point targets, the image and the voice.
     if(touch){await hit('#map');await hit('#rescue')}else await page.keyboard.press('r');
     const nap=ms=>page.waitForTimeout(ms);
     const c=touch&&await page.context().newCDPSession(page);
     await nap(730);
     await require('./turn.cjs')({p:page,c,touch,nap})(-194);await nap(367);
     await page.keyboard.down('w');
     try{await page.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('Talk to Ama'),null,{timeout:13000})}
     finally{await page.keyboard.up('w')}
     await page.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('Talk to Ama'));
     await hit('#interact');await page.locator('#reply').waitFor();
     await nap(450);
     assert([...seen.keys()].some(k=>k.endsWith(village)),'Missing village request');
     assert(!await page.evaluate(()=>window.castReady),'Unexpected early face upload');
     if(out)await page.screenshot({path:path.join(out,mode+'-waiting.jpg'),quality:94});
     release();
     if(faults)await page.locator('#subtitles b',{hasText:'Ama'}).waitFor();
     else await page.waitForFunction(()=>window.castReady&&window.talking>0);
     await count('ama');
     assert.equal(!!await page.evaluate(()=>window.castReady),!faults,'Village texture upload');
     await hit('#reply');
     await page.waitForFunction(()=>JSON.parse(localStorage.getItem('km.elsewhere.v1')).includes('water-errand'));
     // Retry via Image only when the browser blocks fetch, never on a 503.
     assert.deepEqual(faceRequests,noBitmap?['image']:denyFetch?['fetch','image']:['fetch']);
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,attempts,faceRequests,files:Object.fromEntries(seen)}
   }
   await hit('#map');
   if(chiefs){
     await hit('[data-go=city]');
     await page.locator('#stage[data-place=city]').waitFor();
     if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
     await count('pavement');
     assert.deepEqual(roomLoads,[],'A side trip loaded on Ocean Drive');
     assert(![...seen.keys()].some(k=>lounge.some(id=>k.endsWith(id))),'Chiefs loaded before the visit');
     const hold=async(key,ms)=>{
       await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key)
     };
     await hold('d',1600);await hold('w',touch?960:700);
     await page.locator('#interact span',{hasText:'Go upstairs'}).waitFor();
     // Timestamp the change inside the game. An extra Playwright round
     // trip can hide a late texture on the first frame in the room.
     await page.evaluate(()=>{
       const stage=document.querySelector('#stage');
       const observe=new MutationObserver(()=>{
         if(stage.dataset.place==='jazz'){
           window.jazzEntry=performance.now();observe.disconnect()
         }
       });
       observe.observe(stage,{attributes:true,attributeFilter:['data-place']})
     });
     await hit('#interact');
     if(denyRoom)await tryAgain('city','#interact');
     const entry=await (await page.waitForFunction(()=>window.jazzEntry)).jsonValue();
     if(out)await page.screenshot({path:path.join(out,mode+'-open.jpg')});
     await page.waitForTimeout(320);
     if(out)await page.screenshot({path:path.join(out,mode+'-first.jpg')});
     if(faults)assert.equal(new Set(attempts.filter(name=>lounge.some(id=>name.endsWith(id)))).size,lounge.length);
     else await page.waitForFunction(n=>Object.keys(window.sheets).length===n,lounge.length);
     await count('chiefs');
     assert.deepEqual(roomLoads.slice(attempts.filter(k=>k.endsWith('.js')||k.includes('.js?')).length),['jazz']);
     const sheets=await page.evaluate(()=>window.sheets);
     const delays=lounge.map(id=>sheets[id]==null?null:Math.round(sheets[id]-entry));
     if(faults)assert.deepEqual(sheets,{},'A failed texture replaced the fallback material');
     else assert(delays.every(Number.isFinite),'Missing upload time');
     console.error(mode,'Chiefs uploads relative to entry (ms)',delays);
     await hit('#exit');await page.locator('#stage[data-place=city]').waitFor();
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,delays,files:Object.fromEntries(seen)}
   }
   if(link)await page.locator('[data-go=garage]').evaluate(el=>el.addEventListener('click',()=>window.depart=performance.now(),{once:true}));
   await hit('[data-go=garage]');
   await page.locator('#stage[data-place=city]').waitFor();
   if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
   await page.locator('#switch span',{hasText:'Steal Altima'}).waitFor();
   if(link&&!supper){
     // The vehicle control disappears as Keith reaches for the
     // handle. The stamp only arrives after he has shut the door.
     await hit('#switch');
     await page.waitForFunction(()=>document.querySelector('#switch').hidden);
     const responseMs=await page.evaluate(()=>Math.round(performance.now()-window.depart));
     await page.locator('#post[aria-label*="1 of 4"]').waitFor();
     const stampMs=await page.evaluate(()=>Math.round(performance.now()-window.depart));
     await page.waitForFunction(()=>window.castReady);
     const facesMs=await page.evaluate(()=>Math.round(window.castReady-window.depart));
     await count('drive');
     console.error(mode,'door',responseMs,'ms, portraits',facesMs,'ms, first stamp',stampMs,'ms');
     assert(responseMs>0&&responseMs<2000,'Garage did not respond within two seconds');
     assert(stampMs>responseMs&&facesMs>0);
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,responseMs,stampMs,facesMs,files:Object.fromEntries(seen)}
   }
   if(!faults)await page.waitForFunction(()=>window.castReady);
   await count('city');
   assert(![...seen.keys()].some(k=>k.includes('/music/')),'Band requested at Lucky’s Garage');
   if(faults)assert.equal(attempts.filter(k=>k.endsWith(faces)).length,1);
   assert(sizes.city-sizes.dunes<1500000,'First street transfer reached 1.5 MB');
   assert([...seen.keys()].some(k=>k.endsWith(faces)),'Missing Port cast');
   assert(![...seen.keys()].some(k=>k.endsWith(salon)),'Volga guests requested before the delivery');
   assert.equal(await page.evaluate(()=>!!window.castReady),!faults,'Port faces uploaded');
   const asked=suffix=>[...seen.keys()].some(k=>k.endsWith(suffix));
   assert(!carriage.some(asked),'Paid for the pier at the garage');
   assert(!asked('.mp4')&&!asked(team)&&!asked(loft),'Fastlane loaded out on the street');
   assert(!asked(banks)&&!asked(sky)&&!asked(shops)&&!asked(lane),'Downloaded the Melbourne skyline in GTA 5.5');
   assert(!asked(covers)&&!asked(playbill)&&!asked(square),'Times Square ads downloaded in GTA 5.5');
   if(nyc){
     assert(!lounge.some(asked),'The box office downloaded before entering Times Square');
     await hit('#map');await hit('[data-go=nyc]');
     await page.locator('#stage[data-place=nyc]').waitFor();
     if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
     if(!faults)await page.waitForFunction(()=>window.covers&&window.playbill&&window.broadwayVoices===2);
     if(!faults)await page.waitForFunction(n=>Object.keys(window.sheets).length===n,lounge.length);
     else await page.waitForFunction(()=>window.reprinted);
     const movie=!quiet&&!!await page.evaluate(()=>document.createElement('video').canPlayType('video/mp4'));
     if(movie&&!faults)await page.waitForFunction(()=>window.projector?.currentTime>.18,null,{timeout:6200});
     await count('broadway');
     assert.equal(asked(reel),movie);
     assert.equal(await page.evaluate(()=>films.size),Number(movie),'Single decoder for the avenue');
     if(movie&&!faults){
       assert(await page.evaluate(()=>projector.muted&&projector.playsInline&&projector.videoWidth===640&&projector.videoHeight===360));
       await hit('#map');await page.waitForFunction(()=>projector.paused);
       await hit('#close');await page.waitForFunction(()=>!projector.paused);
     }
     assert(asked(square),'Missing voices above the subway');
     if(!faults)assert.equal(wire.broadway,sizes.broadway,'Second request for a shared street image');
     assert.equal(await page.evaluate(()=>window.broadwayVoices),faults?0:2);
     if(faults)assert.equal(attempts.filter(k=>k.endsWith(square)).length,1);
     assert(asked(covers)&&asked(playbill),'Both Times Square photo sheets are needed');
     assert(lounge.every(asked),'Missing the office lighting or ticket stock');
     if(faults)assert.deepEqual(await page.evaluate(()=>window.sheets),{},'Invalid office sheets replaced the fallback');
     assert.equal(await page.evaluate(()=>!!window.reprinted),faults,'Locally print only when the sheet is missing');
     assert.equal(await page.evaluate(()=>!!window.covers),!faults);
     assert.equal(await page.evaluate(()=>!!window.playbill),!faults);
     assert(!asked(banks)&&!asked(sky)&&!asked(lane),'Direct map visit loaded Melbourne');
     await hit('#exit');await page.locator('#stage[data-place=melbourne]').waitFor();
     await page.locator('#interact',{hasText:'Photograph St Paul'}).waitFor();
     await count('station');
     if(movie)assert(await page.evaluate(()=>projector.paused&&!projector.getAttribute('src')),'Leave the film in Times Square');
     // Sources stop 167 ms after the street starts to fade. A fast
     // desktop can already show Melbourne before the audio clock catches up.
     await page.waitForFunction(()=>window.broadwayVoices===0,null,{timeout:470});
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,attempts,files:Object.fromEntries(seen)}
   }
   if(melbourne||supper){
     await hit('#map');await hit('[data-go=melbourne]');
     await page.locator('#stage[data-place=melbourne]').waitFor();
     if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
     if(!faults)await page.waitForFunction(()=>window.roofs&&window.cloudPlate&&window.merchants&&window.lane);
     await count('southbank');
     assert.deepEqual(roomLoads,['melbourne']);
     assert(!carriage.some(asked),'Paid for the tram on the river');
     if(melbourne&&!supper&&!faults){
       const sheets=carriage.map(file=>page.waitForResponse(r=>r.url().endsWith(file)));
       await hit('#map');await hit('[data-stop=tram]');
       await Promise.all(sheets);
       await page.locator('#interact',{hasText:'Ride to Chinatown'}).waitFor();
       await count('tram');
       assert(carriage.every(asked),'Tram arrived without its upholstery')
     }
     if(!faults)assert(wire.southbank-wire.city<1500000,'The first Melbourne walk reached 1.5 MB');
     assert(asked(banks)&&asked(sky)&&asked(shops)&&asked(lane),'Missing the sky, roofs or shops');
     assert.equal(await page.evaluate(()=>!!window.roofs&&!!window.cloudPlate&&!!window.merchants&&!!window.lane),!faults,'Missing Melbourne uploads');
     assert(!asked(host)&&!asked(kitchen)&&!asked(hum),'Kitchen requested on the river');
     if(supper){
       assert(!lounge.some(id=>asked(id)),'Restaurant surfaces requested on the river');
       await page.evaluate(()=>{
         const stage=document.querySelector('#stage');
         const watch=new MutationObserver(()=>{
           if(stage.dataset.place==='taqueria'){
             window.seatedAt=performance.now();watch.disconnect()
           }
         });
         watch.observe(stage,{attributes:true,attributeFilter:['data-place']})
       });
       await hit('#map');await hit('[data-go=taqueria]');
       if(denyRoom){
         await tryAgain('melbourne','#map');
         await hit('[data-go=taqueria]')
       }
       await page.locator('#stage[data-place=taqueria]').waitFor();
       if(!faults)await page.waitForFunction(()=>window.cooks&&window.roomReady&&window.heardSupper);
       await page.locator('#subtitles b',{hasText:'Marisol'}).waitFor();
       assert(asked(host)&&asked(kitchen)&&asked(hum),'Missing restaurant');
       assert.equal(await page.evaluate(()=>!!(window.cooks&&window.roomReady&&window.heardSupper)),!faults);
       if(!faults)await page.waitForFunction(n=>Object.keys(window.sheets).length===n,lounge.length);
       await count('supper');
       assert.deepEqual(roomLoads,denyRoom?['melbourne','taqueria','taqueria']:['melbourne','taqueria']);
       const {t,sheets}=await page.evaluate(()=>({t:window.seatedAt,sheets:window.sheets}));
       assert(Number.isFinite(t),'Restaurant never opened');
       if(faults){
         assert.equal(new Set(attempts.filter(name=>lounge.some(id=>name.endsWith(id)))).size,lounge.length);
         assert.deepEqual(sheets,{},'Broken sheet replaced a fallback')
       }else{
         const uploads=Object.fromEntries(lounge.map((id,i)=>[roomSheets[i],Math.round(sheets[id]-t)]));
         console.error(mode,'Restaurant uploads relative to entry (ms)',uploads);
         if(link&&!noBitmap)for(const name of ['comal','inox','fired']){
           assert(uploads[name]<=0,name+' arrived after the dining room was shown')
         }
       }
       await hit('#exit');await page.locator('#stage[data-place=melbourne]').waitFor();
       await page.locator('#interact',{hasText:'Join the queue'}).waitFor()
     }
     await hit('#exit');await page.locator('#stage[data-place=city]').waitFor();
     await count('return');
     if(supper&&!faults&&!noBitmap&&!denyFetch)
       assert.equal(wire.return,wire.supper,'The return walk downloaded the streets a second time');
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,attempts,files:Object.fromEntries(seen)}
   }
   if(studio){
     const nap=t=>page.waitForTimeout(t);
     const turn=require('./turn.cjs')({p:page,c:touch&&await page.context().newCDPSession(page),touch,nap});
     await turn(304,-47);await nap(1300);
     await page.keyboard.down('w');await nap(1750);await page.keyboard.up('w');
     const door=page.locator('#interact',{hasText:'Go upstairs to Fastlane'});
     await door.waitFor();await nap(380);await hit('#interact');
     await page.locator('#interact',{hasText:'Go downstairs'}).waitFor();
     await count('upstairs');
     assert(asked(texture('launch','mp4'))&&asked(texture('stills','jpg')),'Expected the current Fastlane film and posters');
     assert(asked(team)&&asked(loft),'Office did not load');
     assert.equal([...seen.keys()].filter(url=>url.endsWith('.mp4')).length,1,'Fetched another film before it was shown');
     if(!faults)await page.waitForFunction(()=>window.projector?.currentTime>0,null,{timeout:10000});
     const display=await page.evaluate(()=>({
       playing:window.projector?.currentTime>0,failed:!!window.projector?.error,
       team:!!window.officeFaces,stills:!!window.officeStills
     }));
     assert.deepEqual(display,{playing:!faults,failed:faults,team:!faults,stills:true});
     if(!faults){
       const start=await page.evaluate(()=>window.projector.currentTime);
       await page.waitForFunction(t=>window.projector.currentTime>t+.26,start,{timeout:4500});
       const reel=await page.evaluate(()=>{
         const v=window.projector;
         return {width:v.videoWidth,height:v.videoHeight,seconds:Math.round(v.duration),muted:v.muted}
       });
       assert.deepEqual(reel,{width:960,height:540,seconds:105,muted:true});
     }
     await turn(-123);await nap(80);await page.keyboard.down('w');await nap(1470);await page.keyboard.up('w');
     await turn(327);await nap(400);await page.keyboard.down('w');await nap(2040);await page.keyboard.up('w');
     await turn(327,-32);await page.locator('#interact',{hasText:'Talk to Kev'}).waitFor();
     await hit('#interact');await nap(790);await count('kev');
     assert.equal(await page.evaluate(()=>!!window.talking),!faults,'Voice fallback');
     await hit('#later');await hit('#exit');await door.waitFor();
     assert(await page.evaluate(()=>window.projector.paused&&!window.projector.hasAttribute('src')),'Projector still running');
     assert.deepEqual(errors,[]);
     return {mode,sizes,wire,attempts,display,files:Object.fromEntries(seen)}
   }
   await hit('#switch');
   await page.locator('#post[aria-label*="1 of 4"]').waitFor();
   await hit('#map');await hit('[data-go=dunes]');
   await page.locator('#stage[data-place=dunes]').waitFor();
   await count('back');
   const before=new Set(seen.keys());
   await hit('#launch');
   await page.locator('#stage.airborne').waitFor();
   await page.waitForTimeout(1730);await count('ascent');
   assert(asked(shell),'Station detail missing at takeoff');
   assert([...seen.keys()].some(k=>!before.has(k)&&k.endsWith('.jpg')&&seen.get(k)>400000),'Missing orbital detail');
   if(process.argv.includes('--orbit')){
     await page.waitForFunction(()=>document.querySelector('.flight small')?.textContent==='In orbit',null,{timeout:45000});
     await count('orbit')
   }
   assert.equal(await page.evaluate(()=>!!window.atlas),!faults,'Orbital map texture upload');
   // Walk across Ocean Drive, so the trio has time to tune up before
   // the player takes the stairs. Failed audio should never block a map.
   await hit('#map');await hit('[data-go=city]');
   await page.locator('#stage[data-place=city]').waitFor();
   if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
   await page.keyboard.down('d');
   try{await page.waitForFunction(failed=>failed?window.bandFailed:window.bandReady,faults,{timeout:4800})}
   finally{await page.keyboard.up('d')}
   await count('club');
   const band=texture('players','mp3','music');
   assert(asked(band));
   if(faults)assert.equal(attempts.filter(k=>k.endsWith(band)).length,1);
   await hit('#map');await hit('[data-go=gym]');
   await page.locator('#stage[data-place=gym]').waitFor();
   if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
   await page.keyboard.down('w');
   try{await page.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('Spar'),null,{timeout:4800})}
   finally{await page.keyboard.up('w')}
   await hit('#interact');
   if(faults)await page.locator('#subtitles b',{hasText:'Phil'}).waitFor();
   else await page.waitForFunction(()=>window.talking>0);
   await count('phil');
   assert([...seen.keys()].some(k=>k.endsWith(salon)),'Missing Integr8 portrait');
   if(!faults)await page.waitForFunction(()=>window.coachReady);
   assert.equal(await page.evaluate(()=>!!window.coachReady),!faults,'Phil portrait uploaded');
   assert([...seen.keys()].some(k=>k.includes('/voices/')));
   assert.deepEqual(errors,[]);
   if(faults){
     // One failed portrait per visit to Port Nami. Re-entering after
     // the flight should retry it once. No other resource should loop.
     assert.equal(attempts.filter(k=>k.endsWith(faces)).length,2);
     assert.equal(attempts.filter(k=>k.endsWith(salon)).length,1);
     assert.equal(new Set(attempts).size,5,attempts.join('\n'));
     assert.equal(attempts.length,6,attempts.join('\n'))
   }
   return {mode,sizes,wire,attempts,files:Object.fromEntries(seen)}
 }catch(e){console.error(errors.slice(0,3));if(out)await page.screenshot({path:path.join(out,'issue.jpg')});throw e}finally{release();await page.close()}
}
(async()=>{
 if(engine!=='chromium'&&(studio||visitSteps)&&!process.argv.includes('--desktop'))throw Error('Swipes use Chromium. Run this walk with --desktop.');
 // Run the same walk in a local Chromium browser with a fresh profile.
 const binary=process.env.EW_CHROMIUM_PATH;
 const chromium=binary?{executablePath:binary}:{channel:'chromium'};
 const browser=await engines[engine].launch(engine==='chromium'?{...chromium,args:['--enable-gpu','--use-angle=metal']}:{});
 try{
   const visits=[];
   for(const touch of process.argv.includes('--desktop')?[false]:[false,true])visits.push(await run(browser,touch));
   console.log(JSON.stringify({engine,desktop:keys?'keyboard':'mouse',version:browser.version(),visits},null,1))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
