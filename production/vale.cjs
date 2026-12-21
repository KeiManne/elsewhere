// Play on a fresh, offline profile. smoke.cjs supplies a 60 Hz test clock and
// suppresses intermediate draws. For sound and frame pacing use sirocco-reel.cjs.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const setup=require('../roam/smoke.cjs');
const url=pathToFileURL(path.resolve(process.env.EW_GAME||path.join(__dirname,'../roam/index.html'))).href;
const folder=process.argv[2],steady=process.argv.includes('--steady')||process.argv.includes('--reduce');
if(folder)fs.mkdirSync(folder,{recursive:true});
async function play(browser,touch){
 const mode=touch?'touch':'desk',errors=[];
 const page=await browser.newPage({offline:true,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1,
   viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:steady?'reduce':'no-preference'});
 const cd=await page.context().newCDPSession(page);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,500))});
 if(process.argv.includes('--brook'))await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,viewport=gl.viewport;
   window.passes=0;
   gl.viewport=function(x,y,w,h){
     if(w===640&&h===448)window.passes++;
     return viewport.apply(this,arguments)
   }
 });
 await page.addInitScript(setup);
 await page.addInitScript(()=>{
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
   localStorage.setItem('km.captions','on');localStorage.setItem('km.mute','yes');
   let seed=421;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 });
 const tick=n=>page.evaluate(n=>{
   // The reflection can be up to two frames old. Keep its last real image
   // paired with the matrix it was drawn with, including on a paused camera.
   if(n>3)tick(n-3,1000/60);
   drawNow=true;tick(Math.min(n,3),1000/60);drawNow=false
 },n);
 const saved=()=>page.evaluate(()=>({
   stock:JSON.parse(localStorage.getItem('km.valley.inventory.v2')),
   loose:JSON.parse(localStorage.getItem('km.valley.loose')||'[]'),
   edits:JSON.parse(localStorage.getItem('km.valley.v1')||'[]'),
   answer:localStorage.getItem('km.yui.tea'),tea:localStorage.getItem('km.valley.tea'),gift:localStorage.getItem('km.yui.gift'),found:found()
 }));
 async function centre(selector){
   const b=await page.locator(selector).first().boundingBox();
   assert(b,selector+' is missing');
   return {x:b.x+b.width/2,y:b.y+b.height/2}
 }
 async function tap(selector){
   const {x,y}=await centre(selector);
   assert(await page.evaluate(([s,x,y])=>document.elementFromPoint(x,y)?.closest(s)!=null,[selector,x,y]),'Covered control '+selector);
   if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
 }
 const use=async(reply=false)=>touch?tap(reply?'#reply':'#interact'):page.keyboard.press('f');
 const dispatch=(type,touchPoints=[])=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
 const keys={up:'ArrowUp',down:'ArrowDown',left:'a',right:'d',primary:'x',secondary:'g',crouch:'c',jump:'Space'};
 const held=new Set();
 async function hold(...actions){
   if(!touch){
     for(const a of actions){await page.keyboard.down(keys[a]);held.add(a)}
     return
   }
   const fingers=[];
   for(const a of actions){
     const axis=['up','down','left','right'].includes(a);
     const q=await centre(axis?'#joystick':'[data-control='+a+']');
     if(axis){q.x+=a==='right'?33:a==='left'?-33:0;q.y+=a==='up'?-33:a==='down'?33:0}
     fingers.push({...q,id:axis?11:13})
   }
   await dispatch('touchStart',fingers)
 }
 async function release(cancel=false){
   if(touch)return dispatch(cancel?'touchCancel':'touchEnd');
   for(const a of held)await page.keyboard.up(keys[a]);held.clear()
 }
 async function drive(a,n,rest=20){
   await hold(a);await tick(n);await release();await tick(rest)
 }
 async function look(dx,dy){
   if(touch){
     const x=dx>0?42:340,y=dy< -350?386:296;
     await dispatch('touchStart',[{x,y,id:5}]);
     await dispatch('touchMove',[{id:5,x:x+dx/1.75,y:y+dy/1.75}]);await dispatch('touchEnd')
   }else{
     const y=dy< -350?558:322;
     await page.mouse.move(620,y);await page.mouse.down();
     await page.mouse.move(620+dx,y+dy,{steps:4});await page.mouse.up()
   }
   await tick(3)
 }
 async function photo(name,prompt){
   const actual=await page.evaluate(()=>{
     drawNow=true;tick(1,1000/60);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'WebGL context');
     return prompted()
   });
   if(folder){
     await page.waitForTimeout(70);
     await page.screenshot({path:path.join(folder,mode+'-'+name+'.jpg'),quality:93})
   }
   assert.deepEqual(errors,[],name+' webGL');
   if(prompt!==undefined)assert.equal(actual,prompt,mode+' '+name+' prompt: '+actual)
 }
 async function visit(){
   await tap('#map');await tap('[data-go=valley]');await page.waitForTimeout(500);
   await tick(5);
   if(await page.locator('#arrival button').isVisible())await tap('#arrival button');
   await tick(14);assert.equal(await page.evaluate(()=>at()),'valley')
 }
 async function arrive(){
   await page.goto(url);await tick(3);await tap('#start');await tick(3);
   if(await page.locator('#arrival button').isVisible())await tap('#arrival button');
   await tick(28);await visit()
 }
 async function rotate(stage,controls){
   if(!touch)return;
   for(const [width,height] of [[844,390],[568,320],[320,568],[390,844]]){
     await page.setViewportSize({width,height});await tick(3);
     await page.waitForTimeout(95);await photo(stage+'-'+width);
     const blocked=await page.evaluate(selectors=>[...document.querySelectorAll(selectors)].filter(el=>{
       const b=el.getBoundingClientRect();
       if(!b.width||!b.height)return true;
       if(el.id==='reply'||el.id==='later'){
         for(const pad of document.querySelectorAll('#joystick,#thumbs button')){
           if(getComputedStyle(pad).visibility==='hidden')continue;
           const p=pad.getBoundingClientRect();
           if(b.left<p.right+8&&b.right+8>p.left&&b.top<p.bottom+8&&b.bottom+8>p.top)return true
         }
       }
       return b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight||
         !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
     }).map(el=>el.id||el.className||el.textContent),controls);
     assert.deepEqual(blocked,[],stage+' at '+width+'px')
   }
 }
 async function reset(){
   if(touch){await tap('#map');await tap('#rescue')}else await page.keyboard.press('r');
   await tick(21)
 }
 const progress=label=>console.log(mode,steady?'reduced':'full',label);
 try{
   await arrive();
   assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),steady);
   if(process.argv.includes('--survival')||process.argv.includes('--expedition'))return await require('./survival.cjs')({page,arrive,tick,drive,look,photo,use,saved,progress,tap});
   if(process.argv.includes('--brook')){
     // Cut the east handrail, walk to the gap, then put the very same block back.
     await drive('primary',39);await drive('up',166);await look(451,119);await photo('aim');
     await drive('primary',39);await photo('rail');
     const changed=async b=>(await saved()).edits.some(([i,v])=>i===42122&&v===b);
     assert(await changed(0),'one missing plank');
     await drive('up',17);await tick(53);await look(0,-112);await photo('reach');
     const stock=(await saved()).stock,slot=stock.slots.indexOf(4)+1;
     assert(slot);assert.equal(stock.stock[4],1);
     const passes=await page.evaluate(()=>{
       window.passes=0;drawNow=true;tick(60,1000/60);drawNow=false;return window.passes
     });
     console.log(mode,'mirror views in 60 game frames:',passes);
     assert(passes>=23&&passes<=25,'only repeat the distant bank at 24 Hz');
     if(!touch){
       await page.mouse.move(620,322);await page.mouse.down();
       for(let y=323;y<=328;y++){await page.mouse.move(620,y);await tick(3)}
       await page.mouse.up();await tick(1);
       assert.doesNotMatch(await page.locator('#toast').textContent(),/Aim at the face/,'slow mouse pan');
       assert.deepEqual((await saved()).edits,[[42840,0],[42122,0]]);
       await look(0,-6)
     }
     await look(0,236);await photo('gap');
     if(touch)await tap('.valley-belt [data-slot="'+slot+'"]');else await page.keyboard.press(String(slot));
     await drive('secondary',1);await photo('restored');
     assert(await changed(4));assert.equal((await saved()).stock.stock[4],0);
     await reset();await drive('right',49);await drive('up',50);await look(0,76);await photo('bank');
     await hold('primary');await tick(30);await photo('cut');
     await tick(8);await photo('break');await tick(6);await release();
     for(const k of [1,6,12,18,24,36]){await tick(k);await photo('foam'+k)}
     await drive('up',24);await tick(30);await photo('loose');
     const files=await saved();
     assert(files.edits.some(([i,v])=>i===36284&&!v));assert.deepEqual(files.loose,[]);assert.equal(files.stock.stock[3],1);
     const limestone=files.stock.slots.indexOf(3)+1;assert(limestone);
     if(touch)await tap('.valley-belt [data-slot="'+limestone+'"]');else await page.keyboard.press(String(limestone));
     await look(0,167);await drive('secondary',1);await photo('closed');
     const after=await saved();
     assert(after.edits.some(([i,b])=>i===36284&&b===3));
     await arrive();assert.deepEqual((await saved()).edits,after.edits);
     progress('bridge, reflection, wash, pickup, dry bank and reload');
     return
   }
   if(process.argv.includes('--eaves')){
     await drive('primary',39);await drive('up',50);await drive('right',18);await drive('up',32);await look(150,0);
     await use();await tick(25);await use(true);await tick(32);
     await look(-150,0);await drive('left',18);await drive('up',285);await use();await tick(36);
     await look(449,79);await drive('up',52);await drive('secondary',1);
     assert((await saved()).edits.some(([i,b])=>i===40847&&b===15),'board on the jade tile');
     await look(0,-66);await hold('up');await tick(7);await hold('up','jump');await tick(93);await release();await tick(48);await photo('crest');
     // Prove the landing by building on the ridge. The indoor view cannot reach it.
     if(touch)await tap('.valley-belt [data-slot="1"]');else await page.keyboard.press('1');
     await look(0,232);await drive('secondary',1);await photo('stone');
     assert((await saved()).edits.some(([i,v])=>Math.floor(i/6400)===15&&v===12),'placed stone on the ridge');
     await drive('primary',42);
     assert((await saved()).edits.some(([i,v])=>Math.floor(i/6400)===15&&!v),'reclaimed ridge stone');
     await look(430,-192);await look(222,0);await photo('over');
     await drive('up',46);await photo('eaves');
     await look(414,99);await look(280,0);await photo('home');await drive('up',39,60);await photo('land');
     await look(449,-87);await drive('up',24);await drive('left',16);await look(-124,-54);await photo('table','Pour tea');
     await use();await tick(95);await photo('cup','Drink tea');
     assert.equal((await saved()).tea,'full');
     await arrive();assert.equal((await saved()).tea,'full');
     progress('springboard, ridge, eaves, skylight and saved tea');
     return
   }
   if(process.argv.includes('--keeper')){
     const approach=async()=>{await drive('right',18);await drive('up',82);await look(150,0)};
     const hidden=selector=>page.locator(selector).isHidden();
     const line=async pattern=>assert.match(await page.locator('#subtitles span').textContent(),pattern);
     const prompt=()=>page.evaluate(()=>prompted());
     const view=async()=>{
       if(touch)await tap('[data-control=view]');else await page.keyboard.press('v');
       await tick(8)
     };
     const checkChoice=async()=>{
       assert.equal(await page.locator('.v-hint').textContent(),'','No building hint over a reply');
       assert(await hidden('.valley-belt output'),'Keep the selected stack off the reply')
     };
     await approach();await photo('wait','Talk to Yui');await use();await tick(61);
     await photo('roof','');await tick(109);await photo('offer','');
     await rotate('choosing','#reply,#later');
     await view();await view();await tap('#later');await tick(25);
     assert.equal(await page.locator('.valley-belt.listening').count(),0,'View returns aiming control');
     assert.equal((await saved()).gift,null);
     await use();await tick(180);await drive('down',65);
     assert(await hidden('#conversation'));assert.equal((await saved()).gift,null);
     await reset();await approach();await use();await tick(395);await photo('held','');
     await use(true);await tick(24);await photo('gift');
     const gift=await saved();assert.equal(gift.gift,'yes');assert.equal(gift.stock.stock[15],1);
     await arrive();await approach();await use();await tick(14);await line(/stole my bed/);
     assert(await hidden('#reply'));
     await reset();assert(await hidden('#conversation'));
     await page.evaluate(()=>localStorage.setItem('km.valley.tea','full'));
     await arrive();await approach();await use();await tick(26);await photo('question','');
     await rotate('second','#reply,#later');
     await view();await checkChoice();await view();
     await tick(185);await tap('#later');await tick(25);
     assert.equal((await saved()).answer,null);
     await use();await tick(17);await line(/Did you leave/);await use(true);
     await tick(65);await line(/There’s a door/);await reset();
     assert.equal((await saved()).answer,null,'A cut-off answer is still available');
     await approach();await use();await tick(17);await line(/Did you leave/);await use(true);
     await tick(65);await line(/There’s a door/);await photo('thanks','');
     await tick(90);await photo('round','');await tick(180);
     const cup=await saved();assert.equal(cup.answer,'full');assert.equal(cup.tea,'full');
     assert.deepEqual(cup.stock,gift.stock);
     await page.evaluate(()=>{
       localStorage.setItem('km.elsewhere.v1',JSON.stringify([...found(),'grove-fox','vale-bell']))
     });
     await arrive();await approach();await use();await tick(90);
     await line(/I can hear him/);await photo('listen','');
     await reset();await approach();await use();await tick(98);await line(/I can hear him/);
     await tick(135);await use();await tick(30);await line(/foot of my bed/);
     assert.equal(await prompt(),'');assert(await hidden('#reply'));
     await page.evaluate(()=>localStorage.setItem('km.valley.tea','empty'));
     await arrive();await approach();await use();await tick(60);await use(true);
     await tick(64);await line(/made that in March/);await photo('march','');
     assert.equal((await saved()).answer,'full','The answer changes on the last word');
     await tick(142);
     const empty=await saved();assert.equal(empty.answer,'empty');assert.equal(empty.tea,'empty');
     assert.deepEqual(empty.stock,gift.stock);assert.deepEqual(empty.edits,gift.edits);
     assert.equal(await prompt(),'Talk to Yui');
     progress('Yui, decline, walk away, reload, two cups, interrupted bell and fox');
     return
   }
   if(process.argv.includes('--joiner')){
     const approach=async()=>{await look(-48,-61);await drive('up',38)};
     await photo('entry');
     await approach();await photo('walk','Talk to Moss');
     await use();await tick(150);await photo('bench','');
     await tap('#later');await tick(24);await photo('stack','Talk to Moss');
     await use();await tick(326);await photo('held','');
     await rotate('choosing','#reply,#later');
     const before=await saved();
     for(const key of ['primary','secondary']){
       await hold(key);await tick(54);await release();await tick(8);
       assert.equal(await page.locator('#reply').isVisible(),true);
       assert.deepEqual((await saved()).edits,before.edits,'Keep the block intact during a reply')
     }
     assert.equal((await saved()).stock,null,'A demonstration cannot stock the hotbar');
     await use(true);await tick(8);await photo('answer');
     await look(0,124);await photo('target');
     await hold('primary');await tick(44);await release();await tick(9);await photo('loose');
     const covered=await page.evaluate(()=>['#toast','#subtitles'].every(s=>document.querySelector(s).checkVisibility({visibilityProperty:true})));
     assert(!covered,'the stamp waits for Moss to finish speaking');
     let s=await saved();
     assert.equal(s.loose.length,1);
     assert.match(await page.locator('.v-hint').innerText(),/pick it up/);
     await drive('up',18);await photo('pickup');
     s=await saved();assert.equal(s.stock.stock[11],1);assert.equal(s.loose.length,0);
     await tap('#bag');await tick(3);await tap('[data-product="2"]');await photo('recipe');
     await tap('.v-make');await photo('made');await tap('.v-foot button');await tick(4);
     s=await saved();assert.equal(s.stock.stock[11],0);assert.equal(s.stock.stock[2],4);
     await arrive();await approach();await photo('back','Talk to Moss');
     await use();await tick(7);await photo('reply');
     assert.match(await page.locator('#subtitles').innerText(),/puddle/);
     const back=await saved();
     assert.deepEqual(back.stock,s.stock);assert.deepEqual(back.edits,s.edits);
     assert.deepEqual(back.found,s.found);
     // An older save with the path dug up must have neither a floating
     // stump nor a request to break something which no longer exists.
     const cut=[[-1+40+(15+40)*80+5*6400,0]];
     await page.evaluate(edits=>{
       localStorage.removeItem('km.vale.planks');localStorage.removeItem('km.valley.inventory.v2');
       localStorage.setItem('km.valley.v1',JSON.stringify(edits))
     },cut);
     await arrive();await approach();await photo('old-path','Talk to Moss');
     await use();await tick(12);await photo('old-reply');
     assert.equal(await page.locator('#reply').isVisible(),false);
     assert.doesNotMatch(await page.locator('#subtitles').innerText(),/watch this|puddle/i);
     assert.deepEqual((await saved()).edits,cut);
     progress('Moss, cedar, pickup, four planks, reload, recognition and old path');
     return
   }
   if(process.argv.includes('--bounce')){
     // Build a test wall from the same save format as an ordinary player.
     // Sunlight comes around its left edge onto the strip just in front.
     // Only the strip changes. Keep the eye and the exposure fixed.
     const wall=[];
     for(const [tile,name] of [[15,'jade'],[4,'red']]){
       await page.evaluate(tile=>{
         const edits=[];
         for(let x=-14;x<=5;x++)for(let z=8;z<=22;z++)for(let y=5;y<=22;y++){
           const block=y===5?(z>=17&&z<20?tile:3):z===16&&x>=0&&y<12?3:0;
           edits.push([x+40+(z+40)*80+y*6400,block])
         }
         localStorage.setItem('km.valley.v1',JSON.stringify(edits))
       },tile);
       await arrive();
       await photo('floor-'+name);
       await look(0,-183);
       await photo('wall-'+name);
       wall.push(await page.evaluate(()=>{
         drawNow=true;tick(1,1000/60);drawNow=false;
         const gl=$('#world canvas').getContext('webgl2');
         const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
         const cols=Math.floor(w*.05),rows=Math.floor(h*.045);
         const pixels=new Uint8Array(cols*rows*4),mean=[0,0,0];
         gl.readPixels(Math.floor(w*.49),h-Math.floor(h*.64)-rows,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
         for(let i=0;i<pixels.length;i+=4)for(let j=0;j<3;j++)mean[j]+=pixels[i+j];
         return mean.map(c=>c/(cols*rows))
       }))
     }
     const delta=wall[1].map((v,i)=>v-wall[0][i]);
     console.log(mode,'shaded wall RGB change',delta);
     if(!process.argv.includes('--baseline'))assert(delta[0]>8&&delta[1]<-9&&delta[2]<-4,mode+' missing bounce '+delta);
     return
   }
   if(process.argv.includes('--light')){
      await photo('entry');
      await look(0,-168);await photo('skyline');await look(0,-100);await photo('crown');
      await look(292,-60);await photo('sun');
      await look(384,108);await photo('bank');
      await look(275,179);await photo('gate');
      return
   }
   for(const [turn,n,id,verb] of [[680,38,'sheep','Pet the sheep'],[372,54,'calf','Scratch the calf']]){
     await look(turn/2,9);await look(turn/2,0);await drive('up',n);
     await photo(id,verb);
     await use();await tick(28);await photo(id+'-hello');
     assert.equal(await page.evaluate(key=>localStorage.getItem('km.vale.'+key+'.east'),id),'yes');
     await arrive();
     await look(turn/2,9);await look(turn/2,0);await drive('up',n);
     await use();await tick(28);await photo(id+'-back');
     assert.equal(await page.locator('#toast').innerText(),id==='calf'?'That’s the spot.':'She checks your pockets again.');
     await reset()
   }
   progress('pasture');
   if(process.argv.includes('--pasture'))return;
   await arrive();
   assert.equal((await saved()).stock,null);
   await drive('left',38);await look(-383,-63);await photo('hare','Pet the hare');
   await use();await tick(28);await photo('ears');
   await look(501,145);await drive('up',20);await photo('fox','Befriend the fox');
   await use();await tick(25);await photo('friend','Pet the fox');
   assert((await saved()).found.includes('grove-fox'));await reset();
   progress('hare and fox');

   if(touch){
     await hold('primary');await tick(9);await release(true);await tick(52);
     assert.equal((await saved()).edits.length,0,'cancelled break')
   }else{
     await page.mouse.click(620,322);await page.waitForTimeout(65);
     assert.equal(await page.evaluate(()=>document.pointerLockElement?.id),'world','capture');
     await page.mouse.down();await tick(8);await page.keyboard.press('e');await tick(3);
     await page.mouse.up();await page.waitForTimeout(70);
     assert(await page.evaluate(()=>!document.pointerLockElement&&$('#book').open),'bag frees mouse');
     await page.keyboard.press('e');await tick(44);
     assert.equal((await saved()).edits.length,0,'interrupted break')
   }
   await rotate('layout','#bag,#map,#exit,#joystick,#thumbs button,.valley-belt button');
   await photo('path');await look(0,-92);await photo('canopy');await look(0,92);
   await hold('primary');await tick(21);await photo('crack');await tick(14);await release();await tick(23);await photo('drop');
   let s=await saved();
   assert.deepEqual(s.edits,[[42840,0]]);assert.equal(s.loose[0][0],12);assert.equal(s.stock,null);
   await arrive();assert.equal((await saved()).loose.length,1,'loose after reload');
   await drive('up',50);await photo('pickup');
   s=await saved();assert.equal(s.stock.stock[12],1);assert.equal(s.loose.length,0);
   await tap('#bag');await tick(3);await photo('pack');await tap('[data-product="3"]');await tap('.v-make');
   await tap('.v-quick button:nth-child(1)');await tap('.v-quick button:nth-child(4)');await photo('made');
   await tap('.v-foot button');await tick(4);await tap('.valley-belt [data-slot="1"]');
   if(touch)await tap('.valley-belt [data-slot="4"]');
   else{await page.mouse.move(620,322);await page.mouse.wheel(0,110);await page.waitForTimeout(70);assert.equal((await saved()).stock.active,1);await page.keyboard.press('4')}
   s=await saved();assert.equal(s.stock.stock[3],2);assert.equal(s.stock.active,3);
   assert.equal(s.stock.slots[3],3);assert.equal(s.stock.stock[12],0);
   progress('release, mining, loose save, crafting, hotbar');

   await drive('right',18);await drive('up',32);await look(150,0);await photo('guide','Talk to Yui');
   await use();await tick(25);await photo('yui');await rotate('reply','#reply,#bag,#map');await use(true);await tick(32);await photo('gift');
   s=await saved();assert.equal(s.gift,'yes');assert.equal(s.stock.stock[15],1);
   await look(-150,0);await drive('left',18);
   await hold('up');await tick(55);await photo('cross');
   assert.equal(await page.locator('.v-hint').textContent(),'','Clear the walking view');
   await tick(31);await release();await tick(20);await photo('bridge');
   await look(403,-27);await photo('east');await look(-403,27);
   await drive('up',199);await photo('letter','Read the letter');await use();await tick(14);await photo('mail-slot');await tick(22);await photo('petal');
   assert((await saved()).found.includes('valley-letter'));
   await look(449,79);await drive('up',52);await photo('jade');await drive('secondary',1);await photo('board');
   assert((await saved()).edits.some(([i,b])=>i===40847&&b===15),'springboard on jade');
   await look(0,-66);
   await hold('up');await tick(7);await hold('up','jump');await tick(2);await release();await hold('up');await tick(28);await photo('jump');
   await tick(17);await photo('rise');await tick(19);await photo('peak');
   await tick(18);await photo('skylight');await tick(12);await release();await tick(39);await photo('landing');
   await look(0,-534);await photo('covered');await drive('primary',59,8);await photo('sky');
   await tick(74);await look(0,35);await photo('tile');
   assert.equal((await saved()).stock.stock[8],1,'the tile falls to the floor');
   if(touch)await drive('secondary',1);
   else{
     // The springboard used G. Replace the tile with a Mac Control-click
     // and release the modifier first, without locking the pointer.
     await page.mouse.move(615,301);await page.keyboard.down('Control');await page.mouse.down();
     await tick(1);await page.keyboard.up('Control');await page.mouse.up();await tick(20);
     assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false)
   }
   await photo('sealed');
   assert((await saved()).edits.some(([i,b])=>i===92053&&b===8),'same roof tile replaced');
   await look(0,499);
   await drive('left',25);await photo('tray','Pour tea');await use();await tick(30);await photo('pour');
   await tick(67);await photo('full','Drink tea');assert.equal((await saved()).tea,'full');
   await use();await tick(16);await photo('cup-up');await tick(23);await photo('sip');await tick(50);await photo('empty','Pour tea');
   assert.equal((await saved()).tea,'empty');
   await use();await tick(87);assert.equal((await saved()).tea,'full');
   await look(-448,-76);await look(-449,-74);await drive('up',76);await photo('leave');
   progress('Yui, mail, springboard, roof, pour and drink');

   await arrive();s=await saved();assert.equal(s.tea,'full');
   assert.equal(s.stock.stock[15],0);assert.equal(s.stock.stock[3],2);
   await drive('right',18);await drive('up',82);await look(150,0);await photo('return','Talk to Yui');
   await use();await tick(19);await page.waitForTimeout(120);await photo('memory');
   assert.match(await page.locator('#reply span').textContent(),/left you a cup/);
   assert.match(await page.locator('#subtitles span').textContent(),/Did you leave me/);
   await use(true);await tick(62);await photo('answer');
   assert.match(await page.locator('#subtitles span').textContent(),/There’s a door/);
   assert.equal((await saved()).answer,null,'No memory until the line finishes');
   await tick(265);
   s=await saved();assert.equal(s.answer,'full');assert.equal(s.stock.stock[15],0);
   await use();await tick(18);await photo('fox');
   assert.match(await page.locator('#subtitles span').textContent(),/He sleeps at the foot of my bed now/);
   await reset();
   progress('returning conversation');

   // Remove a stone on the east bank. Let it bob, collect it, and close the breach.
   await drive('right',49);await drive('up',50);await look(0,76);await photo('bank');
   await hold('primary');await tick(30);await photo('cut');await tick(15);await release();await tick(64);await photo('open');
   s=await saved();assert(s.edits.some(([i,b])=>i===36284&&b===0));assert.equal(s.loose[0][0],3);
   await drive('up',24);await tick(28);await photo('caught');assert.equal((await saved()).stock.stock[3],3);
   if(touch)await tap('.valley-belt [data-slot="4"]');else await page.keyboard.press('4');
   await look(0,167);await drive('secondary',1);await photo('closed');
   s=await saved();assert(s.edits.some(([i,b])=>i===36284&&b===3));assert.equal(s.stock.stock[3],2);
   assert.deepEqual(s.loose,[]);
   await arrive();assert.deepEqual((await saved()).edits,s.edits);
   progress('riverbank, pickup, dam, saved roof and bank');
   await drive('right',49);await drive('up',186);await photo('pool');await look(-449,-60);
   await hold('crouch');await tick(62);await photo('dive');
   await hold('up','crouch');await tick(37);await photo('bell','Take the bell');await release();
   await use();await tick(25);await photo('under');assert((await saved()).found.includes('vale-bell'));
   await hold('up','crouch');await tick(81);await release();await tick(55);await photo('west');
   await look(449,0);await look(449,0);await photo('across');
   await reset();await drive('down',151);await tick(29);await photo('desert');
   assert.equal(await page.evaluate(()=>at()),'dunes');await visit();await tick(65);await look(-445,155);await photo('collar');
   s=await saved();assert(s.found.includes('vale-bell')&&s.found.includes('grove-fox')&&s.found.includes('valley-block'));
   assert.equal(s.found.filter(k=>k==='valley-block').length,1);
   assert.deepEqual(errors,[]);
   progress('swim beneath bridge, lost bell, desert crossing and return');

   // A separate migration fixture. The old pack mixed starter supplies with
   // gathered materials. Only the surplus should appear before a manual claim.
   await page.evaluate(()=>{
     const old=Array(16).fill(0);
     Object.assign(old,{2:24,5:7,7:10,8:11,11:2,12:1});
     localStorage.removeItem('km.valley.inventory.v2');
     localStorage.setItem('km.valley.pack',JSON.stringify(old))
   });
   await arrive();await tap('#bag');await tick(3);
   await photo('legacy');
   assert.equal(await page.locator('.v-quick [data-block="2"]').count(),0);
   for(const product of [3,2,2,6,4,15,13]){
     await tap('[data-product="'+product+'"]');assert(await page.locator('.v-make').isEnabled(),'recipe '+product);
     await tap('.v-make')
   }
   await photo('pick');s=await saved();assert.equal(s.stock.stock[13],1);assert(await page.locator('.v-make').isDisabled());
   assert.deepEqual([2,3,4,5,6,7,8,11,12,15].map(i=>s.stock.stock[i]),[1,0,4,0,0,0,0,0,0,1]);
   await tap('.v-claim');await tick(2);
   assert.equal((await saved()).stock.stock[2],25);
   await arrive();await tap('#bag');await tick(2);assert.equal(await page.locator('.v-claim').count(),0);
   assert.equal((await saved()).stock.stock[2],25);
   await tap('.v-foot button');await tick(4);
   assert.deepEqual(errors,[]);
   progress('all recipes and one-time migration')
 }catch(e){
   console.error(mode,await saved());throw e
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal','--autoplay-policy=no-user-gesture-required']});
 try{
   for(const touch of [false,true])if(!process.argv.includes(touch?'--desk':'--touch'))await play(browser,touch)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
