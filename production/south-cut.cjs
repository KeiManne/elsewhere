// Rewind the same approach to South Gate and look across the adjacent dunes.
// node production/south-cut.cjs output [offline build] [--desk]
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),setup=require('../roam/smoke.cjs');
const folder=process.argv[2],game=pathToFileURL(path.resolve(process.argv[3]||__dirname+'/../roam/index.html')).href;
fs.mkdirSync(folder,{recursive:true});
async function trip(browser,touch){
 const side=touch?'touch':'desktop';
 const page=await browser.newPage({offline:true,viewport:touch?{width:390,height:844}:{width:1280,height:720},deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',e=>{if(/Shader Error|GL_INVALID|VALIDATE_STATUS|Context Lost/i.test(e.text()))errors.push(e.text().slice(0,120))});
 await page.addInitScript(setup);
 await page.addInitScript(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz'])));
 const step=n=>page.evaluate(n=>tick(n,1000/60),n);
 const turn=require('./turn.cjs')({p:page,c:await page.context().newCDPSession(page),touch,nap:()=>step(1)});
 async function snap(label,expected='dunes'){
   const water=['crest','slope','skiff'].includes(label);
   const {state,wet}=await page.evaluate(water=>{
     drawNow=true;tick(1,1000/60);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'valid WebGL');
     let wet=0;
     if(water){
       const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,buf=new Uint8Array(4*w*h);
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
       for(let i=0;i<buf.length;i+=16){
         if(buf[i+1]>buf[i]+39&&buf[i+2]>buf[i]+40)wet++
       }
       wet=wet*4/(w*h)
     }
     return {state:at(),wet}
   },water);
   console.log(side,label,state,water?wet.toFixed(5):'');
   assert.equal(state,expected);
   await page.screenshot({path:path.join(folder,side+'-'+label+'.jpg'),type:'jpeg',quality:93,animations:'disabled'});
   assert.ok(wet<.008,'water over sand in '+label);
   assert.deepEqual(errors,[])
 }
 async function start(n){
   await page.goto(game);
   await step(2);
   await page.evaluate(n=>{
     click('#start');tick(1,1000/60);key('KeyW');key('ShiftLeft');key('KeyD');tick(n,1000/60);key('KeyD',false)
   },n)
 }
 await start(6);
 await step(735);await snap('rise');
 await step(91);await snap('gate');
 await step(125);await snap('road');
 await step(22);await snap('port','city');
 // At rest in the hollow, the old 580 m water plane cut across the skiff.
 await start(6);await step(814);
 await page.evaluate(()=>{key('KeyW',false);key('ShiftLeft',false)});
 await step(50);await turn(-112,38);await step(13);await snap('crest');
 await turn(-98,2);await step(9);await snap('slope');
 await turn(-107);await step(7);await snap('skiff');
 await start(4);await step(888);
 await page.evaluate(()=>{key('KeyW',false);key('ShiftLeft',false)});
 await step(20);await snap('ridge');
 await turn(-165);await step(13);await snap('skyline');
 await turn(-137);await step(17);await snap('west');
 await page.close()
}
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{await trip(b,false);if(!process.argv.includes('--desk'))await trip(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
