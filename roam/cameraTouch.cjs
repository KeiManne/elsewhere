// Run node cameraTouch.cjs after building the offline game. Fresh storage per viewport.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),url=pathToFileURL(__dirname+'/index.html').href;

async function run(browser,phone){
 const page=await browser.newPage({offline:true,viewport:phone?{width:375,height:720}:{width:1280,height:800},
   isMobile:phone,hasTouch:phone,reducedMotion:phone?'reduce':'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(setup);
 await page.goto(url);
 async function point(selector,id=1){
   return page.evaluate(([selector,id])=>{
     const el=$(selector);test(el,selector);
     if(el.closest('#book'))el.scrollIntoView({block:'center'});
     const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
     test(r.width&&r.height&&el.contains(document.elementFromPoint(x,y)),selector+' is covered');
     return {x,y,id}
   },[selector,id])
 }
 async function press(selector){
   const {x,y}=await point(selector);
   if(phone)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
 }
 async function start(name){
   await page.evaluate(name=>{$('#traveller').value=name},name);
   await press('#start');
   if(await page.isVisible('#stay'))await press('#stay');
   await page.evaluate(()=>{tick(2);if(!$('#arrival').hidden)$('#arrival button').click();tick(2)})
 }
 const prefs=()=>page.evaluate(()=>[$('[name=amount]').value,$('[name=impacts]').checked,$('[name=speed]').checked]);
 const open=async()=>{
   await press('#map');
   if(await page.isVisible('#leaf-nav'))await press('[aria-controls=map-tools]');
   await press('#camera-settings summary')
 };
 const defaults=phone?['0',false,false]:['1',true,true],saved=['0.4',phone,phone];
 await start('Pia');
 if(phone){
   await press('#map');await press('[data-go=beach]');
   await page.evaluate(()=>{
     tick(3);test(at()==='city'&&$('#switch span').textContent==='Get out','Ocean Drive');
     const ctx=$('#radar canvas').getContext('2d'),rotate=ctx.rotate.bind(ctx);
     ctx.rotate=a=>{window.heading=a;rotate(a)}
   });
   const pad=await point('#joystick'),gas=await point('[data-control=drive]',2),brake=await point('[data-control=brake]',3);
   await point('[data-control=boost]');
   await page.evaluate(()=>test(!$('[data-control=view]'),'driving stays in chase view'));
   const client=await page.context().newCDPSession(page);
   const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
   const drive=n=>page.evaluate(n=>{
     tick(n);return {speed:Number($('#nami-dial .digits').textContent),gear:$('#nami-dial .selector').textContent,
       mode:$('#nami-dial').dataset.mode,heading:window.heading}
   },n);
   const initial=await drive(3);
   await touch('Start',pad);await touch('Start',pad,gas);
   pad.x-=28;await touch('Move',pad,gas);
   const moving=await drive(7);
   assert(moving.speed>initial.speed&&Math.abs(moving.heading-initial.heading)>.02,'steer while accelerating');
   await touch('Start',pad,gas,brake);
   const slowing=await drive(3);assert(slowing.mode==='brake'&&slowing.speed<moving.speed,'brake must override Go');
   const reversing=await drive(12);assert(reversing.gear==='R'&&reversing.speed>0,'hold brake to reverse');
   await touch('End');await drive(2);
   console.log('PASS Ocean Drive, third person, steer, Go, brake and reverse')
 }
 await open();assert.deepEqual(await prefs(),defaults);
 await page.selectOption('[name=amount]','0.4');
 await press('[name=impacts]');await press('[name=speed]');assert.deepEqual(await prefs(),saved);
 await press('#close');await open();assert.deepEqual(await prefs(),saved);
 await page.reload();await start('Pia');await open();assert.deepEqual(await prefs(),saved);
 await page.reload();await start('Bo');await open();assert.deepEqual(await prefs(),defaults);
 await page.reload();await start('Pia');await open();assert.deepEqual(await prefs(),saved);
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS camera settings, reload and profile isolation',phone?'375x720 touch':'desktop')
}
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{await run(browser,true);await run(browser,false)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
