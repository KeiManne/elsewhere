// The local recorder runs against a fresh profile with ordinary controls.
module.exports=async function ride({zone,p,c,hit,touch,press,nap}){
 const swing=()=>touch?hit('[data-control=swing]'):p.keyboard.press('x');
 const use=()=>touch?hit('#interact'):p.keyboard.press('e');
 const label=()=>p.locator('#interact span').textContent();
 const walk=async(key,ms)=>{await press(key,ms);await nap(435)};
 const expect=async text=>{if(!(await label()).includes(text))throw Error('Missed '+text+'. Found '+await label())};
 if(zone==='bridge'){
   await walk('w',8380);await expect('bridge');await use();await nap(3020);
   await walk('w',1666);await walk('a',1267);await expect('Nessa');await use();await nap(4450);
   await walk('d',1267);await expect('Tune');await use();await nap(1850);
   await walk('a',1267);await expect('Nessa');await use();await nap(4240);
   await walk('d',1267);await expect('Switch off');
   await walk('w',1433);await walk('d',1267);await walk('w',780);await expect('Emil');await use();await nap(4290);
   await walk('s',780);await walk('a',1267);await expect('chart');await use();await nap(2760);
   await walk('d',1267);await walk('w',780);await expect('Emil');await use();await nap(4410)
 }else if(zone==='sorting'){
   const throwBox=async()=>{
     await p.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('Throw now'),null,{timeout:5800});
     await use();await nap(1220)
   };
   await use();await nap(525);await walk('w',2300);
   await expect('parcel toss');await use();await nap(4640);
   // Deliberately miss a throw before going for three deliveries.
   await p.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('Throw parcel'),null,{timeout:5900});
   await use();await nap(3100);
   for(let i=0;i<3;i++)await throwBox();
   await nap(1890);await walk('w',617);await expect('Rebuild');await use();await nap(2150);
   await expect('Launch');await use();await nap(1530);await walk('w',900);await walk('a',166);
   for(let i=0;i<2;i++){
     await p.waitForFunction(()=>document.querySelector('#interact span').textContent.includes('Talk to Zip'),null,{timeout:8000});
     await use();await nap(4570)
   }
 }else if(zone==='sentries'){
   await walk('w',1215);await walk('d',267);await expect('Moss');await use();await nap(4875);
   await walk('a',535);await expect('Clove');await use();await nap(3940);
   await expect('Clove');await use();await nap(3700)
 }else if(zone==='saucers'){
   const reply=async()=>{await hit('#reply');await nap(371)};
   await walk('s',3200);await walk('d',4900);await expect('Last Saucer');
   await use();await nap(6850);await reply();
   await expect('Take 1');await use();await nap(1460);
   await walk('a',1195);await walk('d',1195);await expect('Resume');
   await use();await nap(3600);await reply();await expect('5 left');
   await use();await nap(1380);await walk('s',303);await expect('Take 2');
   await use();await nap(4170);await reply();await use();await nap(1270);
   await walk('w',300);await use();await nap(4930);
   if(touch)await hit('#later');else await p.keyboard.press('Escape')
 }else if(zone==='mandarin'){
   await walk('w',5316);await walk('a',818);await expect('03');await use();await nap(2860);
   const turn=require('./turn.cjs')({p,c,touch,nap});
   await use();await nap(510);await walk('d',818);
   await turn(1122);await nap(380);await walk('w',9067);
   await turn(561);await nap(380);await walk('w',1133);await walk('d',834);await walk('s',250);
   await expect('Sit at the bar');
   await use();await nap(7490);await expect('Stand up');await use();await nap(1200)
 }else if(zone==='hatches'){
   const turn=require('./turn.cjs')({p,c,touch,nap});
   await walk('s',3200);await walk('d',4890);await expect('Last Saucer');
   await walk('a',4630);await walk('s',540);
   await turn(-561);await nap(540);
   await walk('w',1080);await nap(2080);
   if(!/Dance|twin|droid/i.test(await label()))throw Error('Missed the band. Found '+await label());
   await turn(1122);await nap(350);await walk('w',1530);
   await turn(-561);await walk('w',3730);
 }else if(zone==='berths'){
   await walk('s',3200);await walk('d',4900);await walk('w',1150);
   await walk('d',1800);await expect('Tove');await use();await nap(7570);
   await walk('a',650);await walk('s',2200);await walk('d',654);
   await expect('Milo');await use();await nap(5310)
 }else if(zone==='postcard'){
   const turn=require('./turn.cjs')({p,c,touch,nap});
   await walk('s',3200);await walk('d',1783);await walk('s',365);await turn(-1122);await nap(410);
   await expect('postcard');await use();await nap(4390);await expect('mail press')
 }else if(zone==='flyby'){
   await walk('s',3200);await walk('d',3950);await walk('s',1017);
   await walk('d',2850);await walk('w',766);await walk('d',166);
   await expect('mail run');await use();await nap(7400);await use();await nap(1210)
 }else if(zone==='nursery'){
   const turn=require('./turn.cjs')({p,c,touch,nap});
   await use();await nap(930);await turn(1122);
   await walk('w',5360);
   if(!(await label()).includes('seal'))throw Error('Missed the nursery. Found '+await label());
   await use();await nap(1090);await walk('w',3150);
   if(!(await label()).includes('seed'))throw Error('Missed the library. Found '+await label());
   await nap(1270);await use();await nap(1940);await hit('#close');
   await turn(-1122);await walk('w',4170)
 }else if(zone==='aster'){
   await hit('#bag');await hit('[data-item=shuttle]');await hit('.inspect .action');
   await nap(4950);await expect('End flight');await press('a',1080);
   await nap(2310);await press('d',1240);await nap(10510);
   if((await label()).includes('End flight'))throw Error('The courier missed the pad')
 }else if(zone==='chorus'){
   await nap(1660);await expect('Dance with the twins');await use();await nap(1740);await expect('Step out');
   await nap(10570);await expect('Dance again');await use();await nap(2230);
   await walk('s',973);await nap(560);
   if((await label())==='Step out')throw Error('Walking away did not end the dance')
 }else if(zone==='dance'){
   // One complete chorus at 141 bpm. Leave both performers in shot.
   await nap(14400);
   await swing();await nap(550);
   if(!await p.locator('.sparDisplay').isVisible())throw Error('The twins missed the invitation')
 }else if(zone==='duel'){
   await walk('w',500);await walk('d',600);await walk('w',741);
   if(!(await label()).includes('drummer'))throw Error('Missed the drummer, found '+await label());
   await use();await nap(5020);await hit('#reply');await nap(740);
   if(!(await label()).includes('Challenge'))throw Error('Missed Bay 02');
   await use();await press('w',532);
   for(let i=0;i<102;i++){
     if(await p.locator('.bind').isVisible()){
       await nap(374);await hit('.bind')
     }else await swing();
     await nap(277);
     if((await label()).includes('Replay'))break
   }
   await nap(1420);
   if(!(await label()).includes('Replay'))throw Error('The night shift won, retry the route.')
 }else if(zone==='washer'){
   const at=async(key,ms,role,hold)=>{
     await walk(key,ms);
     if(!role)return;
     await expect(role);await use();await nap(hold)
   };
   await nap(1730);
   await at('d',216);await at('w',232,'red twin',2960);
   await at('a',515);await at('w',181,'blue twin',4620);
   await at('w',316);await at('a',182,'Wake',3070);
   await at('w',366,'Kit',5270);
   await at('s',962,'Settle',5510);
   await at('s',187,'Ollo',3850);
   await at('w',485);await at('d',1561,'glass',2240);
   await at('w',350,'Roz',3340);
   await at('a',910,'amber',800)
 }else if(zone==='solos'){
   await walk('w',500);await walk('d',600);await walk('w',888);
   await expect('drummer');await use();await nap(7950);await hit('#later');await nap(810);
   await walk('a',617);await expect('pianist');await use();await nap(4170);
   await walk('a',617);await expect('horn');await use();await nap(5650)
 }else if(zone==='round'){
   const find=async(key,text,ms)=>{
     await walk(key,ms);
     for(let i=0;i<6&&!(await label()).includes(text);i++)await walk(key,113);
     if(!(await label()).includes(text))throw Error('Missed '+text+', got '+await label());
     await use()
   };
   await walk('w',560);await find('a','Wake',521);await nap(2530);
   await find('s','Settle',286);await nap(4090)
 }else if(zone==='band'){
   await nap(3050);
   for(let i=0;i<3;i++){await swing();await nap(296)}
   await nap(4950);
   await press('w',825);await nap(470);await press('a',556);await nap(470);
   if((await p.locator('#interact span').textContent()).includes('Wake'))await use();
   await nap(2730);await press('d',559);await nap(400);await press('s',1670);await nap(900)
 }else{
   await use();await nap(1440);await use();await nap(1220);await press('w',4820);await nap(2960)
 }
}
