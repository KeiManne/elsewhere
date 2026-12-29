module.exports=async function broadway({page,phone,resize,tick,act,turn,use,stop}){
 const move=async(keys,n,until='')=>{await act(keys,n,until);await tick(15)};
 const arrive=place=>page.waitForFunction(k=>{frames60(1);return at()===k&&!$('#stage').inert},place,{polling:24,timeout:12000});
 const view=async(label,prompt)=>{
   await page.evaluate(()=>{drawNow=true;frames60(6);drawNow=false});
   await stop(label,prompt);
   if(process.argv.includes('--memory')){
     const {live,peak,texture,buffer,renderbuffer,unknown}=await page.evaluate(()=>window.allocation());
     if(unknown.length)throw Error('Unknown format '+unknown);
     console.log(label,'MiB',[live,peak,texture,buffer,renderbuffer].map(x=>+(x/1048576).toFixed(2)))
   }
 };
 const useIt=async()=>{await use('#interact');await tick(6)};
 const shoot=async()=>{
   await view('top','Photograph Seventh Avenue');await useIt();await tick(63);
   await view('finder','Take photo');await use('#interact');await view('shot');
   await tick(17);await view('offer','Show your photo');await useIt();await tick(10);
   await page.waitForFunction(()=>{frames60(6);return prompted().includes('End the show')},null,{polling:17,timeout:5000});
   await tick(57);await view('show','End the show');
   await move('A',4);await view('shift');
   await useIt();await tick(41);await view('again','Photograph Seventh Avenue');
   if(phone){
     await resize(844,390);await tick(12);await useIt();await tick(63);
     await view('second','Take photo');await use('#interact');await view('landscape');
     await tick(12);await useIt();
     await page.waitForFunction(()=>{frames60(4);return prompted().includes('End the show')},null,{polling:17});
     await tick(63);await view('rotated','End the show');
     await tick(855);await view('timeout','Photograph Seventh Avenue');
     await resize(390,844);await tick(6)
   }
 };
 await tick(15);
 if(process.argv.includes('--lyrebird')){
   // On touch, walk the last leg with a partial stick deflection.
   const leg=async(keys,n)=>{
     if(!phone)return move(keys,n);
     const b=await page.locator('#joystick').boundingBox();
     await page.evaluate(n=>{
       $('#joystick').addEventListener('pointerdown',e=>{
         test(e.pointerType==='touch','touch joystick');frames60(n)
       },{once:true})
     },n);
     const left=keys==='CA';
     await page.touchscreen.tap(b.x+b.width/2-(left?13:0),b.y+b.height/2-(left?0:32));
     await tick(15)
   };
   await turn(16,26);await leg('W',676);await turn(68);await leg('W',297);
   await turn(241);await leg('CA',258);await view('lyrebird');
   if(!process.argv.includes('--reduce'))for(let i=0;i<4;i++){
     await page.evaluate(i=>{
       drawNow=true;
       for(let n=0;n<40&&lamps.length<=i;n++)frames60(1);
       drawNow=false;
       test(lamps.length===i+1,'No response at lamp '+i)
     },i);
     await stop('lamp'+i)
   }
   await page.evaluate(()=>{drawNow=true;frames60(140);drawNow=false});
   await view('answer');
   await page.evaluate(()=>{
     test(window.shopDrawn,'Shop shader never drawn');
     test(lamps.join(',')===(matchMedia('(prefers-reduced-motion: reduce)').matches?'':'3,2,1,0'),'Lyrebird answer '+lamps)
   });
   return
 }
 if(process.argv.includes('--train')){
   await view('train','Night train to Times Square');
   await use('#interact');await arrive('nyc');await tick(33);await view('subway');
   await move('W',147);await turn(33,43);await tick(12);
   await view('open');await turn(-641,28);await tick(8);await view('reverse');
   await turn(-33,75);await move('W',169,'Return to Flinders Street');await view('entry','Return to Flinders Street');
   await move('W',58);await view('turnstile','Return to Flinders Street');
   await use('#interact');await arrive('melbourne');await tick(33);await view('home');
   return
 }
 const lunch=process.argv.includes('--lunch'),steady=process.argv.includes('--reduce');
 const state=expected=>page.evaluate(k=>test(localStorage.getItem('km.broadway.lunch')===k,'Lunch '+k),expected);
 const walkUp=async prompt=>{await move('A',50);await move('W',405,prompt)};
 if(lunch){
   await walkUp('Talk to Rita');
   // Reduced motion leaves the camera where the player pointed it.
   if(steady)await turn(235,58);
   await useIt();await page.evaluate(()=>{tap('KeyE');test(!$('#reply').hidden,'No accidental double tap')});
   await tick(35);await view('rita');await use('#later');await tick(24);await state(null);
   await useIt();await tick(30);await use('#reply');await tick(19);await state('carrying');
   await use('#bag');await use('[data-item=lunch]');await view('packed');
   await use('.inspect .action');await tick(26);
   await page.reload();
   await page.evaluate(()=>{
     frames60(2);click('#start');$('#arrival button')?.click();frames60(4);click('#map');click('[data-go=nyc]')
   });
   await arrive('nyc');await tick(61);await state('carrying')
 }
 await view('arrival');
 await move('A',26);await move('W',8);
 await turn(-50,12);await move('W',437);await view('block');
 // Take the crosswalk ahead of the line of cabs on 43rd.
 await turn(88,-10);await move('A',43);await move('W',206);await view('crossing');
 await move('D',38);await move('W',236);await view('plaza');
 await move('W',312);await view('fortyfour');
 await turn(-81);await move('W',201);await view('choir');
 await turn(81);await move('W',374);await view('north');
 await move('W',340);await view('here');
 await move('W',173);await view('broadway');
 await turn(-321,-9);await move('W',359);await view('over');
 await turn(321);await move('W',308);await view('marquis');
 await move('W',366);await view('sixth');
 await move('W',156);await move('A',15);await move('W',209);await view('cross');
 await move('D',54);
 await move('W',356);await view('drums');
 if(lunch){
   await move('W',34);await move('D',28,'Give Lou his lunch');await view('lou-cart','Give Lou his lunch');
   if(steady)await turn(299,86);
   await useIt();await tick(73);await view('lou');await use('#reply');
   if(process.argv.includes('--unbox')){
     for(let i=0;i<5;i++){await tick(1);await view('lid-'+i)}
   }else await tick(40);
   await view('sushi');
   if(steady)await turn(-299,-86);
   await move('A',55);await state('opened');
   await move('D',77,'Talk to Lou');await useIt();await tick(323);await state('message');
   await use('#bag');await use('[data-item=lunch]');await view('love');await use('.inspect .action');await tick(15);
   await page.evaluate(()=>tap('KeyR'));await tick(15);
   await walkUp('Tell Rita he loves her');
   if(steady)await turn(235,58);
   await useIt();await tick(119);await view('phone');
   await use('#map');await use('#close');await tick(22);await state('message');
   await useIt();await tick(385);await state('saved');
   await useIt();await tick(65);await view('recording');
   await use('#bag');await page.evaluate(()=>test(!$('[data-item=lunch]'),'Lunch delivered'));
   return
 }
 await move('W',218);await view('stairs');
 if(process.argv.includes('--tickets')){
   // Walk around the east rail. No saved position or debug camera.
   await move('D',40);await move('W',298);await move('A',99);
   await turn(-641,36);await tick(22);await view('marquee');
   await move('CW',108);await view('window','Ask for the last two');
   await useIt();await tick(60);await view('offer');
   await use('#later');await tick(46);await view('decline','Ask for the last two');
   await useIt();await tick(61);await use('#reply');await tick(102);
   await view('printer');await tick(17);await view('slide');await tick(76);
   await view('tray','Take both tickets');
   const check=held=>page.evaluate(held=>test((localStorage.getItem('km.duffy.tickets')==='G12')===held,'Pair saved once in hand'),held);
   await check(false);await useIt();await tick(12);await view('pinch');
   await tick(56);await check(true);await view('dates','Pocket the tickets');
   await useIt();await tick(49);await view('sold','Talk to Vera');
   await useIt();await tick(61);await view('return');
   await move('S',36);await use('#bag');await use('[data-item=G12]');await view('bag');
   await use('.inspect .action');await tick(48);await view('pair','Pocket the tickets');
   await useIt();await tick(42);await check(true);
   await page.evaluate(()=>test(!found().includes('broadway-print'),'A ticket cannot claim the photograph'));
   return
 }
 await move('A',63);await move('W',214);await turn(-623,58);await tick(20);
 await shoot();
 const ref=await page.evaluate(()=>{
   test(found().includes('broadway-print'),'Show started');
   test($('#post').textContent.includes('0/4'),'A photograph cannot award a stamp');
   const k=localStorage.getItem('km.print.duffy');
   test(k&&k===localStorage.getItem('km.print.last'),'Seventh Avenue is the latest print');
   return k
 });
 if(!process.argv.includes('--slow-print')){
   await page.reload();
   await page.evaluate(key=>{
     test(localStorage.getItem('km.print.duffy')===key,'Saved reference after reload');
     frames60(2);click('#start');$('#arrival button')?.click();frames60(4);
     click('#map');click('[data-go=nyc]')
   },ref);
   await arrive('nyc');await tick(44)
 }
 await use('#bag');await use('[data-item=duffy]');await use('#book .inspect .action');
 await page.waitForFunction(()=>$('#book .print')?.naturalWidth>0,null,{timeout:4100,polling:37});
 await view('print');
 const event=page.waitForEvent('download',{timeout:4100});
 await use('#book .action');
 const image=await event;
 if(image.suggestedFilename()!=='Elsewhere-duffy.jpg'||require('node:fs').statSync(await image.path()).size<15000)throw Error('Incomplete print');
 await tick(8);await page.evaluate(()=>test(!$('#stage').inert,'Return to the street after download'))
}
