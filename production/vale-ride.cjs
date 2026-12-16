// Real controls, wall clock and an empty inventory. No injected positions.
module.exports=async function play({zone,p,c,hit,touch,nap,press}){
 const finger=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:8,x,y}]});
 async function look(dx,dy,duration=325){
   const k=touch?1.75:1,n=Math.ceil(duration/(touch?34:16));
   const x=touch?(dx<0?331:65):622,y=touch?328:334;
   if(touch)await finger('touchStart',x,y);
   else{await p.mouse.move(x,y);await p.mouse.down()}
   const start=Date.now();
   for(let i=1;i<=n;i++){
     const u=i/n,a=u*u*(3-2*u);
     await (touch?finger('touchMove',x+dx*a/k,y+dy*a/k):p.mouse.move(x+dx*a,y+dy*a));
     await nap(start+duration*u-Date.now())
   }
   if(touch)await finger('touchEnd');else await p.mouse.up();
   await nap(110)
 }
 async function use(button,key,ms){
   if(touch){
     const b=await p.locator('[data-control='+button+']').boundingBox();
     await finger('touchStart',b.x+b.width/2,b.y+b.height/2);await nap(ms);await finger('touchEnd')
   }else{await p.keyboard.down(key);await nap(ms);await p.keyboard.up(key)}
 }
 async function together(control,walk,duration,lift=72){
   const b=await p.locator('[data-control='+control+']').boundingBox();
   const joy=await p.locator('#joystick').boundingBox();
   const finger=(move,button)=>c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
     ...move?[{id:22,x:joy.x+joy.width/2,y:joy.y+joy.height/2-33}]:[],
     ...button?[{id:24,x:b.x+b.width/2,y:b.y+b.height/2}]:[]
   ]});
   const jump=control==='jump',key=jump?'Space':'c',forward='ArrowUp';
   if(touch)await finger(jump,!jump);else await p.keyboard.down(jump?forward:key);
   await nap(walk);
   if(touch)await finger(true,true);else await p.keyboard.down(jump?key:forward);
   if(jump){
     await nap(lift);
     if(touch){await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await finger(true,false)}
     else await p.keyboard.up(key)
   }
   await nap(duration);
   if(touch)await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else{await p.keyboard.up(forward);if(!jump)await p.keyboard.up(key)}
 }
 if(zone==='orchard'){
   // Ride across the actual seam. Let the establishing shot play and
   // back out onto the skiff without a shortcut or a map transition.
   const here=()=>p.locator('#stage').getAttribute('data-place');
   // Turn by a measured drag. A one-frame difference on the stick is
   // over ten metres of lateral drift at this distance.
   await require('./turn.cjs')({p,c,touch,nap})(touch?-319:-325);
   await nap(620);await press('w',20240);
   if(await here()!=='valley')throw Error('Missed the orchard on approach');
   // Touching the stick during the establishing shot hits the scenery.
   // Wait for the controls, then back up in the same lane.
   await p.locator('#stage[data-place=valley]:not(.cinema)').waitFor({timeout:8400});
   await nap(650);await press('s',3310);await nap(1460);
   if(await here()!=='dunes')throw Error('Did not cross back to the dunes')
 }else if(zone==='joiner'){
   await nap(615);await look(-48,-61,410);await press('w',635);await nap(460);
   const talk=async()=>{
     if(!(await p.locator('#interact').textContent()).includes('Moss'))throw Error('Missed Moss');
     await hit('#interact')
   };
   await talk();await nap(4830);await hit('#reply');await nap(1070);await look(0,124,520);
   await nap(370);await use('primary','x',680);await nap(615);await press('w',295);await nap(2430);
   await hit('#bag');await nap(715);await hit('[data-product="2"]');await nap(620);await hit('.v-make');await nap(787);
   await hit('.v-foot button');await nap(533);
   if(!await p.evaluate(()=>localStorage.getItem('km.vale.planks')))throw Error('Did not craft planks');
   await press('s',300);await look(0,-123,610);await nap(479);await talk();await nap(6570)
 }else if(zone==='pasture'){
   await nap(450);await look(372,9,972);await press('w',927);await nap(415);
   await look(-30,0,317);
   for(const line of [/Wrong ear/,/That’s the spot/]){
     const prompt=await p.locator('#interact').innerText();
     if(!prompt.includes('calf'))throw Error('Missed the calf: '+prompt);
     await hit('#interact');await nap(418);
     if(!line.test(await p.locator('#toast').innerText()))throw Error('Forgot the scratch');
     await nap(2260)
   }
 }else if(zone==='bell'){
   await nap(570);await press('d',815);await nap(360);await press('w',3092);await nap(515);
   await look(-449,-60,1125);await nap(465);
   await together('crouch',1230,641);await nap(410);await hit('#interact');await nap(540);
   await together('crouch',320,1570);await nap(1080);
   await look(445,-44,936);await look(445,32,809);await nap(970)
 }else if(zone==='keeper'){
   await nap(510);await press('d',294);await nap(262);await press('w',1365);await nap(325);
   await look(150,0,510);await hit('#interact');await nap(2020);
   if(!(await p.locator('#reply').innerText()).includes('left you a cup'))throw Error('Missed Yui on return');
   await hit('#reply');await nap(5150);await hit('#interact');await nap(1490);
   if(!(await p.locator('#subtitles span').innerText()).includes('hear him'))throw Error('Missing bell reaction');
   await nap(2680);await look(-150,54,542);await press('w',1140);await nap(670)
 }else if(zone==='tea'||zone==='eaves'){
   await nap(380);await use('primary','x',610);await nap(722);
   await press('w',847);await nap(290);await press('d',294);await nap(278);
   await press('w',526);await nap(320);await look(150,0,510);
   await hit('#interact');await nap(5700);await hit('#reply');await nap(690);
   await look(-150,0,468);await press('a',294);await nap(350);
   await press('w',4750);await nap(540);await hit('#interact');await nap(1290);
   await look(449,79,921);await press('w',865);await nap(470);await use('secondary','g',68);
   await nap(440);await look(0,-66,317);
   if(zone==='eaves'){
     await together('jump',119,873,685);await nap(735);
     await look(430,40,1090);await look(222,0,730);await nap(560);
     await press('w',752);await nap(2210);
     await look(414,99,995);await look(280,0,694);await nap(360);
     await press('w',647);await nap(938);
     await look(449,-87,941);await press('w',410);await nap(303);await press('a',266);
     await look(-124,-54,634);await nap(462);
     if(!(await p.locator('#interact').innerText()).includes('Pour tea'))throw Error('Missed tea after the ridge');
     await hit('#interact');await nap(2284);
     if(await p.evaluate(()=>localStorage.getItem('km.valley.tea'))!=='full')throw Error('Missed the pot');
     return
   }
   await together('jump',119,1586);
   await nap(931);await press('a',423);await nap(643);await hit('#interact');await nap(2022);
   await hit('#interact');await nap(1750);
   if(await p.evaluate(()=>localStorage.getItem('km.valley.tea'))!=='empty')throw Error('Missed the first cup');
   // Take the ground-floor opening back to the same end of the bridge.
   await look(-449,-41,625);await look(-449,21,629);
   await press('a',742);await nap(310);await press('w',2405);await nap(410);
   await look(-449,0,811);await press('w',4200);await nap(420);await look(-449,28,746);
   if(!(await p.locator('#interact').textContent()).includes('Yui'))throw Error('Missed Yui coming back');
   await hit('#interact');await nap(1950);await hit('#reply');await nap(3380);
   if(await p.evaluate(()=>localStorage.getItem('km.yui.tea'))!=='empty')throw Error('Missing answer')
 }else if(zone==='falls'){
   await nap(430);await use('primary','x',621);await nap(575);
   await press('w',2855);await nap(453);await look(449,119,965);
   await nap(340);await use('primary','x',703);await nap(657);
   const gap=await p.evaluate(()=>JSON.parse(localStorage.getItem('km.valley.v1')||'[]').some(([i,b])=>i===42122&&b===0));
   if(!gap)throw Error('Missed the red plank');
   await look(0,-123,552);await press('w',293);await nap(538);
   await look(0,-86,717);await press('w',4490);await nap(339);
   await press('a',412);await nap(351);await press('w',3367);await nap(319);
   await press('d',648);await nap(384);await look(0,-107,1082);
   if((await p.locator('#toast').textContent()).includes('Aim at the face'))throw Error('Pan started mining');
   await press('w',3296);await nap(975);await look(49,-52,782);await nap(957);
   await look(-470,68,1370);await look(-474,85,1345);await nap(1110);
   if(!/dive/.test(await p.locator('.v-hint').textContent()))throw Error('Missed the last pool');
   await press('w',2136);await nap(620)
 }else if(zone==='brook'||zone==='bank'){
   await nap(850);await press('d',816);await nap(290);await press('w',835);await nap(360);
   await look(0,76);await nap(380);await use('primary','x',774);await nap(1850);
   await press('w',touch?357:372);await nap(680);await look(0,180);await nap(430);
   await use('secondary','g',96);await nap(680);
   console.log('Bank',await p.evaluate(()=>[localStorage.getItem('km.valley.v1'),localStorage.getItem('km.valley.loose')]));
   await look(-277,-262,940);await nap(670);
   if(zone==='bank')return;
   await look(277,0,720);
   await press('w',1100);await nap(480);await look(-270,-49,775);await nap(760);
   await look(270,25,750);await press('s',540);await nap(625)
 }else{
   await nap(750);await look(0,-81);await nap(1020);await look(0,81);
   await use('primary','x',610);await nap(1070);await press('w',875);await nap(770);
   await hit('#bag');await nap(570);await hit('[data-product="3"]');await hit('.v-make');await nap(860);
   await hit('.v-foot button');await nap(340);
   await look(0,-62);await press('w',1905);await nap(570);
   await look(388,0,950);await nap(1230);await look(-388,0,955);
   await press('w',3200);await nap(270);await hit('#interact');await nap(1450);
   await hit('#exit');await nap(1450)
 }
};
