// Build first, then run node production/sirocco.cjs [capture directory].
// --returns reloads the file three times after tea. --web-returns repeats
// that test against the local web build, intercepting every request.
// Drive the shipped single file at a 60 Hz simulation step. The smoke
// harness skips rasterisation between stops. Use live play for timing.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const setup=require('../roam/smoke.cjs');
const web=process.argv.includes('--web-returns'),repeat=web||process.argv.includes('--returns');
const url=web?'https://elsewhere.test/elsewhere':pathToFileURL(process.env.EW_GAME||path.resolve(__dirname,'../roam/index.html')).href;
const folder=process.argv[2];
if(folder)fs.mkdirSync(folder,{recursive:true});
async function journey(browser,touch){
 const page=await browser.newPage({offline:!web,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
   viewport:touch?{width:390,height:844}:{width:1280,height:720},reducedMotion:process.argv.includes('--reduce')?'reduce':'no-preference'});
 const cd=await page.context().newCDPSession(page),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,400))});
 await page.addInitScript(setup);
 if(web){
   const dist=path.resolve(__dirname,'../dist'),origin=new URL(url).origin;
   await page.route('**/*',route=>{
     const request=route.request(),resource=new URL(request.url());
     if(resource.origin!==origin||request.method()!=='GET')return route.abort();
     const name=resource.pathname==='/elsewhere'?'elsewhere.html':decodeURIComponent(resource.pathname.slice(1));
     const file=path.resolve(dist,name);
     if(!file.startsWith(dist+path.sep)||!fs.existsSync(file))return route.abort();
     return route.fulfill({path:file})
   })
 }
 if(process.argv.includes('--direct'))await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,original=gl.getExtension;
   gl.getExtension=function(name){return name==='EXT_color_buffer_float'?null:original.call(this,name)}
 });
 if(['--flats','--quarry','--shoulder','--sentries'].some(flag=>process.argv.includes(flag)))await page.addInitScript(()=>{
   // Observe the matrix given to the actual world shaders. The resolve
   // pass has an orthographic camera at the origin.
   const gl=WebGL2RenderingContext.prototype,view=new WeakSet();
   const location=gl.getUniformLocation,write=gl.uniformMatrix4fv;
   gl.getUniformLocation=function(p,name){
     const key=location.call(this,p,name);
     if(key&&name==='viewMatrix')view.add(key);
     return key
   };
   gl.uniformMatrix4fv=function(key,transpose,m,...rest){
     if(view.has(key)&&Math.hypot(m[12],m[13],m[14])>30){
       window.eye=[Math.atan2(m[2],m[10]),Math.asin(-m[6])];
       if(window.track)window.lens=[0,1,2].map(i=>-m[i*4]*m[12]-m[i*4+1]*m[13]-m[i*4+2]*m[14])
     }
     return write.call(this,key,transpose,m,...rest)
   }
 });
 // Seed only the first document. Recreating a missing Guest save on
 // reload would hide whether the browser kept the original storage.
 const seed=await page.addInitScript(()=>{
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz']));
   localStorage.setItem('km.captions','on')
 });
 await page.addInitScript(()=>{
   let seed=7647;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 });
 if(process.argv.includes('--people')||process.argv.includes('--mounted')||process.argv.includes('--market'))await page.addInitScript(()=>localStorage.setItem('km.mute','yes'));
 if(process.argv.includes('--light'))await page.addInitScript(()=>localStorage.setItem('km.camera.v1','{"amount":0.4}'));
 if(process.argv.includes('--steady'))await page.addInitScript(()=>localStorage.setItem('km.camera.v1','{"amount":0}'));
 const tick=n=>page.evaluate(n=>tick(n,1000/60),n);
 const press=async selector=>{
   if(!touch)return page.evaluate(s=>click(s),selector);
   const b=await page.locator(selector).boundingBox();assert(b,selector);
   await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 };
 const move=async (code,n,until)=>{
   const play=k=>page.evaluate(([k,n,until])=>{
     if(k)key(k);
     for(let i=0;i<n;i++){
       if(until&&(at()===until||$('#skip-trip')?.hidden===false))break;
       tick(1,1000/60);
       if(window.track)track.push(lens)
     }
     if(k)key(k,false)
   },[k,n,until]);
   if(!touch)return play('Key'+code);
   const b=await page.locator('#joystick').boundingBox();assert(b,'stick');
   const x=b.x+b.width/2+(code==='D'?34:code==='A'?-34:0);
   const y=b.y+b.height/2+(code==='W'?-34:code==='S'?34:0);
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await play(null);
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 };
 async function stop(label,expected){
   assert.deepEqual(errors,[],label);
   await page.evaluate(q=>{
     drawNow=true;tick(1,1000/60);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'WebGL context');
     if(q!=null)test(prompted()===q,'expected '+q+', saw '+prompted());
     if(q==='')test($('#interact').hidden,'competing prompt')
   },expected);
   if(folder){
     await page.waitForTimeout(100);
     await page.screenshot({path:path.join(folder,(touch?'touch-':'desktop-')+label+'.jpg'),quality:95})
   }
   assert.deepEqual(errors,[],label)
 }
 // Check storage across a real reload before the player can change it.
 // "Talk to Ama" is the same prompt before *and* after the errand.
 const save=()=>page.evaluate(()=>({story:found(),cup:localStorage.getItem('km.ama.cup')}));
 async function begin(){
   if(page.url()===url){
     const previous=await save();
     await page.reload();
     assert.deepEqual(await save(),previous,'story and tea on reload')
   }else{
     await page.goto(url);
     await seed.dispose()
   }
   if(web)await page.locator('#world canvas').waitFor({state:'attached',timeout:6000});
   await tick(3);await press('#start');await tick(2);
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(44)
 }
 async function reset(){
   if(touch){await press('#map');await press('#rescue')}
   else await page.keyboard.press('r');
   await tick(5)
 }
 async function road(turn,n){
   await reset();await move(turn<0?'A':'D',Math.abs(turn));await tick(44);
   await move('W',n);await press('#switch');await tick(29)
 }
 const talk=async()=>{await press('#interact');await tick(3)};
 const reply=async()=>{
   // The reply delay starts when a recording decodes, including after a
   // cold load. Advance the simulation while letting Web Audio finish.
   await page.waitForFunction(()=>{
     if($('#reply').disabled)tick(3,1000/60);
     return !$('#reply').hidden&&!$('#reply').disabled
   },null,{polling:30,timeout:4800});
   await press('#reply');await tick(3)
 };
 const line=text=>page.evaluate(text=>test($('#subtitles span').textContent.includes(text),text+' / '+$('#subtitles').textContent),text);
 if(process.argv.includes('--people')||process.argv.includes('--market')||process.argv.includes('--interrupt')){
   // Take each route from the ridge. The two walkers stop at different
   // points on their rounds as the player approaches.
   const approach=async(turn,n,...moves)=>{
     await begin();await road(turn,n);
     for(const [k,frames] of moves){await move(k,frames);await tick(16)}
   };
   const speak=async(name,words,frame,tag)=>{
     assert.equal(await page.evaluate(()=>prompted()),'Talk to '+name,tag);
     await talk();await line(words);await tick(frame);await stop(tag,'')
   };
   const finish=async()=>{await tick(550);await page.evaluate(()=>test($('#conversation').hidden,'line ended'))};
   if(process.argv.includes('--interrupt')){
     const roundTrip=async label=>{
       await press('#launch');await tick(23);
       await page.evaluate(()=>test($('#stage').classList.contains('airborne')&&$('#conversation').hidden,'free flight camera'));
       await press('#launch');await tick(39);
       await page.evaluate(()=>test(!$('#stage').classList.contains('airborne')&&!$('#radar').hidden&&$('#switch span').textContent==='Ride skiff','back on foot'));
       await stop('return-'+label)
     };
     await approach(0,533,['D',29],['W',83],['D',35]);
     await page.evaluate(()=>{
       const start=AudioBufferSourceNode.prototype.start;
       AudioBufferSourceNode.prototype.start=function(...args){
         if(this.buffer?.duration>3&&$('#subtitles b').textContent==='Rook'){
           const began=this.context.currentTime;
           window.untilEnd=()=>this.buffer.duration-(this.context.currentTime-began)
         }
         return start.apply(this,args)
       }
     });
     await speak('Rook','customs',16,'ask');
     await page.waitForFunction(()=>window.untilEnd?.()<1,null,{polling:20,timeout:7600});
     await reply();await tick(9);
     await page.evaluate(()=>{
       test(untilEnd()>0,'clicked before the end of the take');
       test($('#conversation').hidden,'no subtitle during the answer');
       test(localStorage.getItem('km.rook.crate')==='1','accepted offer')
     });
     await roundTrip('knock');
     await stop('rook-landed','Talk to Rook');
     await talk();await line('eaten');await press('#later');
     await approach(49,421);
     await talk();await tick(13);await roundTrip('flask');
     await stop('pump-landed','Fill the blue flask');
     // Keep the same save through the pickup and the interrupted return.
     await talk();await tick(110);await talk();await press('#book .action');await tick(15);
     for(const cut of ['flight','rescue']){
       if(cut==='rescue')await page.evaluate(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(found().filter(k=>k!=='water-run'))));
       await approach(-22,565);await stop('cup-'+cut,'Give Ama her flask');
       await talk();await tick(26);await reply();await tick(39);
       if(cut==='flight')await roundTrip('cup');
       else{await reset();await tick(12);await stop('reset')}
       await page.evaluate(()=>test(found().includes('water-run')&&!$('#radar').hidden,'delivery and control survived'));
       if(cut==='flight'){
         await stop('cup-landed','Take the tea');
         await talk();await tick(36);await reset();
         await page.evaluate(()=>test(localStorage.getItem('km.ama.cup')==='full','rescue before drinking'));
         await approach(-22,565);await stop('still-full','Take the tea');
         await talk();await tick(119);await roundTrip('sip');
         await stop('empty','Talk to Ama');
         await page.evaluate(()=>test(localStorage.getItem('km.ama.cup')==='empty','flight after drinking'))
       }
     }
     await page.close();console.log('PASS',touch?'touch':'desktop','late spoken reply, aborted flights and rescue');return
   }
   if(process.argv.includes('--market')){
     // Let each muted line end before declining. Only taking the offer
     // should affect the next conversation.
     const decline=async words=>{
       await talk();await line(words);await tick(400);
       await press('#later');await tick(12)
     };
     await approach(-1,545);await decline('half price');await speak('Vell','half price',111,'fruit');await reply();
     await approach(0,480,['D',94]);await decline('a map');await speak('Taro','a map',88,'chart');
     await tick(63);await stop('blink','');await tick(16);await stop('after','');
     await approach(0,533,['D',29],['W',83],['D',35]);
     await decline('customs');await speak('Rook','customs',58,'cap');await tick(56);await stop('listening','');await reply();
     await tick(17);await stop('rattle','');await tick(32);await stop('knock','');
     await page.evaluate(()=>test($('#toast').hidden&&$('#radar').hidden,'clear view of the answer from the crate'));
     await tick(150);await speak('Rook','eaten',68,'hungry');
     await page.close();console.log('PASS',touch?'touch':'desktop','market close-ups');return
   }
   await approach(-22,565,['A',26]);
   await speak('Stilgar','at dawn',113,'sand');
   await page.keyboard.press('e');await tick(5);await line('at dawn');
   await move('S',87);await tick(24);
   await page.evaluate(()=>test($('#conversation').hidden,'walk away ends the line'));
   await approach(48,449);
   await speak('Rafi','windmill',136,'well');await press('#later');await tick(3);
   await approach(46,467);
   await speak('Nim','washing',165,'washing');await finish();
   await speak('Nim','socks',81,'socks');
   await approach(-21,521);
   await speak('Tali','one small parcel',89,'post');
   await approach(0,480,['D',94]);
   await speak('Taro','a map',151,'map');await reply();await tick(94);
   await speak('Taro','There goes',132,'wind');await press('#later');
   await approach(0,533,['D',50]);
   await speak('Oren','window seat',61,'window');
   await approach(0,533,['D',29],['W',83],['D',35]);
   await speak('Rook','customs',134,'socks-crate');await reply();await tick(40);await stop('visitor','');
   await page.keyboard.press('e');await tick(45);
   await page.evaluate(()=>test($('#conversation').hidden&&$('#interact').hidden,'passenger is still listening'));
   await tick(119);
   await page.evaluate(()=>test(at()==='dunes'&&$('#skip-trip').hidden,'knocking did not board'));
   await speak('Rook','eaten',79,'hungry');await press('#later');
   // Seed the recorded events only. The ordinary flask trip below earns
   // these on its own. This run checks callbacks in either visit order.
   await page.evaluate(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify([...found(),'sand-song','water-run','water-flask','liner-blade'])));
   await approach(-22,565,['A',26]);
   await speak('Stilgar','humming',105,'song');
   await approach(-22,565,['S',39],['D',42]);
   await speak('Rafi','lecture',31,'interrupted');
   await page.keyboard.press('Escape');await tick(18);
   await speak('Rafi','lecture',99,'lecture');await finish();
   await speak('Rafi','my belt',154,'belt');
   await approach(-21,521);
   await speak('Tali','my post',143,'returned');
   await approach(-1,563);
   await speak('Nila','as water',145,'water');
   console.log('PASS',touch?'touch':'desktop','two settlements, market and station return');
   await page.close();return
 }
 if(process.argv.includes('--flats')){
   const observe=()=>page.evaluate(()=>eye);
   const view=async(dx,dy=0)=>require('./turn.cjs')({p:page,c:cd,touch,nap:async()=>{}})(dx,dy);
   const call=async(wall,walk)=>{
     await begin();await reset();await move('A',wall?25:27);await tick(44);await move('W',wall?385:366);await tick(59);
     if(walk){await press('#switch');await tick(8)}
     if(wall){await view(walk?87:95);await tick(13)}
     const tag=(wall?'cliff':'flat')+(walk?'-foot':'-ride');
     await stop(tag,'Call the worm');
     const face=await observe();
     await talk();await tick(4);
     if(wall){await press('#switch');await tick(5);await press('#switch')}
     await tick(wall?7:12);
     await page.evaluate(()=>test(!found().includes('sand-song')||sessionStorage.song,'no song before the sound'));
     await tick(104);await stop(tag+'-out');
     await page.evaluate(()=>{test(found().includes('sand-song'),'breach saved');sessionStorage.song='yes'});
     if(!wall&&!walk)await page.evaluate(()=>test($('#toast').checkVisibility({visibilityProperty:true})&&$('#toast').textContent.includes('sand sing'),'visible song'));
     await tick(96);await stop(tag+'-air');
     const air=await observe();
     await view(0,66);await tick(8);
     const held=await observe();
     assert.ok(held[1]<air[1]-.13,'vertical drag');
     assert.ok(Math.abs(held[0]-air[0])<.032,'yaw preserved on vertical drag');
     await tick(45);const end=await observe();
     assert.ok(Math.abs(end[0]-held[0])<.02,'manual view held');
     console.log(tag,[face,air,held].map(p=>p.map(x=>+x.toFixed(2))))
   };
   await begin();await reset();await move('A',27);await tick(44);await move('W',366);await tick(59);
   await talk();await tick(39);await reset();
   await page.evaluate(()=>test(!found().includes('sand-song'),'rescue before the breach keeps the song available'));
   await call(false,false);
   await reset();await press('#bag');await press('[data-item=song]');await press('.inspect .action');await tick(13);
   await page.evaluate(()=>test(!$('#book').open,'Listen returns to play'));
   await call(true,true);await call(true,false);await call(false,true);
   await begin();await road(-22,565);await move('A',26);await tick(23);
   await talk();await line('humming');await tick(32);await stop('remembered','');
   await page.close();console.log('PASS',touch?'touch':'desktop','Singing Flats, manual view, Listen and Stilgar');return
 }
 if(process.argv.includes('--mounted')){
   const ride=async(turn,n)=>{
     await reset();await move(turn<0?'A':'D',Math.abs(turn));await tick(44);
     await move('W',n-11);await tick(21)
   };
   await begin();
   await ride(-22,565);await stop('mounted','Talk to Ama');
   await talk();await page.keyboard.press('e');await tick(2);await line('last winter');
   await page.evaluate(()=>test(!found().includes('water-errand')&&!$('#reply').hidden,'accidental double tap'));
   await tick(100);await stop('listen','');await press('#later');await tick(15);
   await stop('declined','Talk to Ama');
   await talk();await tick(44);await reply();
   await ride(49,421);await stop('pump','Fill the blue flask');
   await talk();await tick(4);await page.keyboard.press('e');await tick(9);
   await stop('tap','');
   await move('S',87);await tick(35);await stop('away');
   await page.evaluate(()=>test(!found().includes('water-flask'),'must collect in person'));
   await ride(49,421);await stop('waiting','Take the blue flask');
   await talk();await press('#book .action');await tick(21);
   await stop('saddle');
   await ride(48,460);await stop('flask-rafi','Talk to Rafi');
   await talk();await line('which ten');await tick(54);await stop('which-ten','');
   await press('#later');await tick(5);
   await ride(-22,565);await stop('back','Give Ama her flask');
   await talk();await tick(40);await press('#later');await tick(12);
   await page.evaluate(()=>test(!found().includes('water-run')&&prompted().includes('Give Ama'),'decline and retry'));
   await talk();await tick(106);await stop('invitation','');await reply();await tick(82);
   await stop('mint','');
   await page.evaluate(()=>{
     test(found().includes('water-run')&&localStorage.getItem('km.ama.cup')==='full','served once');
     test(!$('#toast').innerText.includes('mint tea'),'no early reward over the pour')
   });
   await tick(144);await stop('fresh','Take the tea');
   await talk();await tick(57);await move('S',129);await tick(46);
   await page.evaluate(()=>test($('#conversation').hidden&&localStorage.getItem('km.ama.cup')==='full','ride away with cup still full'));
   await begin();await ride(-22,565);await stop('saved-cup','Take the tea');
   await talk();await tick(143);await page.keyboard.press('e');await tick(113);await stop('finished','Talk to Ama');
   await talk();await line('left the leaves');await tick(60);await stop('leaves','');
   await road(-22,565);
   await move('S',39);await move('D',42);await tick(21);
   await talk();await line('lecture');await tick(60);await stop('rafi','');
   await page.close();console.log('PASS',touch?'touch':'desktop','mounted delivery, interrupted pickup, reload and return');return
 }
 const turnAtDoor=require('./turn.cjs')({p:page,c:cd,touch,nap:async()=>{}});
 const step=async(code,frames)=>{await move(code,frames);await tick(29)};
 const enterBed=async()=>{
   await turnAtDoor(180);await step('D',35);await step('W',112)
 };
 async function panPast(name,frames,key='D'){
   await page.evaluate(()=>{drawNow=true;window.track=[]});
   await move(key,frames);
   const jump=await page.evaluate(()=>{
     drawNow=false;
     const points=track;window.track=null;
     test(points.length>60&&points[0]?.length===3,'read the camera matrix during the whole walk');
     return Math.max(...points.slice(1).map((v,i)=>Math.hypot(...v.map((x,j)=>x-points[i][j]))))
   });
   console.log('Passing '+name+', largest camera step',jump.toFixed(3),'m');
   assert.ok(jump<.24,'A passer-by should not pull the camera to the player')
 }
 if(process.argv.includes('--sentries')){
   await begin();await road(0,470);await tick(33);await step('A',160);
   await stop('approach','Talk to the lookout');
   await panPast('the moving patrol',153,'A');await tick(31);
   await stop('clear');await turnAtDoor(371);await tick(30);await stop('patrol');
   await page.close();console.log('PASS',touch?'touch':'desktop','past the west patrol');return
 }
 if(process.argv.includes('--shoulder')){
   await begin();await road(0,533);
   await step('W',touch?9:24);await turnAtDoor(-628);await tick(32);await stop('back-to-ramp');
   await panPast('Nila',71);await tick(28);
   if(touch)await step('S',15);
   await turnAtDoor(363);await tick(28);await stop('fruit-stall','Talk to Vell');
   await page.close();console.log('PASS',touch?'touch':'desktop','across the apron');return
 }
 if(process.argv.includes('--quarry')){
   await begin();await reset();await turnAtDoor(-194);await tick(22);
   await stop('ridge');await move('W',388);await stop('buttress');
   await move('W',174);await press('#switch');await tick(39);await stop('tea');
   await turnAtDoor(179);await tick(14);await move('S',54);
   await panPast('Tali',219);
   await tick(20);await stop('fan');
   await step('W',67);await stop('heel');
   await step('W',56);await stop('crag');
   await turnAtDoor(0,226);await tick(24);await stop('boots');
   await turnAtDoor(-327,-245);await tick(25);await stop('village');
   await turnAtDoor(-279,21);await tick(26);await stop('outlook');
   await turnAtDoor(-563);await tick(29);await stop('strata');
   await step('S',73);await stop('path');
   await page.close();console.log('PASS',touch?'touch':'desktop','ridge, boots, both ways round the east buttress');return
 }
 if(process.argv.includes('--mint')){
   const watered=()=>page.evaluate(()=>found().includes('mint-watered'));
   await begin();await road(-22,565);await enterBed();await stop('dry','Check the mint');
   await talk();await tick(53);await stop('before-water','');
   assert.ok(!await watered());
   // The other lock has the same space under the lintel and faces south.
   await road(49,421);await turnAtDoor(227);await step('S',39);await step('A',113);
   await step('W',129);await stop('cistern');
   await turnAtDoor(-314,134);await tick(21);await stop('gauge');
   await turnAtDoor(-314,-46);await tick(21);await stop('leaving-saltwell')
 }
 await begin();
 await stop('ridge');
 if(touch)await page.evaluate(()=>{
   const b=$('#radar').getBoundingClientRect();
   test(b.top>innerHeight*.4&&b.bottom<$('#joystick').getBoundingClientRect().top,'clear sky and stick')
 });
 await road(-22,565);await stop('ask','Talk to Ama');
 await talk();await line('last winter');await tick(61);await stop('ama','');await reply();
 await page.evaluate(()=>test(found().includes('water-errand'),'errand saved'));
 await road(49,421);await stop('collector','Fill the blue flask');
 await talk();await tick(40);await stop('stream');
 await page.evaluate(()=>test(!found().includes('water-flask'),'filling takes time'));
 await tick(61);await stop('filled','Take the blue flask');
 await talk();await press('#book .action');await tick(18);
 await stop('carry');await page.evaluate(()=>test(found().includes('water-flask'),'kept flask'));
 await begin();await road(-22,565);await stop('return','Give Ama her flask');
 await talk();await line('take your tea');await tick(48);await reply();await tick(47);
 await stop('lift','');await page.keyboard.press('e');await tick(49);
 await stop('tea','');await tick(139);await stop('rest','Take the tea');
 await page.evaluate(()=>{
   test(found().includes('water-run')&&localStorage.getItem('km.ama.cup')==='full','tea saved');
   test($('#stage').classList.contains('at-table')&&$('#radar').hidden,'cup stays in view until pickup')
 });
 await talk();await tick(52);await stop('drink','');
 if(!process.argv.includes('--reduce'))await page.evaluate(()=>test(localStorage.getItem('km.ama.cup')==='full','lifting the cup'));
 await tick(64);await stop('note','');
 await page.evaluate(()=>test(localStorage.getItem('km.ama.cup')==='empty','drank the tea'));
 await tick(132);await stop('aside','Talk to Ama');
 await page.evaluate(()=>test(!$('#stage').classList.contains('at-table')&&!$('#radar').hidden,'returned to walking view'));
 if(process.argv.includes('--mint')){
   const saved=()=>page.evaluate(()=>found().filter(id=>id==='mint-watered').length);
   await enterBed();await stop('irrigate','Water the mint');
   if(!process.argv.includes('--reduce')){
     await talk();await tick(16);await reset();await tick(17);
     assert.equal(await saved(),0);
     await road(-22,565);await enterBed();await stop('still-dry','Water the mint')
   }
   if(touch&&!process.argv.includes('--reduce')){
     const box=await page.locator('#interact').boundingBox();
     const tap={x:box.x+box.width/2,y:box.y+box.height/2,id:25},pan={x:290,y:391,id:14};
     const send=(type,...touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
     await send('touchStart',pan);
     await send('touchMove',{...pan,x:284});await tick(2);
     await send('touchStart',{...pan,x:284},tap);
     await send('touchEnd',tap);await tick(2);
     await send('touchMove',{...pan,x:264});await tick(1);
     await send('touchEnd');
     // Radar visibility is refreshed every 92 ms.
     await tick(7);await page.evaluate(()=>test($('#radar').hidden,'the old pan cancelled the watering shot'))
   }else await talk();
   await tick(17);await stop('open-tap','');
   await tick(60);await stop('drops','');assert.equal(await saved(),1);
   await tick(155);await stop('watered','Check the mint');
   await turnAtDoor(-314,159);await tick(25);await stop('tracks');
   await turnAtDoor(-314,-103);await tick(25);await stop('back-to-tea');
   await move('W',60);await tick(25);await stop('out','Talk to Ama');
   await begin();await road(-22,565);await enterBed();
   await stop('kept','Check the mint');await talk();await tick(70);await stop('new-growth','');
   assert.equal(await saved(),1);assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',touch?'touch':'desktop','Saltwell, flask, tea, mint, both turns, return after reload');return
 }
 // Keith just drank the tea. Ama can comment on its strength straight away.
 await talk();await line('left the leaves in');
 for(let i=0;i<(repeat?3:1);i++){
   await begin();await road(-22,565);await stop(i?'visit-'+(i+1):'visit','Talk to Ama');
   await talk();await line('left the leaves in')
 }
 await road(-1,545);await stop('fruit','Talk to Vell');
 await talk();await line('half price');await tick(67);await stop('seller');await reply();await tick(10);
 await talk();await line('refund');
 await road(-1,563);await stop('queue','Talk to Nila');
 await talk();await line('delivering ice');await tick(55);await stop('ice','');
 await page.evaluate(()=>{test(at()==='dunes'&&!$('#stage').classList.contains('taking-off'),'stay beside the ramp');
   for(const key of ['water-run','water-flask','jazz','house'])test(found().filter(s=>s===key).length===1,key)});
 const mode=touch?'390x844 touch':'1280x720 keyboard';
 console.log('PASS',mode,'pump, interrupted errand, tea, return, fruit, queue and existing save');
 if(repeat||process.argv.includes('--cast')){await page.close();return}
 async function settle(place,shot){
   // The map curtain uses wall time. The shuttle and arrivals use game time.
   if(await page.locator('#skip-trip').isVisible())await tick(422);
   await page.waitForTimeout(435);await tick(3);
   if(await page.locator('#arrival button').isVisible())await press('#arrival button');
   await tick(4);assert.equal(await page.evaluate(()=>at()),place,shot);
   await stop(shot)
 }
 for(const [dest,turn,n] of [['valley',-36,1162],['circuit',38,1162],['liner',0,551],['city',5,1690]]){
   await begin();
   const prior=await page.evaluate(()=>found());
   assert.ok(prior.includes('water-run')&&prior.includes('jazz'),dest+' reload '+JSON.stringify(prior));
   if(dest!=='city')await reset();
   if(turn)await move(turn<0?'A':'D',Math.abs(turn));
   await tick(44);await move('W',n);
   assert.equal(await page.evaluate(()=>at()),'dunes',dest+' approach');
   await stop(dest+'-road');
   await move('W',280,dest);await settle(dest,dest+'-in');
   if(dest==='valley')await page.evaluate(()=>{
     test(prompted()!=='Back to Arrakis','exit hidden while looking into Minecraft');
     if(!found().includes('valley-block'))test($('.v-hint').textContent.includes('Yui'),'arrival directions')
   });
   if(dest==='valley'||dest==='city')await move('S',440,'dunes');
   else await press('#exit');
   await settle('dunes',dest+'-out');
   await move('S',240,dest);
   if(dest==='liner'&&await page.locator('#skip-trip').isVisible()){await press('#skip-trip');await tick(4)}
   await settle(dest,dest+'-again');
   const saved=await page.evaluate(()=>found());
   assert.deepEqual(prior.filter(key=>!saved.includes(key)),[],dest+' lost a discovery '+JSON.stringify(saved));
   console.log('PASS',mode,dest,'approach, exit and immediate return')
 }
 assert.deepEqual(errors,[]);
 await page.close()
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{for(const touch of process.argv.includes('--desk')?[false]:[false,true])await journey(browser,touch)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
