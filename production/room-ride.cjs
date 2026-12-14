// Real-time inputs on the standalone game. No camera or timing hooks.
module.exports=async({zone,p,c,hit,touch,press,nap})=>{
 const use=()=>touch?hit('#interact'):p.keyboard.press('e');
 const wait=async text=>{
   try{await p.waitForFunction(text=>document.querySelector('#interact span').textContent.includes(text),text,{timeout:4200})}
   catch(e){throw Error('Expected '+text+' at '+await p.locator('#stage').innerText(),{cause:e})}
 };
 const area=id=>p.waitForFunction(id=>document.querySelector('#stage').dataset.place===id,id,{timeout:6000});
 async function turn(dx,dy=0){
   if(!touch){
     await p.mouse.move(640-dx/2,360-dy/2);await p.mouse.down();
     await p.mouse.move(640+dx/2,360+dy/2,{steps:23});await p.mouse.up();return
   }
   const n=Math.ceil(Math.max(Math.abs(dx)/464,Math.abs(dy)/642));
   for(let i=0;i<n;i++){
     const point=t=>[{x:195+dx/(n*1.75)*(t-.5),y:390+dy/(n*1.75)*(t-.5),id:24}];
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(0)});
     for(let j=1;j<=22;j++){
       await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(j/22)});await nap(13)
     }
     await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }
 }
 if(zone==='flask'){
   // Use the drag to aim, then follow the heading on the skiff. The saved
   // inventory is from the Saltwell pickup. There is no position preset.
   await turn(-194);await nap(367);await press('w',9380);
   await hit('#switch');await nap(655);
   try{await wait('Give Ama')}catch(e){await p.screenshot({path:process.argv[2]+'/missed.jpg'});throw e}
   await use();await nap(6100);await hit('#reply');await nap(5170);
   await wait('Talk to Ama');return
 }
 if(zone==='lastcall'){
   await press('d',1600);await press('w',touch?960:700);await wait('Go upstairs');await use();await area('jazz');await nap(1920);
   if(touch)await turn(116);
   await press('w',1040);await press('a',2050);await wait('from Ren');await nap(290);await use();await nap(7120);
   await hit('#exit');await area('city');await nap(1700)
 }else if(zone==='latepress'){
   await nap(1730);await press('w',touch?1240:1250);await wait('Put a record');await use();await nap(1440);
   for(const k of [1,3,5,8,7,5]){
     if(touch)await hit('[aria-label="Play note '+k+'"]');else await p.keyboard.press(String(k));
     await nap(k===8?505:205)
   }
   await nap(970);await use();await nap(1720)
 }else if(zone==='bluecorner'){
   await hit('#exit');await area('city');await nap(740);
   if(await p.locator('#arrival button').isVisible())await hit('#arrival button');
   await wait('Enter Integr8');await use();await area('gym');await nap(1210);
   await press('d',1345);await press('w',2810);await wait('shields');await nap(480);await use();await wait('Run outside');await nap(610);
   await use();await area('city');
   await p.locator('.pursuit').waitFor({state:'attached'});
   await p.locator('.pursuit').waitFor({state:'detached',timeout:27200});
   await wait('Enter Integr8');await nap(750);await use();await area('gym');await nap(1430)
 }else if(zone==='roundtrip'){
   await nap(940);await press('w',1100);await wait('Spar');await use();await nap(2600);
   for(let i=0;i<7;i++){
     if(touch)await hit('[data-control='+(i%3?'swing':'tool')+']');else await p.keyboard.press(i%3?'x':'g');
     await nap(745)
   }
   await nap(27600);await wait('Spar');await nap(1300)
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
