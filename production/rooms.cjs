// node production/rooms.cjs output-dir [path/to/standalone.html]
// Scripted inputs for reproducible views. Capture timing with sirocco-reel.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const setup=require('../roam/smoke.cjs');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const [dir,game]=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const stairs=process.argv.includes('--stairs');
const steps=process.argv.includes('--step');
const foyer=process.argv.includes('--foyer');
const coffee=process.argv.includes('--coffee');
const needle=process.argv.includes('--needle');
const portraits=needle||coffee||foyer||stairs||process.argv.includes('--portraits');
if(!dir)throw Error('Supply an output folder');
const url=pathToFileURL(path.resolve(game||__dirname+'/../roam/index.html')).href;
fs.mkdirSync(dir,{recursive:true});
async function run(browser,width,height){
 const touch=width<800||height<460,suffix=height<460?'-landscape':touch?'-touch':'';
 const p=await browser.newPage({offline:true,viewport:{width,height},reducedMotion:portraits?'no-preference':'reduce',hasTouch:touch,isMobile:touch});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/shader error|gl_invalid|framebuffer is incomplete|context lost/i.test(m.text()))errors.push(m.text().slice(0,200))});
 await p.addInitScript(setup);
 await p.addInitScript(()=>{
   let seed=4851;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const advance=window.tick;
   window.tick=(n=1,ms=50)=>advance(ms===50?n*3:n,ms===50?1000/60:ms);
   localStorage.setItem('km.mute','yes');
   if(!localStorage.getItem('km.elsewhere.v1'))localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz','valley-block','altima','liner-blade']));
   window.start=()=>{click('#start');tick(26)};
   window.pc=()=>{tap('KeyI');click('[data-item=computer]');click('.inspect .action');tick(6)};
   window.order=()=>{
     if(at()!=='jazz')mapTo('jazz');
     if(innerWidth<innerHeight)move('L',5);
     move('W',21);move('A',41);tick(3);
     test(prompted().includes('from Ren'),'reach Ren')
   };
   window.pose=()=>{const draw=window.drawNow;window.drawNow=true;tick(1,16.67);window.drawNow=draw};
 });
 async function shot(name,steps){
   await p.evaluate(steps);await p.evaluate(()=>pose());
   assert.deepEqual(errors,[]);
   await p.screenshot({path:path.join(dir,name+suffix+'.jpg'),type:'jpeg',quality:93});
   console.log(width,name,await p.evaluate(()=>at()+' '+prompted()))
 }
 if(process.argv.includes('--fixed'))await p.addInitScript(()=>localStorage.setItem('km.camera.v1','{"amount":0}'));
 if(steps&&process.argv.includes('--afterpost'))await p.addInitScript(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz','valley-block','altima','liner-blade','circuit-box','coordinates'])));
 if(coffee)await p.addInitScript(()=>localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz','altima','phil-spar','phil-coffee'])));
 await p.goto(url);
 if(portraits||steps){
   // The map transition runs on the browser clock. Skip the arrival
   // once the destination has actually taken control.
   const travel=async name=>{
     await p.evaluate(id=>{click('#map');click('[data-go="'+id+'"]')},name);
     await p.waitForFunction(id=>{tick(1,1000/60);return at()===id&&!$('#stage').inert},name,{polling:35,timeout:6000});
     await p.evaluate(async()=>{
       $('#arrival button')?.click();tick(15);
       await Promise.allSettled($('#stage').getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().endTime<850).map(a=>a.finished))
     });
   };
   await p.evaluate(()=>{start();$('#arrival button')?.click();tick(5)});
   if(needle){
     await travel('jazz');
     await p.evaluate(()=>{move('W',26,'Put a record');tap('KeyE')});
     await shot('reach',()=>tick(3,16.67));
     await shot('switch',()=>tick(5,16.67));
     await shot('head',()=>{tick(8,16.67);test($('.pocketKeys').hidden,'before contact')});
     await shot('drop',()=>{tick(6,16.67);test(!$('.pocketKeys').hidden,'needle hit')});
     await shot('spin',()=>tick(24,16.67));
     await shot('up',()=>{tap('KeyE');tick(7,16.67);test($('.pocketKeys').hidden,'needle up')});
     await shot('rest',()=>tick(17,16.67));
     await shot('away',()=>{move('A',5);tick(4)});
     await p.evaluate(()=>{tap('KeyR');tick(6);move('W',26,'Put a record');tap('KeyE');tick(4,16.67);tap('KeyR');tick(22)});
     await shot('reset',()=>test($('.pocketKeys').hidden,'away from the spinning record'));
     await p.close();return
   }
   if(coffee){
     await travel('gym');
     await p.evaluate(()=>{move('A',14,'coffee');test(prompted().includes('coffee'),'prize ready');tap('KeyE');tick(26)});
     await shot('latte',()=>tick(1));
     await shot('squeeze',()=>tick(4));
     await shot('spill',()=>tick(2));
     await shot('lid',()=>{tick(8);test(found().includes('phil-lid'),'lid popped')});
     await shot('landed',()=>tick(15));
     await p.evaluate(()=>{tick(28);move('D',5);move('A',5);test(!prompted().includes('coffee'),'one coffee per save')});
     await p.close();return
   }
   if(steps){
     const foot=process.argv.includes('--foot'),late=process.argv.includes('--afterpost');
     if(foot)await p.evaluate(()=>{tap('KeyF');test($('#switch span').textContent==='Ride skiff','on foot')});
     await travel('house');
     await shot('letter',()=>test(['Check your stamps','Check the route to Alba'].includes(prompted()),'letter'));
     await p.mouse.move(193,156);await p.mouse.down();await p.mouse.move(516,156,{steps:13});await p.mouse.up();
     await shot('hall',()=>tick(6,1000/60));
     await shot('mat',()=>{
       key('KeyW');
       for(let i=0;i<115&&prompted()!=='Step outside';i++)tick(1,1000/60);
       key('KeyW',false);tick(13,1000/60);test(prompted()==='Step outside','walk to door')
     });
     await p.evaluate(()=>{key('KeyE');tick(1,1000/60);key('KeyE',false)});
     if(!process.argv.includes('--fixed')&&portraits){
       for(let k=1;k<=19;k++){
         if(k===5)await p.evaluate(()=>{key('KeyE');key('KeyE',false)});
         if([1,3,5,7,9,12,15,19].includes(k))await shot('step'+k,()=>{
           tick(6,1000/60);test(at()==='house'&&!prompted(),'walking outside')
         });
         else await p.evaluate(()=>tick(7,1000/60))
       }
     }else assert(await p.evaluate(()=>at()==='dunes'||$('#stage').inert),'No camera tour');
     await p.waitForFunction(()=>{tick(1,1000/60);return at()==='dunes'&&!$('#stage').inert},null,{polling:16,timeout:6800});
     await p.evaluate(()=>{$('#arrival button')?.click();tick(12,1000/60)});
     await shot('landing',()=>tick(1,1000/60));
     await p.waitForTimeout(345);await shot('out',()=>tick(24,1000/60));
     assert.equal(await p.locator('#switch span').textContent(),foot?'Ride skiff':'Dismount');
     assert.equal(await p.evaluate(()=>found().includes('coordinates')),late);
     assert.equal(await p.locator('#stage.airborne').count(),0);
     assert.notEqual(await p.evaluate(()=>prompted()),'Go inside');
     if(foot){
       const look=async dx=>{
         const count=Math.ceil(Math.abs(dx)/224);
         for(let i=0;i<count;i++){
           await p.mouse.move(width/2-.5*dx/count,152);await p.mouse.down();
           await p.mouse.move(width/2+.5*dx/count,152,{steps:8});await p.mouse.up();
           await p.evaluate(()=>tick(2,1000/60))
         }
       };
       await look(-410);await shot('north',()=>tick(6));
       await shot('yard',()=>move('W',13));
       await look(-112);await shot('window',()=>{move('W',10);tick(7)});
       await look(-56);await shot('porch',()=>{move('A',8);tick(6)});
       await p.evaluate(()=>move('D',20));
       await p.waitForFunction(()=>{tick(1,1000/60);return at()==='house'&&!$('#stage').inert},null,{polling:16,timeout:5800});
       await p.evaluate(()=>{$('#arrival button')?.click();tick(3)});await p.waitForTimeout(320);
       await shot('return',()=>tick(6));
       assert.equal(await p.evaluate(()=>prompted()),late?'Check the route to Alba':'Check your stamps');
     }
     await p.close();return
   }
   if(foyer){
     const arrive=async id=>{
       await p.waitForFunction(id=>{tick(1,1000/60);return at()===id&&!$('#stage').inert},id,{polling:25,timeout:8500});
       await p.evaluate(()=>{$('#arrival button')?.click();window.drawNow=false})
     };
     const use=()=>p.evaluate(()=>{if(navigator.maxTouchPoints)click('#interact');else tap('KeyE')});
     const steps=async (word,frames)=>{
       let at=0;
       for(const n of frames){
         if(await p.evaluate(()=>$('#stage').inert))break;
         await p.evaluate(n=>tick(n,1000/60),n-at-1);
         await shot(word+n,()=>{});at=n
       }
     };
     await travel('gym');
     await shot('lobby',()=>{});
     await shot('receiving',()=>move('L',25));
     await shot('push',()=>{move('W',4,'Back to');test(prompted()==='Back to Ocean Drive','reach the glass')});
     await use();await steps('leaving',[3,11,18,25,33,42,50]);
     await arrive('city');
     await steps('outside',[1,8,17,25,34,46,56]);
     await shot('ready',()=>{tick(8);test(prompted().includes('Enter Integr8'),'stand outside')});
     // Turn both ways in front of the jamb, then retrace the last step.
     await p.evaluate(()=>key('KeyJ'));await steps('pivot',[9,17,26,34,47,65,74]);
     await p.evaluate(()=>{key('KeyJ',false);move('L',25);tick(16);window.drawNow=true});
     await use();await steps('double',[1,6,13,19,25,32,41,48,55]);
     await arrive('gym');
     await steps('inside',[1,9,16,27,36]);
     await shot('welcome',()=>tick(7));
     await shot('service',()=>{
       move('L',25);tick(4);
       test(!$('#toast').textContent.includes('to the ring')||$('#toast').hidden,'returning to Integr8')
     });
     await shot('right',()=>{move('J',25);move('D',23);move('W',19);tick(5)});
     await shot('return',()=>{move('L',20);tick(5)});
     await travel('city');await travel('gym');
     await p.evaluate(()=>move('S',13));
     await arrive('city');await p.evaluate(()=>tick(36));
     assert.match(await p.evaluate(()=>prompted()),/Enter Integr8/);
     await p.evaluate(()=>key('KeyL'));await steps('toward',[8,19,28,37,48,69,74]);
     await p.evaluate(()=>{key('KeyL',false);tick(22);window.drawNow=true});
     await use();await steps('enter',[1,6,13,19,25,29]);
     await arrive('gym');await shot('back',()=>tick(12));
     assert.deepEqual(errors,[]);
     await p.close();return
   }
   if(stairs&&process.argv.includes('--street')){
     await travel('city');
     await p.evaluate(()=>{
       move('D',32);move('W',innerWidth<innerHeight?19:14);
       test(prompted()==='Go upstairs','reach red doors');tap('KeyE');tick(36);
       window.drawNow=true // let WebGL draw the view from the pavement during travel
     });
     await p.waitForFunction(()=>{tick(1,1000/60);return at()==='jazz'&&!$('#stage').inert},null,{polling:30,timeout:7000});
     await p.evaluate(()=>{window.drawNow=false;$('#arrival button')?.click();tick(15)})
   }else await travel('jazz');
   if(stairs){
     await shot('return',()=>{order();move('L',38);move('W',17);move('D',23);tick(3)});
     await shot('threshold',()=>{move('W',21);test(prompted()==='Go downstairs','reach landing')});
     await shot('latch',()=>{
       if(navigator.maxTouchPoints)click('#interact');else tap('KeyE');
       tick(navigator.maxTouchPoints?10:4,1000/60)
     });
     for(const [label,n] of [['swing',12],['rail',14],['open',12],['step',10],['street',11],['curtain',15],['arch',13],['pier',13]]){
       if(await p.evaluate(()=>at()!=='jazz'||$('#stage').inert))break;
       await p.evaluate(n=>tick(n,1000/60),n);await shot(label,()=>{})
     }
     await p.waitForFunction(()=>{tick(1,1000/60);return at()==='city'&&!$('#stage').inert},null,{polling:20,timeout:6500});
     await shot('homeward',()=>{$('#arrival button')?.click();tick(39)});
     assert.equal(await p.evaluate(()=>prompted()),'Go upstairs');
     await p.evaluate(()=>key('KeyD'));
     for(const i of [1,2,3,4,5,6,7])await shot('walk'+i,()=>tick(1,1000/60));
     await shot('across',()=>{move('D',26);test(prompted()!=='Go upstairs','clear the north leaf')});
     await shot('back',()=>{move('A',31);test(prompted()==='Go upstairs','walk back to Chiefs')});
     await shot('south',()=>{move('A',31);test(prompted()!=='Go upstairs','clear the south leaf')});
     assert.deepEqual(errors,[]);await p.close();return
   }
   await shot('first',()=>{order();tap('KeyE');tick(12)});
   await shot('measure',()=>tick(15));
   await shot('slide',()=>tick(28));
   await shot('glass',()=>tick(5));
   await shot('up',()=>tick(7));
   await shot('miles',()=>{tick(14);test($('#subtitles b').textContent==='Ren quoting Miles Davis','first line')});
   await shot('listen',()=>tick(29));
   await shot('free',()=>{move('L',2);tick(8);test(!prompted().includes('from Ren'),'no double order')});
   await travel('house');await travel('jazz');
   await shot('return',()=>{
     order();tap('KeyE');tick(17);
     test($('#subtitles span').textContent.includes('usual'),'second pour')
   });
   await shot('adams',()=>{tick(69);test($('#subtitles b').textContent==='Ren quoting Douglas Adams','next quote')});
   await travel('gym');
   await shot('steps',()=>{move('W',30,'Spar');test(prompted().includes('Spar'),'reach steps')});
   await shot('ropes',()=>{tap('KeyE');tick(1)});
   await shot('offer',()=>{tick(4);test($('#subtitles span').textContent.includes('Easy'),'invitation')});
   await shot('hands',()=>tick(4));
   await shot('tap',()=>tick(5));
   await shot('pullback',()=>tick(5));
   await shot('ring',()=>{tick(11);test(!$('.round-clock').hidden,'bell on time')});
   await p.evaluate(()=>{
     const boxes=['.round-clock','.round-call','#subtitles'].map(s=>$(s).getBoundingClientRect());
     for(let i=1;i<boxes.length;i++)for(const r of boxes.slice(0,i)){
       const q=boxes[i];
       test(!r.height||!q.height||q.top>=r.bottom||r.top>=q.bottom,'separate the call from the clock and the invitation')
     }
   });
   await shot('second',()=>{
     tick(670);test(prompted().includes('Spar again'),'ready for a second round');
     tap('KeyE');tick(8);test($('#subtitles span').textContent.includes('coffee'),'new offer')
   });
   await shot('ready',()=>{
     tap('KeyR');tick(22);test(!$('.round-clock').hidden,'reset cannot strand Phil in his introduction')
   });
   assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,height,'bar and ring');return
 }

 await shot('three',()=>{start();mapTo('house');test(prompted()==='Check your stamps','three stamps')});
 await p.evaluate(()=>{
   tap('KeyE');test($('#book').open&&!found().includes('coordinates'),'fourth stamp still needed');test(!$('.parcel'),'no early delivery');click('#close')
 });
 await shot('bar',()=>{mapTo('jazz');tick(31)});
 await shot('interrupted',()=>{
   order();tap('KeyE');tick(27);tap('KeyR');tick(85);
   test(!localStorage.getItem('km.chiefs.round'),'no quote spent on interrupted pour')
 });
 await shot('served',()=>{
   order();tap('KeyE');tick(69);
   test($('.renLine figcaption').textContent==='Miles Davis','first drink');
   test($('#subtitles b').textContent==='Ren quoting Miles Davis','source and speaker together');
   test(getComputedStyle($('.renLine')).display==='none','only one credit while muted');
   move('L',1);tick(4);tap('KeyE');tick(5);
   test(!prompted().includes('from Ren')&&!$('#subtitles').hidden,'looking away cannot start a second pour over a quote')
 });
 await p.evaluate(()=>{
   move('D',46);tick(12);
   test($('#subtitles').hidden&&$('.renLine').hidden,'leaving the bar ends the line')
 });
 await shot('keys',()=>{
   tap('KeyR');move('W',26,'Put a record');tap('KeyE');tick(4);test($('.pocketKeys').hidden,'wait for the needle');tick(14);
   const keys=[...document.querySelectorAll('.pocketKeys button')].map(b=>b.getBoundingClientRect());
   const stick=$('#joystick').getBoundingClientRect(),use=$('#interact').getBoundingClientRect();
   const apart=(a,b)=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom;
   test(keys.length===8&&keys.every(r=>r.top===keys[0].top&&r.width>30&&apart(r,use)&&apart(r,stick)),'playable keys')
 });
 await p.evaluate(()=>{tap('KeyE');tick(12);test($('.pocketKeys').hidden,'needle up')});
 await shot('bags',()=>{
   mapTo('gym');move('W',12);move('A',32);move('W',8,'Hit the bag');
   test(prompted()==='Hit the bag','walk to a bag');tap('KeyE');tick(7)
 });
 await shot('turf',()=>{
   tap('KeyR');move('D',27);move('W',46,'Spar');test(prompted().includes('Spar'),'side entrance')
 });
 await shot('round',()=>{
   tap('KeyE');tick(72);test(!$('.round-clock').hidden,'enter from turf');
   tap('KeyG');tick(13);tap('KeyX');tick(8)
 });
 await shot('rematch',()=>{
   tick(651);test(!$('#loss')&&prompted().includes('Spar again'),'second round');
   test(Number(localStorage.getItem('integr8.hits'))>0,'best score')
 });
 await shot('personal-best',()=>{
   const best=Number(localStorage.getItem('integr8.hits'));
   if($('#sound').getAttribute('aria-pressed')==='true')click('#sound');
   tap('KeyR');move('D',27);move('W',46,'Spar');tap('KeyE');tick(43);
   test(!$('#subtitles').hidden&&$('#subtitles span').textContent.includes('coffee'),'the offer survives the walk from the turf');
   for(let i=0;i<50&&$('.round-clock').hidden;i++)tick();tick(608);
   test($('#loss span')?.textContent.includes('had me that time'),'rematch caption matches Phil');
   tick(61);
   test(!found().includes('phil-coffee')&&Number(localStorage.getItem('integr8.hits'))===best,'rematch alone does not win coffee');
   tap('KeyE');tick(44);
   for(let j=0;j<28;j++){tap('KeyG');tick(19)}
   for(let j=0;j<150&&!found().includes('phil-coffee');j++)tick();
   for(let j=0;j<90&&$('#loss');j++)tick();tick(7);
   test(!$('#subtitles').hidden&&$('#subtitles span').textContent==='Latte’s on the counter.','prize survives the move back to the steps');
   test(found().includes('phil-coffee')&&Number(localStorage.getItem('integr8.hits'))>best,'beat personal best');
   move('S',20);move('A',12,'coffee');test(prompted().includes('coffee'),'cup on reception')
 });
 await shot('latte',()=>{
   mapTo('house');mapTo('gym');move('A',14,'coffee');test(prompted().includes('coffee'),'prize kept across visits');
   tap('KeyE');tick(26)
 });
 await shot('lid',()=>{
   tick(14);test(found().includes('phil-lid'),'lid popped')
 });
 await p.evaluate(()=>{
   tick(44);move('D',5);move('A',5);test(!prompted().includes('coffee'),'one coffee per save')
 });
 await shot('garden',()=>{
   mapTo('house');move('W',52,'Water');tap('KeyE');tick(40);
   test(prompted().includes('sunflower')&&found().includes('sunflower'),'water the plant')
 });
 await shot('tag',()=>{tap('KeyE');tick(3);test($('#toast').textContent.includes('Building a beautiful garden.'),'garden tag')});
 await shot('updated',()=>{
   localStorage.setItem('km.captions','on');
   if($('#sound').getAttribute('aria-pressed')==='true')click('#sound');
   order();test(prompted()==='Order another from Ren','Ren remembers');tap('KeyE');
   test(!$('#subtitles').hidden&&$('#subtitles span').textContent==='Welcome back. The usual?','greeting on the second visit');tick(69);
   test($('.renLine figcaption').textContent==='Douglas Adams','next quote');
   tap('KeyR');move('D',12);move('W',27,'Read');tap('KeyE');
   test($('#book').textContent.includes('watering'),'changed note');click('#close')
 });
 await shot('writing',()=>{pc();click('[data-route=writing]');test(document.querySelectorAll('.reader a').length>=6,'writing archive')});
 await shot('advice',()=>{
   click('.reader a[href$="essay-on-advice.html"]');
   test($('.reader h1').textContent==='On Advice'&&!$('.reader nav.toc'),'one contents menu');
   test($('.monitor').scrollWidth<=$('.monitor').clientWidth+1,'no overflow')
 });
 await shot('section',()=>{
   click('.toc-fold summary');click('.reader a[href="#the-sampling-problem"]');
   test($('.monitor').scrollTop>100,'contents jump');
   test(!$('.toc-fold').open,'contents collapses')
 });
 const saved=await p.evaluate(()=>{
   const n=$('.monitor');n.scrollTop=n.scrollHeight*.413;
   const pos=n.scrollTop;
   click('#close');
   const key='km.elsewhere.v1';localStorage.setItem(key,JSON.stringify([...found(),'circuit-box']));
   return pos
 });
 await p.reload();
 await shot('four',()=>{start();mapTo('house');test(prompted()==='Read the forwarding notice','four stamps')});
 await shot('desk',()=>{
   move('L',2);move('D',9);move('W',44);move('L',13);tick(10);test(prompted().includes('computer'),'walk to desk')
 });
 await shot('resume',()=>{tap('KeyE');tick(6);test($('.reader .essay-title')?.textContent==='On Advice','return to the essay')});
 const actual=await p.evaluate(()=>$('.monitor').scrollTop);
 assert.ok(Math.abs(actual-saved)<4,'resume at '+saved+', got '+actual);
 await p.evaluate(()=>{
   click('.shelf');click('.reader a[href$="essay-on-advice.html"]');
   click('.reader a[href="#fn-1"]');const y=$('.monitor').scrollTop;
   click('.fn-n');test($('.monitor').scrollTop<y,'footnote returns to article');
   click('[data-route=gallery]');
   if(!$('.monitor iframe')){
     const prints=document.querySelectorAll('.prints button');
     test(prints.length===15,'offline photographs');
     prints[2].click();prints[4].click();
     test(prints[4].getAttribute('aria-expanded')==='true'&&prints[2].getAttribute('aria-expanded')==='false','one print open');
     prints[4].click()
   }
   click('[data-route=letters]');test($('.monitor iframe')||$('.reader')?.textContent.trim(),'letters available');
   click('#close');mapTo('jazz');mapTo('house');tap('KeyE');
   test(found().includes('coordinates')&&!found().includes('answer'),'address without answer');
   click('#close');test(found().includes('sunflower')&&found().includes('phil-spar'),'visits remembered')
 });
 await p.evaluate(()=>{
   mapTo('dunes');tap('KeyT');
   for(let i=0;i<550&&prompted()!=='Land on Alba';i++)tick();
   tap('KeyE');tick(65);move('W',96,'Pick up the paper');tap('KeyE');
   test($('.answer [aria-label="42"]'),'delivery intact');
   click('#close');tick(2);test(found().includes('ren-call'),'callback')
 });
 await shot('refill',()=>{
   order();test(prompted()==='Order another from Ren','return to the bar');
   test(!localStorage.getItem('km.chiefs.refill'),'melted ice');
   if($('#sound').getAttribute('aria-pressed')==='false')click('#sound');
   const get=window.fetch;
   window.fetch=async(...args)=>{
     if(String(args[0]).startsWith('data:audio'))await new Promise(done=>setTimeout(done,480));
     return get(...args)
   };
   tap('KeyE');tick(70);test(localStorage.getItem('km.chiefs.refill')==='1','fresh ice');
   test($('#subtitles span').textContent==='Welcome back. The usual?','a late greeting finishes after the pour')
 });
 if(touch){
   await p.waitForTimeout(620);
   await p.evaluate(()=>{
     click('#sound');tick(6);
     test($('#subtitles span').textContent==='Welcome back. The usual?','muting keeps the rest of the greeting')
   })
 }
 await p.waitForFunction(()=>{
   tick(2);
   return $('#subtitles b').textContent==='Ren quoting Oscar Wilde'&&!$('#subtitles').hidden
 },null,{polling:80,timeout:8300});
 await p.reload();
 await p.evaluate(()=>{
   $('#traveller').value='Other reader';click('#start');click('#stay');tick(5);tap('KeyP');
   test(!$('.stamped')&&!$('[data-job=answer]'),'new player has no stamps');click('#close');
   test(localStorage.getItem('km.elsewhere.bookmark')&&!localStorage.getItem('km.player.1.km.elsewhere.bookmark'),'separate reading history')
 });
 assert.deepEqual(errors,[]);await p.close();
 console.log('PASS',width,height,'bookmark',saved,actual)
}
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{await run(b,1366,810);await run(b,375,740);if(portraits)await run(b,568,320)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
