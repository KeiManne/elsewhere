// Build first, then run node production/sirocco.cjs [capture directory].
// Drive the shipped single file at a 60 Hz simulation step. The smoke
// harness skips rasterisation between stops. Use live play for timing.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const setup=require('../roam/smoke.cjs');
const url=pathToFileURL(path.resolve(__dirname,'../roam/index.html')).href;
const folder=process.argv[2];
if(folder)fs.mkdirSync(folder,{recursive:true});
async function journey(browser,touch){
 const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
   viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:'no-preference'});
 const cd=await page.context().newCDPSession(page),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,400))});
 await page.addInitScript(setup);
 await page.addInitScript(()=>{
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
   localStorage.setItem('km.captions','on');
   let seed=7647;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 });
 const tick=n=>page.evaluate(n=>tick(n,1000/60),n);
 const press=async selector=>{
   if(!touch)return page.evaluate(s=>click(s),selector);
   const b=await page.locator(selector).boundingBox();assert(b,selector);
   await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 };
 const move=async (code,n,until)=>{
   const play=k=>page.evaluate(([k,n,until])=>{
     if(k)key(k);
     for(let i=0;i<n;i++){
       if(until&&(at()===until||$('#skip-trip')?.hidden===false))break;
       tick(1,1000/60)
     }
     if(k)key(k,false)
   },[k,n,until]);
   if(!touch)return play('Key'+code);
   const b=await page.locator('#joystick').boundingBox();assert(b,'stick');
   const x=b.x+b.width/2+(code==='D'?34:code==='A'?-34:0);
   const y=b.y+b.height/2+(code==='W'?-34:code==='S'?34:0);
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await play(null);
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 };
 async function stop(label,expected){
   assert.deepEqual(errors,[],label);
   await page.evaluate(q=>{
     drawNow=true;tick(1,1000/60);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'WebGL context');
     if(q)test(prompted()===q,q)
   },expected);
   if(folder){
     await page.waitForTimeout(100);
     await page.screenshot({path:path.join(folder,(touch?'touch-':'desktop-')+label+'.jpg'),quality:95})
   }
   assert.deepEqual(errors,[],label)
 }
 async function begin(){
   await page.goto(url);await tick(3);await press('#start');await tick(2);
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(44)
 }
 async function reset(){
   if(touch){await press('#map');await press('#rescue')}
   else await page.keyboard.press('r');
   await tick(5)
 }
 async function road(turn,n){
   await reset();await move(turn<0?'A':'D',Math.abs(turn));await tick(44);
   await move('W',n);await press('#switch');await tick(29)
 }
 const talk=async()=>{await press('#interact');await tick(3)};
 const reply=async()=>{await press('#reply');await tick(3)};
 const line=text=>page.evaluate(text=>test($('#subtitles span').textContent.includes(text),text+' / '+$('#subtitles').textContent),text);
 await begin();
 await stop('ridge');
 if(touch)await page.evaluate(()=>{
   const b=$('#radar').getBoundingClientRect();
   test(b.top>innerHeight*.4&&b.bottom<$('#joystick').getBoundingClientRect().top,'clear sky and stick')
 });
 await road(-22,565);await stop('ask','Talk to Ama');
 await talk();await line('last winter');await tick(61);await stop('ama');await reply();
 await page.evaluate(()=>test(found().includes('water-errand'),'errand saved'));
 await road(49,421);await stop('collector','Fill the blue flask');
 await talk();await tick(40);await stop('stream');
 await page.evaluate(()=>test(!found().includes('water-flask'),'filling takes time'));
 await tick(61);await stop('filled','Take the blue flask');
 await talk();await press('#book .action');await tick(18);
 await stop('carry');await page.evaluate(()=>test(found().includes('water-flask'),'kept flask'));
 await begin();await road(-22,565);await stop('return','Give Ama her flask');
 await talk();await line('take your tea');await tick(48);await reply();await tick(47);
 await stop('lift','Talk to Ama');await tick(49);
 await stop('tea','Talk to Ama');await tick(139);await stop('rest','Talk to Ama');
 await page.evaluate(()=>test(found().includes('water-run'),'tea saved'));
 await begin();await road(-22,565);await stop('visit','Talk to Ama');
 await talk();await line('left the leaves in');
 await road(-1,545);await stop('fruit','Talk to Vell');
 await talk();await line('half price');await tick(67);await stop('seller');await reply();await tick(10);
 await talk();await line('refund');
 await road(-1,563);await stop('queue','Talk to Nila');
 await talk();await line('delivering ice');await tick(55);await stop('ice');
 await page.evaluate(()=>{test(at()==='dunes'&&!$('#stage').classList.contains('taking-off'),'stay beside the ramp');
   for(const key of ['water-run','water-flask','jazz','house'])test(found().filter(s=>s===key).length===1,key)});
 const mode=touch?'390x844 touch':'1280x720 keyboard';
 console.log('PASS',mode,'pump, interrupted errand, tea, return, fruit, queue and existing save');
 async function settle(place,shot){
   // The map curtain uses wall time. The shuttle and arrivals use game time.
   if(await page.locator('#skip-trip').isVisible())await tick(422);
   await page.waitForTimeout(435);await tick(3);
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(4);assert.equal(await page.evaluate(()=>at()),place,shot);
   await stop(shot)
 }
 for(const [dest,turn,n] of [['valley',-36,1162],['circuit',38,1162],['liner',0,551],['city',5,1690]]){
   await begin();
   if(dest!=='city')await reset();
   if(turn)await move(turn<0?'A':'D',Math.abs(turn));
   await tick(44);await move('W',n);
   assert.equal(await page.evaluate(()=>at()),'dunes',dest+' approach');
   await stop(dest+'-road');
   await move('W',280,dest);await settle(dest,dest+'-in');
   if(dest==='valley')await page.evaluate(()=>{
     test(prompted()!=='Back to the dunes','exit hidden while looking into the Vale');
     if(!found().includes('valley-block'))test($('.v-hint').textContent.includes('Yui'),'arrival directions')
   });
   if(dest==='valley'||dest==='city')await move('S',440,'dunes');
   else await press('#exit');
   await settle('dunes',dest+'-out');
   await move('S',240,dest);
   if(dest==='liner'&&await page.locator('#skip-trip').isVisible()){await press('#skip-trip');await tick(4)}
   await settle(dest,dest+'-again');
   await page.evaluate(()=>test(found().includes('water-run')&&found().includes('jazz'),'old and new saves'));
   console.log('PASS',mode,dest,'approach, exit and immediate return')
 }
 assert.deepEqual(errors,[]);
 await page.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{for(const touch of [false,true])await journey(browser,touch)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
