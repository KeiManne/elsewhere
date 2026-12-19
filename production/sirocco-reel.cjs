// Record the ordinary local build at wall speed. Use a fresh directory.
// FFMPEG=/path/to/ffmpeg node production/sirocco-reel.cjs /tmp/ride skiff-touch
// EW_SITE=/path/to/dist runs the packaged website under interception instead of the standalone file.
// EW_LIVE=1 reads the deployed flight and streams music outside the screen recording channel.
// EW_TIMING=1 repeats the inputs and sound without video capture.
// With EW_TIMING=1, EW_CPU and EW_DPR set Chromium slowdown and touch density.
// Use EW_MEMORY=1 in a separate run. Looking up GL bindings skews timing.
// EW_TIMING=1 EW_MINUTES=20 continues the morning route in the same tab.
// EW_DEMO=1 films the morning trip up to the paper, leaving the answer sealed.
// EW_PIT=1 takes the studio walk past the car and TV before meeting Kev.
// EW_CAST=1 stops to talk to Jock and Gaurav before joining Kev.
// EW_CALL=1 returns the wallpaper and goes back to Grace for her verdict.
// EW_GRAPHICS=high|balanced|performance sets a saved preference before launch.
// Omit the shot names for the six desktop and portrait checks.
const path=require('node:path'),{createHash}=require('node:crypto');
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const site=process.env.EW_SITE&&path.resolve(process.env.EW_SITE);
const game=site?path.join(site,'elsewhere.html'):path.resolve(process.env.EW_GAME||path.join(__dirname,'../roam/index.html')),ff=process.env.FFMPEG||'ffmpeg';
const timing=process.env.EW_TIMING==='1',graphics=process.env.EW_GRAPHICS||'auto';
const cpu=timing?Number(process.env.EW_CPU||1):1,dpr=timing?Number(process.env.EW_DPR||2):2;
const meter=timing&&process.env.EW_MEMORY==='1';
if(!Number.isFinite(cpu)||cpu<1||!Number.isFinite(dpr)||dpr<=0)throw Error('Invalid EW_CPU or EW_DPR');
if(!['auto','high','balanced','performance'].includes(graphics))throw Error('Unknown graphics setting');
const demo=process.env.EW_DEMO==='1';
const minutes=Number(process.env.EW_MINUTES||0);
const modes=process.argv.length>3?process.argv.slice(3):['summon-desk','skiff-desk','edge-desk','summon-touch','skiff-touch','edge-touch'];
if(!process.argv[2]||!modes.every(name=>/^(redsteps|passenger|flask|shutter|quarry|lookout|mint|summon|brush|skiff|edge|port|south|opening|band|chorus|dance|ramp|nursery|bridge|sorting|sentries|saucers|berths|hatches|mandarin|postcard|flyby|aster|duel|washer|solos|round|kart|bike|finish|freeride|regatta|brook|falls|eaves|grove|bell|tea|keeper|pasture|joiner|orchard|oval|slingshot|mail|crosswind|shelf|patrol|abort|porch|homebound|lights|local|southbank|citytram|supper|studio|takeaway|sunjack|volga|lobby|checkout|reprint|witness|ferry|lyrebird|lastcall|nightcap|latepress|foyer|bluecorner|roundtrip|latte|rematch|gardentag|stepsout|afterpost|homestead|desk|morning)-(desk|touch)$/.test(name)))throw Error('Supply an output directory and optional shot names');
if(minutes&&(!timing||modes.some(m=>!m.startsWith('morning-')))||!Number.isFinite(minutes)||minutes<0)throw Error('EW_MINUTES requires a timed morning ride');
if(demo&&(minutes||modes.some(m=>!m.startsWith('morning-'))))throw Error('EW_DEMO requires a morning ride with no repeat laps');
const live=process.env.EW_LIVE==='1';
if(live&&(!site||!modes.every(name=>/^(oval|slingshot)-(desk|touch)$/.test(name))))throw Error('EW_LIVE requires EW_SITE and an oval or slingshot flight');
const folder=path.resolve(process.argv[2]);
const sha256=createHash('sha256').update(fs.readFileSync(game)).digest('hex');
if(!timing)execFileSync(ff,['-version']);
fs.mkdirSync(folder,{recursive:true});
const nap=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
// Put the nearest captured frame at each display time. Concat's default
// JPEG time base is 1/25 s, which drops frames even on a clean 60 Hz run.
// Leave pauses in place and never synthesize an intermediate view.
async function exportDemo(prefix,frames,start,duration,width,height,fps=60){
 const {spawn}=require('node:child_process'),{once}=require('node:events');
 const n=Math.round(duration*fps/1000),file=prefix+'.partial.mp4';
 if(!frames.length||!(n>0))throw Error('Missing demo frames');
 const vf='crop='+width+':'+height+':0:0,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p';
 const encode=spawn(ff,['-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
   '-i',prefix+'.webm','-vf',vf,'-r',String(fps),'-c:v','libx264','-preset','fast','-crf','17',
   '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
   '-c:a','aac','-b:a','192k','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']});
 const closed=once(encode,'close');
 try{
   let i=0;
   for(let f=0;f<n;f++){
     const at=start+1000*f/fps;
     while(i+1<frames.length&&frames[i+1].time+frames[i].time<=2*at)i++;
     if(!encode.stdin.write(frames[i].data))await once(encode.stdin,'drain')
   }
 }finally{encode.stdin.end()}
 const [code]=await closed;
 if(code)throw Error('Demo encoder exit '+code);
 execFileSync(ff,['-loglevel','error','-xerror','-i',file,'-f','null','-']);
 fs.renameSync(file,prefix+'.mp4');
 console.log('Exported',n,'frames at',fps,'fps from',frames.length,'timestamps')
}
(async()=>{
 const scale=modes.every(m=>m.endsWith('-touch'))?2:1;
 const browser=await chromium.launch({channel:'chromium',args:['--force-device-scale-factor='+scale,'--enable-gpu','--use-angle=metal','--autoplay-policy=no-user-gesture-required']});
 try{
 for(const mode of modes){
   const [zone,device]=mode.split('-'),touch=device==='touch';
   const prefix=path.join(folder,mode);
   if(['.mp4','.json','.webm'].some(ext=>fs.existsSync(prefix+ext)))throw Error('Shot already exists at '+prefix);
   const viewport=touch?{width:390,height:844}:{width:1280,height:720};
   const p=await browser.newPage({offline:!site,viewport,deviceScaleFactor:touch?dpr:1,hasTouch:touch,isMobile:touch,reducedMotion:'no-preference'});
   const c=await p.context().newCDPSession(p),frames=[];
   if(cpu!==1)await c.send('Emulation.setCPUThrottlingRate',{rate:cpu});
   if(meter)await p.addInitScript(require('./allocations.cjs'));
   const errors=[];
   p.on('pageerror',e=>{if(!errors.length)errors.push(e.stack||e.message)});p.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,210))});
   const morning=zone==='morning';
   const rooms=['local','lights','southbank','citytram','supper','studio','takeaway','sunjack','volga','lobby','checkout','reprint','witness','ferry','lyrebird','lastcall','nightcap','latepress','foyer','bluecorner','roundtrip','latte','rematch','gardentag','stepsout','afterpost','homestead','desk'].includes(zone);
   const space=['oval','slingshot','mail','crosswind','shelf','patrol','abort','porch','homebound'].includes(zone);
   await p.addInitScript(({zone,graphics})=>{
     if(graphics!=='auto')localStorage.setItem('km.graphics.v1',graphics);
     const flags=['dunes','house','jazz'];
     if(['mail','crosswind','porch','homebound','gardentag','afterpost','homestead'].includes(zone))flags.push('altima','liner-blade','valley-block','circuit-box');
     if(zone==='afterpost'||zone==='homestead')flags.push('coordinates');
     if(zone==='flask'||zone==='mint')flags.push('water-errand','water-flask');
     if(zone==='reprint'){flags.push('altima','holdup','parcel','boss');localStorage.setItem('km.captions','on')}
     if(zone==='lobby'){flags.push('altima','parcel');localStorage.setItem('km.captions','on')}
     if(zone==='rematch'||zone==='latte'){flags.push('phil-spar');localStorage.setItem('integr8.hits','1')}
     if(zone==='latte')flags.push('phil-coffee');
     if(zone==='keeper'){
       flags.push('grove-fox','vale-bell','valley-letter');
       localStorage.setItem('km.yui.gift','yes');localStorage.setItem('km.valley.tea','full')
     }
     if(zone==='lyrebird')flags.push('pier');
     if(zone==='supper'){
       flags.push('taqueria-supper','melbourne');localStorage.setItem('km.sin-nombre.order','pork')
     }
     if(['supper','citytram','finish','tea','joiner','keeper','redsteps','passenger','mint','studio','takeaway','nightcap','washer','solos','bridge','sorting','sentries','saucers','berths'].includes(zone))localStorage.setItem('km.captions','on');
     if(zone==='mail')flags.push('coordinates');
     if(zone!=='morning'&&(zone!=='homebound'||!localStorage.getItem('km.elsewhere.v1')))localStorage.setItem('km.elsewhere.v1',JSON.stringify(flags));
     let seed=7647;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     const link=AudioNode.prototype.connect;
     AudioNode.prototype.connect=function(dest,...other){
       if(dest===this.context.destination){window.tapBus=this.context.createMediaStreamDestination();link.call(this,window.tapBus)}
       return link.call(this,dest,...other)
     }
   },{zone,graphics});
   const response=await p.goto(site?await require('./flight-site.cjs')(p,site,errors,live):pathToFileURL(game).href);
   if(live&&(!response?.ok()||createHash('sha256').update(await response.body()).digest('hex')!==sha256))throw Error('The public game differs from EW_SITE');
   p.setDefaultTimeout(cpu>1?16000:6000);
   const hit=sel=>touch?p.locator(sel).first().tap():p.locator(sel).first().click();
   if(morning){
     await hit('#sound');
     await p.fill('#traveller','Gus');
   }else{await hit('#start');await hit('#arrival button')}
   if(zone==='redsteps'||zone==='passenger'||zone==='flask'||zone==='shutter'||zone==='lookout'||zone==='quarry'||zone==='mint'||zone==='summon'||zone==='brush'||zone==='port'||zone==='south'||zone==='orchard'){
     if(touch){await hit('#map');await hit('#rescue')}else await p.keyboard.press('r');
   }
   if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
   if(zone==='homestead'){await nap(390);if(touch)await hit('#switch');else await p.keyboard.press('f');await nap(490)}
   if(rooms){
     const dest={local:'nyc',lights:'nyc',southbank:'melbourne',citytram:'melbourne',supper:'taqueria',studio:'garage',takeaway:'city',sunjack:'city',volga:'garage',lobby:'garage',checkout:'garage',reprint:'city',witness:'city',ferry:'city',lyrebird:'city',lastcall:'city',nightcap:'city',latepress:'jazz',foyer:'gym',bluecorner:'gym',roundtrip:'gym',latte:'gym',rematch:'gym',gardentag:'house',stepsout:'house',afterpost:'house',homestead:'house',desk:'house'}[zone];
     await hit('#map');await hit('[data-go='+dest+']');await nap(670);
     if(await p.locator('#arrival button').isVisible())await hit('#arrival button')
   }
   if(zone==='porch'||zone==='homebound'||zone==='crosswind'){
     await hit('#map');await hit('[data-go=house]');await nap(580);
     if(await p.locator('#arrival button').isVisible())await hit('#arrival button')
   }
   const station=['band','chorus','washer','solos','dance','ramp','nursery','bridge','sorting','sentries','saucers','berths','hatches','mandarin','postcard','flyby','aster','duel','round'].includes(zone);
   const circuit=['kart','bike','finish','freeride'].includes(zone);
   const vale=['brook','falls','eaves','grove','bell','tea','keeper','pasture','joiner'].includes(zone);
   if(station||circuit||vale){
     const choose=performance.now();
     await hit('#map');await hit(vale?'[data-go=valley]':circuit?'[data-go=circuit]':['ramp','nursery','bridge','sorting','sentries','saucers','berths','hatches','mandarin','postcard','flyby','aster'].includes(zone)?'[data-go=liner]':'[data-go=cantina]');
     const place=station?'liner':vale?'valley':'circuit';
     await p.waitForFunction(place=>{
       const stage=document.querySelector('#stage');
       return stage.dataset.place===place&&!stage.inert
     },place);
     console.log('entered',place,mode,(performance.now()-choose).toFixed(1),'ms');
     if(await p.locator('#arrival button').isVisible())await hit('#arrival button')
   }
   await nap(650);
   const pit=zone==='studio'&&(process.env.EW_PIT==='1'||process.env.EW_CAST==='1'||process.env.EW_CALL==='1');
   const handoff=zone==='oval'||zone==='slingshot'||zone==='flask'||zone==='mint'||zone==='reprint';
   // Keep the full-resolution walk off the JS heap. The temporary file
   // only has an open descriptor, so even an interrupted take releases it.
   const cache=(pit||handoff&&!touch)&&!timing?fs.openSync(prefix+'.jpgs','wx+'):null;
   if(cache!==null)fs.unlinkSync(prefix+'.jpgs');
   let size=0;
   c.on('Page.screencastFrame',r=>{
     c.send('Page.screencastFrameAck',{sessionId:r.sessionId}).catch(()=>{});
     const time=r.metadata.timestamp*1000;
     if(cache===null){frames.push({time,data:Buffer.from(r.data,'base64')});return}
     const offset=size,count=fs.writeSync(cache,r.data,undefined,'base64');
     size+=count;
     frames.push({time,get data(){
       const view=Buffer.allocUnsafe(count);
       if(fs.readSync(cache,view,0,count,offset)!==count)throw Error('Missing capture frame for '+mode);
       return view
     }})
   });
   const width=viewport.width*scale,height=viewport.height*scale;
   if(touch&&!timing){
     // CDP captures the outer browser surface. Size it for the whole
     // phone including the controls below Chromium's default 757px cut.
     const {windowId}=await c.send('Browser.getWindowForTarget');
     await c.send('Browser.setWindowBounds',{windowId,bounds:{width:500,height:viewport.height+144}});
     await p.waitForTimeout(100)
   }
   // Chromium can switch from 30 to 60 Hz when capture starts. Measure
   // with it running before sampling the office walk at 30 fps.
   const record=everyNthFrame=>c.send('Page.startScreencast',{format:'jpeg',quality:pit||handoff&&touch?82:89,
     maxWidth:touch?600*scale:width,maxHeight:touch?height+144*scale:height,everyNthFrame});
   if(!timing)await record(1);
   const stride=pit&&!timing?await p.evaluate(async()=>{
     const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     let last=await next();
     const gaps=[];
     for(let i=0;i<9;i++){
       const now=await next();gaps.push(now-last);last=now
     }
     const gap=gaps.sort((a,b)=>a-b)[4];
     return Math.max(1,Math.round(1000/(30*gap)))
   }):1;
   if(stride>1){
     await c.send('Page.stopScreencast');
     await record(stride)
   }
   if(pit)frames.length=0;
   const at=await p.evaluate(morning=>{
     if(document.querySelector('#sound').getAttribute('aria-pressed')!=='true')throw Error('Muted');
     const chunks=[],audio=new MediaRecorder(window.tapBus.stream,{mimeType:'audio/webm;codecs=opus'}),trace=[];
     const done=new Promise(r=>audio.onstop=r);
     audio.ondataavailable=e=>chunks.push(e.data);
     const start=performance.now(),slow=[],display=[],canvas=document.querySelector('#world canvas');
     if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
       new PerformanceObserver(list=>{
         for(const e of list.getEntries()){
           slow.push({at:Math.round(e.startTime-start),duration:Math.round(e.duration),
             blocked:Math.round(e.blockingDuration),scripts:e.scripts.map(s=>[s.invoker,s.sourceFunctionName,Math.round(s.duration)])})
         }
       }).observe({type:'long-animation-frame'})
     }
     function frame(now){
       const v=sel=>document.querySelector(sel)?.textContent?.trim();
       const row=[+(now-start).toFixed(1),v('#boundary:not([hidden])'),v('#loss:not([hidden]) strong'),v('#interact span'),v('#toast:not([hidden])'),document.querySelector('#stage').dataset.place];
       if(row[5]==='dunes'&&document.querySelector('.flight:not([hidden])'))row.push(v('.flight strong'),v('.flight small'),v('.flight output'));
       if(row[5]==='circuit')row.push(v('#racehud .effect'),v('.place'),v('.velocity span'),v('.lap b'),v('#subtitles:not([hidden]) span'));
       if(row[5]==='taqueria')row.push(v('#subtitles:not([hidden]) span'),v('#interact:not([hidden]) span'),v('.supper:not([hidden])'));
       if(row[5]==='nyc')row.push(v('#interact:not([hidden]) span'));
       if(row[5]==='melbourne')row.push(v('#subtitles:not([hidden]) span'),v('#interact:not([hidden]) span'),v('.express:not([hidden])'));
       if(row[5]==='liner')row.push(v('#subtitles:not([hidden]) b'),v('#subtitles:not([hidden]) span'));
       if(['jazz','house','gym'].includes(row[5]))row.push(v('#subtitles:not([hidden]) span'),v('.renLine:not([hidden]) figcaption'),v('.round-clock:not([hidden]) b'),v('.monitor h1'));
       if(row[5]==='valley')row.push(v('.v-hint'),v('.valley-belt output'),v('#reply:not([hidden])'),v('#subtitles:not([hidden]) span'));
       if(!document.querySelector('#arcade').hidden)row.push(v('.sa-dealer p'),v('.sa-rule'));
       if(morning)row.push(v('#post span'),v('#book[open] #booktop'),v('#departures:not([hidden]) h2'));
       const previous=display.at(-1);
       if(!previous||canvas.width!==previous[1]||canvas.height!==previous[2])display.push([trace.length,canvas.width,canvas.height]);
       trace.push(row);
       if(audio.state==='recording')requestAnimationFrame(frame)
     }
     window.finish=async()=>{
       const duration=performance.now()-start;
       audio.stop();await done;
       const blob=new Blob(chunks,{type:'audio/webm'});
       const data=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(blob)});
       return {data,trace,slow,display,duration}
     };
     audio.start();requestAnimationFrame(frame);return performance.timeOrigin+start
   },morning);
   // Inject the same inputs that drive the unmodified page. No clock override.
   const press=async(code,time,until)=>{
     const held=async()=>{
       if(!until)return nap(time);
       if(typeof until==='function')return until();
       await p.waitForFunction(text=>document.querySelector('#interact:not([hidden]) span')?.textContent.includes(text),until,{timeout:time});
     };
     if(touch){
       const stick=await p.locator('#joystick').boundingBox();
       const x=code==='a'?-33:code==='d'?33:0,y=code==='w'?-33:code==='s'?33:0;
       await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick.x+stick.width/2+x,y:stick.y+stick.height/2+y,id:43}]});
       await held();
       await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }else{
       await p.keyboard.down(code);await held();await p.keyboard.up(code)
     }
   };
   await nap(410);
   if(morning){
     try{
       const trip=require('./morning-ride.cjs'),input={p,c,hit,touch,press,nap,demo};
       await trip.play(input);
       if(minutes)await trip.repeat(input,minutes)
     }
     catch(e){
       await p.screenshot({path:prefix+'-error.jpg'});
       console.error((await p.locator('#stage').innerText()).slice(0,900),errors);throw e
     }
   }else if(rooms||zone==='flask'||zone==='shutter'||zone==='lookout'||zone==='quarry'||zone==='mint'||zone==='redsteps'||zone==='passenger'){
     try{await require('./room-ride.cjs')({zone,p,c,hit,touch,press,nap})}
     catch(e){await p.screenshot({path:prefix+'-error.jpg'});throw e}
   }else if(space){
     await require('./flight-ride.cjs')({zone,p,c,hit,touch,press,nap})
   }else if(vale||zone==='orchard'){
     try{await require('./vale-ride.cjs')({zone,p,c,hit,touch,nap,press})}
     catch(e){
       await p.screenshot({path:prefix+'-error.jpg'});
       console.error((await p.locator('#stage').innerText()).slice(0,600),errors);throw e
     }
   }else if(circuit||zone==='regatta'){
     await require('./salt-ride.cjs')({zone,p,c,hit,touch,nap})
   }else if(station){
     try{await require('./night-ride.cjs')({zone,p,c,hit,touch,press,nap})}
     catch(e){await p.screenshot({path:prefix+'-error.jpg'});throw e}
   }else if(zone==='summon'||zone==='brush'){
     await press('a',444);await nap(590);await press('w',6030);await nap(950);
     const text=await p.locator('#interact span').textContent();
     if(!text.includes('Call the worm'))throw Error('Missed the flats. Check the approach and try again.');
     if(touch)await hit('#interact');else await p.keyboard.press('e');
     if(zone==='brush'){
       await nap(860);await press('a',298);await nap(420);
       await press('w',3700);await press('s',1540);await nap(2750)
     }else await nap(12750)
   }else if(zone==='skiff'){
     await press('d',640);await nap(512);await press('w',10900);await nap(630)
   }else if(zone==='edge'){
     await press('d',1275);await nap(560);
     if(!touch)await p.keyboard.down('Shift');
     await press('w',touch?13240:7510);
     if(!touch)await p.keyboard.up('Shift');
     await nap(10100);
   }else if(zone==='south'){
     // A measured pan keeps the line through the two signal posts
     // independent of how many frames a key press spans.
     await require('./turn.cjs')({p,c,touch,nap})(60);
     await nap(360);await press('w',24300);
     await p.locator('#stage[data-place="city"]').waitFor({timeout:3800});
     await nap(1700)
   }else if(zone==='port'){
     await press('w',9650);await nap(11760)
   }else if(zone==='opening'){
     await nap(3950);await press('w',6500);await nap(870);
   }
   const {data,trace,slow,display,duration}=await p.evaluate(()=>finish());
   if(meter){
     const memory=await p.evaluate(()=>window.allocation());
     fs.writeFileSync(prefix+'.alloc',JSON.stringify(memory,null,2)+'\n');
     if(memory.unknown.length)throw Error('Unmeasured GL formats: '+memory.unknown.join(', '));
     console.log(mode,'peak MiB',(memory.peak/1048576).toFixed(1))
   }
   const render=await p.evaluate(()=>{const c=document.querySelector('#world canvas');return [c.width,c.height]});
   console.log('screen',mode,browser.version(),render);
   if(!timing)await c.send('Page.stopScreencast');
   // A large JPEG can arrive after the next frame. Use presentation
   // time for the kettle, cup and printer so the impacts stay in sync.
   const byTime=demo||handoff;
   if(pit||byTime)frames.sort((a,b)=>a.time-b.time);
   if(errors.length)throw Error(errors.join(', '));
   fs.writeFileSync(prefix+'.json',JSON.stringify({sha256,...(live?{live}:{}),browser:browser.version(),graphics,display,render,at,...(timing?{cpu,dpr:touch?dpr:1,meter}:{}),...(pit?{duration,stride}:byTime?{duration}:{}),trace,slow,frames:frames.map(r=>+(r.time-at).toFixed(2))}));
   if(zone==='homebound'){
     await p.reload();
     await p.waitForFunction(()=>document.querySelector('#saved').textContent.includes('You found the answer on Alba.'));
     await hit('#start');await nap(320);
     if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
     await hit('#post');await p.locator('[data-job=answer]').waitFor();
     if(errors.length)throw Error(errors.join(', '));
     console.log(mode,'Alba and the paper survived a reload')
   }
   if(timing){
     if(morning&&!demo){
       await require('./morning-ride.cjs').resume({p,hit});
       if(errors.length)throw Error(errors.join(', '))
     }
     await p.close();console.log(mode,trace.length,'frames',slow.length,'slow');continue
   }
   fs.writeFileSync(prefix+'.webm',Buffer.from(data,'base64'));
   if(byTime||pit){
     await p.close();
     try{await exportDemo(prefix,frames,at,duration,width,height,pit?30:60)}
     finally{if(cache!==null)fs.closeSync(cache)}
     continue
   }
   const dir=fs.mkdtempSync(prefix+'-frames-');
   const manifest=[];
   const clip=frames.filter(r=>r.time>=at);
   for(const [f,r] of clip.entries()){
     fs.writeFileSync(dir+'/'+f+'.jpg',r.data);
     r.data=null;
     manifest.push("file '"+f+".jpg'","duration "+(Math.max(1,(clip[f+1]?.time||r.time+16)-r.time)/1000).toFixed(4));
   }
   if(!clip.length)throw Error('Missing frames');
   fs.writeFileSync(dir+'/frames.txt',manifest.join('\n'));
   if(morning&&!demo){
     await require('./morning-ride.cjs').resume({p,hit,touch,nap});
     if(errors.length)throw Error(errors.join(', '));
   }
   await p.close();
   console.log(mode,clip.length,trace.length,JSON.stringify([...new Set(trace.flatMap(a=>a.slice(1,space?8:undefined)).filter(Boolean))]).slice(0,500));
   execFileSync(ff,['-loglevel','error','-f','concat','-safe','0','-i',dir+'/frames.txt','-i',prefix+'.webm',
     '-vf','crop='+width+':'+height+':0:0','-r','30','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',
     '-c:a','aac','-b:a','160k','-movflags','+faststart',prefix+'.mp4']);
   if(!fs.statSync(prefix+'.mp4').size)throw Error('Empty recording at '+prefix);
   fs.rmSync(dir,{recursive:true})
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
