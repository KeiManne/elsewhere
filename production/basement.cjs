// node production/basement.cjs folder [--reduce]
// Reload before pickup and before delivery. Only the first save is seeded.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const setup=require('../roam/smoke.cjs');
const folder=process.argv[2],reduce=process.argv.includes('--reduce');
fs.mkdirSync(folder,{recursive:true});
const game=pathToFileURL(process.env.EW_GAME||__dirname+'/../roam/index.html').href;
async function trip(browser,touch){
 const name=touch?'touch':'desk';
 const page=await browser.newPage({offline:true,viewport:touch?{width:390,height:844}:{width:1280,height:720},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,reducedMotion:reduce?'reduce':'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|GL_INVALID|Framebuffer is incomplete|Context Lost/i.test(m.text()))errors.push(m.text())});
 await page.addInitScript(setup);
 await page.addInitScript(()=>{
   const key='km.elsewhere.v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(['dunes','jazz','altima','holdup']));
   window.step=n=>tick(n,1000/60);
   window.walkTo=(s,n=148)=>{window.key('KeyW');untilShop(s,n);window.key('KeyW',false)};
   window.has=k=>found().includes(k)
 });
 const resume=async()=>{
   await page.goto(game);
   await page.evaluate(()=>{step(2);click('#start');$('#arrival button')?.click();step(5);click('#map');click('[data-go=garage]')});
   await page.waitForFunction(()=>{step(1);return at()==='city'&&!$('#stage').inert},null,{polling:30,timeout:7900});
   await page.evaluate(()=>{step(5);$('#arrival button')?.click();step(75)})
 };
 const use=async()=>touch?page.locator('#interact').tap():page.keyboard.press('e');
 const stop=async title=>{
   const state=await page.evaluate(()=>{
     drawNow=true;step(2);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.isContextLost()&&!gl.getError(),'GL');
     return [prompted(),found().filter(k=>['parcel','boss','daydream-clear'].includes(k)).join(',')]
   });
   console.log(name,title,...state);
   await page.screenshot({path:path.join(folder,name+'-'+title+'.jpg'),quality:92})
 };
 async function enter(){
   await page.evaluate(()=>untilShop('Afterglow'));await use();
   await page.evaluate(()=>{step(213);walkTo('downstairs')})
 }
 try{
   await resume();await enter();await use();
   await page.evaluate(()=>step(76));await stop('stair');
   await use();await page.evaluate(()=>{untilShop('Go downstairs');step(42);test(!has('parcel'),'retreat')});
   await stop('turn');
   await use();await page.evaluate(()=>{untilShop('Back upstairs');step(31);test(!has('parcel'),'no free pickup')});
   await stop('door');
   await page.evaluate(()=>{key('KeyW');step(206);key('KeyW',false);tap('KeyE');
     test(!has('parcel')&&!has('daydream-clear'),'guards keep the locker locked');
     test(!$('.packing').hidden&&$('.packing span').style.getPropertyValue('--lives')!=='100%','damage registered')
   });
   await stop('locked');await page.keyboard.press('r');await page.evaluate(()=>step(81));
   await page.evaluate(()=>{walkTo('downstairs');packingFloor();step(46);key('KeyW');step(33);key('KeyW',false);step(83)});
   await stop('hurt');
   await page.evaluate(()=>{
     for(let i=0;i<571&&!$('#loss');i++)step(1);
     test($('#loss')?.textContent.includes('Wasted'),'defeat');
     tap('KeyR');tap('KeyE');step(52);test($('#loss')&&!has('parcel'),'no early restart')
   });
   await stop('wasted');
   await page.evaluate(()=>{untilShop('Retry downstairs');step(32);test(!$('#loss')&&has('holdup'),'return to shutter')});
   await stop('retry');await use();
   await page.evaluate(()=>{untilShop('Back upstairs');step(33);test($('.packing span').style.getPropertyValue('--lives')==='100%','restored health')});
   await page.evaluate(()=>{winCooler();step(27)});await stop('clear');
   await resume();await enter();await use();
   await page.evaluate(()=>{
     untilShop('Back upstairs');step(34);
     test($('.packing').hidden&&!has('parcel')&&has('daydream-clear'),'clear retained');
     walkTo('Take Daydream',248)
   });
   await stop('revisit');await use();await page.evaluate(()=>{untilShop('Carry upstairs');step(33)});
   await stop('cooler');
   await use();await page.evaluate(()=>{untilShop('Go back down');step(61)});
   await stop('up');
   await use();await page.evaluate(()=>{untilShop('Back upstairs');step(33);test(has('parcel'),'retained while turning around')});
   await use();await page.evaluate(()=>{untilShop('Leave with the cooler');step(30)});
   await stop('shop');await use();
   await page.evaluate(()=>{untilShop('Get back');test(has('altima'),'same car outside')});
   await resume();
   await page.evaluate(()=>{
     untilShop('lift to Boris');
     test(found().filter(k=>k==='parcel').length===1&&!has('boss'),'one cooler, undelivered')
   });
   await stop('lift');await use();await page.evaluate(()=>{step(407);walkTo('Give Boris');tap('KeyE');step(322);test(has('boss'),'reload and deliver')});
   await stop('delivered');assert.deepEqual(errors,[])
 }catch(e){console.error(errors.slice(0,2));await stop('error');throw e}
 finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{for(const touch of [false,true])await trip(browser,touch)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
