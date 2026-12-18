// node production/phone.cjs dist /tmp/phone [--memory | --draws] [--landscape]
// --rooms loads a return save with the three unlockable interiors.
// --rotate turns the device at each stop and checks the visible controls.
// --landing returns from Salt Circuit, then launches and lands there three times.
// A real clock in a touch browser, with local web assets and no player reports.
// EW_CPU=4 slows the Chromium renderer thread. It can't slow the GPU.
// Measure allocations separately. Reading WebGL bindings can stall a frame.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{gzipSync}=require('node:zlib');
const engines=require('playwright'),engine=process.env.EW_BROWSER||'chromium';
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const memory=process.argv.includes('--memory'),wide=process.argv.includes('--landscape');
const draws=process.argv.includes('--draws'),rooms=process.argv.includes('--rooms');
const rotate=process.argv.includes('--rotate'),landing=process.argv.includes('--landing');
assert.ok(!memory||!draws,'take memory and draw samples separately');
const origin='https://elsewhere.test',cpu=Number(process.env.EW_CPU||1);
const dpr=Number(process.env.EW_DPR||3),width=Number(process.env.EW_WIDTH||430),height=Number(process.env.EW_HEIGHT||932);
const viewport=wide?{width:height,height:width}:{width,height};
const dwell=Number(process.env.EW_DWELL||5100);
if(landing)assert.ok(!memory&&!draws&&!rooms,'measure landing time separately');
const stops=rooms?'dunes city jazz gym nyc melbourne taqueria house dunes':'dunes city liner valley circuit dunes';
const route=landing?['dunes','circuit']:(process.env.EW_STOPS||stops).split(/\s+/);
assert.equal(route[0],'dunes','the first stop is the opening basin');
fs.mkdirSync(out,{recursive:true});
async function turn(page,id){
 for(const size of [{width:viewport.height,height:viewport.width},viewport]){
   await page.setViewportSize(size);
   await page.waitForFunction(({width,height})=>{
     const canvas=document.querySelector('#world canvas');
     return innerWidth===width&&innerHeight===height&&Math.abs(canvas.width/canvas.height-width/height)<.006
   },size,{timeout:4500});
   await page.waitForTimeout(220);
   const result=await page.evaluate(()=>{
     const canvas=document.querySelector('#world canvas'),outside=[];
     for(const name of ['map','joystick','bag','interact','exit','switch','sound']){
       const button=document.getElementById(name),box=button?.getBoundingClientRect();
       if(!box?.width||!box.height||getComputedStyle(button).visibility==='hidden')continue;
       if(box.left<-.5||box.top<-.5||box.bottom>innerHeight+.5||box.right>innerWidth+.5)outside.push(name)
     }
     return {outside,pixels:canvas.width*canvas.height,place:document.querySelector('#stage').dataset.place}
   });
   assert.ok(result.pixels<=1050000,id+' exceeded the touch Auto pixel cap');
   assert.equal(result.place,id);
   assert.deepEqual(result.outside,[],id+' controls outside the screen')
 }
}
async function drive(browser){
 const page=await browser.newPage({hasTouch:true,viewport,deviceScaleFactor:dpr,isMobile:engine!=='firefox',reducedMotion:'no-preference'});
 page.setDefaultTimeout(20000);
 const errors=[],files=[],visits=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|Context Lost|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text().slice(0,180))});
 if(cpu!==1){
   assert.equal(engine,'chromium');
   const cd=await page.context().newCDPSession(page);
   await cd.send('Emulation.setCPUThrottlingRate',{rate:cpu})
 }
 if(rooms)await page.addInitScript(()=>{
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz','house','melbourne','taqueria-supper']));
   localStorage.setItem('km.sin-nombre.order','pork')
 });
 if(memory)await page.addInitScript(require('./allocations.cjs'));
 if(draws)await page.addInitScript(()=>{
   let calls=0,triangles=0;
   const gl=WebGL2RenderingContext.prototype;
   for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
     const original=gl[key],count=key.startsWith('drawArrays')?2:1,instanced=key.endsWith('Instanced');
     gl[key]=function(...a){
       calls++;
       if(a[0]===this.TRIANGLES)triangles+=a[count]*(instanced?a.at(-1):1)/3;
       return original.apply(this,a)
     }
   }
   window.submissions=()=>{
     const sample={calls,triangles};calls=triangles=0;return sample
   }
 });
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==origin||r.request().method()!=='GET'||u.pathname.startsWith('/_vercel/'))return r.abort();
   const name=u.pathname==='/elsewhere'?'elsewhere.html':decodeURIComponent(u.pathname.slice(1));
   const file=path.resolve(root,name);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){
     if(name!=='favicon.ico')errors.push('Missing '+name);
     return r.fulfill({status:404,body:''})
   }
   files.push(name);
   return r.fulfill({path:file})
 });
 await page.addInitScript(()=>{
   let seed=7647;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const frames=[],changes=[],work=[];
   // Install one callback before the render loop, then a second after it.
   // This measures the browser's work between callbacks, not GPU completion.
   let mark,stamp;
   let canvas,first,prior;
   const stalls=[];
   const observe=now=>{
     canvas??=document.querySelector('#world canvas');
     if(canvas){
       if(!first)first=performance.now();
       if(!prior||canvas.width!==prior[1]||canvas.height!==prior[2]){
         prior=[Math.round(now),canvas.width,canvas.height];changes.push(prior)
       }
       if(now-stamp>50.1)stalls.push([Math.round(now),Math.round(now-stamp),Math.round(work.at(-1)||0)]);
       frames.push(now);stamp=now;mark=performance.now()
     }
     requestAnimationFrame(observe)
   };
   requestAnimationFrame(observe);
   window.measure=()=>requestAnimationFrame(function end(now){
     if(now===stamp)work.push(performance.now()-mark);
     requestAnimationFrame(end)
   });
   window.sample=()=>({submissions:window.submissions?.(),stalls:stalls.splice(0),work:work.splice(0),frames:frames.splice(0),changes:changes.splice(0),first,allocation:window.allocation?.()});
   window.addEventListener('webglcontextlost',()=>window.lost=true,true)
 });
 const hit=selector=>page.locator(selector).first().tap();
 const time=()=>page.evaluate(()=>performance.now());
 const report={engine,browser:browser.version(),viewport,dpr,cpu,memory,draws,rooms,rotate,dwell:memory?0:dwell,visits};
 try{
   await page.goto(origin+'/elsewhere');
   await page.locator('#world canvas').waitFor();
   if(!memory)await page.evaluate(()=>measure());
   await hit('#start');
   if(!rooms){
     await page.waitForSelector('#stay');report.choice=Math.round(await time());
     await hit('#stay')
   }
   for(let i=0;i<route.length;i++){
     const stop=route[i],id=({garage:'city',beach:'city',cantina:'liner',ridge:'dunes'})[stop]||stop;
     let from;
     if(i){
       await hit('#map');
       if(await page.locator('#directory[inert]').count())await hit('#leaf-nav [aria-controls=directory]');
       from=await time();await hit('[data-go="'+stop+'"]')
     }
     await page.waitForSelector('#stage[data-place="'+id+'"]:not([inert])');
     const arrival=await time();
     if(await page.locator('#arrival button').isVisible())await hit('#arrival button');
     await page.waitForTimeout(memory?1100:850);
     if(rotate)await turn(page,id);
     const entry=await page.evaluate(()=>sample());
     if(!i){report.canvasSeenMs=Math.round(entry.first);report.openingFiles=files.slice()}
     if(!memory)await page.waitForTimeout(dwell);
     const {frames,changes,work,stalls,submissions}=await page.evaluate(()=>sample());
     const row={id,...(id!==stop?{stop}:{}),arrivalMs:Math.round(arrival-(from||0)),...await page.evaluate(()=>{
       const canvas=document.querySelector('#world canvas');
       if(window.lost||!document.getElementById('error').hidden)throw Error('Rendering failed');
       return {buffer:[canvas.width,canvas.height]}
     })};
     if(memory){
       row.allocation=entry.allocation;
       assert.deepEqual(row.allocation.unknown,[])
     }
     else{
       const gaps=frames.slice(1).map((t,i)=>+(t-frames[i]).toFixed(1)).sort((a,b)=>a-b);
       assert.ok(gaps.length>5,id+' has too few frames');
       const percentile=p=>gaps[Math.ceil(p*gaps.length)-1];
       work.sort((a,b)=>a-b);
       assert.ok(work.length>=gaps.length-2,id+' missed rendering samples');
       const cost=p=>+work[Math.ceil(p*work.length)-1].toFixed(1);
       if(draws){
         row.calls=Math.round(submissions.calls/frames.length);
         row.triangles=Math.round(submissions.triangles/frames.length);
         assert.ok(row.triangles>0&&row.calls>0)
       }
       Object.assign(row,{workMedian:cost(.5),work95:cost(.95),stalls,frames:gaps.length,median:percentile(.5),p95:percentile(.95),p99:percentile(.99),max:gaps.at(-1),over50:gaps.filter(g=>g>50).length,changes:[...entry.changes,...changes]})
     }
     visits.push(row);
     console.log(id,row.buffer.join('x'),row.arrivalMs,...(memory?[Math.round(row.allocation.peak/1048576)+' MiB']:[row.median,row.p95,row.max,row.over50,'work',row.workMedian,row.work95,...(draws?['calls',row.calls,'triangles',row.triangles]:[])]));
     if(process.env.EW_STILLS)await page.screenshot({path:path.join(out,i+'-'+id+'.jpg'),quality:90})
   }
   if(landing){
     await hit('#exit');
     await page.waitForSelector('#stage[data-place=dunes]:not([inert])');
     await page.waitForTimeout(1500);
     report.landings=[];
     for(let i=0;i<3;i++){
       await hit('#launch');await page.waitForSelector('#stage.airborne');
       await page.waitForTimeout(2250);
       await hit('#launch');
       await page.waitForTimeout(1500);
       await page.evaluate(()=>sample());
       await page.waitForSelector('#stage:not(.airborne)[data-place=dunes]');
       // Include the first frame, when the skiff can move, and the rebuild
       // of the track the player can see if they turn round.
       await page.waitForTimeout(1100);
       const {frames,work}=await page.evaluate(()=>sample());
       const gaps=frames.slice(1).map((t,j)=>t-frames[j]);
       assert.ok(gaps.length>5&&work.length>5,'too few frames at touchdown');
       assert.ok(await page.evaluate(()=>!window.lost&&document.getElementById('error').hidden),'landing failed');
       report.landings.push({intervals:gaps.length,maxMs:+Math.max(...gaps).toFixed(1),
         maxWorkMs:+Math.max(...work).toFixed(1),over50:gaps.filter(ms=>+ms.toFixed(1)>50).length})
     }
     console.log('landings',JSON.stringify(report.landings))
   }
   assert.deepEqual(errors,[]);
   report.openingBytes=report.openingFiles.reduce((sum,k)=>{
     const buf=fs.readFileSync(path.join(root,k));
     return sum+(/\.(js|html)$/.test(k)?gzipSync(buf).length:buf.length)
   },0);
   report.main=report.openingFiles.find(f=>f.includes('/main-'));
   report.sha256=createHash('sha256').update(fs.readFileSync(path.join(root,'elsewhere.html'))).digest('hex');
   fs.writeFileSync(path.join(out,'phone.json'),JSON.stringify(report,null,2)+'\n');
   if(memory)for(const row of visits){
     assert.ok(row.allocation.peak<=160*1048576,(row.stop||row.id)+' exceeded 160 MiB of WebGL allocations')
   }
 }catch(e){
   console.error(errors.slice(0,3));
   await page.screenshot({path:path.join(out,'stopped.jpg')}).catch(()=>{});
   throw e
 }finally{await page.close()}
}
(async()=>{
 const browser=await engines[engine].launch(engine==='chromium'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{});
 try{await drive(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
