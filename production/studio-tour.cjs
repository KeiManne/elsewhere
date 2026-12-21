// Called by street.cjs after entering Lucky's Garage through the normal map.
const assert=require('node:assert/strict');
module.exports=async({page,phone,tick,act,turn,use,stop,resize})=>{
 const reduced=process.argv.includes('--reduce');
 const flag=()=>page.evaluate(()=>localStorage.getItem('km.fastlane.take'));
 const prompt=async expected=>assert.ok((await page.evaluate(()=>prompted())).includes(expected),'Expected '+expected);
 const interact=async()=>{await use('#interact');await tick(2)};
 const bag=async id=>{await use('#bag');await use('[data-item='+id+']');await use('.inspect .action');await tick(8)};
 const caption=async text=>assert.ok((await page.locator('#conversation').innerText()).includes(text),'Expected '+text);
 async function meter(label){
   if(!process.argv.includes('--memory'))return;
   const {live,peak,unknown,texture,buffer,renderbuffer,largest}=await page.evaluate(()=>window.allocation());
   assert.deepEqual(unknown,[]);
   const mib=x=>+(x/1048576).toFixed(2);
   console.log(phone?'touch':'desktop',label,JSON.stringify({live:mib(live),peak:mib(peak),texture:mib(texture),buffer:mib(buffer),target:mib(renderbuffer)}));
   if(phone&&peak>160*1048576){console.log('largest',JSON.stringify(largest));assert.fail('Office exceeded 160 MiB')}
   return live
 }
 const before=await page.evaluate(()=>localStorage.getItem('km.elsewhere.v1'));
 async function cross(){
   await turn(304,-47);await tick(85);await act('W',106);await tick(20);
   await prompt('Go upstairs to Fastlane')
 }
 async function enter(){
   await interact();await tick(390);await prompt('Go downstairs');
   assert.equal(await page.locator('#exit span').textContent(),'Street')
 }
 async function leave(){
   await use('#exit');await tick(336);await prompt('Go upstairs to Fastlane');
   assert.equal(await page.locator('#exit span').textContent(),'Arrakis')
 }
 async function windows(){
   await turn(-123);await tick(2);await act('W',82);
   await turn(327);await tick(2)
 }
 async function office(){
   await windows();
   await act('W',180);await turn(327,44);await tick(3)
 }
 if(process.argv.includes('--front')){
   await turn(304,-91);await tick(85);await act('W',84);await stop('opposite');
   await turn(0,44);await tick(3);await act('W',22);await tick(20);
   await stop('entrance','Go upstairs to Fastlane');await meter('road');
   await interact();await tick(26);await stop('reach');
   await tick(18);await stop('handle');await tick(43);await stop('stairs');
   await tick(302);await prompt('Go downstairs');
   await use('#exit');await tick(248);await stop('inside');
   await tick(88);await stop('outside','Go upstairs to Fastlane');
   await act('W',58);await act('A',97);await turn(488,-63);await tick(37);await stop('corner');
   return
 }
 await cross();await stop('entrance');await meter('road');
 if(process.argv.includes('--prank')){
   const heard=()=>page.evaluate(()=>localStorage.getItem('km.fastlane.call'));
   const ferry=process.argv.includes('--saved-take')?'spin':null;
   assert.equal(await flag(),ferry);
   async function findGrace(){
     await enter();await windows();await act('W',213);
     await turn(327,7);await act('W',23);await turn(82,57);await tick(8);
     await stop('desk','Talk to Grace')
   }
   await findGrace();
   await interact();await tick(26);await stop('ask');
   await page.keyboard.press('e');await tick(24);await caption('fork');await stop('fork');
   assert.equal(await page.locator('#reply').isDisabled(),true);
   if(phone&&process.argv.includes('--rotate')){
     for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]]){
       await resize(w,h);await tick(1);await stop('ask-'+w)
     }
   }
   await tick(62);await stop('paper');
   if(phone&&process.argv.includes('--rotate')){
     for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]]){
       await resize(w,h);await tick(1);await stop('answer-'+w);
       for(const id of ['#reply','#later'])await page.locator(id).tap({trial:true,timeout:1000})
     }
   }
   await tick(160);await caption('fork');
   await use('#later');await tick(14);assert.equal(await heard(),null);
   await interact();await tick(113);await use('#reply');await tick(59);
   await caption('sharing');await stop('presenting');
   await act('S',3);await tick(290);assert.equal(await heard(),null);
   await act('W',3);await tick(6);await prompt('Talk to Grace');
   await interact();await tick(118);await use('#reply');await tick(245);await caption('Wi-Fi');
   if(phone){await act('S',3);await act('W',3)}else await page.keyboard.press('Escape');
   await tick(300);await prompt('Talk to Grace');
   assert.equal(await heard(),null);assert.equal(await flag(),ferry);
   await interact();await tick(175);await use('#reply');await tick(10);await stop('slide');
   await tick(39);await stop('return');await caption('sharing');
   await tick(51);await stop('caught');await tick(24);await stop('reach');
   await tick(12);await stop('closing');await tick(27);await stop('shut');
   await tick(55);await stop('reopen');await caption('Wi-Fi');
   await tick(84);await stop('call');await meter('presentation');
   await tick(199);assert.equal(await heard(),'1');assert.equal(await flag(),ferry);
   await prompt('Talk to Grace');await interact();await tick(34);await caption('Ethernet');await stop('wire');
   await leave();await findGrace();await interact();await tick(25);await caption('Ethernet');
   assert.equal(await page.locator('#reply').isVisible(),false);
   await leave();await enter();await windows();await act('W',51);await turn(327,7);
   await act('A',83);await act('W',39);await turn(-327,52);await tick(6);
   await prompt('Talk to Anish');await interact();await tick(34);await caption('copy of that slide');
   await stop('copy');assert.equal(await flag(),ferry);
   await leave();return
 }
 // Turn back partway up the first flight. Repeat in both directions.
 await interact();await tick(reduced?100:147);await stop('turn','Back to the street');
 await interact();await tick(23);await stop('reverse','Go back up');
 await interact();await tick(282);await stop('lounge','Go downstairs');
 await meter('first');await leave();await enter();
 const second=await meter('second');
 if(process.argv.includes('--cycles')){
   for(let n=0;n<8;n++){await leave();await enter()}
   await stop('tenth','Go downstairs');
   const tenth=await meter('tenth');
   if(second)assert.ok(tenth<=second+1048576,'Repeated visits added more than 1 MiB');
   await leave();await act('D',223);await tick(51);await stop('block');
   const block=await meter('away');
   if(block)assert.ok(block<tenth-20*1048576,'Loft remained in memory down the street');
   await act('A',223);await tick(49);await stop('return','Go upstairs to Fastlane');
   await enter();await meter('rebuilt')
 }
 if(process.argv.includes('--pit')){
   await turn(-778,-34);await tick(2);await act('W',58);
   await turn(-163);await tick(2);await stop('bay','Watch the ads');
   if(!reduced)assert(await page.evaluate(()=>window.officeFilm?.muted),'Film started with sound from the stairs');
   await use('#sound');await tick(2);
   assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
   for(const [shot,seconds] of [['launch',105],['restaurant',224],['loop',105]]){
     await interact();await tick(6);
     await page.waitForFunction(seconds=>{
       const v=window.officeFilm;
       return v?.readyState>=2&&Math.round(v.duration)===seconds&&v.currentTime>.08
     },seconds,{polling:60,timeout:8000});
     await page.waitForFunction(()=>!window.officeFilm.muted&&window.officeFilm.signal?.(),null,{polling:50,timeout:8000});
     if(shot==='launch'){
       const stage=page.locator('#stage');
       await stage.evaluate(s=>s.style.transform='translateY(-200vh)');
       await page.waitForFunction(()=>officeFilm.paused,null,{polling:40,timeout:2500});
       const time=await page.evaluate(()=>officeFilm.currentTime);
       await tick(8);await page.waitForTimeout(220);
       assert.equal(await page.evaluate(()=>officeFilm.currentTime),time,'Offscreen projector kept running');
       await stage.evaluate(s=>s.style.transform='');
       await page.waitForFunction(t=>{
         frames60(1);
         return !officeFilm.paused&&officeFilm.currentTime>t+.08
       },time,{polling:40,timeout:3500})
     }
     await page.evaluate(()=>{
       const old=window.previous;
       if(old&&(!old.paused||old.hasAttribute('src')))throw Error('Previous video still active');
       window.previous=window.officeFilm
     });
     await stop(shot,'Next ad')
   }
   await act('D');await tick(5);
   assert(await page.evaluate(()=>window.officeFilm.muted||!window.officeFilm.hasAttribute('src')),'Film audible across the room');
   await use('#sound');await tick(2);
   await turn(-164,54);await tick(2);await act('W',99);
   await turn(370);await tick(3);await stop('side','Sit in No. 31');
   await interact();await tick(11);await stop('seat','Step out');
   await turn(204,-71);await tick(5);await stop('mirror','Step out');
   await interact();await tick(3);await stop('out','Sit in No. 31');
   await interact();await act('A',3);await tick(3);await prompt('Sit in No. 31');
   await meter('cockpit');
   assert.equal(await flag(),null);
   await leave();await enter()
 }
 if(process.argv.includes('--team')){
   await windows();
   const chat=async name=>{
     await prompt('Talk to '+name);await interact();await tick(62);
     await caption(name);await stop(name);
     if(phone&&process.argv.includes('--rotate')&&(name==='Jock'||name==='Kev')){
       for(const [w,h] of [[320,568],[568,320],[844,390],[390,844]]){
         await resize(w,h);await tick(3);await caption(name);await stop(name+'-'+w);
         if(name==='Kev')for(const id of ['#reply','#later'])await page.locator(id).tap({trial:true})
       }
     }
     if(name==='Kev'||name==='Grace')await use('#later');
     await tick(296)
   };
   await act('W',51);await turn(327,7);await act('W',11);await tick(4);await chat('Jock');
   await act('S',11);await act('A',26);await tick(5);await chat('Gaurav');await act('A',41);await tick(4);await chat('Kev');
   await act('A',16);await act('W',39);await turn(-327,52);await tick(4);await chat('Anish');
   await act('D',36);await chat('Jackson');await act('D',36);await chat('Hindie');
   await act('D',46);await act('W',26);await tick(4);await chat('Bahar');
   await act('W',64);await turn(654,0);await tick(4);await act('D',46);await chat('Anakin');
   await act('D',36);await chat('Ryan');await act('D',36);await chat('Grace');
   await leave();return
 }
 await office();await stop('bench','Film the paper ferry');await meter('bench');
 async function setup(retry){
   await interact();
   if(!reduced){
     await tick(43);await caption('Kev');
     await stop(retry?'retake':'invitation');
     assert.ok((await page.locator('#reply').innerText()).includes(retry?'Film another take':'Set up the fan'));
     await use('#reply')
   }
 }
 await setup(false);await tick(28);
 await act('D',3);await tick(3);await prompt('Film the paper ferry');
 assert.equal(await flag(),null);
 async function film(spin,abort=false){
   await tick(spin?59:119);await stop(spin?'broadside':'square',reduced?'Film it straight':'Start the fan');
   if(reduced&&spin){
     if(phone)await use('[data-control=view]');else await act('V')
   }else await interact();
   if(abort){
     await tick(reduced?7:106);await act('A',3);await tick(20);
     await prompt('Film another take');return
   }
   if(!reduced){await tick(81);await stop(spin?'drift':'course');await tick(87);await stop(spin?'spin':'straight');await tick(42)}
   else await tick(49);
   assert.equal(await flag(),spin?'spin':'straight');
   await caption(spin?'it spun':'the shot');
   await stop(spin?'loose':'dock');await tick(380);await prompt('Film another take')
 }
 await setup(false);await film(false);
 await setup(true);await film(true,true);assert.equal(await flag(),'straight');
 await setup(true);await film(true);await bag('showreel');
 await stop('wall','Back to the room');await meter('projection');await interact();
 await bag('landing');await prompt('Go downstairs');
 await leave();
 assert.equal(await page.evaluate(()=>localStorage.getItem('km.elsewhere.v1')),before);
 await page.reload();
 await page.evaluate(()=>{frames60(2);click('#start');$('#arrival button')?.click();frames60(4);click('#map');click('[data-go=garage]')});
 await page.waitForFunction(()=>{frames60(1);return at()==='city'&&!$('#stage').inert},null,{polling:30,timeout:7000});
 await page.evaluate(()=>{frames60(3);$('#arrival button')?.click();frames60(43)});
 await cross();await enter();await office();
 await stop('saved','Film another take');assert.equal(await flag(),'spin');
 await bag('showreel');await tick(130);await stop('lyrebird');
 await leave()
};
