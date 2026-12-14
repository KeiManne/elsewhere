// node production/avenue-return.cjs after npm run build. Keep the real controls
// and gate. The smoke harness skips raster work between the frames we inspect.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const setup=require('../roam/smoke.cjs');
const game=pathToFileURL(__dirname+'/../roam/index.html').href;

async function trip(browser,frames,shortcut,touch){
 const page=await browser.newPage({offline:true,viewport:{width:1180,height:740},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text())});
 await page.addInitScript(setup);
 await page.addInitScript(mart=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(mart?['dunes','jazz','altima']:['dunes','jazz'])),frames==='mart');
 await page.goto(game);
 await page.evaluate(async ({n,shortcut})=>{
   const step=1000/60;
   tick(2,step);click('#start');tick(1,step);
   key('KeyW');key('ShiftLeft');key('KeyD');tick(6,step);key('KeyD',false);
   if(shortcut)tick(n-6,step);
   else{
     for(let i=6;i<1080&&!$('#stage').hasAttribute('aria-busy');i++)tick(1,step);
     test($('#stage').getAttribute('aria-busy')==='true','reached the pass')
   }
   key('ShiftLeft',false);key('KeyW',false);
   window.crossGate=async()=>{
     for(let i=0;i<190&&$('#stage').getAttribute('aria-busy')==='true';i++){
       await new Promise(r=>setTimeout(r,10));tick(1,step)
     }
   };
   await crossGate();
   test(at()===(shortcut?'dunes':'city'),'approach')
 },{n:frames,shortcut});
 if(touch)await page.setViewportSize({width:390,height:844});
 const outcome=await page.evaluate(async ({dest,mart})=>{
   const step=1000/60;
   function check(){
     drawNow=true;tick(2,step);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'retained WebGL context');
     test(at()==='city'&&document.querySelectorAll('#nami-hud').length===1,'single city HUD')
   }
   if(dest){
     click('#map');click('[data-go='+dest+']');check();
     if(dest==='garage')test($('#switch span').textContent==='Steal Altima','garage');
     if(dest==='beach')test(!$('#nami-dial').hasAttribute('hidden')&&+$('#nami-dial .digits').textContent>0,'beach car');
     if(dest==='city')test(prompted().includes('Zia'),'on foot')
   }else if(mart){
     check();
     key('KeyW');
     for(let i=0;i<160&&!prompted().includes('Afterglow');i++){
       tick(1,step);
       test(+$('#nami-dial .digits').textContent>=72,'clear Lucky’s corner without a collision')
     }
     key('KeyW',false);test(prompted().includes('Afterglow'),'reach the shop from the pass');
     tap('KeyE');
     for(let i=0;i<500&&!prompted().includes('Hold up');i++)tick(1,step);
     check();
     test(prompted().includes('Hold up'),'meet the clerk on a resumed job');
     test(!found().includes('holdup'),'no free progress')
   }else{
     check();
     test($('#nami-place em').textContent==='South Gate','gate district');
     test($('#toast').textContent.includes('Lucky’s Garage'),'driving directions');
     key('KeyS');
     for(let i=0;i<450&&at()==='city';i++)tick(1,step);
     key('KeyS',false);await crossGate();test(at()==='dunes','reverse out');
     test(!$('#nami-hud'),'old HUD cleared');
     // Return by map as soon as the skiff is back in the pass.
     tick(3,step);mapTo('city');check()
   }
   test(found().includes('jazz'),'kept save');
   return [at(),$('#switch span').textContent,prompted()]
 },{dest:shortcut,mart:frames==='mart'});
 assert.deepEqual(errors,[]);
 await page.close();console.log('PASS',frames,shortcut||(frames==='mart'?'street to counter':'reverse and return'),touch?'rotate to touch':'desktop',outcome.join(' '))
}
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
   for(const [n,dest,touch] of [[754,'garage',false],[758,'beach',true],[760,'city',false],[774,'garage',true],[781,'city',true],['gate',null,false],['gate',null,true],['mart',null,false],['mart',null,true]]){
     await trip(b,n,dest,touch)
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
