// Run node inventoryControls.cjs after building the offline game.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),url=pathToFileURL(__dirname+'/index.html').href;

async function run(browser,phone){
 const page=await browser.newPage({offline:true,viewport:phone?{width:375,height:720}:{width:1280,height:800},
   isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(setup);
 await page.addInitScript(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','coordinates'])));
 await page.goto(url);
 await page.evaluate(()=>{click('#start');tick(4)});
 async function press(selector){
   const {x,y}=await page.evaluate(selector=>{
     const el=$(selector),r=el.getBoundingClientRect();
     const x=r.x+r.width/2,y=r.y+r.height/2;
     test(el.checkVisibility({opacityProperty:true,visibilityProperty:true})&&r.width&&r.height&&
       r.left>=0&&r.right<=innerWidth&&el.closest('button').contains(document.elementFromPoint(x,y)),selector+' is obscured');
     return {x,y}
   },selector);
   if(phone)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
 }
 async function check(heading){
   await page.evaluate(()=>test($('#bag span').textContent==='Inventory','Inventory label'));
   await press('#bag span');
   await page.evaluate(h=>test($('#book').open&&$('#heading')?.textContent===h,h+' should open'),heading);
   await press('#close');
   await page.evaluate(()=>{tick(3);test(!$('#book').open,'Inventory should close')})
 }
 await check('Field kit');
 await page.evaluate(()=>mapTo('city'));await check('Quick select');
 await page.evaluate(()=>{tap('KeyF');tick(42);test($('#switch span').textContent==='Get out','driving')});
 await check('Quick select');
 for(const [id,title] of Object.entries({gym:'Gym bag',jazz:'Record case',house:'Desk drawer',valley:'Inventory',
   circuit:'Starting grid',liner:'Flight deck',dunes:'Field kit'})){
   await page.evaluate(id=>mapTo(id),id);await check(title)
 }
 await page.evaluate(()=>{tap('KeyT');tick(90);test($('#stage').classList.contains('airborne'),'takeoff')});
 await check('Navigation');
 await page.evaluate(()=>{
   for(let i=0;i<550&&prompted()!=='Land on Alba';i++)tick();
   tap('KeyE');tick(5);test(at()==='moon','landing')
 });
 await check('Navigation');
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS Inventory in all nine worlds, driving and flight',phone?'375x720 touch':'desktop')
}
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{await run(browser,false);await run(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
