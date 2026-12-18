// npm run build && node production/wrong-turn.cjs [capture-folder]
// Play the route from the Chinatown photo spot, including escape and retry.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const setup=require('../roam/smoke.cjs');
const dir=process.argv[2];
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(browser,width,height,reduce=false){
 const name=width+'-'+height+(reduce?'-still':''),errors=[],touch=width<900;
 const p=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference'});
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)});
 p.on('console',e=>{if(/shader error|gl_invalid|WebGL: INVALID|context lost|NaN/i.test(e.text()))errors.push(e.text())});
 await p.addInitScript(setup);
 await p.addInitScript(()=>{
   localStorage.setItem('km.mute','yes');localStorage.setItem('km.elsewhere.v1','["dunes","jazz","altima","grove-fox"]');
   window.advance=n=>tick(n,1000/60);
   window.visit=()=>{click('#map');click('#see-stops');click('[data-stop=avenue]')};
   window.warning=()=>!!$('#boundary:not([hidden])');
   window.ambush=()=>$('#stage').classList.contains('ambush');
   window.walkToEnd=()=>{key('KeyW');for(let i=0;i<530&&!warning();i++)advance(1);test(warning(),'reach alley')}
 });
 async function frame(id){
   assert.deepEqual(errors,[]);
   await p.evaluate(()=>{drawNow=true;advance(1);drawNow=false});
   if(dir)await p.screenshot({path:path.join(dir,name+'-'+id+'.jpg'),quality:93});
 }
 try{
   await p.goto(pathToFileURL(path.resolve(__dirname,'../roam/index.html')).href);
   await p.evaluate(()=>{click('#start');advance(55);$('#arrival button').click();visit()});
   await p.waitForFunction(()=>{advance(1);return at()==='melbourne'&&!$('#stage').inert},null,{polling:30,timeout:15000});
   await p.evaluate(()=>{$('#arrival button').click();advance(18);test(prompted().includes('Photograph'),'land at avenue')});
   await frame('avenue');
   await p.evaluate(()=>{walkToEnd();advance(32);key('KeyW',false)});
   await frame('warning');
   await p.evaluate(()=>{
     key('KeyS');advance(98);key('KeyS',false);advance(255);
     test(!warning()&&!ambush(),'turn back');
     walkToEnd();key('KeyW',false);advance(32);click('#map');click('[data-stop=avenue]');advance(257);
     test(!warning()&&!ambush(),'travel cleared timer');
     window.stamps=found().sort();walkToEnd();advance(235);
     test(!ambush()&&warning(),'grace period');advance(6);key('KeyW',false);
     test(ambush()&&!warning(),'ambush starts');tap('KeyM');tap('KeyR');test(!$('#book').open&&ambush(),'cannot skip to a stale timer')
   });
   let count=5;
   for(const [n,label] of [[28,'size'],[70,'push'],[105,'grab'],[122,'pull'],[152,'lift'],[169,'blade'],[188,'lunge'],[200,'impact'],[248,'lost']]){
     await p.evaluate(k=>advance(k),n-count-1);await frame(label);count=n
   }
   await p.evaluate(()=>{
     test($('#loss strong').textContent==='Rolled','loss');
     advance(155);
     test(!ambush()&&!$('#loss')&&!warning()&&prompted()==='Join the queue','safe respawn');
     test(found().sort().join()===stamps.join(),'inventory');
     tap('KeyV');advance(42)
   });
   await frame('recovered');
   assert.deepEqual(errors,[]);
   console.log(name,'retreat, travel, shoe theft, recovery OK')
 }catch(e){
   console.error(await p.evaluate(()=>[at(),prompted(),$('#stage').className,$('#boundary')?.textContent,$('#book').open,$('#toast').textContent]));
   if(dir)await p.screenshot({path:path.join(dir,name+'-error.jpg')});
   throw e
 }finally{await p.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
   await run(browser,1280,720);await run(browser,390,844);await run(browser,568,320,true)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
