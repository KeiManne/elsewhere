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
 await page.addInitScript(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz'])));
 await page.goto(game);
 await page.evaluate(n=>{
   const step=1000/60;
   tick(2,step);click('#start');tick(1,step);
   key('KeyW');key('ShiftLeft');key('KeyD');tick(6,step);key('KeyD',false);
   tick(n-6,step);
   key('ShiftLeft',false);key('KeyW',false);
   test(at()===(n<971?'dunes':'city'),'approach')
 },frames);
 if(touch)await page.setViewportSize({width:390,height:844});
 const outcome=await page.evaluate(dest=>{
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
   }else{
     check();
     test($('#nami-place em').textContent==='South Gate','gate district');
     test($('#toast').textContent.includes('Beach sign'),'driving directions');
     key('KeyS');
     for(let i=0;i<450&&at()==='city';i++)tick(1,step);
     key('KeyS',false);test(at()==='dunes','reverse out');
     test(!$('#nami-hud'),'old HUD cleared');
     // Return by map as soon as the skiff is back in the pass.
     tick(3,step);mapTo('city');check()
   }
   test(found().includes('jazz'),'kept save');
   return [at(),$('#switch span').textContent,prompted()]
 },shortcut);
 assert.deepEqual(errors,[]);
 await page.close();console.log('PASS',frames,shortcut||'reverse and return',touch?'rotate to touch':'desktop',outcome.join(' '))
}
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
   for(const [n,dest,touch] of [[754,'garage',false],[758,'beach',true],[760,'city',false],[774,'garage',true],[781,'city',true],[972,null,false]]){
     await trip(b,n,dest,touch)
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
