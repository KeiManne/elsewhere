// Replay the deals through the actual cabinet. The fixture supplies the next
// cards, and the shipped code owns the totals, rules, narration and rewards.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const setup=require('../roam/smoke.cjs');
const game=pathToFileURL(process.env.EW_GAME||path.join(__dirname,'../roam/index.html')).href;
const out=process.argv[2];
const recordings=require('../roam/voices/lines.json');
const original=process.argv.includes('--before');
if(out)fs.mkdirSync(out,{recursive:true});

async function run(browser,touch){
 const page=await browser.newPage({offline:true,viewport:touch?{width:390,height:844}:{width:1280,height:720},
   hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,reducedMotion:'reduce'});
 const errors=[],lines=new Set(),mode=touch?'touch':'desktop';
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(setup);
 await page.addInitScript(()=>{
   localStorage.setItem('km.elsewhere.v1','["dunes","jazz"]');
   localStorage.setItem('km.mute','yes');
   let seed=1047;
   window.deck=[];
   Math.random=()=>deck.length?(deck.shift()-.5)/5:(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 });
 const wait=()=>page.locator('.sa-back').waitFor({timeout:2000});
 const press=async(sel,key)=>touch?await page.locator(sel).tap():await page.keyboard.press(key);
 const cards=async values=>page.evaluate(v=>window.deck=v,values);
 const check=async(name,expected)=>{
   const {line,rule}=await page.evaluate(()=>({line:$('.sa-dealer p').textContent.slice(1,-1),rule:$('.sa-rule').textContent}));
   lines.add(line);
   if(!original)assert(recordings[line],'No recording for '+line);
   if(expected)assert.match(rule,expected);
   if(!original){
     const clipped=await page.evaluate(()=>{
       const limits=$('.sa-root').getBoundingClientRect();
       return [...document.querySelectorAll('.sa-who b,.sa-bar>*,.sa-dealer,.sa-keys button,.sa-rule,.sa-card')].filter(el=>{
         const rect=el.getBoundingClientRect();
         return rect.left<limits.left||rect.right>limits.right||rect.top<limits.top||rect.bottom>limits.bottom
       }).map(el=>el.className)
     });
     assert.deepEqual(clipped,[],mode+' '+name+' '+line+' clip');
   }
   if(name&&out)await page.screenshot({path:path.join(out,mode+'-'+name+'.jpg'),quality:93})
 };
 const use=async()=>touch?page.locator('#interact').tap():page.keyboard.press('e');
 try{
   await page.goto(game);
   await page.evaluate(()=>{
     tick(2);click('#start');$('#arrival button')?.click();tick(4);mapTo('city');tick(18);
     move('W',32);move('D',40,'Play');test(prompted().includes('Sunjack'),'cabinet');
     window.drawNow=true;tick(2);window.drawNow=false
   });
   await cards([4,2,5,3,4]);await use();await check('offer');
   await press('.sa-swap','s');await check('swap');
   assert.equal(await page.locator('.sa-swap').isDisabled(),true);
   await press('.sa-stay','h');await wait();await check('tie',/beat Mox/);
   assert(await page.evaluate(()=>found().includes('port-jack')));
   await press('.sa-back','Escape');
   assert(await page.locator('#arcade').isHidden());
   await cards([5,5,3,4,2]);await use();await check('return');
   if(!original)assert.match(await page.locator('.sa-dealer p').textContent(),/kept my token/);
   for(let i=2;i<=5;i++){
     if(i>2){await cards([5,5,3,4,i]);await press('.sa-strong','r');await check()}
     await press('.sa-strong','d');await wait();await check(i===5?'over':null,/over 11/);
   }
   for(let i=1;i<=4;i++){
     await cards([4,2,i,5,3,2,2]);await press('.sa-strong','r');
     await press('.sa-swap','s');await check();await press('.sa-stay','h');await wait();await check(null,/Mox wins/);
   }
   for(const [tag,deal] of [['win',[5,5,5,4]],['bust',[5,5,5,3,4]]]){
     await cards(deal);await press('.sa-strong','r');await check();
     await press('.sa-stay','h');await wait();await check(tag,/beat Mox/);
   }
   if(!original){
     assert.equal(lines.size,17);
     if(touch)await page.setViewportSize({width:320,height:568});
     await cards(Array(20).fill(1));await press('.sa-strong','r');await check('small');
     for(let i=0;i<9;i++)await press('.sa-strong','d');
     await wait();await check('eleven',/beat Mox/);
     assert.deepEqual(await page.locator('.sa-who b').allTextContents(),['9','11']);
     if(touch){
       await page.setViewportSize({width:568,height:320});
       await check('landscape');
       await cards([5,4,2,4]);await press('.sa-strong','r');await check('wide');
     }
   }
   await page.locator('.sa-leave')[touch?'tap':'click']();
   assert(await page.locator('#arcade').isHidden());
   assert.equal(await page.evaluate(()=>found().filter(x=>x==='port-jack').length),1);
   assert.deepEqual(errors,[]);
   console.log(mode,lines.size,'lines, swaps, tie, four busts, house draw, rematch, token, exit')
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch(process.platform==='darwin'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 try{for(const touch of [false,true])await run(browser,touch)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
