// node production/avenues.cjs [game.html] [runs] [circuit|house]
// House measures the forwarding notice through the first frame of flight.
// Time the real offline entry points, including the last pixel from the GPU.
// WebGL call durations include driver waits. They aren't GPU execution times.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const game=path.resolve(process.argv[2]||path.join(__dirname,'../roam/index.html'));
function driver(destination){
 const flags=['dunes','jazz'];
 if(destination==='house')flags.push('house','altima','valley-block','circuit-box','liner-blade');
 localStorage.setItem('km.elsewhere.v1',JSON.stringify(flags));
 let queue=[],clock=1000;
 window.requestAnimationFrame=fn=>queue.push(fn);
 window.tick=()=>{
   const list=queue;queue=[];clock+=1000/60;
   for(const fn of list)fn(clock)
 }
}
async function run({approach,destination}){
 const $=s=>document.querySelector(s),state=()=>$('#stage').dataset.place;
 const gl=$('#world canvas').getContext('webgl2'),pixel=new Uint8Array(4);
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 const now=()=>performance.now(),round=v=>Math.round(v*10)/10;
 tick();tick();$('#start').click();
 if(!$('#arrival').hidden)$('#arrival button').click();
 tick();sync();
 if(approach){
   // Turn off the starting crest, hold boost and keep the throttle down through the pass.
   const key=(code,down)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{bubbles:true,code}));
   const stalls=[];
   key('KeyW',true);key('ShiftLeft',true);key('KeyD',true);
   let arrival,peak=0,began,approachPeak=0;
   const pass=[];
   for(let i=0;i<1100;i++){
     if(i===6)key('KeyD',false);
     if(began)await new Promise(resolve=>setTimeout(resolve,12));
     const start=now();tick();sync();
     const ms=round(now()-start);
     if(!began&&$('#stage').getAttribute('aria-busy')==='true')began=start;
     if(!began&&state()==='dunes'&&i>=750){
       approachPeak=Math.max(approachPeak,ms);pass.push(ms)
     }
     if(ms>50)stalls.push([i,ms]);
     peak=Math.max(ms,peak);
     if(state()==='city'){arrival={frame:i,ms,transition:began?round(now()-began):ms};break}
   }
   if(!arrival)throw Error('Missed the south gate at '+state());
   key('ShiftLeft',false);
   let postPeak=0;
   for(let n=1;n<=18;n++){
     const start=now();tick();sync();
     const ms=round(now()-start);
     if(ms>50)stalls.push([arrival.frame+n,ms]);
     postPeak=Math.max(postPeak,ms)
   }
   key('KeyW',false);
   const speed=Number($('#nami-dial .digits').textContent);
   if(!speed||gl.getError()||gl.isContextLost())throw Error('Lost drive or graphics on arrival');
   pass.sort((a,b)=>a-b);
   return {peak,approachPeak,approachP95:pass[Math.floor(pass.length*.95)],postPeak,stalls,arrival,speed}
 }
 const calls={
   program:'shaderSource compileShader linkProgram getProgramInfoLog getShaderInfoLog getProgramParameter getShaderParameter getUniformLocation getAttribLocation getActiveAttrib getActiveUniform useProgram',
   textures:'texStorage2D texImage2D texSubImage2D texImage3D texSubImage3D texStorage3D generateMipmap',
   buffers:'bufferData bufferSubData'
 };
 let sample;
 for(const [group,methods] of Object.entries(calls))for(const key of methods.split(' ')){
   const fn=gl[key];
   gl[key]=function(...args){
     if(!sample)return fn.apply(this,args);
     const start=now();
     sample.first??=start;
     const value=fn.apply(this,args);
     sample[group]+=now()-start;
     if(key==='linkProgram')sample.links++;
     return value
   }
 }
 function jump(area,launch=false){
   if(launch)$('#interact').click();else $('#map').click();
   const link=launch?$('.notice .action'):$('[data-go="'+area+'"]');sync();
   sample={links:0,program:0,textures:0,buffers:0};
   const start=now();link.click();const submitted=now();sync();const end=now();
   if(state()!==area||!sample.first||gl.getError()||gl.isContextLost())throw Error('Failed switch to '+area);
   const {first,links,program,textures,buffers}=sample;sample=null;
   for(let n=0;n<12;n++){tick();sync()}
   return {total:round(end-start),untilFirstResource:round(first-start),links,program:round(program),textures:round(textures),
     buffers:round(buffers),other:round(submitted-first-program-textures-buffers),readback:round(end-submitted)}
 }
 if(destination==='house'){
   const first=jump('house'),launch=jump('dunes',true);
   if(!$('#stage').classList.contains('airborne'))throw Error('Missed launch');
   return {first,launch}
 }
 const first=jump(destination);jump('dunes');
 return {first,back:jump(destination)}
}
(async()=>{
 const destination=process.argv[4]||'city';
 assert(['city','circuit','house'].includes(destination),'Unknown destination');
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 const data={destination,sha256:createHash('sha256').update(fs.readFileSync(game)).digest('hex'),version:b.version(),runs:[]};
 try{
   for(let i=0;i<(Number(process.argv[3])||3);i++){
     const row={};
     for(const mode of destination==='city'?['map','gate','motion']:['map']){
       const p=await b.newPage({offline:true,viewport:{width:1512,height:922},deviceScaleFactor:2,reducedMotion:mode==='motion'?'no-preference':'reduce'});
       const errors=[];
       p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text())});
       await p.addInitScript(driver,destination);await p.goto(pathToFileURL(game).href);await p.waitForTimeout(650);
       row[mode]=await p.evaluate(run,{approach:mode!=='map',destination});
       assert.deepEqual(errors,[]);await p.close()
     }
     data.runs.push(row);console.error(JSON.stringify(row))
   }
   console.log(JSON.stringify(data,null,1))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
