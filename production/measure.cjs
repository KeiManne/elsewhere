// Run with node measure.cjs. Read-only. No server, production requests or real profiles.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),crypto=require('node:crypto');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const file=path.resolve(process.argv[2]||path.join(__dirname,'../../../mockups/elsewhere.html'));
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 const output={version:browser.version(),sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),runs:[]};
 try{
  for(let run=0;run<(Number(process.argv[3])||3);run++){
   const p=await browser.newPage({offline:true,viewport:{width:1512,height:922},deviceScaleFactor:2,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
    localStorage.setItem("km.elsewhere.v1",JSON.stringify(["dunes","jazz","house"])); // Unlock the two hidden map destinations in this throwaway context.
    let queue=new Map(),id=0,time=1000;
    window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
    window.cancelAnimationFrame=key=>queue.delete(key);
    window.step=()=>{const pending=queue;queue=new Map();time+=1000/60;for(const fn of pending.values())fn(time)}
   });
   await p.goto(pathToFileURL(file).href);await p.waitForTimeout(650);
   output.renderer=await p.evaluate(()=>{
    step();step();document.querySelector('#start').click();step();
    const gl=document.querySelector('#world canvas').getContext('webgl2');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL 2'
   });
   const data={};
   for(const id of ['dunes','city','liner','valley','circuit','jazz','gym','house','dunes','city']){
    const key=data[id]?id+'Again':id;
    data[key]=await p.evaluate(({id,jump})=>{
     const $=s=>document.querySelector(s),gl=$('#world canvas').getContext('webgl2'),pixel=new Uint8Array(4);
     const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     let arrival=null;
     if(jump){
      $('#map').click();const item=$('[data-go="'+id+'"]');
      if(!item)throw Error('Missing map destination '+id);
      sync();const start=performance.now();item.click();sync();arrival=+(performance.now()-start).toFixed(2)
     }
     if($('#stage').dataset.place!==id)throw Error('Travel failed '+id);
     for(let j=0;j<12;j++){step();sync()}
     const timings=[];
     for(let j=0;j<60;j++){const t=performance.now();step();sync();timings.push(+(performance.now()-t).toFixed(2))}
     const sorted=timings.slice().sort((a,b)=>a-b);
     if(gl.getError()||gl.isContextLost())throw Error('WebGL error');
     return {arrival,p50:sorted[29],p95:sorted[56],size:[gl.drawingBufferWidth,gl.drawingBufferHeight],timings}
    },{id,jump:!!Object.keys(data).length});
    console.error(run+1,key,data[key].arrival,data[key].p95)
   }
   if(errors.length)throw Error(errors.join(', '));
   output.runs.push(data);await p.close()
  }
  console.log(JSON.stringify(output,null,1))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
