// node production/graphics-bench.cjs /tmp/graphics
// Compare one frame at the counter, then measure a blocking pixel read
// after each draw. Run the real-time drives separately in sirocco-reel.
const engines=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const setup=require('../roam/smoke.cjs');
const game=path.resolve(process.env.EW_GAME||__dirname+'/../roam/index.html');
const folder=process.argv[2],meter=process.argv.includes('--memory');
fs.mkdirSync(folder,{recursive:true});
async function counter(browser,mode){
 const touch=mode!=='desk',wide=mode==='landscape',viewport=wide?{width:844,height:390}:touch?{width:390,height:844}:{width:1280,height:720};
 const page=await browser.newPage({offline:true,viewport,hasTouch:touch,isMobile:touch&&process.env.EW_BROWSER!=='firefox',deviceScaleFactor:touch?2:1,reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,146))});
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text())});
 await page.addInitScript(setup);
 if(meter)await page.addInitScript(require('./allocations.cjs'));
 await page.addInitScript(mode=>{
   if(mode==='direct'){
     const gl=WebGL2RenderingContext.prototype,ext=gl.getExtension;
     gl.getExtension=function(name){return name==='EXT_color_buffer_float'?null:ext.call(this,name)}
   }
   let seed=4851;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz']));
   localStorage.setItem('km.mute','yes');
   window.step=n=>tick(n,1000/60);
   window.hold=(s,n=1,goal)=>{
     for(const k of s)key('Key'+k);
     for(let i=0;i<n;i++){step(1);if(goal&&prompted().includes(goal))break}
     for(const k of s)key('Key'+k,false);
     if(goal)test(prompted().includes(goal),goal)
   };
   const proto=WebGL2RenderingContext.prototype,rb=proto.renderbufferStorageMultisample;
   window.samples=[];
   proto.renderbufferStorageMultisample=function(target,n,fmt,w,h){
     if(fmt===this.RGBA16F)window.samples.push([n,w,h]);
     return rb.apply(this,arguments)
   };
   window.paint=(n=1)=>{
     window.drawNow=true;step(n);window.drawNow=false
   }
 },mode);
 try{
   await page.goto(pathToFileURL(game).href);
   await page.evaluate(()=>{
     step(2);click('#start');$('#arrival button')?.click();step(4);click('#map');click('[data-go=garage]')
   });
   await page.waitForFunction(()=>{step(1);return at()==='city'},null,{polling:30,timeout:6000});
   await page.evaluate(()=>{
     step(3);$('#arrival button')?.click();step(43);
     hold('E');step(156);hold('W',61);hold('WD',11);hold('W',36);hold('WA',19);hold('W',190,'Afterglow');
     hold('E');step(270);test(prompted().includes('Hold up'),'counter');
     hold('E');step(63);paint(4)
   });
   await page.waitForTimeout(295);
   const open=async()=>{
     await page.evaluate(()=>{
       click('#map');
       if(document.querySelector('#leaf-nav').clientWidth)click('[aria-controls=map-tools]');
       click('#camera-settings summary')
     });
     await page.locator('#graphics').waitFor({state:'visible',timeout:2100})
   };
   await open();
   await page.screenshot({path:path.join(folder,mode+'-settings.jpg')});
   if(touch&&!wide){
     await page.setViewportSize({width:844,height:390});
     await page.locator('#graphics').scrollIntoViewIfNeeded();
     await page.waitForTimeout(160);
     await page.screenshot({path:path.join(folder,mode+'-landscape.jpg')});
     await page.setViewportSize(viewport);await page.waitForTimeout(160)
   }
   const multisampled=await page.evaluate(()=>samples.length>0);
   const result=[];
   for(const preset of ['high','balanced','performance','high','balanced']){
     const row=await page.evaluate(preset=>{
       const canvas=$('#world canvas'),gl=canvas.getContext('webgl2'),pixel=new Uint8Array(4),opt=$('#graphics');
       const flush=()=>gl.readPixels(3,3,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
       test(!gl.isContextLost()&&!gl.getError(),'GL at counter');
       const n=samples.length;
       window.drawNow=true;opt.value=preset;
       const t=performance.now();opt.dispatchEvent(new Event('change',{bubbles:true}));const submitted=performance.now()-t;
       flush();const elapsed=performance.now()-t;
       const {width,height}=canvas;
       test($('#resolution').value===width+' × '+height+' px','resolution readout');
       test(localStorage.getItem('km.graphics.v1')===preset,'saved preset');
       test(!localStorage.getItem('km.camera.v1'),'camera settings unchanged');
       // Redraw the scene under the open map. The clock, gaze and
       // lights stay frozen, and the DOM overlay isn't in the canvas.
       const picture=canvas.toDataURL('image/jpeg',.96).split(',')[1];
       const repeat=()=>opt.dispatchEvent(new Event('change',{bubbles:true}));
       for(let i=0;i<5;i++)repeat();
       flush();
       const ticks=[];
       for(let i=0;i<32;i++){
         const start=performance.now();repeat();flush();ticks.push(+(performance.now()-start).toFixed(2))
       }
       ticks.sort((a,b)=>a-b);
       test(!gl.isContextLost()&&!gl.getError(),'graphics change');
       return {preset,width,height,submitted:+submitted.toFixed(2),wait:+elapsed.toFixed(2),msaa:samples.slice(n),p50:ticks[15],p95:ticks[30],max:ticks[31],memory:window.allocation?.(),picture}
     },preset);
     const {picture,...measured}=row;
     if(touch&&meter)assert.ok(row.memory.live<=160*1048576,mode+' '+preset+' over 160 MiB');
     fs.writeFileSync(path.join(folder,mode+'-'+result.length+'-'+preset+'.jpg'),Buffer.from(picture,'base64'));
     result.push(measured)
   }
   if(touch)assert.equal(multisampled,false);
   for(const [i,row] of result.entries())if(i){
     const changed=result[i-1].width!==row.width;
     assert.equal(row.msaa.some(a=>a[0]>0),multisampled&&changed)
   }
   // Try the old 840 px threshold, then rotate in both directions.
   // Measure a draw through pixel readback after each resize.
   if(mode==='touch'){
     const sizes=await page.evaluate(()=>{
       const canvas=$('#world canvas'),gl=canvas.getContext('webgl2');
       return {float:!!gl.getExtension('EXT_color_buffer_float'),msaa:gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).some(n=>n>=2)}
     });
     await page.selectOption('#graphics','high');
     await page.evaluate(()=>{click('#close');paint(3)});
     const passes=[];
     for(const width of [479,480,479,480,479,480,390,844,390,844,390]){
       const height=width===844?390:844;
       await page.evaluate(()=>{
         window.measure={n:samples.length};
         const world=$('#world');
         const onChange=()=>{
           const canvas=$('#world canvas');
           if(canvas.width!==Math.floor(world.clientWidth*1.75)||canvas.height!==Math.floor(world.clientHeight*1.75))return;
           const gl=canvas.getContext('webgl2');
           const began=performance.now();
           paint();
           const submitted=performance.now()-began;
           gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
           const wait=performance.now()-began;
           test(!gl.getError(),'resize');
           measure.result={width:canvas.width,height:canvas.height,submitted:+submitted.toFixed(1),wait:+wait.toFixed(1),msaa:samples.slice(measure.n)};
           observer.disconnect()
         };
         const observer=new ResizeObserver(()=>{if(window.innerWidth!==window.previousWidth)onChange()});
         window.previousWidth=innerWidth;observer.observe(world)
       });
       await page.setViewportSize({width,height});
       await page.waitForFunction(()=>measure.result,null,{timeout:2800,polling:16});
       const pass=await page.evaluate(()=>measure.result);
       assert.equal(pass.width,Math.floor(width*1.75));
       assert.equal(pass.height,Math.floor(height*1.75));
       assert.deepEqual(pass.msaa,[]);
       passes.push(pass)
     }
     fs.writeFileSync(path.join(folder,'resize.json'),JSON.stringify({sizes,passes},null,2)+'\n');
     console.log('resize',passes.map(p=>p.wait));
     await open();await page.selectOption('#graphics','balanced')
   }
   await page.evaluate(()=>{click('#close');paint(2);test(at()==='city','return to the counter')});
   await page.reload();
   await page.evaluate(()=>{step(3);click('#start');$('#arrival button')?.click();paint(6)});
   await open();assert.equal(await page.inputValue('#graphics'),'balanced');
   if(touch&&!wide&&await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)){
     await page.selectOption('#graphics','auto');
     const levels=await page.evaluate(()=>{
       click('#close');step(1);
       const canvas=$('#world canvas');
       const run=(n,ms)=>{tick(n,ms);return canvas.width};
       return [
         run(350,1000/30),run(1,55),run(180,1000/30),
         run(45,50),run(500,1000/30),run(45,50),run(620,1000/30),
         run(1,8000),run(780,1000/60),run(1060,1000/60)
       ]
     });
     const [high,mid,low]=[1,.86,.66].map(scale=>Math.floor(viewport.width*1.75*scale));
     assert.deepEqual(levels,[high,high,high,mid,mid,low,low,low,low,mid]);
     console.log(mode,'auto',levels)
   }
   if(meter)for(const row of result)assert.deepEqual(row.memory.unknown,[]);
   assert.deepEqual(errors,[]);
   console.log(mode,result.map(r=>[r.preset,r.width,r.p95,r.wait,r.msaa.length]));
   return result
 }finally{await page.close()}
}
(async()=>{
 const engine=process.env.EW_BROWSER||'chromium';
 const browser=await engines[engine].launch(engine==='chromium'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{});
 try{
   const data={engine,browser:browser.version(),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(game)).digest('hex')};
   for(const mode of ['desk','touch','landscape','direct']){
     data[mode]=await counter(browser,mode);
     fs.writeFileSync(path.join(folder,'counter.json'),JSON.stringify(data,null,2)+'\n')
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
