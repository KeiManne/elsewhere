// Run a real house visit with the window clock. The native click timestamp
// includes the fade, the constructor, GPU submission and the first flight draw.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const file=path.resolve(process.env.EW_GAME||path.join(__dirname,'../roam/index.html'));
const url=pathToFileURL(file).href;

async function visit(browser,touch,cancel,quick){
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},offline:true,
   deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
 const errors=[];
 page.setDefaultTimeout(6200);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|INVALID_VALUE|INVALID_OPERATION|WebGL:|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost|Retrying without preparation/i.test(m.text()))errors.push(m.text().slice(0,190))});
 const hit=(s,options)=>touch?page.locator(s).first().tap(options):page.locator(s).first().click(options);
 const frames=n=>page.evaluate(n=>new Promise(done=>{function step(){if(--n<=0)done();else requestAnimationFrame(step)}requestAnimationFrame(step)}),n);
 try{
   await page.addInitScript(()=>{
     localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz','altima','liner-blade','valley-block','circuit-box']));
     const gl=WebGL2RenderingContext.prototype;
     const uploads=window.letterUploads=[];
     for(const method of ['texStorage2D','texStorage3D','texImage2D','texImage3D','texSubImage2D','texSubImage3D','bufferData']){
       const original=gl[method];
       gl[method]=function(...args){
         // The compiler uses a 1x1 colour and depth target. No map,
         // geometry or full-size render target should be resident yet.
         if(times.read&&!times.launch&&document.querySelector('#book.notice[open]')){
           const texel=(method==='texStorage2D'||method==='texImage2D')&&args[3]===1&&args[4]===1;
           if(!texel)uploads.push(method)
         }
         return original.apply(this,args)
       }
     }
     const times=window.timing={read:0,closed:0,closes:[],exit:0,out:0,launch:0,draw:0,gaps:[]};
     document.addEventListener('click',e=>{
       if(e.target.closest('.notice .action,[data-job=launch]'))times.launch=performance.now();
       if(e.target.closest('#interact')){
         if(e.target.closest('#interact').textContent.includes('Step outside'))times.exit=performance.now();
         else{times.read=performance.now();times.closed=0}
       }
       if(e.target.closest('.notice #close')){
         times.closed=performance.now();
         times.closes.push(times.closed)
       }
     },true);
     let last;
     function step(){
       const now=performance.now();
       if(times.read&&last)times.gaps.push([last,now-last]);
       last=now;
       if(times.exit&&!times.out&&document.querySelector('#stage[data-place=dunes] #launch'))times.out=now;
       if(!times.draw&&times.launch&&document.querySelector('#stage.airborne'))times.draw=now;
       requestAnimationFrame(step)
     }
     requestAnimationFrame(step)
   });
   async function walkOut(){
     if(touch){
       const c=await page.context().newCDPSession(page);
       const finger=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
       await finger('touchStart',71,340);await finger('touchMove',255,340);await finger('touchEnd');
       await frames(6);
       const j=await page.locator('#joystick').boundingBox(),x=j.x+j.width/2,y=j.y+j.height/2;
       await finger('touchStart',x,y);await finger('touchMove',x,y-39);
       await page.waitForFunction(()=>document.querySelector('#interact span').textContent==='Step outside');
       await finger('touchEnd')
     }else{
       await page.mouse.move(320,343);await page.mouse.down();await page.mouse.move(643,343,{steps:9});await page.mouse.up();
       await page.keyboard.down('w');
       await page.waitForFunction(()=>document.querySelector('#interact span').textContent==='Step outside');
       await page.keyboard.up('w')
     }
     await frames(8);await hit('#interact');
     await page.locator('#stage[data-place=dunes] #launch').waitFor();await frames(10);
     assert.equal(await page.locator('#stage.airborne').count(),0,'Closing the letter must never cause a launch');
   }
   await page.goto(url);await hit('#start');await hit('#arrival button');await hit('#map');await hit('[data-go=house]');
   await page.locator('#stage[data-place=house] #interact').waitFor();
   if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
   await page.waitForFunction(()=>document.querySelector('#interact span').textContent==='Read the forwarding notice');
   const open=async()=>{
     await hit('#interact');await page.locator('.notice .action').waitFor();
     assert.equal(await page.locator('#launch').count(),0)
   };
   if(cancel){
     // Close precisely after the first new shader submission, before it
     // can finish linking. A fixed wait misses this frame on faster GPUs.
     await page.evaluate(()=>{
       const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram;
       proto.linkProgram=function(...args){
         const result=link.apply(this,args);
         if(document.querySelector('#book.notice[open]')){
           proto.linkProgram=link;
           queueMicrotask(()=>{
             document.querySelector('#close').click();
             document.querySelector('#map').click();
             document.querySelector('[data-go=valley]').click();
             window.closedDuringLink=true
           })
         }
         return result
       }
     });
     await hit('#interact');await page.waitForFunction(()=>window.closedDuringLink);
     await page.locator('#stage[data-place=valley]').waitFor();
     if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
     await frames(15);
     await hit('#map');await hit('[data-go=house]');
     await page.locator('#stage[data-place=house] #interact').waitFor();
     assert.equal(await page.locator('#launch,.flight').count(),0);
     assert.deepEqual(errors,[]);
     for(const count of [1,7,85]){
       await open();await frames(count);
       if(touch&&count===7)await page.setViewportSize({width:844,height:390});
       await hit('#close');await frames(5);
       assert.equal(await page.locator('#stage').getAttribute('data-place'),'house');
       assert.equal(await page.locator('#launch,.flight').count(),0);
       assert.equal(await page.locator('#stage').getAttribute('aria-busy'),null);
       if(touch&&count===7)await page.setViewportSize({width:390,height:844})
     }
     await walkOut();
     await hit('#map');await hit('[data-go=house]');await page.locator('#stage[data-place=house] #interact').waitFor()
   }
   await open();if(!quick)await page.waitForTimeout(1640);
   assert.deepEqual(await page.evaluate(()=>letterUploads.slice(0,6)),[]);
   if(cancel){await hit('#close');await hit('#post');await hit('[data-job=launch]')}
   // Skip Playwright's two-frame stability wait for the rapid case. The
   // button still has to receive the real pointer or touch event.
   else await hit('.notice .action',{force:quick});
   await page.waitForFunction(()=>timing.draw);await frames(35);
   assert.equal(await page.locator('#stage.airborne #launch').count(),1);
   assert.equal(await page.locator('.flight:not([hidden])').count(),1);
   assert.equal(await page.locator('.flight strong').innerText(),'Alba');
   const data=await page.evaluate(()=>{
     const {gaps,read,launch,draw,closed,closes,exit,out}=timing;
     const peak=(start,end)=>Math.round(10*Math.max(0,...gaps.filter(([at])=>at>=start&&at<end).map(([,gap])=>gap)))/10;
     const gl=document.querySelector('#world canvas').getContext('webgl2');
     const closeGaps=closes.slice(1).map(t=>Math.round(10*(gaps.find(([at,dt])=>at<=t&&at+dt>t)?.[1]||0))/10);
     return {readPeak:peak(read,closed||launch),noticeMs:Math.round((closed||launch)-read),
       ...(exit?{closeGaps,exitToDraw:Math.round(out-exit),exitPeak:peak(exit,out)}:{}),clickToDraw:Math.round(draw-launch),launchPeak:peak(launch,draw),flightPeak:peak(draw,Infinity),error:gl.getError()}
   });
   assert.deepEqual(errors,[]);assert.equal(data.error,0);
   if(cancel){assert.equal(data.closeGaps.length,4);assert(data.exitToDraw>0)}
   if(quick)assert(data.noticeMs<100,'Fast click did not reach the notice within 100 ms');
   return {mode:touch?'touch':'desktop',cancel,quick,...data}
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
   const runs=[];
   for(const touch of [false,true]){
     const cases=process.argv.includes('--full')?[[false,false],[true,false],[false,true]]:[[false,false]];
     for(const pair of cases){
       const row=await visit(browser,touch,...pair);
       runs.push(row);console.error(JSON.stringify(row))
     }
   }
   console.log(JSON.stringify({version:browser.version(),sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),runs},null,1))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
