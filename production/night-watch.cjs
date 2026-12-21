// Build first, then run node production/night-watch.cjs [capture directory].
// Drive the shipped single file at a 60 Hz simulation step. The smoke
// harness skips rasterisation between stops. Use live play for timing.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const setup=require('../roam/smoke.cjs');
const url=pathToFileURL(path.resolve(process.env.EW_GAME||path.join(__dirname,'../roam/index.html'))).href;
const folder=process.argv[2];
if(folder)fs.mkdirSync(folder,{recursive:true});
async function journey(browser,touch,section){
 const page=await browser.newPage({offline:true,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
   viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:process.argv.includes('--steady')?'reduce':'no-preference'});
 const cd=await page.context().newCDPSession(page),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text())){errors.push(m.text().slice(0,400));console.error(m.text().slice(0,940))}});
 await page.addInitScript(setup);
 await page.addInitScript(()=>{
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
   localStorage.setItem('km.captions','on');
   let seed=7647;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 });
 const tick=n=>page.evaluate(n=>tick(n,1000/60),n);
 const press=async selector=>{
   if(!touch)return page.evaluate(s=>click(s),selector);
   // The Cantina is below the fold on phones. Scroll its row into view first.
   if(selector.startsWith('[data-go='))return page.locator(selector).tap();
   const b=await page.locator(selector).boundingBox();assert(b,selector);
   await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 };
 const move=async (code,n,until,run=false)=>{
   const play=k=>page.evaluate(([k,n,until])=>{
     if(k)key(k);
     for(let i=0;i<n;i++){
       if(until&&(at()===until||$('#skip-trip')?.hidden===false))break;
       tick(1,1000/60)
     }
     if(k)key(k,false)
   },[k,n,until]);
   if(!touch){
     if(!run)return play('Key'+code);
     await page.keyboard.down('Shift');
     try{return await play('Key'+code)}finally{await page.keyboard.up('Shift')}
   }
   const b=await page.locator('#joystick').boundingBox();assert(b,'stick');
   const x=b.x+b.width/2+(code==='D'?34:code==='A'?-34:0);
   const y=b.y+b.height/2+(code==='W'?-34:code==='S'?34:0);
   const points=[{x,y}];
   if(run){
     const r=await page.locator('[data-control="boost"]').boundingBox();
     points.push({x:r.x+r.width/2,y:r.y+r.height/2})
   }
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   await play(null);
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 };
 async function look(dx,dy=0){
   const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/(touch?321:680));
   for(let i=0;i<n;i++){
     if(touch){
       const x=199-dx/(3.5*n),y=389-dy/(3.5*n);
       await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
       await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx/(1.75*n),y:y+dy/(1.75*n)}]});
       await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }else{
       await page.mouse.move(640-dx/(2*n),367-dy/(2*n));await page.mouse.down();
       await page.mouse.move(640+dx/(2*n),367+dy/(2*n),{steps:3});await page.mouse.up()
     }
     await tick(6)
   }
   await tick(18)
 }
 async function stop(label,expected){
   console.log(touch?'touch':'desk',label,await page.evaluate(()=>[at(),prompted()].join(' ')));
   await page.evaluate(()=>{
     drawNow=true;tick(1,1000/60);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'WebGL context')
   });
   // Take the postcard off the actual colour buffer, before the HUD.
   if(label==='postage'&&!touch&&process.argv.includes('--print')){
     const image=await page.evaluate(()=>{
       drawNow=true;tick(1,1000/60);drawNow=false;
       const print=document.createElement('canvas');print.width=864;print.height=486;
       const ctx=print.getContext('2d');ctx.imageSmoothingQuality='high';
       ctx.drawImage($('#world canvas'),0,0,864,486);
       return print.toDataURL('image/webp',.91).split(',')[1]
     });
     fs.writeFileSync(path.join(folder,'night-mail.webp'),Buffer.from(image,'base64'))
   }
   if(folder){
     await page.waitForTimeout(100);
     await page.screenshot({path:path.join(folder,(touch?'touch-':'desktop-')+label+'.jpg'),quality:95})
   }
   assert.deepEqual(errors,[],label);if(expected!==undefined)assert.equal(await prompt(),expected,label)
 }
 async function begin(){
   if(page.url()===url)await page.reload();else await page.goto(url);
   await tick(3);await press('#start');await tick(2);
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(44)
 }
 async function reset(){
   if(touch){await press('#map');await press('#rescue')}
   else await page.keyboard.press('r');
   await tick(5)
 }

 const has=k=>page.evaluate(k=>found().includes(k),k);
 const flags=async(...keys)=>page.evaluate(keys=>{for(const k of keys)test(found().filter(x=>x===k).length===1,k)},keys);
 const wait=async place=>{
   // The map fade runs on the wall clock. Pump the simulation until the
   // switch has actually run before looking for the skippable arrival.
   await page.waitForFunction(id=>{
     tick(1,1000/60);
     return at()===id&&!$('#stage').inert&&!$('#book').open
   },place,{polling:35,timeout:5000});
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(6);assert.equal(await page.evaluate(()=>at()),place)
 };
 const go=async id=>{
   if(id==='liner'&&await page.evaluate(()=>at()==='liner')){await press('#exit');await wait('dunes')}
   await press('#map');await press('[data-go='+id+']');await wait(id==='cantina'?'liner':id)};
 const walk=async(code,n)=>{await move(code,n);await tick(24)};
 const talk=async()=>{await press('#interact');await tick(4)};
 const reply=async()=>{await press('#reply');await tick(5)};
 const swing=async()=>{if(touch)await press('[data-control=swing]');else await page.keyboard.press('x');await tick(18)};
 const line=async text=>page.evaluate(text=>test($('#subtitles span').textContent.includes(text),text+' / '+$('#subtitles').textContent),text);
 const hot=async id=>{await press('#bag');await press('[data-item='+id+']');await press('.inspect .action');await tick(17)};
 const lineOfScore=()=>page.evaluate(()=>test(!$('.sparDisplay').hidden&&$('.sparDisplay span').textContent==='Points','score tallied'));
 const prompt=()=>page.evaluate(()=>prompted());
 await begin();
 if(!section||section==='shift'){
   const audible=await page.locator('#sound').getAttribute('aria-pressed')==='true';
   if(audible)await press('#sound');
   await go('liner');await walk('W',73);await walk('D',16);
   await stop('ramp-moss','Talk to Moss');await talk();await line('yesterday');await tick(33);await stop('moss-reply','');
   await walk('S',54);assert(await page.locator('#subtitles').isHidden(),'Moss lets you walk away');
   await go('liner');await walk('W',73);await walk('D',16);await talk();await line('yesterday');
   await tick(268);await stop('moss-finished','Talk to Moss');
   await talk();await line('telescope');await tick(45);await stop('telescope','');
   await go('liner');await walk('W',66);await walk('A',16);
   await stop('ramp-clove','Talk to Clove');await talk();await line('cloud duty');await tick(33);await stop('clove-reply','');
   await tick(35);await stop('one-cloud','');await tick(165);await stop('clove-idle','Talk to Clove');
   await talk();await line('asked for help');await look(120);await tick(23);await stop('clove-away','');
   if(audible)await press('#sound');
   await press('#exit');await wait('dunes')
 }
 if(!section||section==='arrival'){
   await reset();await move('W',800,'liner');
   if(await page.locator('#skip-trip').isVisible()){
     for(const [shot,n] of [['lift',83],['escort',112],['approach',85],['lock',68],['dock',44],['berth',10],['final',16],['unload',20],['vent',39],['latch',56]]){await tick(n);await stop(shot)}
     await tick(7)
   }
   await wait('liner');await stop('arrival','Take the blue saber');
   await talk();await flags('liner-blade');
   await press('#post');await page.evaluate(()=>test(!!document.querySelector('[data-job].stamped'),'stamp in mail'));await page.keyboard.press('Escape');
   await tick(18);await stop('guide','Ask Dot about the cantina');
   await talk();await tick(72);await move('W',118);await stop('hold');
   await move('W',121);await stop('threshold');await move('W',53);await tick(24);await stop('descent');
   await flags('liner-cantina');
   await press('#exit');await wait('dunes');await stop('back');await flags('liner-blade');
   await move('S',260,'liner');
   if(await page.locator('#skip-trip').isVisible())await press('#skip-trip');
   await wait('liner');await stop('skip');await flags('liner-blade');
   // They should be back in Bay 02 now. Cross the two former posts.
   await walk('W',73);await walk('D',16);assert.notEqual(await prompt(),'Talk to Moss');
   await walk('A',34);assert.notEqual(await prompt(),'Talk to Clove');
   await go('liner');
   await walk('W',126);await walk('A',56);await walk('S',73);await stop('freight','Inspect shuttle 01');await talk();
   await tick(58);await stop('vinyl','Close the case');await flags('liner-vinyl');
   await talk();assert.equal(await prompt(),'Inspect shuttle 01');
   await talk();await tick(64);await stop('again','Close the case');await flags('liner-vinyl');
   await walk('S',61);await walk('A',60);await stop('return-pad','Ride back to Sunport');await talk();await wait('dunes');await stop('delivered');await flags('liner-blade');
   await go('jazz');await walk('W',46);await stop('single','Play The Odd Nuts');
   await talk();await tick(43);await stop('record','Lift the needle');await flags('record','ren-vinyl');
   await talk();await tick(12);assert.equal(await prompt(),'Play The Odd Nuts');
   await hot('vinyl');await tick(40);await flags('ren-vinyl');await hot('pressing');await tick(42);
   await begin();await go('jazz');await flags('liner-vinyl','ren-vinyl');
   await walk('W',46);await stop('sleeve','Put a record on')
 }
 if(!section||section==='cargo'){
   await go('liner');
   await walk('W',319);
   for(const [n,side,steps,shot] of [[3,'A',49,'fruit'],[6,'D',98,'reels'],[5,'S',148,'coffee']]){
     await walk(side,steps);await stop(shot+'-bay','Inspect shuttle 0'+n);
     await talk();await tick(69);await stop(shot,'Close the case');
     if(n===6)await tick(182);
     else await talk();
     assert.equal(await prompt(),'Inspect shuttle 0'+n)
   }
   await talk();await tick(42);await walk('A',35);
   assert.notEqual(await prompt(),'Close the case')
 }
 if(section==='held'){
   // Approach with the stick still down, and use the other thumb to sit.
   async function engage(right,expected){
     if(touch){
       const b=await page.locator('#joystick').boundingBox(),button=await page.locator('#interact').boundingBox();
       const finger={x:b.x+b.width/2+(right?34:-34),y:b.y+b.height/2,id:21};
       const tap={x:button.x+button.width/2,y:button.y+button.height/2,id:25};
       const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
       const stickFirst=process.argv.includes('--stick-first');
       await page.evaluate(()=>{
         addEventListener('touchend',e=>{
           window.firstLift=[!!e.changedTouches[0].target.closest('#interact'),e.touches.length]
         },{once:true,capture:true})
       });
       if(process.argv.includes('--tap-first')){
         await send('touchStart',tap);
         await send('touchStart',tap,finger);await tick(2);
         await send('touchEnd',tap)
       }else if(process.argv.includes('--pan-first')){
         const pan={x:304,y:384,id:14};
         await send('touchStart',pan);
         await send('touchMove',{...pan,x:284});await tick(2);
         await send('touchStart',{...pan,x:284},tap);
         await send('touchEnd',tap);
         await send('touchMove',{...pan,x:268});await tick(2)
       }else{
         await send('touchStart',finger);await tick(3);
         await send('touchStart',finger,tap);await send('touchEnd',stickFirst?finger:tap)
       }
       assert.deepEqual(await page.evaluate(()=>window.firstLift),[!stickFirst,1]);
       await tick(12);await send('touchEnd')
     }else{
       const key=right?'d':'a';
       await page.keyboard.down(key);await tick(3);await page.keyboard.press('e');
       await tick(12);await page.keyboard.up(key)
     }
     await tick(2);assert.equal(await prompt(),expected)
   }
   await go('liner');await walk('W',319);await walk('A',46);await engage(false,'Close the case');
   await talk();await tick(32);assert.equal(await has('liner-fruit'),false);
   await move('D',12,'',true);await talk();await tick(37);
   await stop('brake','Close the case');await flags('liner-fruit');await talk();
   assert.equal(await prompt(),'Inspect shuttle 03');
   await go('cantina');await walk('W',12);await walk('D',48);await walk('S',13);
   await engage(true,'Stand up');await look(12,0);await tick(13);await flags('liner-twelve');
   await stop('nudge','Stand up');await talk();
   await hot('view');await talk();await tick(151);await look(-134,32);await stop('scan','Stand up');
   await talk();await tick(23);await stop('facing','Sit at the bar');
   await go('cantina');await walk('W',12);await walk('D',48);await walk('W',29);
   if(await page.locator('#sound').getAttribute('aria-pressed')==='true')await press('#sound');
   await stop('attendant','Talk to Roz');await talk();
   await move('S',39);await tick(13);await stop('still-talking');
   assert.ok(await page.locator('#conversation').isVisible());
   assert.notEqual(await prompt(),'Sit at the bar');
   await tick(440);await stop('finished','Sit at the bar');
 }
 if(section==='bar-first'){
   await go('cantina');await walk('W',12);await walk('D',48);await walk('S',13);
   await talk();await tick(52);await flags('liner-twelve');assert.equal(await has('liner-fruit'),false);
   assert.doesNotMatch(await page.locator('#toast').textContent(),/twelve/);
   await talk();await begin();await go('liner');await walk('W',319);await walk('A',49);
   await talk();await tick(49);await flags('liner-fruit','liner-twelve');
   assert.match(await page.locator('#toast').textContent(),/Eleven here. One on the bar/);
 }
 if(!section||section==='bar'){
   await go('liner');await walk('W',319);await walk('A',49);
   if(section==='bar'){
     await talk();await talk();await tick(36);assert.equal(await has('liner-fruit'),false)
   }
   await talk();await tick(65);await stop('manifest','Close the case');await flags('liner-fruit');await talk();
   await walk('D',49);await look(1122,0);await walk('W',544);await stop('deck-turn');
   await look(561,0);await walk('W',68);await walk('D',50);await walk('S',15);await stop('stool','Sit at the bar');
   await talk();await tick(47);await stop('twelve','Stand up');await flags('liner-twelve');
   assert.match(await page.locator('#toast').textContent(),/There’s number twelve/);
   if(touch)assert.equal(await page.locator('#thumbs').isVisible(),false);
   await tick(103);await stop('turn-to-band','Stand up');await tick(126);await stop('at-bar','Stand up');
   await talk();await stop('stood','Sit at the bar');
   if(touch)assert.equal(await page.locator('#thumbs').isVisible(),true);
   await hot('view');await talk();await tick(32);await stop('bar-eye','Stand up');
   await look(-380,111);await tick(11);await stop('bar-away','Stand up');
   await walk('A',7);assert.notEqual(await prompt(),'Stand up');
   assert.equal(await page.locator('.at-bar').count(),0);
   await begin();await go('liner');await walk('W',319);await walk('A',49);await talk();await tick(46);
   await stop('eleven','Close the case');await flags('liner-fruit','liner-twelve');
   await go('cantina');await walk('W',12);await walk('D',48);await walk('S',13);await talk();await tick(40);await reset();await wait('liner');
   assert.notEqual(await prompt(),'Stand up');assert.equal(await page.locator('.at-bar').count(),0)
 }
 if(section==='bell'){
   // Walk up from Ollo's side. Rewind just this purchase between attempts.
   const steady=process.argv.includes('--steady');
   for(const mode of steady?['wait']:['wait','switch','walk','driving']){
     await page.evaluate(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify([...new Set([...found(),'liner-pip'])].filter(k=>k!=='liner-tab'))));
     await begin();await go('cantina');
     if(await page.locator('#sound').getAttribute('aria-pressed')==='true')await press('#sound');
     await walk('W',8);await walk('A',33);await stop(mode+'-arrival','Settle Pip’s bill');
     if(mode==='driving')await hot('pip');
     await talk();await flags('liner-tab');
     if(mode==='switch'){
       if(touch)await hot('pip');else await page.keyboard.press('f');
       await tick(4);await stop('switched','Read the receipt');
     }else if(mode==='wait'){
       await tick(12);await stop('rim');await tick(14);await stop('bell');
       await tick(85);await line('washer');await tick(58);await stop('behind-bar');
       await page.keyboard.press('Escape');await tick(1);await stop('release','Read the receipt')
     }else{
       await move('S',1);await tick(4);
       assert.notEqual(await prompt(),'Settle Pip’s bill');
       if(mode==='walk')assert.notEqual(await prompt(),'Read the receipt');
       await tick(124);await stop(mode+'-ended','Read the receipt')
     }
     await talk();assert.match(await page.locator('#book').innerText(),/Paid in full/);
     await press('#close');await flags('liner-tab')
   }
 }
 if(section==='floor'){
   const audible=await page.locator('#sound').getAttribute('aria-pressed')==='true';
   if(audible)await press('#sound');
   await go('cantina');await tick(35);await stop('invitation','Dance with the twins');
   await talk();await tick(62);await stop('floor','Step out');
   await talk();await tick(17);await stop('feet','Dance with the twins');
   await talk();await tick(43);await move('W',4);await tick(17);
   assert.equal(await has('liner-dance'),false,'leaving early');
   await stop('aborted','Dance with the twins');
   await talk();await tick(75);await stop('dance','Step out');
   await tick(77);await stop('stamp','Step out');await tick(106);await stop('arms','Step out');
   await tick(130);await stop('nod','Step out');
   await tick(102);await stop('marks');await flags('liner-dance');
   assert.equal(await has('liner-pin'),false,'dancing does not win the sparring pin');
   await tick(70);await stop('nine');await tick(176);await stop('another','Dance again');
   await begin();await go('cantina');await tick(22);await stop('regular','Dance again');
   await talk();await tick(34);await swing();await swing();await swing();await tick(28);await lineOfScore();await flags('liner-pin','liner-dance');
   await stop('crowd');await press('#exit');await wait('dunes');
   await go('liner');if(!(await has('liner-blade')))await talk();
   await walk('S',154);await look(1122,0);await stop('guide-back','Ask Dot about the cantina');await talk();await line('weddings');
   await tick(75);await stop('weddings');await press('#exit');await wait('dunes');
   if(audible)await press('#sound')
 }
 if(!section||section==='band'){
 const audible=await page.locator('#sound').getAttribute('aria-pressed')==='true';
 if(audible)await press('#sound');
 await go('cantina');await tick(206);await stop('band');
 await walk('D',13);await move('W',14);await stop('red','Talk to the red twin');await talk();await line('swings');await tick(22);await stop('red-close','');
 await walk('A',31);await walk('W',11);await stop('blue','Talk to the blue twin');await talk();await line('mould');await tick(22);await stop('blue-close','');
 await walk('W',9);await walk('A',16);await stop('pip','Wake the little droid');await talk();await flags('liner-pip');await tick(63);await stop('companion');
 await move('W',32);await stop('kit','Talk to Kit');await talk();await line('engines');await tick(39);await stop('delayed','');
 await tick(252);await stop('kit-finished','Talk to Kit');await talk();await line('bus');
 await look(133);await tick(24);await stop('kit-away','');await look(-133);
 await walk('S',55);await stop('tab','Settle Pip’s bill');await talk();await tick(29);await flags('liner-tab');await stop('fingers','');await tick(22);await stop('toss','');await tick(29);await stop('paid','');await line('washer');
 if(touch)await page.touchscreen.tap(165,343);else await page.keyboard.press('e');
 await tick(84);await line('washer');await stop('washer-reply','');
 assert.equal(await page.locator('#book').isVisible(),false,'Let Roz finish before reading the receipt');
 await tick(177);await stop('settled','Read the receipt');
 await walk('S',14);await stop('ollo','Talk to Ollo');await talk();await line('score');await tick(42);await stop('critic','');
 await walk('W',29);await walk('D',98);await stop('tap','Fill a glass');await talk();await tick(26);await stop('pour');
 await tick(48);await stop('water','Refill your glass');
 await walk('W',21);await stop('roz','Talk to Roz');await talk();await line('square');await tick(43);await stop('barmaid','');
 await walk('A',55);await stop('amber','Take the amber saber');await talk();await flags('liner-amber');
 await walk('S',16);await walk('A',39);await walk('W',56);await stop('horn','Talk to the horn player');await talk();await line('Tuesday');await tick(54);await stop('valves','');
 await walk('D',37);await stop('keys','Talk to the pianist');await talk();await line('storm');await tick(32);await stop('chord');
 await walk('D',37);await stop('drums','Ask the drummer about Gale');await talk();await line('sentries');await tick(32);await stop('solo');
 await press('#later');await tick(5);
 await go('cantina');await tick(48);await stop('return');await swing();await swing();await swing();await tick(30);
 await stop('score');await lineOfScore();await flags('liner-pin');await tick(256);await stop('reform');
 await swing();await tick(875);await stop('timeout');await tick(262);await walk('W',28);
 await swing();await swing();await swing();await tick(22);await stop('rematch');await lineOfScore();await tick(231);await flags('liner-pin');
 await walk('W',14);await walk('D',16);await stop('callout','Talk to the red twin');await talk();await line('good arm');
 await walk('S',78);await stop('gate');await flags('liner-pip','liner-tab','liner-pin','house','jazz');
 await begin();await go('cantina');await flags('liner-tab','liner-pin','liner-pip');await walk('W',12);await walk('A',33);await stop('receipt','Read the receipt');
 await talk();assert.match(await page.locator('#book').innerText(),/Paid in full/);await page.keyboard.press('Escape');
 await hot('pip');await stop('drive');await hot('pip');
 await walk('D',34);await walk('S',81);await stop('follow');await walk('D',174);await stop('ramp');
 if(audible)await press('#sound');
 }
 if(!section||section==='press'){
   await go('liner');await walk('S',192);await walk('D',107);
   await stop('return-aisle');await walk('S',22);await stop('belt');
   assert.notEqual(await prompt(),'Send a postcard home');
   await look(-1122);await stop('mailroom','Send a postcard home');
   await talk();await tick(43);await stop('card','Step back');
   await tick(45);await stop('strike');await flags('liner-sent');
   await tick(34);await stop('imprint');await tick(22);await stop('slide');await tick(32);await stop('postbox');
   await tick(76);await stop('posted','Check the mail press');
   await talk();await flags('liner-sent');
   await begin();await go('house');await flags('liner-sent');
   await look(59.57);await walk('A',138);await walk('W',9);await look(-626,4);await stop('bookshelf','Turn over the postcard');
   await talk();assert.match(await page.locator('#book').innerText(),/Bet I get home/);
   await press('#close');await tick(4);await hot('press');assert.match(await page.locator('#book').innerText(),/It beat you home/);
   await stop('from-orbit');await press('#close');
   if(!(await page.evaluate(()=>found().includes('valley-block'))))assert.equal(await page.evaluate(()=>found().includes('coordinates')),false)
 }
 if(!section||section==='scope'){
   await go('liner');
   await walk('S',192);await walk('D',237);await stop('quarters');
   await walk('S',61);await walk('D',171);await walk('W',46);await move('D',10);
   await stop('lens','Watch the mail run');await talk();await tick(64);
   await stop('blue-hour','Step back');await talk();await tick(40);
   assert.equal(await prompt(),'Watch the mail run');
   await talk();await tick(143);await stop('run-in','Step back');
   await tick(35);await stop('postage','Step back');await flags('liner-lookout');
   await tick(36);await stop('run-out','Step back');await tick(253);
   await stop('behind','Watch the mail run');await talk();await tick(47);
   await walk('A',42);assert.notEqual(await prompt(),'Step back');
   await walk('S',60);await walk('A',120);await stop('evening');
   await walk('A',153);await walk('W',60);await walk('A',126);await stop('turnback');
 }
 if(!section||section==='staff'){
   await go('liner');
   if(!(await has('liner-blade')))await talk();
   const tapAway=async expected=>{
     if(touch)await page.touchscreen.tap(199,384);
     else{
       await page.mouse.click(622,377);await tick(1);await page.mouse.click(622,377);
       assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false,'stray click leaves the cursor visible')
     }
     await tick(5);assert.equal(await page.locator('#reply span').textContent(),expected);
     assert(await page.locator('#reply').isVisible(),'kept the reply')
   };
   await walk('S',192);await stop('postal');await move('D',294);await stop('pax','Play Last Saucer');await talk();await tick(49);await stop('pax-greeting');await tapAway('Play');await reply();
   await talk();await tick(8);await stop('catch');await tick(56);await stop('turn');
   await walk('A',69);await walk('D',69);await stop('paused','Resume Last Saucer');
   await page.evaluate(()=>test(localStorage.getItem('km.liner.saucers.v1')==='5','saucers saved'));
   await begin();await page.evaluate(()=>test(localStorage.getItem('km.liner.saucers.v1')==='5','saucers restored'));await go('liner');await walk('S',192);await walk('D',294);await stop('saved','Resume Last Saucer');
   await talk();await line('seat');await tick(51);await stop('pax-resume');await reply();assert.match(await prompt(),/5 left/);
   await talk();await tick(65);await walk('S',18);await stop('two');assert.match(await prompt(),/^Take 2/);await talk();await tick(53);
   assert(await page.locator('#reply').isDisabled(),'the hat must land before a rematch');
   await page.keyboard.press('e');await tick(9);await line('gloves');
   await stop('dishes');await flags('liner-dishes');await tick(42);await line('gloves');assert(await page.locator('#reply').isEnabled());await stop('pax-hat');await tapAway('Play again');await line('gloves');await reply();
   await talk();await tick(66);await walk('W',18);await talk();await tick(106);
   await line('pans');await stop('my-hat');await flags('liner-dishes');await tapAway('Play again');await line('pans');
   if(touch)await press('#later');else await page.keyboard.press('Escape');
   await tick(2);assert(await page.locator('#conversation').isHidden(),'leave the table');
   await talk();await tick(24);await line('Last Saucer');await stop('fresh-invite');
   await press('#later');await tick(29);
   const audible=await page.locator('#sound').getAttribute('aria-pressed')==='true';
   if(audible)await press('#sound');
   await walk('S',44);await walk('D',26);await stop('scorekeeper','Talk to Bram');await talk();await line('keeping score');await tick(63);await stop('plates','');await tick(255);await talk();await line('counting in plates');await tick(52);await stop('score-back','');
   await walk('A',26);await walk('W',103);await walk('A',55);await stop('berths','Pull the bunk curtain');await talk();await tick(89);await stop('bunk','Read Gale’s request');await talk();await flags('liner-request');await press('#close');await tick(12);
   await walk('D',55);await move('W',11,null,true);assert.match(await prompt(),/Watch/);await talk();await tick(10);await stop('tv','Leave the TV');await tick(142);
   await stop('film','Leave the TV');await talk();await tick(55);
   await walk('D',111);await stop('poet','Talk to Tove');await talk();await line('poem');await tick(70);await stop('verse','');await tick(368);await talk();await line('see my window');await tick(94);await stop('greeting-back','');
   await walk('A',39);await walk('S',132);await move('D',40);await stop('window','Talk to Milo');await talk();await line('first landing');await tick(44);await stop('pilot','');await tick(85);await stop('moon-glance','');await tick(193);await talk();await line('Second landing');await tick(51);await stop('pilot-back','');
   await walk('W',81);await page.evaluate(()=>test($('#conversation').hidden,'walked away from Milo'));await walk('A',139);await walk('S',19);await walk('A',246);await stop('homeward');if(audible)await press('#sound');
 }
 if(!section||section==='mail'){
   await go('liner');if(!(await has('liner-blade')))await talk();
   const soundOn=await page.locator('#sound').getAttribute('aria-pressed')==='true';
   if(soundOn)await press('#sound');
   await walk('W',138);await stop('sorting','Play parcel toss with Latch');await talk();await tick(25);
   await talk();await tick(62);await stop('miss');assert.match(await prompt(),/0.3/);await line('turn green');
   for(let i=0;i<3;i++){
     await page.evaluate(()=>{for(let i=0;i<460&&!prompted().includes('now');i++)tick(1,1000/60);test(prompted().includes('now'),'catch')});
     await talk();await tick(35);if(!i)await stop('throw')
   }
   await tick(129);await flags('liner-magnet');await stop('won');
   await walk('W',37);await stop('small','Rebuild the mail plane');await talk();await tick(107);await stop('built');await flags('liner-rebuilt');
   await talk();await tick(83);await stop('wings');await walk('W',54);await walk('A',10);await stop('zip','Talk to Zip');await tick(289);await stop('zip-waits','Talk to Zip');
   await talk();await line('lunch');await tick(53);await stop('zip-speaks','');
   await tick(186);await stop('zip-again','Talk to Zip');await talk();await line('soup');await tick(65);await stop('zip-soup','');
   await walk('D',10);await walk('W',18);await look(1122,0);await tick(86);await stop('zip-turned','Talk to Zip');await talk();await tick(52);await stop('zip-lift','');await look(-1122,0);await walk('W',259);await stop('lift-base','Ride up to the bridge');await talk();await tick(77);await stop('lift-half');
   await tick(94);await stop('above','Ride down to the hangar');
   await walk('W',100);await stop('radio','Tune the radio');
   // With the sound off, the dialogue and simulation share a clock.
   // The live bridge reel checks the same beats against the MP3s.
   const officer=async(code,back,name,lineText,label)=>{
     await walk(code,76);if(name==='Emil')await walk('W',47);
     await stop(label+'-desk','Talk to '+name);await talk();await line(lineText);await tick(43);await stop(label,'');
     if(label==='window-seat'||label==='dad'){
       await tick(label==='window-seat'?118:57);await stop(label+'-gesture','')
     }
     if(name==='Emil')await walk('S',47);
     await walk(back,76);
     assert(await page.locator('#subtitles').isHidden(),'walking away ends '+name+'’s line')
   };
   await officer('A','D','Nessa','playing tonight','nessa');
   await talk();await flags('liner-radio');await tick(76);await stop('broadcast','Switch off the radio');
   await officer('A','D','Nessa','little tap','dad');
   await walk('W',86);await stop('chart','Read the star chart');
   await officer('D','A','Emil','drawing','emil');
   await talk();await flags('liner-sky');await tick(49);await stop('sketch','Step back');
   await officer('D','A','Emil','wave at eight','window-seat');
   if(soundOn)await press('#sound');
   await walk('S',172);await stop('leaving','Ride down to the hangar');await talk();await tick(173);
   await walk('W',505);await stop('hangar');
   const before=await prompt();assert.equal(await has('liner-flight'),false);
   await hot('shuttle');await tick(354);await stop('aster-in-flight','End flight');
   await talk();await tick(29);await stop('early-return');
   assert.equal(await has('liner-flight'),false);assert.equal(await prompt(),before);
   await hot('shuttle');await tick(210);await stop('04');await move('A',61);await tick(179);await stop('rings');
   await tick(252);await stop('exterior','End flight');await tick(224);await stop('landing');
   await tick(267);await stop('parked');await flags('liner-flight');
 }
 if(!section||section==='post'){
   await go('liner');if(!(await has('liner-blade')))await talk();
   await walk('S',274);await stop('letter','Open the returned letter');await talk();await flags('liner-post');await press('#close');
   await walk('S',43);await stop('seal','Open the seal');await talk();await tick(72);await flags('liner-garden');
   await stop('orchard-open');await move('S',95);await stop('orchard-aisle');await walk('S',78);
   await stop('nursery','Check the seed library');
   await look(1122,0);await stop('library');await hot('view');await tick(104);await stop('packet');await look(395,40);await stop('crop');
   await look(-395,-40);await talk();await flags('liner-seeds');await press('#close');await tick(28);await stop('pack');
   await hot('view');await look(-1122,0);
   await walk('W',496);await stop('deck');
   await begin();await go('liner');await flags('liner-seeds','liner-garden');
   await hot('seeds');assert.match(await page.locator('#book').innerText(),/upside down/);await press('#close');
   await look(1122);await walk('W',530);await stop('seed-return','Read the seed packet');await flags('liner-seeds');
 }
 if(!section||section==='storm'){
   await go('cantina');await walk('W',30);await walk('D',36);await walk('W',45);await stop('drummer','Ask the drummer about Gale');await talk();await reply();
   await stop('night','Challenge the night shift');await talk();await move('W',33);await stop('sentries');
   for(let i=0;i<30&&!(await has('liner-watch'));i++)await swing();
   await flags('liner-watch');await tick(139);await stop('storm');await tick(21);await stop('channel');await press('#switch');await tick(9);await stop('checkpoint','Challenge Gale');
   await talk();await move('W',33);
   await page.evaluate(()=>{for(let n=0;n<2700&&!$('#loss');n++)tick(1,1000/60);
     test($('#loss strong')?.textContent==='Wasted','Bay 02 loss')});
   await tick(51);await stop('loss');await tick(132);await stop('retry','Challenge Gale');await flags('liner-watch');
   assert(!(await has('liner-storm')));await talk();await move('W',33);
   let clash=0,wave=false;
   for(let i=0;i<83&&!(await has('liner-storm'));i++){
     if(await page.locator('.bind').isVisible()){
       if(!clash)await stop('bind');
       if(clash===3)await stop('counter');
       clash++;await press('.bind');await tick(17)
     }else if(!wave&&await page.locator('.weatherWatch small').textContent()==='Jump over the violet wave'){
       wave=true;await tick(92);await stop('wave')
     }else await swing()
   }
   assert(wave);assert.equal(clash,6);await flags('liner-storm');await tick(17);await stop('cloud','Replay the night shift');
   await press('#exit');await wait('dunes');await go('liner');await flags('liner-storm','liner-watch');await stop('reward');
   if(!section){
     await walk('S',192);await walk('D',231);await walk('W',60);
     await stop('reply','Read the band’s reply');await talk();
     assert.match(await page.locator('#book').innerText(),/lullaby/);await press('#close');
     await walk('S',60);await walk('A',231);await walk('W',192);
     await press('#exit');await wait('dunes');await flags('liner-storm','liner-watch','liner-blade','liner-pip','liner-pin','liner-dishes','liner-tab','liner-request','liner-flight','liner-post');
     await stop('back-home')
   }
 }
 assert.deepEqual(errors,[]);await page.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 const section=process.argv.find(v=>v.startsWith('--section='))?.slice(10);
 try{for(const touch of process.argv.includes('--desk')?[false]:process.argv.includes('--touch')?[true]:[false,true]){
   await journey(browser,touch,section);
   if(!section)await journey(browser,touch,'floor')
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
