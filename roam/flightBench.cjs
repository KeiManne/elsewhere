const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),file=process.argv[2]||'index.html';
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
try{
 const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1689,height:1030}});
 p.on('pageerror',e=>{throw e});
 p.on('console',m=>{if(/shader error|gl_invalid|invalid_framebuffer/i.test(m.text()))console.error(m.text())});
 await p.addInitScript(setup);
 await p.addInitScript(()=>{
   const advance=window.tick;
   window.tick=(n=1,ms=1000/60)=>advance(n,ms);
   localStorage.setItem('km.mute','yes');
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','coordinates','altima','liner-blade','valley-block','circuit-box']));
 });
 await p.goto(pathToFileURL(__dirname+'/'+file).href);await p.waitForTimeout(400);
 await p.evaluate(()=>{click('#start');tick(20);mapTo('house');tap('KeyP');click('[data-job=launch]');tick(58)});
 for(const [name,n] of [['ascent',60],['flight',60],['ice',60],['surface',60],['orbit',60],['moon',60]]){
   const r=await p.evaluate(({name,n})=>{
     if(name==='flight')tick(174);
     if(name==='ice'){
       tap('KeyF');
       for(let i=0;i<2200&&prompted()!=='Land on Vesper';i++)tick();
       test(prompted()==='Land on Vesper','ice orbit');tap('KeyE');tick(20)
     }
     if(name==='surface')tick(284);
     if(name==='orbit'){tap('KeyF');for(let i=0;i<1600&&prompted()!=='Land on Alba';i++)tick();test(prompted()==='Land on Alba','orbit')}
     if(name==='moon'){tap('KeyE');tick(8);test(at()==='moon','arrival')}
     const gl=$('#world canvas').getContext('webgl2'),pixel=new Uint8Array(4),samples=[];
     const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     window.drawNow=true;
     for(let i=0;i<12;i++){tick();sync()}
     for(let i=0;i<n;i++){const t=performance.now();tick();sync();samples.push(+(performance.now()-t).toFixed(2))}
     window.drawNow=false;samples.sort((a,b)=>a-b);
     const ext=gl.getExtension('WEBGL_debug_renderer_info');
     return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],p50:samples[n/2-1],p95:samples[Math.ceil(n*.95)-1],max:samples[n-1],errors:gl.getError()}
   },{name,n});console.log(name,JSON.stringify(r));
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
