// node production/arrivals.cjs [game.html] [fresh runs] [visits per world]
// Use a single visit for timing. Repeat visits count live WebGL objects instead.
// EW_FALLBACK=1 hides floating point targets, then loses and restores WebGL.
// Real input, frame clock, audio and saves. No game hooks or network.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const game=path.resolve(process.argv[2]||path.join(__dirname,'../roam/index.html'));
const fallback=process.env.EW_FALLBACK==='1';
const runs=+(process.argv[3]||1),visits=+(process.argv[4]||1);
if(fallback)assert.equal(visits,1);
assert(Number.isInteger(runs)&&runs>0&&Number.isInteger(visits)&&visits>0);

function countResources(){
 const p=WebGL2RenderingContext.prototype,live=window.live={};
 for(const kind of ['Texture','Buffer','Framebuffer','Renderbuffer','Program','VertexArray']){
   const handles=new WeakSet();
   live[kind]=0;
   for(const action of ['create','delete']){
     const key=action+kind,fn=p[key];
     p[key]=function(...args){
       const out=fn.apply(this,args);
       if(action==='create'&&out){handles.add(out);live[kind]++}
       if(action==='delete'&&handles.delete(args[0]))live[kind]--;
       return out
     }
   }
 }
}
function measure(){
 const stage=document.querySelector('#stage'),gl=document.querySelector('#world canvas').getContext('webgl2');
 document.addEventListener('click',event=>{
   const button=event.target.closest('[data-depart]');
   if(!button)return;
   window.sample=null;
   const id=button.dataset.depart,start=performance.now();
   let last=start,peak=0,first=0,post=0,frames=0;
   function frame(){
     const now=performance.now(),gap=now-last;last=now;
     if(!first){
       peak=Math.max(peak,gap);
       if(stage.dataset.place===id)first=now-start
     }else{
       post=Math.max(post,gap);
       if(++frames===12){
         window.sample={id,peak,first,post,render:[gl.drawingBufferWidth,gl.drawingBufferHeight],error:gl.getError(),live:window.live};
         return
       }
     }
     requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
 },true);
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 return ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
}
async function loseAndRestore(p,press){
 await p.evaluate(()=>{
   const gl=document.querySelector('#world canvas').getContext('webgl2');
   window.recovery=gl.getExtension('WEBGL_lose_context');
   window.recovery.loseContext()
 });
 await p.locator('#error a').waitFor();
 await Promise.all([p.waitForEvent('load'),p.evaluate(()=>window.recovery.restoreContext())]);
 assert.equal(await p.inputValue('#traveller'),'Aster');
 await press('#start');
 await p.locator('#post[aria-label*="1 of 4"]').waitFor();
 assert(await p.isHidden('#error'))
}
async function visit(browser,touch){
 const viewport=touch?{width:390,height:844}:{width:1512,height:922};
 const p=await browser.newPage({offline:true,viewport,deviceScaleFactor:2,hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'});
 p.setDefaultTimeout(15000);
 const errors=[],samples=[],press=s=>touch?p.tap(s):p.click(s);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost|Retrying without preparation/i.test(m.text()))errors.push(m.text().slice(0,200))});
 try{
   let audio;
   if(visits>1){
     await p.addInitScript(countResources);
     const c=await p.context().newCDPSession(p),nodes=new Set();
     c.on('WebAudio.audioNodeCreated',({node})=>nodes.add(node.nodeId));
     c.on('WebAudio.audioNodeWillBeDestroyed',({nodeId})=>nodes.delete(nodeId));
     await c.send('WebAudio.enable');
     audio=async()=>{
       // Measure the same quiet point, after score fades and transient notes.
       await press('#sound');
       await p.waitForTimeout(2100);
       await c.send('HeapProfiler.collectGarbage');
       await p.waitForTimeout(200);
       const count=nodes.size;
       await press('#sound');
       return count
     }
   }
   if(fallback)await p.addInitScript(()=>{
     const proto=WebGL2RenderingContext.prototype,get=proto.getExtension;
     proto.getExtension=function(name){return name==='EXT_color_buffer_float'?null:get.call(this,name)}
   });
   await p.goto(pathToFileURL(game).href);
   if(fallback)await p.fill('#traveller','Aster');
   await press('#start');
   const renderer=await p.evaluate(measure);
   for(let i=0;i<visits;i++)for(const id of ['city','valley','circuit','liner']){
     if(samples.length){await press('#post');await press('#destinations-link')}
     await p.waitForTimeout(visits>1?180:650);
     await press('[data-depart='+id+']');
     await p.waitForFunction(id=>window.sample?.id===id,id);
     const {error,...sample}=await p.evaluate(()=>window.sample);
     assert.equal(error,0,id+' WebGL error '+error);
     if(await p.isVisible('#arrival button'))await press('#arrival button');
     await p.waitForTimeout(380);
     assert.equal(await p.locator('#stage').getAttribute('data-place'),id);
     assert.equal(await p.locator('.linerCrew').count(),id==='liner'?1:0);
     assert.equal(await p.getAttribute('#sound','aria-pressed'),'true');
     if(fallback&&id==='city'){
       await press('#switch');
       await p.locator('#post[aria-label*="1 of 4"]').waitFor()
     }
     if(audio&&id==='liner')sample.quietNodes=await audio();
     assert.deepEqual(errors,[]);
     samples.push(sample)
   }
   if(fallback){
     await loseAndRestore(p,press);
     assert.deepEqual(errors.filter(e=>!/Context Lost/i.test(e)),[])
   }
   return {viewport,touch,renderer,samples}
 }finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch(process.platform==='darwin'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 const results={fallback,sha256:createHash('sha256').update(fs.readFileSync(game)).digest('hex'),chromium:b.version(),runs:[]};
 try{
   for(let i=0;i<runs;i++)for(const touch of [false,true])results.runs.push(await visit(b,touch));
   console.log(JSON.stringify(results,(k,v)=>typeof v==='number'?Math.round(v*10)/10:v,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
