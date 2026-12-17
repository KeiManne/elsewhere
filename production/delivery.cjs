// Run node production/delivery.cjs after npm run build. Exercise the shipped
// file through player inputs. Only skip raster work between checkpoints.
// Pass --reduce to repeat with the operating system's reduced motion setting.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const setup=require('../roam/smoke.cjs');
const game=pathToFileURL(process.env.EW_GAME||__dirname+'/../roam/index.html').href;

async function trip(browser,phone,interrupt){
 const page=await browser.newPage({offline:true,viewport:phone?{width:390,height:844}:{width:1280,height:720},
   hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1,reducedMotion:process.argv.includes('--reduce')?'reduce':'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{
   if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text());
   if(m.type()==='log'&&m.text().startsWith('PASS'))console.log(m.text())
 });
 await page.addInitScript(setup);
 await page.addInitScript(phone=>{
   if(phone){
     const gl=WebGL2RenderingContext.prototype,ext=gl.getExtension;
     gl.getExtension=function(name){return name==='EXT_color_buffer_float'?null:ext.call(this,name)}
   }
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','jazz']));
   localStorage.setItem('km.mute','yes');
   let seed=4851;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   window.frames60=n=>tick(n,1000/60);
   window.act=(keys,n=1,until='')=>{
     for(const c of keys)key('Key'+c);
     for(let i=0;i<n;i++){frames60(1);if(until&&prompted().includes(until))break}
     for(const c of keys)key('Key'+c,false);
     if(until)test(prompted().includes(until),'Expected '+until)
   };
   window.renderHere=()=>{drawNow=true;frames60(2);drawNow=false};
   window.saved=k=>localStorage.getItem('km.volga.'+k);
 });
 async function resume(){
   await page.goto(game);
   await page.evaluate(()=>{
     frames60(2);click('#start');$('#arrival button')?.click();frames60(4);click('#map');click('[data-go=garage]')
   });
   await page.waitForFunction(()=>{frames60(1);return at()==='city'},null,{polling:30,timeout:5000});
   await page.evaluate(()=>{frames60(3);$('#arrival button')?.click();frames60(43)})
 }
 try{
   await resume();
   await page.evaluate(({wide,interrupt,steady})=>{
     // The second route turns one tick longer. Before the kerb it stranded
     // Keith between traffic and the cashier's window when both doors jammed.
     act('E');frames60(156);test(found().includes('altima'),'car');
     act('W',61);act('WD',wide?12:11);act('W',36);act('WA',19);act('W',190,'Afterglow');
     if(wide)frames60(17);
     act('E');frames60(270);test(prompted().includes('Hold up'),'till');
     act('E');frames60(115);
     test(found().includes('holdup')&&$('#toast').hidden,'clerk gets to finish the line');
     act('W',120,'downstairs');
     test($('#toast').textContent.includes('pink cooler'),'walking away reveals directions');
     packingFloor();winCooler();act('E');frames60(60);upstairs();
     test(found().includes('parcel')&&prompted().includes('Leave'),'collection');
     renderHere();act('E');frames60(161);
     test(prompted().includes('Get back'),'car reachable from shop');
     act('F');frames60(240);act('W',650,'Take the lift');act('E');frames60(375);
     renderHere();act('W',120,'Give Boris');act('E');
     if(interrupt){
       frames60(steady?6:79);
       if(interrupt==='skip'){
         tap('Escape');frames60(5);
         if(!steady){
           test($('#toast').hidden&&$('#interact').hidden,'no gift or next line until the hand is empty');
           act('E');frames60(11);test($('#subtitles').hidden,'no speech over the pass');
           frames60(108)
         }
       }else{
         act('S',26);
         // Check the whole handoff, including the caption-only version
         // whose final syllable can land before the audible take.
         for(let i=0;i<340&&$('#toast').hidden;i++)frames60(1);
         test($('#subtitles').hidden,'speech finishes before the reward');
         frames60(95)
       }
       renderHere();
       test(!$('#toast').hidden&&$('#toast').textContent.includes('mini cooler'),'gift acknowledged after '+interrupt);
       test(found().filter(k=>k==='boss').length===1,'one boss reward');
       if(interrupt==='skip')test(prompted().includes('Talk to Boris'),'talk after the pass');
       console.log('PASS delivery '+interrupt);
       return
     }
     frames60(110);
     test(found().includes('boss')&&$('#interact').hidden,'delivery');
     act('E');frames60(54);
     test($('#subtitles').textContent.includes('another six'),'early key preserves delivery line');
     frames60(203);test(prompted().includes('Talk to Boris'),'Boris is ready');
     console.log('PASS garage, checkout, cooler, kerb, traffic, lift and handover')
   },{wide:phone,interrupt,steady:process.argv.includes('--reduce')});
   if(interrupt){assert.deepEqual(errors,[]);return}
   await page.evaluate(()=>{
     act('A',48,'Call red');frames60(26);act('E');frames60(650);
     test(saved('napkin')&&saved('call')==='red','settled red');
     act('S',56,'Call black');act('E');frames60(650);
     test(saved('call')==='black'&&prompted().includes('Call black'),'settled black');
     act('S',80,'Read the');frames60(15);act('E');frames60(25);renderHere();
     test(saved('receipt')&&prompted().includes('Fold'),'read receipt');
     act('W',74,'Call red');act('D',100,'Applaud');frames60(29);act('E');frames60(155);
     test(saved('encore')&&prompted().includes('again'),'acknowledged applause');
     act('A',26);act('S',120,'Take the lift down');act('E');frames60(175);
     test(prompted().includes('lift to Boris'),'back outside');
     act('E');frames60(230);act('W',120,'Talk to Boris');act('E');frames60(8);
     test($('#subtitles').textContent.includes('through the ranks')&&$('#interact').hidden,'first conversation');
     frames60(45);tap('Escape');frames60(38);
     test(!localStorage.getItem('km.talk.Boris Orlov.Do me a favour')&&prompted().includes('Talk to Boris'),'interruption preserves first visit');
     act('E');frames60(120);test($('#subtitles').textContent.includes('through the ranks'),'first line retries');
     act('E');frames60(96);
     test($('#interact').hidden&&!$('#subtitles').hidden,'hold the line');
     frames60(300);
     console.log('PASS spin, receipt, encore, lift down and second visit')
   });
   await page.waitForFunction(()=>localStorage.getItem('km.talk.Boris Orlov.Do me a favour')==='1',null,{polling:80,timeout:8000});
   await page.evaluate(()=>{
     act('E');frames60(4);test($('#subtitles').textContent.includes('six trips'),'Boris remembers');
     act('S',130,'lift down');act('E');frames60(180);
     test($('#subtitles').hidden,'conversation ended at the door');
     // A sideways step off the lift must not send us upstairs again.
     act('D',480,'Afterglow');act('E');frames60(154);
     test(prompted().includes('Talk to the clerk'),'changed return');
     const copy=()=>localStorage.getItem('km.afterglow.receipt');
     act('E');frames60(40);renderHere();tap('Escape');frames60(20);
     test(!copy()&&prompted().includes('Talk to the clerk'),'abandoned print');
     act('E');frames60(70);act('S',3);frames60(26);
     test(!copy()&&$('#subtitles').hidden&&prompted().includes('Talk to the clerk'),'walk away before pinch');
     act('E');frames60(10);test($('#subtitles').textContent.includes('copy')&&$('#interact').hidden,'clerk remembers');
     frames60(105);renderHere();test(copy()==='2','second copy collected');act('E');frames60(108);test(prompted().includes('Talk to the clerk'),'repeat tap did not restart clerk');
   });
   await page.waitForFunction(()=>localStorage.getItem('km.talk.Clerk.Keep the receipt')==='1',null,{polling:80,timeout:8000});
   await page.evaluate(()=>{
     frames60(110);act('E');frames60(5);test($('#subtitles').textContent.includes('taxes'),'repeat receipt');
     frames60(110);test(localStorage.getItem('km.afterglow.receipt')==='2','wait for player hand');
     frames60(45);renderHere();test(localStorage.getItem('km.afterglow.receipt')==='3','tax note collected');
     act('S',35,'Soda');act('E');click('.action');tick(730);
     test(!found().includes('soda')&&prompted().includes('Soda'),'clock reset');
     tap('KeyE');click('.action');tick(2);move('W',22);move('A',17);move('D',33);
     move('S',22);move('A',16);move('S',11);tick(30);move('W',77);
     test(found().includes('soda'),'wheel after retry');
     console.log('PASS Boris remembers, back to clerk, timeout and Soda Job retry')
   });
   await resume();
   await page.evaluate(()=>{
     test(found().filter(k=>k==='boss').length===1&&found().includes('city')&&found().includes('soda'),'old save');
     test(saved('encore')&&saved('napkin')&&saved('receipt')&&saved('call')==='black','salon keepsakes');
     tap('KeyI');test($('[data-item=napkin]')&&$('[data-item=mini]')&&!$('[data-item=parcel]'),'pack');
     click('[data-section="1"]');click('.after');
     test($('.pick h3').textContent==='Garage receipt','Job wheel selection');
     click('.inspect .action');tick(3);
     test($('#book img[alt*="360"]'),'read keepsake after reload');
     click('#close');tick(3);tap('KeyI');click('[data-section="1"]');click('.before');
     test($('.pick h3').textContent==='Afterglow receipt','clerk kept the original');
     click('.inspect .action');tick(3);
     test($('#book img[alt*="dent, Keith"]'),'tax invoice after reload');
     console.log('PASS save reload, stamp and physical keepsakes')
   });
   assert.deepEqual(errors,[])
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch(process.platform==='darwin'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 try{for(const phone of [false,true]){console.log(phone?'390 x 844 touch, float targets disabled':'1280 x 720 desktop');for(const mode of process.argv.includes('--handoff')?['skip','walk']:[null])await trip(browser,phone,mode)}}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
