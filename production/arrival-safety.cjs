// node production/arrival-safety.cjs [game.html]
// Use the offline clock for input order, never for performance figures.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const setup=require('../roam/smoke.cjs');
const game=pathToFileURL(path.resolve(process.argv[2]||__dirname+'/../roam/index.html')).href;

async function check(browser,kind){
 const p=await browser.newPage({offline:true,viewport:{width:1180,height:740},
   reducedMotion:kind==='street'?'reduce':'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(/GL_INVALID|Shader Error|Framebuffer is incomplete/.test(m.text()))errors.push(m.text())});
 try{
   await p.addInitScript(setup);
   await p.addInitScript(()=>localStorage.setItem('km.elsewhere.v1','["dunes","jazz"]'));
   await p.goto(game);
   await p.evaluate(kind=>{
     const step=1000/60,run=n=>tick(n,step);
     run(2);click('#start');run(2);
     if(!$('#arrival').hidden)click('#arrival button');
     run(44);
     if(kind==='curtain'){
       const b=$('#launch').getBoundingClientRect();
       test(b.width>0,'launch button');
       click('#map');click('[data-go=city]');
       const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
       test(!hit?.closest('#launch,#world,#ui'),'outgoing controls blocked');
       return
     }
     if(kind==='driver'){
       tap('KeyR');key('KeyD');run(38);key('KeyD',false);run(44);
       key('KeyW');run(1162);key('KeyW',false);run(48);
       test(at()==='dunes','circuit approach');
       test(!localStorage.getItem('km.salt.driver'),'drive past without selecting a driver');
       return
     }
     // One failed canvas allocation, then let the normal constructor retry.
     const proto=HTMLCanvasElement.prototype,get=proto.getContext;
     window.failures=0;
     proto.getContext=function(type,...args){
       if(type==='2d'&&this.width===(kind==='street'?2048:1024)&&this.height===(kind==='street'?2048:256)){
         proto.getContext=get;failures++;throw Error('Simulated canvas allocation failure')
       }
       return get.call(this,type,...args)
     };
     if(kind==='street'){
       key('KeyW');key('ShiftLeft');key('KeyD');run(6);key('KeyD',false);
       for(let i=0;i<1100&&!$('#stage').hasAttribute('aria-busy');i++)run(1);
       key('ShiftLeft',false);key('KeyW',false);
       // The street must not try to allocate a canvas until we cross.
       test($('#stage').hasAttribute('aria-busy')&&at()==='dunes'&&failures===0,'South Gate handoff');
       return
     }else{
       tap('KeyR');run(44);key('KeyW');
       for(let j=0;j<850&&$('#skip-trip')?.hidden;j++)run(1);
       key('KeyW',false);test(!$('#skip-trip').hidden,'shuttle in flight');
       if(kind==='shuttle')run(8);
       click('#skip-trip');run(3)
     }
   },kind);
   if(kind==='curtain'||kind==='street'){
     await p.waitForFunction(()=>{tick(1,1000/60);return at()==='city'},null,{polling:35,timeout:4000})
   }
   if(kind!=='driver')await p.evaluate(expected=>{
     if(window.failures!=null)test(failures===1,'one failed allocation and a successful retry');
     drawNow=true;tick(2,1000/60);
     test(at()===expected&&!$('#book').open,'destination active');
     test(!$('#world').closest('[inert]')&&!$('#ui').closest('[inert]'),'controls restored');
     test(document.querySelectorAll(expected==='city'?'#nami-hud':'.linerCrew').length===1,'single HUD');
     test(found().includes('jazz'),'kept save');
     test(!$('#world canvas').getContext('webgl2').getError(),'healthy graphics')
   },kind==='curtain'||kind==='street'?'city':'liner');
   assert.deepEqual(errors,[]);console.log('PASS',kind)
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch(process.platform==='darwin'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 try{
   for(const kind of ['curtain','driver','street','shuttle','skip']){
     try{await check(browser,kind)}catch(e){console.error('FAIL',kind,e.message.slice(0,240));process.exitCode=1}
   }
 }finally{await browser.close()}
})()
