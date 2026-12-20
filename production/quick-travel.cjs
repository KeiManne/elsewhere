// npm run web, then node production/quick-travel.cjs [capture-folder] [--web] [--memory]
// Add --weapons to make a five-stop trip with the same inventory instead.
// Native clock, actual key, pointer and touch events. The web fixture only
// serves files requested by the build so an early district fetch is visible.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const engine=process.env.EW_BROWSER||'chromium',web=process.argv.includes('--web');
const memory=process.argv.includes('--memory');
const folder=process.argv.slice(2).find(a=>!a.startsWith('--'));
const base=path.resolve(__dirname,'..'),site=path.resolve(process.env.EW_SITE||path.join(base,'dist'));
const origin='https://elsewhere.test';
const stops={
  station:'Night train to Times Square',square:'Photograph Fed Square',tram:'Ride to Chinatown',
  town:'Photograph Town Hall',gate:'Photograph Chinatown',avenue:'Photograph Celestial Avenue',
  southbank:'Walk to South Beach',terrace:'',bridge:'Photograph the Yarra',queue:'Join the queue'
};
if(folder)fs.mkdirSync(folder,{recursive:true});

async function trip(browser,touch){
 const label=touch?'touch':'desktop',viewport=touch?{width:390,height:844}:{width:1280,height:720};
 const p=await browser.newPage({viewport,hasTouch:touch,deviceScaleFactor:touch&&memory?3:1,isMobile:touch&&engine!=='firefox',reducedMotion:touch?'reduce':'no-preference'});
 p.setDefaultTimeout(14000);
 if(memory)await p.addInitScript(require('./allocations.cjs'));
 const errors=[],rooms=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   localStorage.setItem('km.elsewhere.v1','["dunes"]');
   localStorage.setItem('km.mute','yes')
 });
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.protocol==='file:')return r.continue();
   if(u.origin!==origin)return r.abort();
   const file=path.resolve(site,u.pathname==='/elsewhere'?'elsewhere.html':u.pathname.slice(1));
   if(!file.startsWith(site+path.sep)||!fs.existsSync(file))return r.abort();
   const venue=file.match(/\/(melbourne|nyc|taqueria)-\w+\.js$/);
   if(venue)rooms.push(venue[1]);
   return r.fulfill({path:file})
 });
 const hit=async s=>{
   const button=p.locator(s);
   if(touch)return button.tap();
   if(process.env.EW_KEYBOARD!=='1')return button.click();
   await button.waitFor({state:'visible'});await button.focus();await button.press('Enter')
 };
 const shot=async name=>{if(folder)await p.screenshot({path:path.join(folder,label+'-'+name+'.jpg'),quality:91})};
 const place=id=>p.locator('#stage[data-place="'+id+'"]:not([inert])').waitFor();
 const map=async()=>{
   if(touch)await hit('#map');else await p.keyboard.press('m');
   await p.locator('#book.atlas[open]').waitFor()
 };
 // Playwright's mobile emulation reports zero safe-area insets. Reserve
 // space for a notch and home indicator in both orientations as well.
 let safeArea;
 async function rotate(width,height,inset=false){
   if(safeArea){await safeArea.evaluate(el=>el.remove());safeArea=null}
   await p.setViewportSize({width,height});
   await p.waitForFunction(w=>innerWidth===w,width);
   if(inset)safeArea=await p.addStyleTag({content:height>width?
     '#book.atlas{padding-top:47px;padding-bottom:34px;--safe-block:81px}':
     '#book.atlas{padding-left:51px;padding-right:51px;padding-bottom:21px;--safe-block:21px}'})
 }
 async function checkPeak(id){
   if(!memory)return;
   await p.waitForTimeout(320);
   const a=await p.evaluate(()=>window.allocation());
   assert.deepEqual(a.unknown,[]);
   console.log(label,id,'peak',(a.peak/1048576).toFixed(1),'MiB');
   assert.ok(a.peak<=160*1048576,id+' crossed the phone budget')
 }
 async function land(id){
   await place('melbourne');
   await p.locator('#book').waitFor({state:'hidden'});
   await p.waitForFunction(want=>{
     const interaction=document.querySelector('#interact');
     return (interaction.hidden?'':interaction.querySelector('span').textContent)===want
   },stops[id]);
   assert.equal(await p.locator('#special.riding,.finder:not([hidden]),.express:not([hidden]),.passing-tram:not([hidden])').count(),0,id);
   await checkPeak(id);
   await shot(id)
 }
 async function reach(name){
   await p.locator('#atlas.rail').waitFor();
   await p.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))});
   const failed=await p.locator('#atlas button').evaluateAll(buttons=>buttons.filter(b=>{
     const r=b.getBoundingClientRect(),bounds=b.parentElement.getBoundingClientRect();
     const text=[...b.children].find(t=>t.clientWidth).getBoundingClientRect();
     const overlap=buttons.some(other=>{
       if(other===b)return false;
       const q=other.getBoundingClientRect();
       return Math.min(q.right,r.right)-Math.max(q.x,r.x)>.5&&Math.min(q.bottom,r.bottom)-Math.max(q.y,r.y)>.5
     });
     return overlap||r.height<43.99||r.width<43.99||text.x<bounds.x-.5||text.right>bounds.right+.5||
       document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b
   }).map(b=>b.title));
   assert.equal(await p.locator('#atlas button').count(),10);
   const within=await p.locator('#local-map').evaluate(el=>el.scrollHeight<=el.clientHeight+1);
   await shot(name);assert.deepEqual(failed,[],name);assert.ok(within,'Scroll required for '+name)
 }
 async function equipment(){
   let equipped='none';
   for(const [area,id,arrow] of [['melbourne','glock','ArrowUp'],['nyc','ak','ArrowRight'],['city','shotgun','ArrowDown'],['melbourne','bat','ArrowLeft'],['nyc','none','0']]){
     await map();
     if(touch&&await p.isVisible('#leaf-nav [aria-controls=directory]'))await hit('#leaf-nav [aria-controls=directory]');
     await hit('[data-go='+area+']');await place(area);
     await p.waitForSelector('#weapons');
     assert.equal(await p.getAttribute('#weapons','data-equipped'),equipped,area+' arrival');
     if(touch)await hit('#weapons');else await p.keyboard.press('Tab');
     const button='[data-weapon='+id+']';
     if(!touch&&process.env.EW_KEYBOARD==='1'){
       await p.waitForSelector(button);await p.keyboard.press(arrow);
       if(id!=='none')await p.keyboard.press('Enter')
     }else await hit(button);
     await p.waitForSelector('#weapons[data-equipped='+id+']');
     if(id!=='none'){
       const uses=await p.getAttribute('#weapons','data-uses');
       if(touch)await hit('[data-control=swing]');else await p.keyboard.press('x');
       await p.waitForFunction(n=>document.querySelector('#weapons').dataset.uses!==n,uses)
     }
     equipped=id;await shot(area+'-'+id)
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',label,engine,'weapon selection, use and carry across all three cities')
 }
 async function streetGuide(){
   await map();await hit('[data-go=city]');await place('city');
   await hit('#radar');
   const list='#map-mode .full-list',cars='#map-mode button:nth-child(2)';
   const items=p.locator('#map-names button'),pins=p.locator('#atlas button');
   const titles=loc=>loc.evaluateAll(buttons=>buttons.map(b=>b.title));
   const landmarks=await titles(items);
   assert(landmarks.includes('Fastlane')&&!landmarks.includes('Night Cab'));
   assert.deepEqual(await titles(pins),landmarks);
   await shot('landmarks');
   await hit('[aria-controls=map-tools]');await hit('#cc');
   assert(await p.locator('.spread').evaluate(el=>el.inert));
   await hit('#camera-settings summary');await shot('tools');
   await hit('[aria-controls=local-map]');await hit(cars);
   const fleet=await titles(items);
   assert(fleet.includes('Night Cab')&&!fleet.some(n=>landmarks.includes(n)));
   assert.deepEqual(await titles(pins),fleet);
   const far=fleet.at(-1);
   for(const size of [[320,568],[568,320],[844,390],[375,635,true],[812,375,true],[390,844]]){
     await rotate(...size);
     await p.evaluate(()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f))));
     const errors=await p.locator('#atlas button,#map-mode button,#leaf-nav button,#rescue').evaluateAll(bs=>{
       const buttons=bs.filter(b=>b.clientWidth);
       return buttons.filter(b=>{
         const r=b.getBoundingClientRect();
         return r.width<43.99||r.height<43.99||
           document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b||
           buttons.some(e=>{
             if(e===b)return false;
             const q=e.getBoundingClientRect();
             return q.x+.5<r.right&&r.x+.5<q.right&&q.y+.5<r.bottom&&r.y+.5<q.bottom
           })
       }).map(b=>b.title||b.textContent)
     });
     await shot('cars-'+size[0]);assert.deepEqual(errors,[],String(size))
   }
   await hit(list);await items.last().tap();
   await p.locator('#radar output',{hasText:far}).waitFor();await hit('#radar');
   assert.equal(await p.getAttribute(cars,'aria-pressed'),'true');
   assert.equal(await p.getAttribute('#atlas .here','title'),far);
   await hit('#atlas .here');await p.locator('#radar output',{hasText:far}).waitFor({state:'hidden'});
   await hit('#radar');await hit('#map-search');
   assert(await p.locator('#find-place').evaluate(e=>e===document.activeElement));
   await p.fill('#find-place','Fastlane');await hit('#matches button:first-child');
   await p.locator('#radar output',{hasText:'Fastlane'}).waitFor();
   console.log('PASS touch',engine,'landmarks, vehicle filter, full list, rotation, clearing and search')
 }
 try{
   await p.goto(web?origin+'/elsewhere':pathToFileURL(path.join(base,'roam/index.html')).href,{waitUntil:'domcontentloaded'});
   await hit('#start');if(await p.isVisible('#arrival button'))await hit('#arrival button');
   if(process.argv.includes('--weapons'))return await equipment();
   await map();
   assert.equal(await p.locator('[data-go=taqueria],[data-go=jazz],[data-go=house]').count(),0);
   if(touch){
     assert(await p.locator('#local-map').evaluate(e=>e.inert));
     await p.keyboard.press('Tab');
     assert(!await p.locator('#local-map').evaluate(e=>e.contains(document.activeElement)))
   }
   await shot('places');await hit('#see-stops');await reach('away');
   assert.deepEqual(rooms,[],'Preview fetched a district');
   if(touch)await hit('#leaf-nav [aria-controls=directory]');else await p.keyboard.press('/');
   const search=p.locator('#find-place');
   if(!touch)assert(await search.evaluate(el=>el===document.activeElement));
   await search.fill('this place does not exist');
   assert.match(await p.locator('#match-count').textContent(),/No places/);await shot('empty');
   if(touch)await hit('#clear-place');else await p.keyboard.press('Escape');
   assert.equal(await search.inputValue(),'');assert(await p.isVisible('#book'));
   await search.fill('tram stop');
   assert.equal(await p.locator('#matches button span').first().textContent(),'Tram stop');
   if(!touch){
     await p.locator('#clear-place').focus();await p.keyboard.press('ArrowDown');
     assert(await p.locator('#matches button').first().evaluate(e=>e===document.activeElement));
     await p.locator('#close').focus();await p.keyboard.press('Escape');
     await p.locator('#book').waitFor({state:'hidden'});
     await map();await p.keyboard.press('/')
   }
   await search.fill('tacos');assert.equal(await p.locator('#matches button').count(),1);
   await search.fill('Flinders');await shot('search');
   if(touch)await hit('#matches button:first-child');
   else{await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')}
   await land('station');await map();await reach('local');
   if(touch){
     for(const size of [[844,390],[568,320],[320,568],[736,561],[739,624],[746,681],
       [1366,650],[375,635,true],[812,375,true],[390,844]]){
       await rotate(...size);
       await reach('rotated-'+size[0])
     }
   }
   assert.match(await p.locator('.chartnote').textContent(),/travel/i);
   await hit('#map-mode button:nth-child(2)');
   assert(await p.isVisible('#atlas.rail.marking'));
   assert.match(await p.locator('.chartnote').textContent(),/waypoint/i);
   await shot('marking');await hit('[data-stop=gate]');
   await p.locator('#radar output',{hasText:'Chinatown'}).waitFor();
   await hit('#radar');assert(await p.isVisible('[data-stop=gate].here'));
   await hit('[data-stop=tram]');await land('tram');
   assert(await p.isHidden('#radar output'));
   await hit('#interact');await p.locator('#special.riding').waitFor();
   for(const id of ['town','gate','avenue','terrace','southbank','square','bridge','queue']){
     await map();await hit('[data-stop='+id+']');await land(id);
     if(id==='bridge'){await hit('#interact');await p.locator('.finder').waitFor()}
   }
   if(web)assert.deepEqual(rooms,['melbourne'],'Local hops must reuse the active district');
   if(!touch)await hit('#interact'); // Leave as the queue starts moving.
   await map();await hit('[data-stop=station]');await land('station');
   await hit('#interact');await place('nyc');
   await hit('#radar');await hit('#map-mode .full-list');
   await hit('#map-names button[aria-label="Ticket office"]');
   await p.locator('#radar output',{hasText:'Ticket office'}).waitFor();
   await checkPeak('Duffy Square waypoint');await shot('ticket-office');
   await hit('#exit');await place('melbourne');
   await p.locator('#radar output').waitFor({state:'hidden'});await checkPeak('train return');
   await map();assert.equal(await p.locator('[data-go=taqueria]').count(),0);
   if(touch)await hit('#leaf-nav [aria-controls=directory]');
   await hit('[data-go=dunes]');await place('dunes');
   await hit('#radar');await hit('#map-mode button');await shot('names');
   assert(await p.isVisible('#map-names .pin-mark'));
   if(touch){
     await p.setViewportSize({width:844,height:390});
     await p.waitForFunction(()=>innerWidth===844&&document.querySelector('#atlas.terrain').clientWidth>0);
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     assert(await p.isVisible('#map-names button'));
     await shot('wide-names')
   }
   await hit('#map-names button[aria-label="The Singing Flats"]');
   await p.locator('#radar output',{hasText:'Flats'}).waitFor();
   if(touch){
     await p.setViewportSize(viewport);
     await streetGuide()
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',label,engine,web?'web':'offline','10 stops, search, waypoints, tram, photo, train return and locked supper')
 }catch(error){
   await shot('failure');
   console.error(label,errors,await p.locator('#interact').textContent(),await p.locator('#stage').getAttribute('data-place'));
   throw error
 }finally{await p.close()}
}
(async()=>{
 const browser=await require('playwright')[engine].launch(engine!=='chromium'?{}:process.platform==='darwin'?
   {channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 try{if(!memory)await trip(browser,false);await trip(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
