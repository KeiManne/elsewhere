// Run node weaponWheel.cjs after building. The smoke harness advances the game clock.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),url=pathToFileURL(__dirname+'/index.html').href;

async function run(browser,phone){
 const page=await browser.newPage({offline:true,viewport:phone?{width:375,height:720}:{width:1280,height:800},
   isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(setup);
 await page.addInitScript(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','bubbles','confetti','pier-star-1'])));
 await page.goto(url);
 const tick=(n=3)=>page.evaluate(n=>window.tick(n),n);
 const equipped=()=>page.evaluate(()=>$('#weapons').dataset.equipped);
 const uses=()=>page.evaluate(()=>Number($('#weapons').dataset.uses));
 async function press(selector){
   const box=await page.locator(selector).boundingBox();
   assert(box,selector+' must be visible');
   const x=box.x+box.width/2,y=box.y+box.height/2;
   if(phone)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   await tick()
 }
 await page.evaluate(()=>{click('#start');if(!$('#departures').hidden)click('#stay');tick(3);mapTo('city')});
 await page.evaluate(()=>{
   tap('KeyI');
   test($('#book').open&&$('[data-item]')&&!$('[data-item=bubbles],[data-item=confetti]'),'old pier prizes stay out of the inventory');
   tap('KeyI');tap('KeyM');
   test($('[data-go=house]')&&found().includes('house'),'old house shortcut survives');
   tap('KeyM')
 });
 const slots=['glock','ak','shotgun','bat'];
 for(const id of [...slots,'none']){
   if(phone)await press('#weapons');else await page.keyboard.press('Tab');
   assert.equal(await page.locator('#book[open] [data-weapon]').count(),5);
   await press('[data-weapon="'+id+'"]');
   assert.equal(await equipped(),id);
   assert.equal(await page.isVisible('#book'),false);
   if(id==='none')break;
   await tick(16);
   const before=await uses();
   if(phone)await press('#thumbs [data-control=swing]');else await page.keyboard.press('x');
   await tick();assert.equal(await uses(),before+1,id+' should register one action')
 }
 if(!phone){
   for(const [i,id] of slots.entries()){
     await page.keyboard.press('Digit'+(i+1));await tick();assert.equal(await equipped(),id)
   }
   await press('#weapons');assert(await page.isVisible('#book[open] [data-weapon=none]'));
   await page.keyboard.press('Escape');await tick();
   assert.equal(await page.isVisible('#book'),false);
   assert.equal(await equipped(),'bat');
   await page.keyboard.press('Digit0');await tick();assert.equal(await equipped(),'none');
   // Repeat is delivered to the newly focused radial slot on desktop.
   await page.locator('#post').focus();
   await page.keyboard.down('Tab');await page.keyboard.down('Tab');
   assert.equal(await page.locator('#book[open] [data-weapon]').count(),5,'HUD focus and key repeat');
   await page.keyboard.press('ArrowRight');
   await page.waitForTimeout(180);await page.keyboard.up('Tab');
   assert.equal(await page.isVisible('#book'),false,'hold and release selects');
   await tick();assert.equal(await equipped(),'ak');
   const start=await uses();
   await page.mouse.move(637,390);await page.mouse.down();await tick(14);await page.mouse.up();
   const fired=await uses();assert(fired>=start+3,'mouse hold repeats');
   await tick(8);assert.equal(await uses(),fired,'stops on release');
   await page.keyboard.press('Tab');await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');
   await tick();assert.equal(await equipped(),'bat')
 }
 await press('#bag');
 assert.equal(await page.locator('#book[open] [data-section]').count(),6,'Inventory still opens Quick select');
 await press('.weapon-link');await press('[data-weapon=bat]');assert.equal(await equipped(),'bat');
 await page.evaluate(()=>{tap('KeyF');tick(42);test($('#switch span').textContent==='Get out','in the car')});
 assert.equal(await page.isVisible('#weapons[data-stowed]'),true);
 if(phone)await press('#weapons');else await page.keyboard.press('Tab');
 assert.equal(await page.locator('#book[open] [data-weapon]').count(),5,'quick select in car');
 await press('[data-weapon="glock"]');
 assert.equal(await equipped(),'glock');
 assert.equal(await page.isVisible('#reticle'),false);
 await page.evaluate(()=>tap('KeyF'));
 if(!phone){
   await page.keyboard.press('Tab');assert.equal(await page.locator('#book[open] [data-weapon]').count(),5,'Tab on the first step out');
   await page.keyboard.press('Escape')
 }
 await tick(42);
 assert.equal(await page.isVisible('#reticle'),true);
 assert.equal(await page.isVisible('#weapons'),true);
 if(!phone){
   await page.evaluate(()=>{
     mapTo('dunes');mapTo('city');tap('Digit3');move('W',20);tick(3);
     test(!/bubble|confetti/i.test(prompted()),'clear pavement');
     test($('#weapons').dataset.equipped==='shotgun','walking along the pier keeps the selection');
     tap('Digit1');tick(3);test($('#weapons').dataset.equipped==='glock','swap back')
   })
 }
 await page.evaluate(()=>mapTo('dunes'));
 assert.equal(await page.isVisible('#weapons'),false);
 if(phone){
   await page.setViewportSize({width:568,height:320});
   await page.goto(pathToFileURL(__dirname+'/inline.html').href);
   await page.evaluate(()=>{click('#start');if(!$('#departures').hidden)click('#stay');tick(3);mapTo('city')});
   await press('#weapons');await press('[data-weapon=bat]');
   assert.equal(await equipped(),'bat','landscape embedded wheel');
   await press('#thumbs [data-control=swing]');assert.equal(await uses(),1)
 }
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS Port Nami weapon wheel, Inventory and travel',phone?'375x720 touch':'desktop')
}
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{await run(browser,false);await run(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
