// Run in the game root. The default is a five-image contact sheet per shot.
// --mail selects the two new trailers and --scout the shooting tests. Add --portrait for either.
// --office takes the camera upstairs at The Palms, including the two working screens.
// Set EW_GAME to the tested offline build. --take encodes, --window selects One Light, --short and --portrait select Look Up.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const setup=require(path.resolve('roam/smoke.cjs'));
const camera=require('./camera.cjs');
const tall=process.argv.includes('--portrait');
const scout=process.argv.includes('--scout');
const mail=process.argv.includes('--mail');
const set=mail&&require('esbuild').buildSync({
 entryPoints:[path.join(__dirname,'mail/stage.js')],bundle:true,write:false,minify:true
}).outputFiles[0].text;
const script=process.argv.includes('--office')?require('./office.cjs'):
 mail?require('./mailShots.cjs')(tall):scout?require('./scouts.cjs')(tall):
 tall||process.argv.includes('--short')?require('./lookup.cjs')(tall):
 process.argv.includes('--window')?require('./window.cjs'):require('./shots.cjs');
const game=path.resolve(process.env.EW_GAME||'roam/index.html');
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(game)).digest('hex');
const out=path.resolve(process.argv[2]),take=process.argv.includes('--take'),folder=path.join(out,take?'master':'views');
const width=+(process.env.WIDTH||(tall?(take?1080:432):(take?1920:800)));
const height=tall?Math.round(width*16/9):Math.round(width*17/80)*2;
const ids=process.argv.slice(3).filter(name=>!name.startsWith('--'));
const ff=process.env.FFMPEG||'ffmpeg';
function recorder(name){
 const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
  '-vf',"scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
  '-an','-r','30','-c:v','libx264','-threads','4','-preset','fast','-crf','11','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',name];
 const child=spawn(ff,args,{stdio:['pipe','ignore','inherit']});
 const closed=once(child,'close');
 return {
   async write(buffer){if(!child.stdin.write(buffer))await once(child.stdin,'drain')},
   async finish(){child.stdin.end();const [code]=await closed;if(code)throw Error('Encoder exit '+code)}
 }
}
async function prepare(page,row){
 await page.addInitScript(setup);
 if(set)await page.addInitScript({content:set});
 await page.addInitScript(camera);
 if(row.spot!=null)await page.addInitScript(()=>{
   const play=HTMLVideoElement.prototype.play;
   HTMLVideoElement.prototype.play=function(){window.projector=this;return play.call(this)}
 });
 await page.addInitScript(({extra,flags})=>{
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz','house','taqueria-supper',...extra]));
   localStorage.setItem('km.mute','yes');localStorage.setItem('km.graphics.v1','high');
   for(const [k,v] of Object.entries(flags))localStorage.setItem(k,v)
 },{extra:row.save||[],flags:row.flags||{}});
 await page.goto(pathToFileURL(game).href,{waitUntil:'domcontentloaded'});
 await page.evaluate(dest=>{
   window.drawNow=true;
   window.step=n=>tick(n,1000/60);
   window.skip=n=>{window.drawNow=false;try{step(n)}finally{window.drawNow=true}};
   window.weather=()=>{
     click('#launch');step(43);click('#switch');skip(860);
     until(()=>prompted()==='Land on Vesper',2200);step(19);press('E')
   };
   window.land=()=>{
     click('#launch');skip(1000);
     until(()=>prompted()==='Land on Alba',1500);step(17);press('E');until(()=>at()==='moon',340)
   };
   // Deliver a mouse drag through the game's pointer handlers. Seed the mouse
   // in this tab before asking the canvas for pointer capture.
   window.pan=(x,y=0)=>{
     const view=$('#world');
     for(const event of ['pointerdown','pointermove','pointerup']){
       const motion=event!=='pointerdown';
       view.dispatchEvent(new PointerEvent(event,{pointerType:'mouse',pointerId:1,
         buttons:event==='pointerup'?0:1,clientX:innerWidth/2+(motion?x:0),clientY:innerHeight/2+(motion?y:0)}))
     }
     step(3)
   };
   window.press=(letter,n=1)=>{key('Key'+letter);step(n);key('Key'+letter,false)};
   window.until=(ok,max=1200)=>{
     for(let j=0;j<max&&!ok();j++)step(1);
     test(ok(),'Timed out')
   };
   step(3);click('#start');step(1);
   if(!$('#departures').hidden)click('#stay');
   if(!$('#arrival').hidden)click('#arrival button');
   step(5);
   if(dest!=='dunes'){click('#map');click('[data-go="'+dest+'"]')}
 },row.go);
 const district=({garage:'city',beach:'city',cantina:'liner',ridge:'dunes'})[row.go]||row.go;
 await page.waitForFunction(id=>{
   step(1);return at()===id&&!$('#book').open&&!$('#ui').inert
 },district,{polling:13,timeout:12000});
 await page.evaluate(()=>{
   if(!$('#arrival').hidden)click('#arrival button');
   step(9)
 });
 await page.waitForFunction(()=>director.pending()===0,null,{polling:10,timeout:6000});
 if(row.porch||row.returnTo){
   await page.evaluate(()=>press('Q'));
   await page.waitForFunction(id=>{step(1);return at()===id&&!$('#ui').inert},row.returnTo||'dunes',{polling:13,timeout:7000});
   await page.evaluate(()=>step(14))
 }
 await page.mouse.move(width/2,height/2);
 const code=fn=>fn?fn.toString():'null';
 await page.evaluate(({setup,lens,frame,during})=>{
   const eye=eval('('+lens+')'),compose=eval('('+frame+')');
   window.lens=compose?(t,c)=>compose(t,c,eye?.(t,c)||{}):eye;
   window.during=eval('('+during+')');
   eval('('+setup+')')?.()
 },{setup:code(row.setup),lens:code(row.lens),frame:code(row.frame),during:code(row.during)});
 await page.waitForFunction(()=>director.pending()===0,null,{polling:10,timeout:6000});
 await page.evaluate(([n,mark])=>{if(mark)press(mark);step(n)},[row.roll??6,row.onMark]);
 if(row.spot!=null){
   await page.waitForFunction(()=>window.projector?.readyState>=2,null,{polling:20,timeout:5000});
   await page.evaluate(()=>window.projector.pause())
 }
 await page.waitForFunction(()=>director.pending()===0,null,{polling:10,timeout:6000})
}
async function shoot(browser,row){
 const page=await browser.newPage({offline:true,viewport:{width,height},reducedMotion:'no-preference'});
 const errors=[],prefix=path.join(folder,row.name),count=Math.round(row.seconds*30)*2;
 page.on('pageerror',e=>errors.push(e.message.slice(0,360)));
 page.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|GL_INVALID|Framebuffer is incomplete|Retrying without preparation|Context Lost/.test(m.text()))errors.push(m.text().slice(0,400))});
 const meta={hash,version:browser.version(),width,height,shot:row.name,frames:count/2,links:[],stills:[]};
 const samples=row.samples||(take?4:1);
 const marks=new Set([0,.25,.5,.75,1].map(t=>Math.round(t*(count/2-1))*2));
 const check=()=>{if(errors.length)throw Error(errors.join(', '))};
 try{
   await prepare(page,row);check();
   meta.start=await page.evaluate(()=>director.slate());
   const enc=take?recorder(prefix+'.partial.mp4'):null;
   let saved=0,previous=-1;
   try{
     for(let j=0;j<count;j+=2){
       if(!take&&!marks.has(j))continue;
       const snap=await page.evaluate(async({previous,j,count,samples,spot})=>{
         // Step the real office decoder alongside the 60 Hz game clock.
         // Recording a long exposure mustn't advance the TV by wall time.
         if(spot!=null){
           const v=window.projector,t=spot+j/60;
           if(Math.abs(v.currentTime-t)>.001){
             await new Promise((resolve,reject)=>{
               const timer=setTimeout(()=>reject(Error('Office TV seek '+t)),3000);
               v.addEventListener('seeked',()=>{clearTimeout(timer);resolve()},{once:true});
               v.currentTime=t
             })
           }
         }
         for(let i=previous+1;i<=j;i++){
           during?.(i);
           const frame=director.frame(i,count,lens,i===j,samples);
           if(frame)return frame
         }
       },{previous,j,count,samples,spot:row.spot});
       previous=j;check();
       const buf=Buffer.from(snap.jpeg,'base64');
       if(enc)await enc.write(buf);
       if(meta.links.at(-1)?.[1]!==snap.links)meta.links.push([j,snap.links]);
       if(marks.has(j)){
         fs.writeFileSync(prefix+'-'+saved+'.jpg',buf);
         meta.stills.push([j,snap.pose]);saved++
       }
     }
   }finally{if(enc)await enc.finish()}
   meta.end=await page.evaluate(()=>director.slate());check();
   if(enc){
     const movie=fs.readFileSync(prefix+'.partial.mp4'),ix=movie.lastIndexOf('stsz');
     if(ix<0||movie.readUInt32BE(ix+12)!==meta.frames)throw Error('Wrong frame count');
     meta.samples=samples;meta.movie=require('node:crypto').createHash('sha256').update(movie).digest('hex')
   }
   fs.writeFileSync(prefix+'.json',JSON.stringify(meta,null,1)+'\n');
   if(enc)fs.renameSync(prefix+'.partial.mp4',prefix+'.mp4');
   console.log('PASS',row.name,meta.frames,meta.start.at,meta.end.at,meta.links.length,'links')
 }catch(e){
   console.error('FAIL',row.name,await page.evaluate(()=>window.director?.slate()).catch(()=>null),errors);
   throw e
 }finally{await page.close()}
}
(async()=>{
 fs.mkdirSync(folder,{recursive:true});
 const browser=await chromium.launch({channel:'chromium',args:['--use-angle=metal','--enable-gpu']});
 try{
   for(const name of ids.length?ids:script.map(row=>row.name)){
     const row=script.find(o=>o.name===name);
     if(!row)throw Error('Unknown shot '+name);
     try{await shoot(browser,row)}catch(e){console.error(e.message.slice(0,550));process.exitCode=1}
   }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
