// Run node smoke.cjs after building. Advance the clock deterministically for long
// routes. Rendering checks use a separate unmodified browser session.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const engines=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const engine=process.env.EW_BROWSER||'chromium';
const url=pathToFileURL(__dirname+'/index.html').href;
function setup(){
 let q=new Map(),now=1000,i=0;
 window.requestAnimationFrame=f=>{q.set(++i,f);return i};
 window.cancelAnimationFrame=n=>q.delete(n);
 window.tick=(n=1,ms=50)=>{for(let j=0;j<n;j++){let x=q;q=new Map();now+=ms;for(const [,cb] of x)cb(now)}};
 for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced','clear']){
   const proto=WebGL2RenderingContext.prototype,original=proto[name];proto[name]=function(...args){if(window.drawNow)return original.apply(this,args)}
 }
 window.$=s=>document.querySelector(s);window.at=()=>$('#stage').dataset.place;window.prompted=()=>$('#interact span').textContent;
 window.click=s=>{if(!$(s)||$(s).hidden)throw Error(s+' missing');$(s).click()};
 window.key=(code,down=true)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
 window.tap=code=>{key(code);key(code,false);tick(2)};
 window.move=(code,n,until)=>{key('Key'+code);for(let j=0;j<n;j++){tick();if(until&&prompted().includes(until))break}key('Key'+code,false);tick(2);return prompted()};
 window.mapTo=id=>{click('#map');click('[data-go="'+id+'"]');tick(4);if(at()!==id)throw Error('map to '+id)};
 window.found=()=>JSON.parse(localStorage.getItem('km.elsewhere.v1'));
 window.test=(cond,msg)=>{if(!cond)throw Error(msg+' at '+at()+' with '+prompted())};
 // Afterglow shares a live action clock with the street. Exercise it at
 // 60 Hz on both the long smoke route and the matched close-up runs.
 window.untilShop=(text,n=360)=>{
   for(let i=0;i<n&&!prompted().includes(text);i++)tick(1,1000/60);
   test(prompted().includes(text),'Expected '+text)
 };
 window.packingFloor=()=>{
   test(prompted().includes('downstairs'),'shutter');
   tap('KeyE');untilShop('Back upstairs');
   test($('#weapons').hidden&&$('[data-control=jump]').textContent==='Guard','packing controls')
 };
 window.winCooler=()=>{
   test(!found().includes('parcel'),'cooler held at lamp');
   key('KeyW');key('KeyX');untilShop('Daydream',535);key('KeyX',false);key('KeyW',false);
   test(found().includes('daydream-clear')&&!found().includes('parcel'),'both guards down before pickup')
 };
 window.upstairs=()=>{
   untilShop('Carry upstairs');tap('KeyE');untilShop('Leave with the cooler',565);
   test(found().includes('parcel')&&!found().includes('boss'),'delivery pending')
 };
 window.show=tag=>console.log(tag+' '+at()+' '+prompted());
}
module.exports=setup;
if(require.main===module)(async()=>{assert(['chromium','webkit','firefox'].includes(engine));
const b=await engines[engine].launch(engine==='chromium'?{args:['--enable-unsafe-swiftshader']}:{});
console.log('Browser',engine,b.version());
try{
 const p=await b.newPage({offline:true,viewport:{width:903,height:629},reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>{console.error('ERR',e.message.slice(0,220));errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,180))});
 await p.addInitScript(setup);await p.goto(url,{waitUntil:'domcontentloaded'});
 const checks={
   controls(){
     test(!$('#objective')&&!$('#sharing'),'simple title screen');
     $('#traveller').value='Aster';click('#dedication');
     for(const [game,studio] of [['Mario Kart Wii','Nintendo'],['Minecraft','Mojang Studios']]){
       const source=[...document.querySelectorAll('.credits a')].find(a=>a.textContent.includes(game));
       test(source?.querySelector('small')?.textContent===studio&&source.protocol==='https:',game+' creator link')
     }
     test(document.querySelectorAll('.credits a').length===6&&!$('.credits').textContent.includes('Grand Theft Auto VI'),'combined Rockstar credit');
     click('.tribute .action');tick(5);
     test(!$('#departures').hidden&&$('#mission-copy').textContent.includes('meaning of life')&&document.querySelectorAll('[data-depart]').length===4,'objective and four worlds after start');
     click('#stay');tick(2);tap('KeyP');click('#portrait');
     test($('#heading').textContent==='Keith'&&$('.portrait canvas').width>400,'Keith on the model stand');
     click('.zoom');test($('.portrait canvas').classList.contains('closeup'),'inspect player');
     click('.portrait .back');tap('KeyP');tap('KeyM');
     test(!$('[data-go=jazz]')&&!$('[data-go=house]'),'secret destinations');
     click('#atlas button[aria-label="The Singing Flats"]');tick(3);
     test($('#radar output').textContent.includes('Flats'),'waypoint');
     tap('KeyI');click('[data-item=stake]');click('.inspect .action');tick(3);
     test(!$('#book').open,'set beacon')
   },
   ship(){
     move('W',440,'Take the blue');test(at()==='liner','automatic boarding');
     tap('KeyE');test(found().includes('liner-blade'),'saber pickup');
     tap('KeyX');tap('KeyG');tap('KeyG');tap('KeyV');tap('KeyV');
     move('W',178,'Ride up');tap('KeyE');tick(13);
     test(prompted().includes('down'),'lift');
     move('W',76,'star chart');tap('KeyE');test(found().includes('liner-sky'),'bridge');
     mapTo('dunes');tap('KeyI');click('[data-item=stake]');
     test($('.inspect .action').textContent.includes('Return'),'persistent beacon');click('.inspect .action')
   },
   valley(){
     const pack=()=>JSON.parse(localStorage.getItem('km.valley.inventory.v2'));
     mapTo('valley');
     test(!$('.valley-belt canvas')&&!pack(),'empty start');
     tap('KeyE');test($('#book').open&&$('.v-make').disabled,'cannot craft for free');tap('KeyE');
     tap('KeyX');tick(17);test(!localStorage.getItem('km.valley.v1'),'short press cancels');
     key('KeyX');tick(12);key('KeyX',false);tick(10);
     test(JSON.parse(localStorage.getItem('km.valley.loose')).length===1&&!pack(),'visible loose block');
     move('W',15);tick(17);
     test(pack().stock[12]===1&&pack().slots[0]===12&&JSON.parse(localStorage.getItem('km.valley.loose')).length===0,'picked up one sandstone');
     tap('KeyE');click('[data-product="3"]');click('.v-make');
     test(pack().stock[3]===2&&!pack().stock[12]&&$('.v-make').disabled,'craft and consume');
     click('.v-quick button');click('.v-quick button:nth-child(4)');tap('KeyE');
     tap('Digit1');tap('Digit4');test(pack().active===3&&pack().slots[3]===3,'move and select');
     $('#world').dispatchEvent(new PointerEvent('pointerdown',{button:2,bubbles:true}));
     window.dispatchEvent(new MouseEvent('mouseup',{button:2}));tick(4);
     test(JSON.parse(localStorage.getItem('km.valley.v1')).some(e=>e[1]===3)&&pack().stock[3]===1,'place and decrement');
     mapTo('dunes');mapTo('valley');test($('.valley-belt [data-slot="4"]').dataset.block==='3','belt persists');
     move('D',6);move('W',57);move('A',6);move('W',111,'Read the letter');tap('KeyF');
     test(found().includes('valley-letter'),'letter');
     tap('KeyR');key('KeyS');tick(70);key('KeyS',false);test(at()==='dunes','walk back')
   },
   shop(){
     mapTo('city');move('W',73);move('D',32);tap('KeyE');tick(38);
     test(prompted().includes('Soda')&&$('#radar').hidden,'store');tap('KeyE');click('.action');tick(2);
     move('W',22);move('A',17);move('D',33);move('S',22);move('A',16);move('S',11);tick(30);move('W',77);
     test(found().includes('soda'),'pier escape');tap('KeyE');test(prompted()==='Step off','wheel');tap('KeyE');
     tap('KeyI');click('[data-item="wheel"]');click('.inspect .action');tick(3);test(prompted()==='Step off','wheel pass');
     tap('KeyR');test(prompted().includes('Ride'),'wheel recovery')
   },
   drive(){
     mapTo('dunes');mapTo('city');tap('KeyE');test(!$('#book').open&&$('#reply span').textContent==='Give Zia a lift','in-world reply');click('#reply');tap('KeyF');tick(42);for(let i=0;i<42&&$('#switch').hidden;i++)tick();
     key('KeyW');key('KeyA');tick(1);key('KeyA',false);
     for(let i=0;i<88&&!prompted().includes('Drop');i++)tick();
     key('KeyW',false);key('Space');tick();tap('KeyE');key('Space',false);
     for(let i=0;i<64&&!found().includes('pier');i++)tick();
     test(found().includes('pier'),'drop Zia');tap('KeyR');test(!$('#switch').hidden,'recover in car');
     // Allow for the extra step as Keith turns onto the cinema pavement.
     mapTo('dunes');mapTo('city');move('W',123);move('D',150);move('W',50,'Low Orbit');tap('KeyE');
     test(!$('#arcade').hidden,'Low Orbit');click('.sa-leave');test($('#arcade').hidden,'exit');
     mapTo('dunes');mapTo('city');move('W',32);move('D',40,'Play');tap('KeyE');test(!$('#arcade').hidden,'Sunjack');tap('Escape')
   },
   jazz(){
     mapTo('dunes');mapTo('city');move('D',33);move('W',14,'Go upstairs');tap('KeyE');for(let i=0;i<44&&at()==='city';i++)tick();test(at()==='jazz'&&$('#where').textContent==='Chiefs','find Chiefs');
     move('D',9);tap('KeyE');
     test($('#book').open&&$('.monitor'),'bar computer');
     const frame=$('.monitor iframe');
     if(frame)test(frame.src.endsWith('/index.html#home'),'bar computer website');
     else test($('.monitor .reader h1'),'portable homepage');
     click('[data-route=writing]');
     click('.monitor .reader a[href$="essay-on-advice.html"]');
     test($('.monitor .reader .essay-title')?.textContent.includes('Advice'),'offline essay');
     click('#close');tap('KeyR');
     move('W',26,'Put a record');tap('KeyE');test(found().includes('record'),'record');
     tap('Digit5');tap('KeyR');move('D',12);move('W',27,'Read');tap('KeyE');
     test($('#book').open,'read note');click('#close');tap('KeyQ');for(let i=0;i<32&&prompted()!=='Go upstairs';i++)tick();test(at()==='city'&&prompted()==='Go upstairs','bar exit')
   },
   house(){
     mapTo('dunes');tap('KeyR');key('KeyA');tick(18);tick(1,12);key('KeyA',false);tick(16);
     move('W',350,'Go inside');tap('KeyE');test(at()==='house','discovery');
     move('W',52,'Water');tap('KeyE');test(found().includes('sunflower'),'garden')
   },
   flight(){
     tap('KeyM');click('[data-go=ridge]');tick(4);
     tap('KeyT');tick(24);tap('KeyT');tick(64);
     const air=()=>$('#stage').classList.contains('airborne');
     test(!air(),'abort takeoff');click('#launch');tick(89);
     move('A',9);test(prompted()==='Resume course','manual flight');
     tap('KeyV');test($('.reverse').getAttribute('aria-pressed')==='true','rear view');tap('KeyV');
     tap('KeyE');key('KeyW');
     for(const id of ['alba','vesper']){
       if(id==='vesper')tap('KeyF');
       for(let n=0;n<580&&!found().includes(id);n++)tick();
       test(found().includes(id),'orbit '+id);
       if(id==='alba')test(!prompted().includes('Land'),'Alba still needs the address');
       else test(prompted()==='Land on Vesper','the weather station is open without an address')
     }
     key('KeyW',false);tap('KeyE');tick(175);
     test(prompted()==='Take off','Vesper landing');
     tap('KeyE');tick(3);test(prompted()==='Land again','abort before lift');
     tap('KeyE');tick(14);test(prompted()==='Take off','back at the same door');
     move('W',205,'Read the weather log');tap('KeyE');tick(8);
     test(found().includes('ice-log')&&!found().includes('coordinates'),'weather log is optional');
     test($('#toast').textContent.includes('Day 842')&&getComputedStyle($('#toast')).display!=='none','prompt leaves room for log');
     move('S',185,'Take off');tap('KeyE');tick(90);
     test(prompted()==='Land on Vesper','return to Vesper orbit');
     tap('KeyE');tick(138);move('W',176,'Read the next entry');tap('KeyE');
     test($('#toast').textContent.includes('Day 843'),'mast remembers the first visit');
     tap('KeyI');
     test(!!$('[data-item=dunes]'),'return course');click('[data-item=dunes]');click('.inspect .action');
     for(let n=0;n<710&&air();n++)tick();
     test(!air()&&!$('#launch').hidden,'return to sand')
   },
   boundaries(){
     const caught=()=>$('#stage').classList.contains('caught'),alerted=()=>!$('#boundary').hidden;
     function until(check,n,label){
       for(let i=0;i<n&&!check();i++)tick();
       test(check(),label)
     }
     tap('KeyM');click('[data-go=ridge]');tick(4);
     key('KeyS');until(alerted,540,'sand warning');key('KeyS',false);
     move('W',25);test(!alerted()&&!caught(),'escape worm');
     key('KeyS');until(caught,340,'worm capture');key('KeyS',false);
     until(()=>!$('#loss').hidden,53,'worm impact');test($('#loss strong').textContent==='Wasted','loss scene');
     until(()=>!caught(),75,'worm recovery');test(!alerted(),'worm cleared');
     function approachStation(){
       tap('KeyI');click('[data-item=station]');click('.inspect .action');
       until(alerted,220,'station approach');test($('#boundary').textContent.includes('TIE'),'fighter warning')
     }
     approachStation();tick(94);tap('KeyE');tick(36);
     test(!alerted()&&!caught()&&$('.flight strong').textContent==='Alba','late patrol escape');
     tap('KeyR');tick(2);approachStation();until(caught,110,'interception');
     until(()=>!$('#loss').hidden,53,'fighter impact');until(()=>!caught(),75,'fighter recovery');
     test(!alerted()&&found().includes('liner-blade'),'patrol leaves stamps intact');
     function stray(){
       tap('KeyT');tick(82);move('A',17);key('KeyW');
       until(alerted,540,'orbit warning')
     }
     stray();tap('KeyE');test(!alerted()&&!caught(),'rejoin safe course');
     key('KeyW',false);tap('KeyR');tick(2);
     stray();until(caught,117,'patrol');key('KeyW',false);
     until(()=>!$('#loss').hidden,53,'patrol impact');test($('#loss strong').textContent==='Wasted','loss scene');
     until(()=>!caught(),75,'patrol recovery');
     test(!$('#stage').classList.contains('airborne')&&found().includes('liner-blade'),'respawn with stamps')
   },
   shortcuts(){
     tap('KeyM');click('[data-go=cantina]');tick(3);
     test(at()==='liner'&&found().includes('liner-cantina'),'enter cantina');
     for(let i=0;i<3;i++){tap('KeyX');tick(4)}
     tick(36);test(found().includes('liner-pin'),'sparring prize');
     tap('KeyM');click('[data-go=beach]');tick(4);
     test(at()==='city'&&$('#switch span').textContent==='Get out','ocean drive');
     move('W',14);tap('KeyF');tick(42);test($('#switch span').textContent!=='Get out','exit on coast')
   },
   mail(){
     tap('KeyP');test($('.postlist').querySelectorAll('.stamped').length===2,'two stamps');
     click('[data-job=circuit]');tick(3);
     key('KeyW');for(let n=0;n<330&&!found().includes('circuit-box');n++)tick();key('KeyW',false);
     test(found().includes('circuit-box')&&!found().includes('podium'),'power-up without finishing');
     tap('KeyP');click('[data-job=garage]');tick(5);
     test($('#switch span').textContent==='Steal Altima','find car');
     tap('KeyF');tick(5);tap('KeyF');tick(14);
     test(!found().includes('altima')&&$('#switch span').textContent==='Steal Altima','cancel entry without awarding stamp');
     tap('KeyF');tick(42);
     test(found().includes('altima')&&!found().includes('coordinates'),'coordinates sealed');
     tap('KeyP');click('[data-job=house]');tick(5);
     test(prompted().includes('forwarding'),'mail rack');tap('KeyE');
     test(found().includes('coordinates')&&$('.notice .action'),'receive address at home');
     click('.notice .action');tick(6);test(at()==='dunes'&&$('#stage').classList.contains('airborne'),'launch after notice');
     for(let i=0;i<550&&!prompted().includes('Land');i++)tick();
     test(prompted()==='Land on Alba','landing clearance');tap('KeyE');tick(5);test(at()==='moon','arrived');tap('KeyV');tick(4);tap('KeyV');
     move('W',96,'Pick up the paper');tap('KeyE');
     test(found().includes('answer')&&$('.answer [aria-label="42"]'),'paper');click('.turnNote');
     const marks=[...document.querySelectorAll('.routeMarks .postmark')].map(m=>m.textContent);
     test(marks.length===4&&marks[2]==='Mario Kart'&&marks[3]==='GTA 5.5','stamp order follows this trip');
     click('#close');tap('KeyQ');
     test(document.querySelectorAll('#launch').length===1&&!$('#launch').hidden,'one set of flight controls after exit');
     test(at()==='dunes','moon exit');tap('KeyP');click('[data-job=answer]');
     test($('.answer [aria-label="42"]'),'reread');click('#close')
   },
   delivery(){
     tap('KeyM');click('[data-go=garage]');tick(5);
     test(prompted().includes('Afterglow'),'resume the job');
     tap('KeyE');tick(38);tap('KeyE');tick(32);test(found().includes('holdup'),'holdup');
     move('W',38,'downstairs');packingFloor();winCooler();tap('KeyE');upstairs();
     tap('KeyE');tick(50);tap('KeyF');tick(42);move('W',85,'Take the lift');tap('KeyE');tick(80);
     move('W',32,'Give Boris');tap('KeyE');tick(4);test(found().includes('boss'),'delivery');move('S',34)
   },
   async equipment(){
     mapTo('dunes');mapTo('city');tap('KeyI');
     const press=code=>$('#close').dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
     test(document.querySelectorAll('[data-section]').length===6,'wheel sections');
     test(!document.querySelector('[data-item=bubbles],[data-item=confetti]'),'retired pier prizes');
     press('Digit4');test($('.pick h3').textContent==='Sunjack','arcade section');press('ArrowRight');
     test($('.pick h3').textContent==='Low Orbit','second cabinet');press('ArrowRight');
     test($('.pick h3').textContent==='Sunjack','two arcade cabinets');press('Digit1');click('.after');click('.inspect .action');tick(46);
     test($('#switch span').textContent==='Get out','garage choice');
     mapTo('liner');tap('KeyI');click('[data-item=shuttle]');click('.inspect .action');tick(450);
     test(found().includes('liner-flight'),'Aster');
     mapTo('circuit');tap('KeyI');click('[data-item=driver1]');click('.inspect .action');tick(3);
     test($('#garage output').textContent.includes('Mako'),'driver choice');
     tap('KeyI');click('[data-item=ride]');click('.inspect .action');tick(4);move('W',142);
     tap('KeyI');test(document.querySelectorAll('.rail button').length===7,'pit box');tap('KeyI');
     // Leaving a race yields to the browser between groups of desert objects,
     // including when reduced motion skips the fade.
     click('#map');click('[data-go=dunes]');
     test($('#stage').inert,'wait for the desert');
     const limit=performance.now()+5000;
     while($('#stage').inert&&performance.now()<limit){
       await new Promise(resolve=>setTimeout(resolve,8));tick()
     }
     test(at()==='dunes'&&!$('#stage').inert,'map back to the desert')
   },
   doors(){
     mapTo('jazz');move('A',54);move('S',15,'downstairs');
     test(prompted()==='Go downstairs','walk up to the stairs');tap('KeyE');tick(20);
     test(at()==='city'&&prompted()==='Go upstairs','return through the club door');
     mapTo('house');move('D',23);move('L',16);
     test(prompted()==='Step outside','walk up to house door');tap('KeyE');tick(12);
     test(at()==='dunes','house exit')
   },
   cargo(){
     mapTo('liner');move('W',46);tick(6);
     const nuts=()=>Number($('.linerCrew .count strong').textContent);
     const n=nuts();test(n>=4,'collect fasteners');tap('KeyX');move('D',9);tick(30);
     mapTo('dunes');mapTo('liner');test(nuts()>=n,'keep fasteners between visits')
   },
   race(){
     mapTo('circuit');tap('KeyD');tap('KeyF');key('KeyW');
     for(let i=0;i<2300&&!prompted().includes('Race again');i++){
       tick(1,64);if(prompted()&&!prompted().includes('Race again'))tap('KeyE')
     }
     key('KeyW',false);test(prompted()==='Race again','finish');tap('KeyE');
     test(prompted()==='Free ride'&&!$('#garage').hidden&&$('#racehud').hidden,'return to driver selection');
     tap('KeyE');test(prompted()==='Back to grid'&&$('#racehud').classList.contains('roaming'),'solo ride');
     tap('KeyE');test(!$('#garage').hidden,'leave solo ride')
   },
   gym(){
     mapTo('gym');tap('KeyM');
     test($('#atlas [aria-label="Heavy bags"]')&&$('#atlas [aria-label="Phil’s kick shields"]'),'gym floor plan');
     tap('KeyM');move('S',10);tick(18);
     test(at()==='city'&&prompted()==='Enter Integr8 MMA','walk out of gym');
     move('D',6);tick(16);test(at()==='gym','walk through sliding doors');
     move('W',23,'Spar');tap('KeyE');tick(34);
     test(!$('.round-clock').hidden&&$('.round-clock b').textContent==='0:30','ring clock');
     tap('KeyG');tick(12);tap('KeyX');tick(7);
     test(Number($('.round-clock em').textContent)>=1,'land a hit');
     key('Space');tap('KeyM');tap('KeyR');tick(562);
     test(!$('#book').open&&!$('#loss')&&!$('.round-clock').hidden,'guard until the final seconds');
     tick(20);key('Space',false);
     test($('#loss strong')?.textContent==='Wasted','Phil wins even against guard');
     tick(60);test(!$('#loss')&&at()==='gym'&&prompted().includes('Spar')&&found().includes('phil-spar'),'ringside rematch');
     test(found().includes('answer')&&Number(localStorage.getItem('integr8.hits'))>0,'score and ending kept')
   },
   chase(){
     const before=found(),pack=localStorage.getItem('km.valley.pack');
     for(const driving of [false,true]){
       if(driving){tap('KeyE');tick(20)}else tap('KeyR');
       test(at()==='gym','return to gym');
       move('D',27);move('W',56);test(prompted().includes('shields'),'turf lane');
       tap(driving?'KeyE':'KeyG');tick(24);
       test(prompted()==='Run outside'&&at()==='gym','time to run');
       if(driving)tap('KeyE');else move('W',1);tick(51);
       test(at()==='city'&&$('.pursuit')&&!$('#switch').hidden,'car at the kerb');
       if(driving)tap('KeyF');
       key('KeyW');let peak=0;
       for(let i=0;i<70;i++){
         tick();if(driving)peak=Math.max(peak,Number($('#nami-dial .digits').textContent))
       }
       // A vehicle left on Ocean Drive in an earlier mission can stop the coupé.
       if(driving)test($('#switch span').textContent==='Get out'&&peak>10,'drive away at '+peak+' km/h');
       tap('KeyM');tap('KeyQ');test(!$('#book').open&&at()==='city','chase stays on the street');
       tick(60);key('KeyW',false);
       for(let i=0;i<65&&!$('.duelling');i++)tick();
       test(!!$('.duelling')&&$('.pursuit span').textContent==='Fight back','street spar');
       test($('[data-control=jump]').textContent==='Guard','guard available');
       tap('KeyG');tick(12);tap('KeyX');tick(18);
       test(parseInt($('.pursuit b').textContent)>0,'street counter');
       key('Space');tick(66);key('Space',false);
       test(!!$('.duelling')&&!$('#loss'),'five seconds of counters');
       tick(34);test(!$('.duelling')&&!!$('.caught')&&!$('#loss'),'arcade finish');
       tick(33);
       test($('#loss strong')?.textContent==='Wasted'&&$('#loss span')?.textContent.includes(driving?'park':'free trial'),'chase result');
       tick(64);
       test(!$('#loss')&&!$('.pursuit')&&prompted()==='Enter Integr8 MMA','wake up outside');
       test($('#switch span').textContent.includes('Midnight')&&found().includes('phil-chase'),'car restored');
       test(before.every(k=>found().includes(k))&&localStorage.getItem('km.valley.pack')===pack,'all progress and blocks kept')
     }
     tap('KeyP');click('[data-job=answer]');test($('.answer [aria-label="42"]'),'the moon ending survived Phil');click('#close')
   },
   ren(){
     mapTo('jazz');move('W',21);move('A',41);tap('KeyE');tick(70);
     test($('.renLine figcaption').textContent==='Miles Davis','first drink');
     tap('KeyE');tick(70);
     test($('.renLine figcaption').textContent==='Miles Davis','a second tap cannot interrupt a spoken line');
     tap('Escape');test(prompted()==='Order another from Ren','skip to another order');
     tap('KeyE');tick(70);test($('.renLine figcaption').textContent==='Douglas Adams','second drink')
   },
   sorting(){
     mapTo('liner');move('W',46);tick(5);tap('KeyE');
     for(let i=0;i<3;i++){
       for(let t=0;t<160&&!prompted().includes('now');t++)tick();
       test(prompted().includes('now'),'catch window');tap('KeyE')
     }
     tick(12);test(found().includes('liner-magnet'),'sorter prize')
   },
   crewRoom(){
     mapTo('dunes');mapTo('liner');move('S',64);move('D',98);tick(6);
     test(prompted().includes('Saucer'),'walk into crew room');tap('KeyE');tap('KeyE');
     for(let i=0;i<2;i++){tap('KeyE');tick(22)}
     move('S',6);tick(3);test(prompted().includes('Take 2'),'second pad');tap('KeyE');tick(22);
     test(found().includes('liner-dishes'),'beat Pax');tap('Escape');move('W',29);tick(3);
     test(prompted().includes('Watch'),'crew TV');tap('KeyE');tick(12);
     test(prompted().includes('Leave the TV'),'playing Moon Lunch');tap('KeyE');tick(5)
   },
   nightShift(){
     mapTo('dunes');tap('KeyM');click('[data-go=cantina]');tick(5);
     move('W',10);move('D',12);move('W',15);tick(6);tap('KeyE');test(!$('#book').open&&!$('#reply').hidden,'listen to drummer');tap('KeyE');tick(8);
     test(prompted().includes('night shift'),'drummer to Bay 02');tap('KeyE');
     move('W',11);for(let i=0;i<30&&!found().includes('liner-watch');i++){tap('KeyX');tick(5)}
     test(found().includes('liner-watch'),'sentries');tick(48);tap('KeyF');tick(4);
     test(prompted().includes('Gale'),'boss checkpoint');tap('KeyE');move('W',11);
     let bound=false;
     for(let i=0;i<80&&!found().includes('liner-storm');i++){
       tap('KeyX');tick(5);if(!$('.bind').hidden)bound=true
     }
     test(bound&&$('.bind').hidden,'Gale closes in and releases')
     test(found().includes('liner-storm'),'Gale')
   }
 };
 for(const [k,fn] of Object.entries(checks)){try{await p.evaluate(fn);console.log('PASS',k)}catch(e){console.log('FAIL',k,e.message.slice(0,160));process.exitCode=1;await p.evaluate(()=>{if($('#book').open)click('#close');if(!$('#arcade').hidden)tap('Escape')})}}
 console.log('found',await p.evaluate(()=>found()));
 await p.reload({waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{
   click('#start');tick(4);tap('KeyP');
   test(found().includes('boss')&&!!$('[data-job=answer]'),'saved delivery');
   click('[data-job=answer]');test($('.answer [aria-label="42"]'),'saved answer')
 });
 console.log('PASS saved story');
 await p.reload({waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{
   test($('#traveller').value==='Aster'&&$('#saved').textContent.includes('answer'),'recognise returning traveller');
   $('#traveller').value='Nico';click('#start');click('#stay');tick(4);tap('KeyP');
   test(!$('.stamped')&&!$('[data-job=answer]'),'isolated story');tap('KeyP');
   mapTo('valley');test(!$('.valley-belt canvas'),'isolated inventory')
 });
 await p.reload({waitUntil:'domcontentloaded'});
 await p.evaluate(()=>{
   $('#traveller').value='  aSter ';click('#start');tick(3);tap('KeyP');
   test(!!$('[data-job=answer]'),'original player keeps ending');tap('KeyP');mapTo('valley');
   test($('.valley-belt [data-slot="4"]').dataset.block==='3','original player keeps builds')
 });
 console.log('PASS named profiles');
 const phone=await b.newPage({offline:true,viewport:{width:375,height:720},isMobile:engine!=='firefox',hasTouch:true,reducedMotion:'reduce'});
 phone.on('pageerror',e=>errors.push(e.message));
 await phone.addInitScript(setup);await phone.goto(url,{waitUntil:'domcontentloaded'});
 async function touch(selector){
   // Use actual hit testing. The boost pad used to cover the rear view button.
   const rect=await phone.locator(selector).boundingBox();assert(rect,selector);
   await phone.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
   await phone.evaluate(()=>tick(3))
 }
 await touch('#start');await touch('#stay');await touch('#launch');await phone.evaluate(()=>tick(120));
 await touch('.reverse');
 await phone.evaluate(()=>test($('.reverse').getAttribute('aria-pressed')==='true','touch rear view'));
 await touch('.reverse');await touch('#switch');
 await phone.evaluate(()=>{tick(480);test(found().includes('vesper'),'touch course')});
 await touch('#launch');
 await phone.evaluate(()=>{tick(720);test(!$('#stage').classList.contains('airborne'),'touch return')});
 assert.deepEqual(errors,[]);console.log('PASS touch flight');
 await touch('#map');await phone.locator('[data-go=gym]').scrollIntoViewIfNeeded();await touch('[data-go=gym]');
 async function walk(x,z,frames){
   const stick=await phone.locator('#joystick').boundingBox();
   // Run the test clock after the stick takes the touch but before the
   // browser delivers pointerup. This works with a native tap in WebKit.
   await phone.evaluate(frames=>{
     $('#joystick').addEventListener('pointerdown',e=>{
       test(e.pointerType==='touch','touch joystick');tick(frames)
     },{once:true})
   },frames);
   await phone.touchscreen.tap(stick.x+stick.width/2+x*32,stick.y+stick.height/2+z*32);
   await phone.evaluate(()=>tick(2))
 }
 await walk(0,-1,22);await touch('#interact');await phone.evaluate(()=>tick(32));
 await touch('[data-control=tool]');await phone.evaluate(()=>tick(12));
 await touch('[data-control=swing]');await touch('[data-control=jump]');
 await phone.evaluate(()=>{test(Number($('.round-clock em').textContent)>0,'touch spar');tick(660);test(!!$('#interact:not([hidden])'),'rematch')});
 await touch('#exit');await phone.evaluate(()=>tick(15));await touch('#interact');await phone.evaluate(()=>tick(20));
 await walk(1,0,27);await walk(0,-1,56);
 await phone.evaluate(()=>test(prompted().includes('shields'),'touch kick shields'));
 await touch('#interact');await phone.evaluate(()=>{tick(28);test(prompted()==='Run outside','touch escape prompt')});
 await touch('#interact');await phone.evaluate(()=>tick(51));await touch('#switch');
 await phone.evaluate(()=>{tick(32);test($('#switch span').textContent==='Get out','touch getaway');for(let i=0;i<160&&!$('.duelling');i++)tick();test(!!$('.duelling')&&$('[data-control=jump]').textContent==='Guard','touch street fight')});
 await touch('[data-control=swing]');await phone.evaluate(()=>tick(4));await touch('[data-control=tool]');
 await phone.evaluate(()=>{tick(12);test(parseInt($('.pursuit b').textContent)>0,'touch counter');tick(221);test(prompted().includes('Integr8'),'touch respawn')});
 assert.deepEqual(errors,[]);console.log('PASS touch gym')
}finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,270));process.exitCode=1})
