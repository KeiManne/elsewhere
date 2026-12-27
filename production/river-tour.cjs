module.exports=async({page,phone,resize,tick,act,turn,use,stop})=>{
 const view=async(label,prompt)=>{
   await page.evaluate(()=>{drawNow=true;frames60(5);drawNow=false});
   await stop(label,prompt);
   if(process.argv.includes('--memory')){
     const {live,peak,texture,buffer,renderbuffer,unknown}=await page.evaluate(()=>window.allocation());
     if(unknown.length)throw Error('Unknown format '+unknown);
     console.log(label,'MiB',[live,peak,texture,buffer,renderbuffer].map(x=>+(x/1048576).toFixed(2)))
     if(phone&&peak>160*1048576)throw Error(label+' exceeded the 160 MiB phone budget')
   }
   const sample=await page.evaluate(()=>window.survey?.());
   if(sample)console.log(label,sample)
 };
 const photos=process.argv.includes('--photos');
 if(process.argv.includes('--wave')||process.argv.includes('--boarding')){
   const platform=async()=>{
     await page.evaluate(()=>{click('#map');click('[data-stop=tram]');frames60(12)})
   };
   await platform();await view('stop','Ride to Chinatown');
   if(process.argv.includes('--boarding')){
     await use('#interact');await tick(153);await view('pull-in');
     let prior=153;
     for(const frame of [220,264,301,332,376,424,485,575,648]){
       await tick(frame-prior-5);prior=frame;await view('ride-'+frame)
     }
     await turn(-183,13);await tick(6);await view('handle');
     await use('.express');await tick(156);await view('step-off');
     await tick(203);await view('clear');return
   }
   // Walk to the end of the island. There is no shortcut across the railings.
   // A phone swipe covers more of the turn than the same mouse drag.
   await turn(phone?-186:-237);await act('W',318);await tick(20);
   await turn(phone?251:320);await act('W',37);await tick(20);await turn(phone?252:321,-35);
   await tick(3390);await view('tracks','Wave the tram around');
   await use('#interact');await tick(62);await view('wave');
   await page.evaluate(()=>{
     test(!prompted(),'One response per stop');
     test($('#subtitles').textContent.includes('chuck a left'),'Driver read the wave')
   });
   await tick(206);await platform();await tick(36);await view('again','Ride to Chinatown');
   await use('#interact');
   await page.evaluate(()=>{
     for(let i=0;i<600&&$('.express').hidden;i++)frames60(1);
     test(!$('.express').hidden&&$('#subtitles').textContent.includes('windscreen'),'Same driver remembers');
     frames60(48)
   });
   await view('onboard');await tick(196);
   // The recorder advances game frames faster than the driver can speak.
   // Let Web Audio finish before checking the flag set by the next frame.
   await page.waitForFunction(()=>{frames60(2);return $('#conversation').hidden},null,{polling:25,timeout:5800});
   await page.evaluate(()=>test(localStorage.getItem('km.tram.wave.-1')==='aboard','Heard the return'));
   await use('.express');await tick(212);await view('got-off');return
 }
 async function shutter(id){
   await page.evaluate(()=>test(prompted().includes('Photograph'),'Find photo spot'));
   await use('#interact');await tick(64);await view('focus-'+id,'Take photo');
   if(phone&&id==='yarra'){
     for(const [width,height] of [[320,568],[844,390],[390,844]]){
       await resize(width,height);await tick(6);await view('finder-'+width,'Take photo');
       await page.evaluate(()=>{
         const label=$('.finder small').getBoundingClientRect();
         for(const selector of ['#interact','#switch','#joystick','#map','#exit','#bag']){
           const r=$(selector)?.getBoundingClientRect();
           if(r?.width)test(r.x>=label.right||r.right<=label.x||r.y>=label.bottom||r.bottom<=label.y,'Photo caption over '+selector)
         }
       })
     }
   }
   await use('#interact');await view('release-'+id);
   if(!process.argv.includes('--slow-print'))await page.waitForFunction(()=>/Photo saved|this session/.test($('#toast').textContent),null,{timeout:3600,polling:37});
   await use('#bag');await use('[data-item='+id+']');await use('#book .inspect .action');
   await page.waitForFunction(()=>$('#book .print')?.naturalWidth>0,null,{timeout:3800,polling:33});
   if(process.argv.includes('--negatives')){
     const shot=await page.evaluate(async()=>{
       const data=await (await fetch($('#book .print').src)).arrayBuffer();
       const bytes=new Uint8Array(data);let s='';
       for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
       return btoa(s)
     });
     require('node:fs').writeFileSync(require('node:path').join(process.argv[2],id+'.jpg'),Buffer.from(shot,'base64'))
   }
   await view('print-'+id);
   await page.evaluate(()=>{
     const image=$('#book .print'),c=document.createElement('canvas');
     c.width=48;c.height=32;
     const g=c.getContext('2d');g.drawImage(image,0,0,c.width,c.height);
     const data=g.getImageData(0,0,48,32).data.filter((v,i)=>i%4===1);
     test(Math.max(...data)-Math.min(...data)>105,'Print detail');
     test($('#book .action').textContent.includes('Download'),'Print action')
   });
   await use('#close');await tick(3)
 }
 if(process.argv.includes('--gallery')){
   const list=[['yarra','Princes Bridge'],['clocks','the station clocks'],['cathedral','St Paul’s'],['square','Fed Square'],['town','Town Hall'],['gate','Chinatown'],['avenue','Celestial Avenue']];
   const walk=async i=>{
     await page.evaluate(()=>{click('#map');click('[data-stop=square]');frames60(12)});
     await turn(-340,40);await tick(3);await act('D',30+51*i);await tick(14);
     await act('W',phone?190:230);await tick(20)
   };
   const read=async()=>{
     await use('#interact');
     await page.waitForFunction(()=>$('#book .print')?.naturalWidth>0,null,{timeout:3500,polling:20});
     const data=await page.evaluate(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch($('#book .print').src)).arrayBuffer()))).join('.'));
     await use('#close');await tick(4);
     return data
   };
   const fingerprints=[];
   for(const [i,[id,name]] of list.entries()){
     await walk(i);await view('frame-'+id,'Travel to '+name);
     await use('#interact');await tick(18);await view('spot-'+id,'Photograph');
     await shutter(id);
     await walk(i);await view('owned-'+id,'View your photo');
     fingerprints.push(await read())
   }
   async function reopen(name){
     await page.reload();
     await page.evaluate(n=>{
       if(n)$('#traveller').value=n;
       frames60(2);click('#start');if(!$('#departures').hidden)click('#stay');
       $('#arrival button')?.click();frames60(5);click('#map');click('[data-go=melbourne]')
     },name);
     await page.waitForFunction(()=>{frames60(1);return at()==='melbourne'&&!$('#stage').inert},null,{polling:24,timeout:8000});
     await page.evaluate(()=>{$('#arrival button')?.click();frames60(18)})
   }
   await reopen();
   for(const i of [0,6]){
     await walk(i);
     await page.waitForFunction(()=>{frames60(1);return prompted().includes('View your photo')},null,{timeout:4200,polling:33});
     await view('reload-'+i,'View your photo');
     if(await read()!==fingerprints[i])throw Error('Different photograph on reload')
   }
   await reopen('Another visitor');
   await walk(0);await view('separate-album','Travel to Princes Bridge');
   await page.evaluate(()=>test(!localStorage.getItem('km.player.1.km.print.yarra'),'Shared print key'));
   return
 }
 async function dinner(){
   const arrive=place=>page.waitForFunction(k=>{frames60(1);return at()===k&&!$('#stage').inert},place,{polling:21,timeout:12000});
   const remembered=()=>page.evaluate(()=>localStorage.getItem('km.sin-nombre.order'));
   const choose=async n=>{
     if(phone)await use('.supper button:nth-child('+n+')');
     else await page.keyboard.press(String(n))
   };
   const tray=async(label,text)=>{
     await view(label);
     await page.evaluate(text=>{
       const buttons=[...document.querySelectorAll('.supper button')];
       test(buttons.length===2&&buttons[0].innerText.includes(text),'choices '+text);
       for(const button of buttons){
         const b=button.getBoundingClientRect();
         test(b.top>0&&b.left>=0&&b.bottom<=innerHeight&&b.right<=innerWidth,'choice outside screen');
         for(const x of [b.x+7,b.right-7]){
           test(document.elementFromPoint(x,b.bottom-8)?.closest('button')===button,'obscured choice')
         }
       }
     },text)
   };
   const until=async sel=>page.evaluate(sel=>{
     for(let i=0;i<540;i++){
       if($(sel)&&$(sel).getBoundingClientRect().width)return;
       frames60(1)
     }
     throw Error('Waiting for '+sel+' in '+at())
   },sel);
   if(await page.getAttribute('#sound','aria-pressed')==='true')await use('#sound');
   await view('queue','Join the queue');await use('#interact');
   if(!process.argv.includes('--reduce')&&!process.argv.includes('--steady')){
     await tick(55);await view('open');await tick(40);await view('follow');await tick(34);await view('threshold')
   }
   await arrive('taqueria');await tick(95);await view('entrance');
   await turn(68);await act('A',54);await view('stools');
   await turn(-227,19);await tick(13);await view('left');await turn(227,-19);
   await turn(251,26);await tick(21);await view('right');await turn(-251,-26);
   await act('W',55);await tick(31);await view('bar','Sit at the counter');
   await use('#interact');await tick(94);await tray('choice','Al pastor');
   if(phone){
     await resize(568,320);await tray('choice-wide','Al pastor');await resize(390,844)
   }
   await tick(132);await view('seated');
   await choose(2);await tick(68);await use('#switch');await tick(54);
   if(await remembered())throw Error('Cancelled meal saved');
   await view('declined','Sit at the counter');
   await use('#interact');await tick(213);await choose(1);await tick(117);await view('prep');
   await tick(92);await view('serve');await tick(63);await view('served');
   await until('.supper button');await tray('salsa','Squeeze lime');
   await choose(2);await tick(43);await view('hot');await until('#interact:not([hidden])');
   await view('taco','Eat the taco');await use('#interact');
   await tick(22);await view('fold');await tick(19);await view('bite');await tick(79);await view('thanks');
   if(await remembered()!=='pork')throw Error('Pork not recorded');
   await use('#switch');await tick(118);await view('up','Sit at the counter');
   await act('S',55);await act('D',81);await tick(8);await turn(642);await tick(11);
   await view('going','Step outside');await use('#interact');await arrive('melbourne');
   await tick(53);await view('lane-after','Join the queue');
   await use('#interact');await arrive('taqueria');await tick(75);await view('same');
   await turn(68);await act('A',54);await act('W',55);await tick(8);
   await use('#interact');await tick(98);await tray('again-order','Al pastor');
   await page.evaluate(()=>test($('#subtitles').textContent.includes('Pork again'),'Remember previous meal'));
   await choose(2);await until('.supper button');await tray('mushroom','Squeeze lime');
   await choose(1);await tick(39);await view('lime');await until('#interact:not([hidden])');
   await use('#interact');await tick(91);
   if(await remembered()!=='mushroom')throw Error('Second order');
   await use('#bag');await use('[data-item=bill]');await view('order-slip');await use('#close');
   await use('#exit');await arrive('melbourne');await tick(17);
   await use('#map');
   if(await page.locator('#directory[inert]').count())await use('#leaf-nav [aria-controls=directory]');
   await view('saved-seat');await use('[data-go=taqueria]');await arrive('taqueria');await tick(26);
   await use('#exit');await arrive('melbourne');await tick(17);
   await view('out','Join the queue');
   await act('W',311);await tick(12);await view('after-supper')
 }
 await view('water');
 await turn(-283,-41);await tick(5);await view('river');
 await turn(283,41);await tick(5);
 await act('W',300);await tick(16);await view('steps');
 await act('W',358);await tick(16);await view('top');
 await act('W',635);await tick(23);await view('bend');
 await turn(-363,22);await tick(16);await view('bridge');
 await act('W',852);await tick(21);await view('lamp');
 await turn(237,-37);await tick(62);await view('passing');await turn(-237,37);
 await turn(-377,-30);await tick(13);await view('dusk');
 if(photos){
   await shutter('yarra');await turn(376,42)
 }else await turn(377,30);
 await tick(16);
 await act('W',958);await tick(28);await view('tram');
 if(process.argv.includes('--tram')){
   await act('W',677);await tick(19);await view('ramp');
   await act('D',106);await tick(19);await view('kerb');
   await act('S',252);await tick(18);await view('island','Ride to Chinatown');
   await use('#interact');
   for(const [n,label] of [[80,'platform'],[150,'door'],[57,'step'],[54,'seat'],[186,'moving'],[682,'intersection'],[610,'blocks']]){
     await tick(n);await view(label)
   }
   if(process.argv.includes('--stop')){
     await use('#interact');await tick(8);await view('catch');
     await tick(4);await view('ring');
     await tick(20);await view('release');
     if(process.argv.includes('--skip')){
       const label=await page.locator('.express').textContent();
       if(label!=='Skip to Town Hall')throw Error('Wrong destination after pulling the cord: '+label);
       await use('.express');await tick(84);await view('town-board');
       await tick(97);await view('off','Ride to Chinatown');
       return
     }
     await tick(1746);await view('off');
     await act('W',220);await tick(16);await view('side');
     await act('D',58);await tick(16);
     await act('W',297);await tick(18);await view('walk');
     await turn(-478,-121);await tick(8);await view('tower');
     await shutter('town');
     return
   }
   for(const [n,label] of [[738,'collins'],[222,'approach'],[620,'hall'],[850,'stores'],[523,'crossing'],[288,'last'],[491,'arrival'],[233,'chinatown']]){
     await tick(n);await view(label)
   }
   await act('W',409);await tick(18);await turn(320,-72);await tick(16);
   await view('red','Photograph Chinatown');
   await tick(216);await view('frame');
   await shutter('gate');
   await act('W',225);await tick(17);await view('lantern');
   await act('W',149);await tick(17);await view('alley');
   if(process.argv.includes('--lane')){
     await turn(0,48);await tick(18);await view('shops');
     await act('W',424);await tick(22);await view('tea');
     await act('W',613);await tick(16);await view('corner');await turn(-320);await tick(10);
     await view('celestial','Photograph Celestial Avenue');
     await shutter('avenue');await turn(0,18);
     await act('A',14);await act('W',124);await tick(16);await view('cobbles');
     await act('W',144);await tick(16);await view('line');
     await act('W',54);await tick(16);await turn(320,44);await tick(7);await view('service');
     if(process.argv.includes('--side')){
       await act('W',130);await tick(14);await view('rear');await turn(-638);await tick(10);await view('cut');
       await act('W',137);await tick(12);await turn(318,-44)
     }else await turn(-320,-44);
     await act('W',60);await tick(12);await turn(320,44);await tick(14);await view('doorway');
     await use('#map');await view('map');
     await page.evaluate(()=>{
       const btns=[...document.querySelectorAll('#atlas button')];
       for(const b of btns){
         const r=b.getBoundingClientRect();
         test(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b,'Reach '+b.title)
       }
     });
     await use('#close');
     for(let shot=0;shot<14;shot++){await tick(64);await view('waiting'+shot)}
     if(process.argv.includes('--supper'))return dinner();
     await turn(-320,-44);await act('W',73);await tick(15);await turn(-320,-86);await tick(8);await view('supper');
     await turn(-320,86);await act('W',84);await tick(14);await view('around');
     await act('W',360);await tick(13);await view('again');
     return
   }
   await turn(641);await tick(5);await view('back');
   await act('W',276);await tick(17);await turn(-321);await act('W',409);await tick(21);await view('stop','Ride to Flinders Street');
   await use('#interact');await tick(613);await view('south');
   await use('.express');await tick(182);await view('flinders');
   await page.evaluate(()=>test(!$('.riding')&&$('.express').hidden,'Off at Flinders Street'));
   await act('W',272);await tick(24);await turn(-320);await act('W',113);await tick(14);await view('pavement');
   const here=await page.evaluate(()=>window.survey?.());
   if(here&&here[0]<11.14)throw Error('Missed the pavement '+here)
   return
 }
 await act('W',860);await tick(27);await view('square');await turn(248,-82);await tick(15);await view('fed');await turn(-248,82);
 if(process.argv.includes('--square')){
   await act('D',382);await tick(17);await view('atrium','Photograph Fed Square');
   await shutter('square');
   await use('#interact');await tick(63);
   await act('A',27);await tick(6);
   await page.evaluate(()=>test($('.finder').hidden,'Movement releases the viewfinder'));
   return
 }
 await act('W',photos?273:306);await tick(21);await turn(-448,-129);await tick(24);await view('corner');
 if(photos){
   await shutter('clocks');await tick(18)
 }
 await act('W',212);await tick(25);await view('porch');await act('W',75);await tick(12);await view('meet');
 if(process.argv.includes('--train'))return require('./broadway.cjs')({page,phone,resize,tick,act,turn,use,stop});
 await turn(624,178);await tick(21);await view('across');
 await turn(-58,-159);await tick(21);await view('spire');
 if(!photos)return;
 await shutter('cathedral');
 const check=await page.evaluate(()=>localStorage.getItem('km.print.last'));
 await page.reload();
 await page.evaluate(ref=>{
   test(localStorage.getItem('km.print.last')===ref,'Latest photo on reload');
   frames60(2);click('#start');$('#arrival button')?.click();frames60(5);
   click('#map');click('[data-go=house]')
 },check);
 await page.waitForFunction(()=>{frames60(1);return at()==='house'&&!$('#stage').inert},null,{polling:30,timeout:8000});
 await page.evaluate(()=>{$('#arrival button')?.click();frames60(18)});
 await turn(-282,2);await act('W',170);await tick(24);await turn(342);await act('W',119);await tick(26);
 await turn(-342,104);await tick(15);await view('gallery','See Melbourne');
 await use('#interact');await use('#book .action');await view('wall');await use('#close');
 await use('#bag');await use('[data-item=latest]');await use('#book .inspect .action');
 await page.waitForFunction(()=>$('#book .print')?.naturalWidth>0,null,{timeout:3300,polling:35});
 await view('cabinet');
 const download=page.waitForEvent('download',{timeout:3300});
 await use('#book .action');
 const file=await download;
 if(!/\.jpg$/.test(file.suggestedFilename()))throw Error('Expected a JPEG');
 const {size}=require('node:fs').statSync(await file.path());
 if(size<15000)throw Error('Small print '+size);
 console.log('Downloaded',size,'bytes')

}
