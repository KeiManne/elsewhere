// A blind flight on the public controls. Keep the seed and 60 Hz clock
// fixed. Measurements cover live WebGL resources, not a device's OS.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
// --web uses the packaged website (EW_SITE or dist) with all network requests intercepted.
const live=process.argv.includes('--live');
if(live)assert.ok(process.env.EW_SITE,'Set EW_SITE to the folder containing the exact web release before running --live');
const web=live||process.argv.includes('--web'),site=path.resolve(process.env.EW_SITE||path.join(__dirname,'../dist'));
const game=path.resolve(process.env.EW_GAME||path.join(__dirname,'../roam/index.html'));
const fields=process.argv.includes('--fields');
const folder=process.argv.slice(2).find(x=>!x.startsWith('--')),reduced=process.argv.includes('--reduce');
if(folder)fs.mkdirSync(folder,{recursive:true});
async function flight(browser,touch){
 const side=touch?'touch':'desk',errors=[],samples=[];
 const size=touch?{width:390,height:844}:{width:1280,height:720};
 const page=await browser.newPage({viewport:size,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
   reducedMotion:reduced?'reduce':'no-preference',offline:!web});
 const url=web?await require('./flight-site.cjs')(page,site,errors,live):pathToFileURL(game).href;
 if(web){
   // Verify actual image decodes in the game, not just successful requests.
   const sizes=['sol','earth'].map(key=>fs.statSync(path.join(__dirname,'../roam/surfaces/'+key+'.webp')).size);
   await page.addInitScript(sizes=>{
     const decode=window.createImageBitmap.bind(window);
     window.decoded=[];
     window.createImageBitmap=async(...args)=>{
       const bitmap=await decode(...args);
       const i=sizes.indexOf(args[0]?.size);
       if(i>=0)decoded[i]=[bitmap.width,bitmap.height];
       return bitmap
     }
   },sizes)
 }
 const device=await page.context().newCDPSession(page);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,460))});
 await page.addInitScript(require('../roam/smoke.cjs'));
 await page.addInitScript(require('./allocations.cjs'));
 await page.addInitScript(()=>{
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
   localStorage.setItem('km.mute','yes');
   let seed=5143;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.advance=n=>tick(n,1000/60)
 });
 const tick=n=>page.evaluate(n=>advance(n),n);
 async function wait(test){
   await page.waitForFunction('(()=>{advance(4);return '+test+'})()',null,{polling:15,timeout:15000})
 }
 async function until(part,limit=1590){
   const value=await page.evaluate(([part,limit])=>{
     for(let i=0;i<limit&&!prompted().includes(part);i++)advance(1);
     return prompted()
   },[part,limit]);
   assert.ok(value.includes(part),part+' missing, found '+value)
 }
 async function shot(id,n=3){
   const m=await page.evaluate(n=>{
     advance(Math.max(0,n-3));drawNow=true;advance(3);drawNow=false;
     const {peak,live}=allocation();
     return {peak:peak/1048576,live:live/1048576}
   },n);
   assert.deepEqual(errors,[]);
   samples.push({id,...m});
   if(folder)await page.screenshot({path:path.join(folder,side+'-'+id+'.jpg'),quality:92})
 }
 async function hit(selector,key){
   if(!touch&&key)return page.keyboard.press(key);
   const button=page.locator(selector).first();
   await button.scrollIntoViewIfNeeded({timeout:1800});
   const box=await button.boundingBox();
   assert.ok(box&&box.y>=0&&box.height>=30,selector+' is unreachable');
   const x=box.x+box.width*.5,y=box.y+box.height*.5;
   assert.equal(await button.evaluate((el,{x,y})=>el.contains(document.elementFromPoint(x,y)),{x,y}),true,selector+' is blocked');
   if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
 }
 const use=()=>hit('#interact','e'),launch=()=>hit('#launch','t');
 async function chart(){
   await hit('.chart-key','Tab');await tick(3);
   assert.equal(await page.locator('[data-orbit]').count(),10)
 }
 async function open(){
   await page.goto(url);
   if(live){
     const main=fs.readFileSync(path.join(site,'elsewhere.html'),'utf8').match(/main-[0-9a-f]+\.js/);
     assert.ok(main&&(await page.content()).includes(main[0]),'The live build differs from the local release')
   }
   if(web){
     await page.waitForSelector('#start:enabled');
     assert.deepEqual(await page.evaluate(()=>decoded),[])
   }
   await page.evaluate(()=>{advance(2);click('#start');$('#arrival button')?.click();advance(54)});
   await launch();await tick(90);await chart()
 }
 async function walkTo(label){
   if(touch){
     const box=await page.locator('#joystick').boundingBox();
     const push=(type,dy)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:1,x:box.x+box.width/2,y:box.y+box.height/2-dy}]});
     await push('touchStart',0);await push('touchMove',31);
     await until(label,650);await push('touchEnd')
   }else{
     await page.keyboard.down('w');await until(label,650);await page.keyboard.up('w')
   }
 }
 async function visit(name){
   const marker='sol-field-'+name;
   await until('Fly to',48);await use();await shot(name+'-air',211);
   assert.equal(await page.locator('.flight small').innerText(),'Following signal');
   if(name==='luna'){
     await use();await tick(24);
     assert.equal(await page.locator('.flight small').innerText(),'Low flight');
     await until('Follow signal',7);await use()
   }
   await shot(name+'-over',163);
   const command={luna:'Face a ball',mars:'Release the balloon',mercury:'Turn the mirrors',venus:'Open the vent'}[name];
   await until(command);await shot(name+'-second',31);
   await use();
   if(name==='luna'){
     await shot('bowled',132);await tick(85);
     assert.equal(await page.evaluate(key=>found().includes(key),marker),false);
     await until(command);await use();await shot('delivery',116);await use();await shot('lofted',56);
     await shot('crater',128);await shot('innings',202);
     assert.ok(await page.evaluate(()=>Number(localStorage.getItem('km.sol.oval.v1'))>480))
   }else if(name==='mercury'){
     await shot('furnace',reduced?46:139);await shot('pour',reduced?26:81);
     await until('Take the ingot');await use();await shot('cast',31)
   }else if(name==='venus'){
     await shot('sampler',50);await shot('well',119);await tick(179)
   }else{
     await shot('released',117);await until('Chase balloon');await use();
     await shot('catch',126);
     await until('Follow signal',1800);await shot('collected',8)
   }
   assert.ok(await page.evaluate(key=>found().includes(key),marker),name+' find missing');
   await hit('#bag','i');await tick(4);
   await hit('[data-item="'+marker+'"]');
   await shot(name+'-bag');
   await hit('#close','Escape');await tick(8)
 }
 await open();
 const icons=await page.evaluate(async()=>Promise.all([4,5].map(async i=>{
   const el=document.querySelector('[data-orbit="'+i+'"] i'),image=new Image();
   image.src=getComputedStyle(el).backgroundImage.slice(5,-2);
   await image.decode();
   return [image.naturalWidth,image.naturalHeight]
 })));
 assert.deepEqual(icons,[[2048,1536],[1024,512]]);
 await shot('chart');
 if(touch){
   for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
     await page.setViewportSize({width,height});await tick(3);
     await shot('chart-'+width);
     await hit('[data-orbit="6"]')
   }
 }
 const legs=[[4,'earth','melbourne'],[4,'earth','nyc'],[5,'luna','mirrors'],[6,'mars','rover'],[11,'mercury','sunshade'],[12,'venus','valve'],
   [7,'jupiter'],[8,'saturn'],[9,'uranus'],[10,'neptune'],[13,'sol']];
 for(const [i,name,item] of legs){
   await hit('[data-orbit="'+i+'"]');await hit('.plot');await tick(125);
   await page.evaluate(()=>{
     for(let i=0;i<1400&&$('.flight small').textContent!=='In orbit';i++)advance(1)
   });
   await shot(name+'-orbit',36);
   assert.equal(await page.locator('.flight small').innerText(),'In orbit');
   await use();
   if(i===4){
     if(web){
       await page.waitForFunction(()=>decoded[0]&&decoded[1],null,{polling:25,timeout:6500});
       assert.deepEqual(await page.evaluate(()=>decoded),[[2048,1536],[2048,1024]])
     }
     await hit('[data-site="'+item+'"]');await tick(240);
     await wait('at()==="'+item+'"&&!$("#stage").inert');
     await shot(item,30);
     await hit('.orbit-return','t');
     await wait('at()==="dunes"&&!$("#stage").inert');
     await shot(item+'-return',47);
     assert.equal(await page.locator('.flight strong').innerText(),'Earth')
   }else if(item){
     if(!reduced){
       await tick(53);await use();await tick(23);
       await until('Land on',30);await use();
       await shot(name+'-entry',203)
     }
     await shot(name+'-walk',reduced?56:263);
     assert.equal(await page.locator('.flight small').innerText(),'On foot');
     await walkTo(item);await shot(name+'-instrument',32);
     await use();await shot(name+'-moving',38);await shot(name+'-reply',90);
     if(fields)await visit(name);
     await launch();await shot(name+'-return',257)
   }else if(i===13)await shot(name+'-scan',141);
   else{
     await until('Pull out',6);await tick(44);await use();await tick(15);
     assert.ok(!await page.evaluate(name=>found().includes('sol-'+name),name),name+' saved on abort');
     await until({7:'Chase',8:'Skim',9:'Follow',10:'Ride'}[i]);await use();
     await shot(name+'-turn',81);
     await page.evaluate(name=>{
       for(let i=0;i<1150&&!found().includes('sol-'+name);i++)advance(1)
     },name);
     await shot(name+'-signal',4);await shot(name+'-pass',42);
     await wait('$(".flight small").textContent==="In orbit"');
     await shot(name+'-return')
   }
   assert.ok(await page.evaluate(name=>found().includes('sol-'+name),name),name+' was not recorded');
   if(i!==13)await chart()
 }
 // Pull out once the shield gets hot, then commit to a second dive.
 await use();await wait('!!$(".flight .warning:not([hidden])")');
 await shot('heat',14);
 assert.match(await page.locator('.flight .warning').textContent(),/Solar heat/);
 await use();await until('Dive into Sun',900);
 assert.equal(await page.locator('.flight .warning').isVisible(),false);
 await use();await wait('!!$("#stage.caught")');
 await shot('wings',12);await shot('sun',45);await tick(184);
 assert.equal(await page.locator('#stage').evaluate(e=>e.classList.contains('airborne')),false);
 await open();await shot('log');
 assert.match(await page.locator('.solar-head span').textContent(),/10 \/ 10/);
 if(fields){
   for(const [id,part] of [[5,'best shot'],[6,'wind'],[11,'mirrors'],[12,'cloud']]){
     await hit('[data-orbit="'+id+'"]');assert.ok((await page.locator('.solar-leg p').textContent()).includes(part),part+' missing on reload')
   }
   await shot('field-log')
 }
 // With the course released, fly straight into Earth. A controlled
 // descent uses Land on Earth. A head-on dive must never pass through it.
 await hit('[data-orbit="4"]');await hit('.plot');await until('Land on Earth');
 await tick(30);
 if(touch){
   const drag=(type,y)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{id:7,x:191,y}]:[]});
   await drag('touchStart',286);await drag('touchMove',542);await drag('touchEnd')
 }else await page.keyboard.down('c');
 await wait('!!$(".flight .warning:not([hidden])")');
 await shot('earth-warning',8);
 assert.match(await page.locator('.flight .warning').textContent(),/Impact/);
 await wait('!!$("#stage.caught")');
 if(!touch)await page.keyboard.up('c');
 await shot('earth-strike',11);await shot('earth-impact',51);
 assert.equal(await page.locator('#loss').count(),1);
 assert.equal(await page.locator('#loss span').textContent(),'Impact on Earth');
 await tick(174);
 assert.equal(await page.locator('#stage').evaluate(e=>e.classList.contains('airborne')),false);
 assert.equal(await page.locator('#loss').isVisible(),false);
 assert.deepEqual(errors,[]);
 if(folder)fs.writeFileSync(path.join(folder,side+'.json'),JSON.stringify(samples,null,2));
 console.log('PASS',side,reduced?'reduced':'full','all ten surveys, both cities, solar loss, reload, Earth impact. Peak WebGL MiB',Math.max(...samples.map(m=>m.peak)).toFixed(2));
 await page.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{for(const touch of [false,true])await flight(browser,touch)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
