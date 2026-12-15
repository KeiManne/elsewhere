// node flightBench.cjs [path/to/build.html] [--low] [--touch] [--clear] [--bands] [--loops | --pullup | --veer]
// Sample the two visible cloud bands. readPixels waits for GPU completion.
// The slow clock exercises the game's actual resolution controller.
const {pathToFileURL}=require('node:url'),path=require('node:path');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),low=process.argv.includes('--low'),touch=process.argv.includes('--touch');
const graphics=process.env.EW_GRAPHICS||'auto',bands=process.argv.includes('--bands');
const clear=process.argv.includes('--clear');
const file=process.argv.slice(2).find(a=>!a.startsWith('--'))||'index.html';
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
try{
 const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:touch?{width:390,height:844}:{width:1689,height:1030},
   deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch});
 const errors=[];
 p.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(/shader error|gl_invalid|invalid_framebuffer/i.test(m.text()))errors.push(m.text())});
 const loops=process.argv.includes('--loops'),pullup=process.argv.includes('--pullup'),veer=process.argv.includes('--veer');
 await p.addInitScript(setup);
 if(process.argv.includes('--memory'))await p.addInitScript(require('../production/allocations.cjs'));
 if(graphics!=='auto')await p.addInitScript(g=>localStorage.setItem('km.graphics.v1',g),graphics);
 if(loops||pullup||veer)await p.addInitScript(()=>{
   // Count explicit GL ownership, without holding the objects alive.
   const proto=WebGL2RenderingContext.prototype;
   window.live={};
   for(const kind of ['Texture','Framebuffer','Renderbuffer','Buffer','Program','VertexArray']){
     const made=new WeakSet(),create=proto['create'+kind],remove=proto['delete'+kind];
     live[kind]=0;
     proto['create'+kind]=function(...args){
       const o=create.apply(this,args);
       if(o){live[kind]++;made.add(o)}
       return o
     };
     proto['delete'+kind]=function(o){if(made.delete(o))live[kind]--;remove.call(this,o)}
   }
 });
 await p.addInitScript(({low,clear})=>{
   const advance=window.tick;
   window.tick=(n=1,ms=low?36:1000/60)=>advance(n,ms);
   window.elapsed=seconds=>tick(Math.round(seconds*(low?1000/36:60)));
   const gl=WebGL2RenderingContext.prototype,location=gl.getUniformLocation,write=gl.uniform1i;
   // Measure the same flight with the cloud shader skipped. Keep the
   // buffer updates, skiff, post effects, shadow and depth passes intact.
   const samples=new WeakSet(),billows=new WeakSet(),separate=new WeakSet();
   let current;
   if(clear){
     const use=gl.useProgram,empty=new Float32Array(4);
     gl.useProgram=function(program){current=program;return use.call(this,program)};
     for(const op of ['drawElements','drawArrays']){
       const draw=gl[op];
       gl[op]=function(...args){
         if(window.drawNow&&billows.has(current)){
           // A separate cloud layer composites with premultiplied alpha.
           // Leave it transparent, without clearing the direct view on fallback.
           if(!low&&separate.has(current))this.clearBufferfv(this.COLOR,0,empty);
           window.skipped++;return
         }
         return draw.apply(this,args)
       }
     }
   }
   gl.getUniformLocation=function(program,name){
     const loc=location.call(this,program,name);
     if(loc&&name==='clipPlanes')separate.add(program);
     if(loc&&name==='samples'){samples.add(loc);billows.add(program)}
     return loc
   };
   gl.uniform1i=function(loc,n){if(samples.has(loc))window.taps=n;return write.call(this,loc,n)};
   if(low){
     const get=gl.getExtension;
     gl.getExtension=function(name){return name==='EXT_color_buffer_float'?null:get.call(this,name)}
   }
   localStorage.setItem('km.mute','yes');
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','coordinates','altima','liner-blade','valley-block','circuit-box']));
 },{low,clear});
 await p.goto(pathToFileURL(path.resolve(__dirname,file)).href);await p.waitForTimeout(710);
 await p.evaluate(low=>{
   click('#start');tick(20);
   if(low)tick(116,50);
   mapTo('house');tap('KeyP');click('[data-job=launch]');elapsed(1.36)
 },low);
 if(veer){
   // With reduced motion there is no braking pass. Steering away before
   // touchdown must retire the already linked shelf and leave orbit intact.
   await p.evaluate(()=>{
     tap('KeyF');
     window.waitIce=()=>{
       for(let n=0;n<1440&&prompted()!=='Land on Vesper';n++)tick();
       test(prompted()==='Land on Vesper','fly to Vesper');
       window.drawNow=true;tick(82,1000/60)
     };
     waitIce()
   });
   const counts=await p.evaluate(()=>({...live}));
   await p.evaluate(()=>{
     key('KeyD');tick(3);key('KeyD',false);
     test(prompted()==='Resume course','manual steering')
   });
   await p.waitForFunction(n=>{
     tick();
     return live.Texture<n.Texture&&live.Program<n.Program
   },counts,{polling:16,timeout:6000});
   const released=await p.evaluate(()=>({...live}));
   await p.evaluate(()=>{
     tap('KeyE');waitIce();tap('KeyE');
     for(let n=0;n<470&&prompted()!=='Take off';n++)tick();
     test(prompted()==='Take off','land after a course correction');
     tap('KeyE');
     for(let n=0;n<300&&prompted()!=='Land on Vesper';n++)tick();
     tick(74);
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.isContextLost()&&gl.getError()===0,'takeoff WebGL');
     test(prompted()==='Land on Vesper','back in orbit')
   });
   const back=await p.evaluate(()=>({...live}));
   if(back.Texture>=counts.Texture||back.Program>=counts.Program)throw Error('Rebuilt shelf on takeoff '+JSON.stringify({counts,back}));
   if(errors.length)throw Error(errors.join('\n'));
   console.log('reduced',JSON.stringify({counts,released,back}));
   return
 }
 if(pullup){
   // Use the instant shortcut only to reach orbit. The real braking
   // interval is required to exercise the loader at intermediate steps.
   await p.emulateMedia({reducedMotion:'no-preference'});
   await p.evaluate(()=>{
     tap('KeyF');
     for(let n=0;n<1440&&prompted()!=='Land on Vesper';n++)tick();
     test(prompted()==='Land on Vesper','approach')
   });
   let baseline;
   for(const frame of [88,5,14,18,23,40,79,88,88,88]){
     let counts=await p.evaluate(frame=>{
       window.drawNow=true;
       const frames=n=>tick(n,1000/60);
       key('KeyE');key('KeyE',false);frames(frame);
       test(prompted()==='Pull up','mid-brake '+frame);
       tap('KeyE');frames(36);
       test(prompted()==='Land on Vesper','back in orbit');
       const gl=$('#world canvas').getContext('webgl2');
       test(!gl.isContextLost()&&gl.getError()===0,'cancel WebGL');
       return live
     },frame);
     // Advancing the game clock in a single task doesn't give pending GL
     // programs wall time to link. Drive the deferred release until it runs.
     if(baseline&&Object.keys(counts).some(k=>counts[k]>baseline[k])){
       await p.waitForFunction(n=>{
         tick(1,1000/60);
         return Object.keys(live).every(k=>live[k]<=n[k])
       },baseline,{polling:16,timeout:3000});
       counts=await p.evaluate(()=>({...live}))
     }
     console.log('pull up',frame,JSON.stringify(counts));
     if(baseline)for(const key of Object.keys(counts))if(counts[key]>baseline[key])throw Error(key+' grew after cancellation');
     baseline??=counts
   }
   await p.evaluate(()=>{
     tap('KeyE');tick(455,1000/60);
     test(prompted()==='Take off','landing after cancellation');
     tap('KeyF');tick(480,1000/60);
     test(at()==='dunes'&&$('#stage').classList.contains('airborne'),'leaving Vesper')
   });
   if(errors.length)throw Error(errors.join('\n'));
   return
 }
 if(loops){
   for(let i=0;i<10;i++){
     const counts=await p.evaluate(i=>{
       const wait=label=>{for(let n=0;n<2400&&prompted()!==label;n++)tick();test(prompted()===label,label)};
       const draw=()=>{window.drawNow=true;tick(2);window.drawNow=false};
       // From the house, then from each lunar departure, turn for the ice.
       if(i)tap('KeyF');
       tap('KeyF');wait('Land on Vesper');tap('KeyE');wait('Take off');draw();
       tap('KeyE');elapsed(.22);tap('KeyE');wait('Take off');draw();
       tap('KeyF');wait('Land on Alba');draw();tap('KeyE');tick(6);
       test(at()==='moon','approach to Alba');tap('KeyV');draw();tap('KeyV');
       key('KeyA');key('KeyW');wait('Fly back to Sirocco');key('KeyA',false);key('KeyW',false);
       tap('KeyE');tick(5);draw();
       test(at()==='dunes'&&$('#stage').classList.contains('airborne'),'homeward');
       test(document.querySelectorAll('.flight').length===1&&document.querySelectorAll('#launch').length===1,'duplicate controls');
       const gl=$('#world canvas').getContext('webgl2');
       test(!gl.isContextLost()&&gl.getError()===0,'WebGL');
       return live
     },i);
     if(errors.length)throw Error(errors.join('\n'));
     console.log('return',i+1,JSON.stringify(counts))
   }
   return
 }
 for(const name of ['ascent','fleet','ice','surface','orbit','moon']){
   if(bands&&!['ascent','ice'].includes(name))continue;
   const r=await p.evaluate(({name,low,graphics,clear})=>{
     window.skipped=0;
     const n=low?28:60,until=label=>{for(let i=0;i<2200&&prompted()!==label;i++)tick();test(prompted()===label,label)};
     if(name==='fleet')elapsed(5.8);
     if(name==='ice'){tap('KeyF');until('Land on Vesper');tap('KeyE');elapsed(.82)}
     if(name==='surface'){until('Take off');elapsed(.25)}
     if(name==='orbit'){tap('KeyF');until('Land on Alba')}
     if(name==='moon'){tap('KeyE');tick(8);test(at()==='moon','arrival')}
     const gl=$('#world canvas').getContext('webgl2'),pixel=new Uint8Array(4),samples=[];
     const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     window.drawNow=true;
     const first=performance.now();tick();sync();const initial=+(performance.now()-first).toFixed(2);
     const start=$('.flight output')?.textContent;
     for(let i=0;i<n;i++){const t=performance.now();tick();sync();samples.push(+(performance.now()-t).toFixed(2))}
     window.drawNow=false;samples.sort((a,b)=>a-b);
     const clouds=name==='ice'||name==='ascent',ext=gl.getExtension('WEBGL_debug_renderer_info');
     const end=$('.flight output')?.textContent;
     const budget=graphics==='balanced'?16:graphics==='performance'||(low&&graphics==='auto')?13:30;
     if(clear&&clouds)test(window.skipped>n/2,'missed the cloud pass');
     if(clouds)test(window.taps===budget,'expected cloud budget, got '+window.taps+' start '+start+' end '+end);
     const error=gl.getError();test(error===gl.NO_ERROR,'gl error '+error);
     return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],taps:clouds?window.taps:undefined,
       skipped:window.skipped||undefined,memory:window.allocation?.(),n,initial,p50:samples[n/2-1],p95:samples[Math.ceil(n*.95)-1],max:samples[n-1],error,start,end}
   },{name,low,graphics,clear});
   console.log(name,JSON.stringify(r));
   if(errors.length)throw Error(errors.join('\n'))
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
