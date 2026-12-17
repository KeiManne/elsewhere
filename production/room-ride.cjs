// Real-time inputs on the standalone game. No camera or timing hooks.
module.exports=async({zone,p,c,hit,touch,press,nap})=>{
 const use=()=>touch?hit('#interact'):p.keyboard.press('e');
 const wait=async(text,timeout=4200)=>{
   try{await p.waitForFunction(text=>document.querySelector('#interact span').textContent.includes(text),text,{timeout})}
   catch(e){throw Error('Expected '+text+' at '+await p.locator('#stage').innerText(),{cause:e})}
 };
 const area=id=>p.waitForFunction(id=>document.querySelector('#stage').dataset.place===id,id,{timeout:6000});
 const turn=require('./turn.cjs')({p,c,touch,nap});
 if(zone==='local'){
   await nap(1287);await turn(38,36);await press('d',354);await nap(509);
   await turn(-641,103);await nap(1125);
   await press('w',4506,'Return to Flinders Street');await press('w',824);
   await turn(0,-73);await nap(6097);
   await turn(637,-155);await nap(853);
   await press('w',3290);await turn(-114,-24);await nap(1089);await turn(116,23);
   await turn(-643,183);await nap(632);
   await press('w',5385,'Return to Flinders Street');await press('w',702);
   await turn(0,-68);await nap(1858);await use();await area('melbourne');await nap(2156);return
 }
 if(zone==='lights'){
   // A taxi can delay either crossing. Follow progress on the visible
   // radar instead of assuming a fixed time between streets. Its chart
   // covers 473 m centred 37 m south of the junction (field.js).
   await p.evaluate(()=>{
     const dial=document.querySelector('#radar canvas').getContext('2d');
     const draw=dial.drawImage;
     dial.drawImage=function(sheet,u,v,w,h){
       const mid=this.canvas.width/2;
       window.block=[(mid-u-w/2)*473/w,37+(mid-v-h/2)*473/h];
       return draw.call(this,sheet,u,v,w,h)
     }
   });
   const walk=(z,seconds,axis=1)=>press('w',seconds*1000,()=>p.waitForFunction(([axis,z])=>window.block?.[axis]<=z,[axis,z],{timeout:seconds*1000}));
   await nap(1204);await turn(-50,12);await press('w',7282);await nap(576);
   await turn(88,-10);await walk(111.14,23);await nap(453);
   await turn(-81);await press('w',3350);await nap(367);
   await turn(81);await walk(15.64,24);await nap(501);
   await turn(-321,-9);await walk(-18.63,16,0);await nap(656);
   await turn(321);await walk(-55.24,23);await nap(340);
   await press('a',248);await nap(340);
   await walk(-73.64,8);await nap(576);await press('d',900);await nap(322);
   await walk(-123.71,17);await nap(351);
   await press('a',1052);await nap(319);
   await walk(-142.22,9);await nap(501);await turn(-623,58);
   await wait('Photograph Seventh Avenue');await nap(1380);
   await use();await wait('Take photo');await nap(1320);await use();
   await wait('Show your photo');await nap(1180);await use();
   await wait('End the show');await nap(4817);await use();await nap(890);
   await turn(206,136);await nap(987);await press('w',5071);
   await nap(1048);return
 }
 if(zone==='supper'){
   const order=async n=>touch?hit('.supper button:nth-child('+n+')'):p.keyboard.press(String(n));
   await nap(1154);await turn(273,24);await nap(1320);await turn(-205,-24);
   await press('a',883);await nap(556);await press('w',1501);await wait('Sit at the counter');
   await nap(624);await use();await p.locator('.supper').waitFor();await nap(4118);
   await order(2);await p.locator('.supper').waitFor({state:'hidden'});
   await p.locator('.supper').waitFor();await nap(1156);await order(1);
   await wait('Eat the taco');await nap(716);await use();await nap(2117);
   await hit('#switch');await nap(1931);await press('s',1493);await turn(639,-8);
   await press('a',1828,'Step outside');await nap(487);await use();await area('melbourne');
   await nap(1036);await press('w',5194);await nap(889);return
 }
 if(zone==='southbank'||zone==='citytram'){
   await nap(710);await turn(-295,-41);await nap(1455);await turn(295,41);
   await press('w',21590);await nap(420);await turn(-363,-19);await nap(845);
   await press('w',13730);
   await turn(227,-21);await nap(1130);await turn(-227,21);
   await wait('Photograph the Yarra');await use();await wait('Take photo');await nap(1670);await use();
   await nap(910);await turn(376,16);
   if(zone==='citytram'){
     await press('w',28100);await nap(313);
     await press('d',1710);await nap(391);await press('s',7900,'Ride to Chinatown');await press('s',1981);await nap(326);
     await wait('Ride to Chinatown');
     await turn(392,-9);await nap(721);await use();
     await wait('Pull cord for Town Hall',16000);
     await nap(3675);await turn(-251,-28);await nap(2870);await turn(251,28);
     await nap(11529);await turn(-185,-36);await nap(1580);await turn(185,36);
     await nap(5820);await turn(-51,-49);await nap(3733);await turn(51,49);
     await nap(4400);await turn(-472,11);await nap(1930);await turn(472,-11);
     await p.locator('.express').waitFor({state:'hidden',timeout:52000});
     await nap(3061);await press('w',6810);await nap(403);
     await turn(318,-54);await nap(2640);await wait('Photograph Chinatown');await use();await wait('Take photo');await nap(1440);await use();await nap(1359);
     await turn(0,39);await press('w',26200,'Photograph Celestial Avenue');await press('w',394);await nap(514);
     await wait('Photograph Celestial Avenue');await use();await wait('Take photo');await nap(1418);await use();
     await nap(1189);await turn(0,18);await press('w',5283);await nap(558);await turn(287,34);await nap(3189);
     await turn(-287,-34);await press('w',936);await nap(339);await turn(301,37);await nap(4483);return
   }
   await press('w',30765);await nap(220);await turn(258,-45);await nap(1365);await turn(-258,45);
   await press('w',4360);await nap(367);await wait('Photograph the station');await use();
   await wait('Take photo');await nap(1140);await use();await nap(1860);await press('w',4165);
   await nap(565);await wait('Photograph St Paul');await use();await wait('Take photo');await nap(1940);await use();
   await nap(1530);return
 }else if(zone==='studio'){
   await turn(304,-47);await nap(1360);await press('w',1760);await nap(410);
   await wait('Go upstairs to Fastlane');await use();await wait('Go downstairs',9600);
   await nap(1030);
   if(process.env.EW_CALL==='1'){
     await turn(-123);await press('w',1366);await turn(327);await nap(173);
     await press('w',3550);await turn(327,7);await press('w',383);await turn(82,57);
     await wait('Talk to Grace');await nap(483);await use();await nap(3460);
     await hit('#reply');await p.locator('#conversation',{hasText:'Wi-Fi'}).waitFor({timeout:7400});
     await wait('Talk to Grace',7640);await nap(490);await use();
     await p.locator('#conversation',{hasText:'Ethernet'}).waitFor();
     await nap(2670);return
   }
   if(process.env.EW_CAST==='1'){
     const talk=async name=>{
       await wait('Talk to '+name);await nap(386);await use();
       const caption=p.locator('#conversation',{hasText:name});
       await caption.waitFor({timeout:2200});
       if(name!=='Kev')await caption.waitFor({state:'hidden',timeout:9600})
     };
     await turn(-123);await press('w',1366);await turn(327);await nap(142);
     await press('w',850);await turn(327,7);await press('w',182);await talk('Jock');
     await nap(445);await press('s',182);await press('a',433);await talk('Gaurav');
     await nap(421);await press('a',687);await talk('Kev');
     await nap(4950);await hit('#later');await nap(554);
     return
   }
   if(process.env.EW_PIT==='1'){
     await turn(-778,-34);await nap(180);await press('w',1010);await turn(-163);
     await wait('Watch the ads');await nap(810);await use();await wait('Next ad');
     await nap(7770);await use();await nap(5460);
     await press('d',1400,'Watch the ads');await nap(205);await turn(-164,54);await nap(123);
     await press('w',1736);await turn(370);await wait('Sit in No. 31');await nap(921);
     await use();await wait('Step out');await nap(1550);
     await turn(204,-71);await nap(1204);await use();await wait('Sit in No. 31');
     await turn(284,-54);await nap(220);await press('w',1736);
     await turn(327,34);await nap(197);await press('w',2380)
   }else{
     await turn(-123);await press('w',1460)
   }
   await nap(305);
   await turn(327);await nap(480);await press('w',2095);await nap(260);
   await turn(327,-35);await wait('Talk to Kev');await nap(630);await use();
   await nap(4710);await hit('#reply');await wait('Start the fan');
   await nap(touch?976:1920);await use();await nap(8210);
   const take=await p.evaluate(()=>localStorage.getItem('km.fastlane.take'));
   if(!take)throw Error('Missing take');
   console.log('ferry',take);
   await hit('#exit');await wait('Go upstairs to Fastlane',8500);await nap(1100);
   return
 }
 if(zone==='stepsout'||zone==='afterpost'||zone==='homestead'){
   await nap(1390);await turn(323);await nap(240);
   await press('w',833);await wait('Step outside');await nap(367);await use();
   await area('dunes');await nap(1220);
   if(zone==='homestead'){
     if(await p.locator('#switch span').textContent()!=='Ride skiff')throw Error('Unexpected skiff');
     await turn(-409);await nap(1520);
     await press('w',636);await wait('Go inside');await nap(690);
     await turn(-112);await press('w',490);await nap(1460);
     await turn(-56);await press('a',372);await nap(430);
     await press('d',1120);await area('house');await nap(1350);
     if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
     await wait('Check the route to Alba');await nap(930);return
   }
   await nap(530);await press('w',1850);await nap(690);
   if(zone==='afterpost'&&!await p.evaluate(()=>JSON.parse(localStorage.getItem('km.elsewhere.v1')).includes('coordinates')))throw Error('Lost the route to Alba');
   return
 }
 if(zone==='lobby'){
   // Resume an existing delivery. The full Volga drive also visits
   // the dealer and watches the show before returning to the road.
   await wait('Take the lift');await nap(590);await use();
   await nap(3970);await press('w',1410);await wait('Give Boris');await nap(430);await use();
   await wait('Talk to Boris',8000);await nap(750);
   await press('s',1750);await wait('lift to Boris',6000);await nap(1820);
   if(!await p.evaluate(()=>JSON.parse(localStorage.getItem('km.elsewhere.v1')).includes('boss')))throw Error('Lost the delivery on the way down');
   return
 }
 if(zone==='reprint'){
   if(touch)await turn(-23);
   await press('d',1900);await nap(240);
   await press('w',7000,'Enter Afterglow');await nap(280);await wait('Enter Afterglow');
   await use();await wait('Talk to the clerk');await nap(671);
   for(const copy of ['2','3']){
     await use();await nap(612);await wait('Talk to the clerk',6500);
     if(await p.evaluate(()=>localStorage.getItem('km.afterglow.receipt'))!==copy)throw Error('Missing receipt '+copy);
     await nap(723)
   }
   return
 }
 if(zone==='takeaway'){
   if(touch)await turn(-23);
   await press('d',1900);await nap(240);
   // Walk the east pavement at 1.62 m/s. A partial stick is equivalent to C.
   if(touch){
     const b=await p.locator('#joystick').boundingBox();
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2-12.64,id:43}]});
     await nap(16660);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }else{
     await p.keyboard.down('c');await press('w',16660);await p.keyboard.up('c')
   }
   await turn(657);await nap(310);await press('w',1230);await nap(186);
   await wait('Talk to Mae',1300);await use();
   await nap(5680);await hit('#reply');await nap(4130);await wait('Talk to Mae');await use();
   await nap(4630);await press('w',390);await nap(283);
   await turn(-321);await nap(426);await press('w',894);await nap(740);
   await wait('Soda Job',1400);await turn(647);await nap(963);
   await press('w',1190);await nap(980);
   if(!await p.locator('#stage[data-place=city]').count()||await p.locator('#interact span').textContent()==='Leave shop')throw Error('Still in the shop');
   return
 }
 if(zone==='sunjack'){
   await press('w',1580);
   await press('d',1830);await wait('Play Sunjack');await nap(345);await use();
   const play=async(selector,key)=>touch?hit(selector):p.keyboard.press(key);
   await nap(4930);
   await play('.sa-swap','s');await nap(2630);
   if(await p.locator('.sa-stay:enabled').count())await play('.sa-stay','h');
   await p.locator('.sa-back').waitFor({timeout:5400});
   await nap(3720);
   await play('.sa-strong','r');await nap(3500);
   await play('.sa-leave','Escape');await nap(570);
   await use();await nap(4870);await hit('.sa-leave');await nap(790);
   if(!await p.locator('#arcade').isHidden())throw Error('Arcade still open');
   return
 }
 if(zone==='checkout'||zone==='volga'||zone==='ocean'){
   const steer=touch?await p.locator('#joystick').boundingBox():null;
   const pedal=async()=>{
     if(!touch)return p.keyboard.down('w');
     const b=await p.locator('[data-control=drive]').boundingBox();
     return c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:43}]})
   };
   const release=()=>touch?c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):p.keyboard.up('w');
   try{
     if(zone!=='ocean'){
       await nap(530);if(touch)await hit('#switch');else await use();
       await nap(2570)
     }
     if(touch){
       const x=steer.x+steer.width/2,y=steer.y+steer.height/2;
       const stick=(dx,type='touchMove')=>c.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y:y-32,id:43}]});
       await stick(0,'touchStart');await nap(1010);await stick(18);await nap(420);await stick(0);
       // A gentle turn gives the thumb a few frames of leeway on the way
       // past the Sunjack cabinet. Keep the pedal down into the avenue.
       await nap(205);await stick(-18);await nap(604);await stick(0)
     }else{
       await pedal();await nap(1010);await press('d',181);await nap(597);await press('a',312)
     }
     await wait('Afterglow');await release();
     if(zone==='ocean'){await nap(820);return}
     await use();
     await wait('Hold up');await nap(687);await use();await nap(6700);
     await require('./packing-ride.cjs')({p,c,touch,nap,use,wait});
     await wait('Leave');await use();await wait('Get back');await nap(470);
     if(touch)await hit('#switch');else await p.keyboard.press('f');
     await p.waitForFunction(()=>document.querySelector('#switch span').textContent==='Get out');
     await nap(680);await pedal();await wait('Take the lift');await release();await use();
     await nap(6390);await press('w',1460);await wait('Give Boris');await nap(320);await use();
     await wait('Talk to Boris',8000);await nap(420);
     if(!await p.evaluate(()=>JSON.parse(localStorage.getItem('km.elsewhere.v1')).includes('boss')))throw Error('Delivery missing')
     if(zone==='volga'){
       await use();await nap(700);await wait('Talk to Boris',9900);await nap(440);
       const call=async colour=>{
         await wait('Call '+colour);await nap(295);await use();
         // The prompt can still say Call on the frame of the keypress.
         // Wait for the ball to land before walking away from the rail.
         await p.waitForFunction(c=>localStorage.getItem('km.volga.call')===c,colour,{timeout:4500});
         await wait('Call '+colour,6400);await nap(596)
       };
       await press('a',494);await call('red');
       await press('s',568);await call('black');
       await press('s',285);await wait('Read the');await use();await nap(2290);await use();
       await press('w',699);await wait('Call red');
       await press('d',1040);await wait('Applaud');await nap(1320);await use();
       await wait('Applaud again');await nap(950);
       await press('a',520);await press('s',1440);await nap(3480);
       await wait('Take the lift');
       const ended=await p.evaluate(()=>['napkin','receipt','encore'].every(k=>!!localStorage.getItem('km.volga.'+k)));
       if(!ended)throw Error('The croupier, receipt or encore was lost after leaving')
     }
   }catch(e){await p.screenshot({path:process.argv[2]+'/stopped.jpg'});throw e}
   return
 }
 if(zone==='witness'){
   await nap(890);
   if(touch)await hit('#weapons');else await p.keyboard.press('Tab');
   await nap(550);await hit('[data-weapon=glock]');await nap(710);
   await turn(touch?7:32);await nap(430);
   if(touch)await hit('#thumbs [data-control=swing]');else await p.keyboard.press('x');
   await nap(2500);await press('w',535);await turn(0,156);await nap(1450);
   await turn(0,-156);await nap(1700);return
 }else if(zone==='passenger'){
   await press('w',8883);await hit('#switch');await nap(480);
   await press('d',484);await nap(266);await press('w',1380);await nap(266);
   await press('d',583);await nap(365);
   // Hear the whole warning. The interrupt test deliberately talks over the last word.
   await wait('Talk to Rook');await use();await nap(7270);
   await hit('#reply');await nap(3470);await wait('Talk to Rook');await use();
   await nap(5480);await hit('#later');await nap(730);
   return
 }else if(zone==='redsteps'){
   await turn(-199);await nap(367);await press('w',9380);await hit('#switch');
   await nap(550);
   if(!await p.locator('#interact span',{hasText:'Stilgar'}).count()){
     await press('a',438);await nap(240);await press('w',274);await nap(280)
   }
   await wait('Talk to Stilgar');
   await use();await nap(7800);
   if(!await p.locator('#conversation').isHidden())throw Error('The conversation did not finish');
   await wait('Talk to Stilgar');
   return
 }else if(zone==='lookout'){
   await nap(546);await press('w',7780);await hit('#switch');await nap(1080);
   await Promise.all([press('a',5550),wait('Talk to the lookout',5800)]);await nap(520);await turn(371);await nap(1660);return
 }else if(['flask','shutter','quarry','mint'].includes(zone)){
   // Use the drag to aim, then follow the heading on the skiff. The saved
   // inventory is from the Saltwell pickup. There is no position preset.
   await turn(-194);await nap(367);await press('w',9380);
   await hit('#switch');await nap(655);
   if(zone==='quarry'){
     await wait('Talk to Ama',1000);
     await turn(179);await nap(230);
     // Sidestep the tea kettle before backing out onto the lane.
     await press('d',230);await nap(125);await press('s',902);await press('d',3420);await nap(320);
     await press('w',1920);await nap(530);await turn(0,191);await nap(830);
     await turn(-291,-216);await nap(720);await turn(-284,63);await nap(1110);
     await turn(-329,-38);await turn(-350,0);await nap(390);
     // Back down into the light and along the wall to the market.
     await press('s',1500);await nap(165);
     // Tali patrols the front of the shop. Check the prompt while crossing
     // her path, as she may be behind us by the end of the walk.
     await Promise.all([wait('Talk to Tali',5920),(async()=>{
       await press('a',3530);await nap(320);await press('w',1230);await nap(740)
     })()]);
     return
   }
   if(zone!=='shutter'){
     try{await wait('Give Ama')}catch(e){await p.screenshot({path:process.argv[2]+'/missed.jpg'});throw e}
     await use();await nap(6100);await hit('#reply');
     await wait('Take the tea',5400);await nap(628);await use();
     await nap(440);await wait('Talk to Ama',5400);await nap(600);
     if(zone==='flask')return
   }
   // The longer sidestep reaches the jamb. The shorter one passes
   // between Ama and the stonework, all the way to the growing bed.
   await turn(179);await nap(338);await press('d',zone==='shutter'?447:158);await nap(359);
   await press('w',1892);await nap(620);
   if(zone==='mint'){
     await wait('Water the mint',700);
     await use();await nap(4070);await wait('Check the mint',600)
   }
   await turn(313,109);await nap(456);await turn(315,-87);await nap(703);
   await press('w',1730);await nap(802);return
 }
 if(zone==='ferry'){
   await wait('Talk to Zia');await use();await nap(6420);await hit('#reply');await nap(520);
   if(touch)await hit('#switch');else await p.keyboard.press('f');
   await p.waitForFunction(()=>document.querySelector('#switch span').textContent==='Get out',null,{timeout:6200});
   const go=await p.locator('[data-control=drive]').boundingBox();
   if(touch)await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:go.x+go.width/2,y:go.y+go.height/2,id:43}]});
   else await p.keyboard.down('w');
   await wait('Drop Zia');
   if(touch)await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up('w');
   await use();await nap(9240);
   if(!await p.evaluate(()=>JSON.parse(localStorage.getItem('km.elsewhere.v1')).includes('pier')))throw Error('No ferry ticket')
 }else if(zone==='lyrebird'){
   await nap(650);await hit('#bag');await hit('[data-section="4"]');await hit('.inspect .action');await nap(950);
   await press('w',870);await wait('Ferry to Pier 8');await nap(430);await use();
   await wait('Skip crossing');await nap(14530);
   const view=()=>touch?hit('[data-control=view]'):p.keyboard.press('v');
   await view();await nap(3260);await view();await nap(7210);
   await turn(-641);await nap(650);await press('w',490);await wait('Ferry to North Pier');await use();
   await wait('Skip crossing');await nap(2700);await view();await nap(3370);await use();
   await nap(3460);
   if(await p.locator('#switch').isVisible())throw Error('Ferry controls after landing')
 }else if(zone==='lastcall'||zone==='nightcap'){
   await press('d',1600);await press('w',touch?960:700);
   const visit=async again=>{
     await wait('Go upstairs');await use();await area('jazz');await nap(1920);
     if(touch)await turn(116);
     await press('w',1040);await press('a',2050);await wait(again?'another from Ren':'drink from Ren');
     await nap(290);await use();
     if(again)await p.waitForFunction(()=>document.querySelector('#subtitles span').textContent==='Welcome back. The usual?',null,{timeout:2000});
     const author=again?'Douglas Adams':'Miles Davis';
     await p.waitForFunction(s=>document.querySelector('.renLine:not([hidden]) figcaption')?.textContent===s,author,{timeout:5400});
     await nap(again?4690:5910);
     if(process.env.EW_GLASS==='1'){
       await nap(1270);
       await turn(-12,75);await wait('Look at the glass');await use();await nap(1050);
       await turn(-138,40);await nap(500);await turn(231,-69);await nap(810);
       await wait('Step back');await use();await nap(721);await turn(12,-75);await nap(490)
     }
     if(process.env.EW_ROUND==='1'&&!again){
       await wait('Order another from Ren');await use();
       await p.waitForFunction(()=>document.querySelector('.renLine:not([hidden]) figcaption')?.textContent==='Douglas Adams',null,{timeout:5400});
       await nap(6040)
     }
     await turn(-854);await press('w',1630);
     await wait('Go downstairs');await use();await area('city');await nap(1870)
   };
   await visit(false);
   if(zone==='nightcap')await visit(true)
 }else if(zone==='latepress'){
   await nap(1730);await press('w',touch?1240:1250);await wait('Put a record');await use();await nap(1440);
   for(const k of [1,3,5,8,7,5]){
     if(touch)await hit('[aria-label="Play note '+k+'"]');else await p.keyboard.press(String(k));
     await nap(k===8?505:205)
   }
   await nap(970);await use();await nap(4620)
 }else if(zone==='foyer'){
   const leave=async()=>{
     await turn(641);await nap(630);await press('w',208);
     await wait('Back to Ocean Drive');await nap(580);await use();await area('city');
     await nap(1110);
     if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
     await wait('Enter Integr8')
   };
   await nap(880);await leave();await nap(590);await turn(641);await nap(685);await use();await area('gym');await nap(1450);
   await leave();await nap(810)
 }else if(zone==='bluecorner'){
   await hit('#exit');await area('city');await nap(740);
   if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
   await wait('Enter Integr8');await use();await area('gym');await nap(1210);
   await press('d',1345);await press('w',2810);await wait('shields');await nap(480);await use();await wait('Run outside');await nap(610);
   await use();await area('city');
   await p.locator('.pursuit').waitFor({state:'attached'});
   await p.locator('.pursuit').waitFor({state:'detached',timeout:27200});
   await wait('Enter Integr8');await nap(750);await use();await area('gym');await nap(1430)
 }else if(zone==='latte'){
   await nap(620);await press('a',705);await wait('Pick up your coffee');await nap(500);await use();await nap(4480);
   if(!await p.evaluate(()=>JSON.parse(localStorage.getItem('km.elsewhere.v1')).includes('phil-lid')))throw Error('No coffee on this save')
 }else if(zone==='roundtrip'||zone==='rematch'){
   await nap(940);await press('w',1100);await wait('Spar');await use();await nap(2600);
   for(let i=0;i<7;i++){
     if(touch)await hit('[data-control='+(i%3?'swing':'tool')+']');else await p.keyboard.press(i%3?'x':'g');
     await nap(745)
   }
   await nap(27600);await wait('Spar');await nap(1300);
   if(zone==='rematch'){
     await press('s',1020);await press('a',558);await wait('Pick up your coffee');await nap(360);await use();await nap(4780)
   }
 }else if(zone==='gardentag'){
   await nap(1030);await press('w',2250);await wait('Water the plant');await use();await nap(2480);
   await turn(58,117);await nap(510);await use();await nap(2200);
   await press('s',1930);await nap(760)
 }else{
   await hit('#bag');await hit('[data-item=computer]');await hit('.inspect .action');await nap(1110);
   await hit('[data-route=writing]');await nap(1330);await hit('.reader a[href$="essay-on-advice.html"]');
   await nap(1420);await hit('#close');await nap(1080)
 }
}
