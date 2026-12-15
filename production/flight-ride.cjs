// Normal-speed runs from the Sirocco start. Wait for the player's prompts
// instead of assuming a particular display rate or changing the simulation.
module.exports=async({zone,p,c,hit,touch,press,nap,returning=false})=>{
 const wait=async (text,timeout=5400)=>{
   try{await p.waitForFunction(text=>document.querySelector('#interact span').textContent.trim()===text,text,{timeout})}
   catch(e){throw Error('Expected '+text+' on '+await p.locator('#stage').innerText(),{cause:e})}
 };
 const use=()=>touch?hit('#interact'):p.keyboard.press('e');
 const fromHouse=zone==='porch'||zone==='homebound'||zone==='crosswind';
 if(fromHouse){
   await wait('Read the forwarding notice');
   await nap(820);await use();await nap(1640);await hit('.notice .action');
   await p.waitForFunction(()=>document.querySelector('#stage').classList.contains('airborne'));
   if(zone==='porch'){
     await nap(10350);await hit('.reverse');await nap(2140);await hit('.reverse');await nap(1060);return
   }
 }
 if(zone==='patrol'){
   await hit('#bag');await hit('[data-item=station]');await hit('.inspect .action');
   await p.locator('#boundary').waitFor({state:'visible',timeout:22000});
   await nap(2350);await use();await nap(4500);return
 }
 if(!fromHouse)await hit('#launch');
 if(zone==='abort'){
   await nap(2260);await hit('#launch');await nap(560);await hit('#switch');await nap(450);await hit('#switch');
   await wait('Land on Vesper',41000);await use();await nap(3560);
   await use();await wait('Land again');await nap(820);await use();
   await wait('Take off',10300);await nap(480);await use();await nap(2020);
   await use();await wait('Take off',7400);await nap(930);return
 }
 if(zone==='shelf'||zone==='crosswind'){
   await nap(710);await hit('#switch');await wait('Land on Vesper',41000);
   await nap(680);await use();await wait('Take off',10500);await nap(380);
   await press('w',5290);await wait(returning?'Read the next entry':'Read the weather log');await use();
   if(returning)await p.locator('#toast').filter({hasText:'Day 843.'}).waitFor({state:'visible'});
   await nap(2150);await wait('Read the next entry');await use();await nap(1620);
   // Drag halfway around to see the tracks and the parked skiff.
   if(touch){
     for(let swipe=0;swipe<2;swipe++){
       const point=i=>[{x:321-249.33*i/25,y:365+17*i/25,id:18}];
       await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point(0)});
       for(let i=1;i<=25;i++){
         await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:point(i)});await nap(10)
       }
       await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }
   }else{
     await p.mouse.move(1070,316);await p.mouse.down();
     for(let i=1;i<=55;i++)await p.mouse.move(1070-872.66*i/55,316+60*i/55);
     await p.mouse.up()
   }
   await nap(210);await press('w',4770);await wait('Take off');await use();await wait('Land on Vesper');
   await nap(1460);return
 }
 await nap(10700);await hit('.reverse');await nap(2030);await hit('.reverse');
 await wait('Land on Alba',39000);await nap(910);await use();
 await p.waitForFunction(()=>document.querySelector('#stage').dataset.place==='moon');
 await nap(7000);await press('w',3470);await wait('Pick up the paper');await nap(650);
 await use();await nap(1320);await hit('.turnNote');await nap(1510);
 await hit('#close');await nap(540);
 await press('s',2010);await press('a',545);await wait('Fly back to Sirocco');await nap(250);
 await use();
 await p.waitForFunction(()=>document.querySelector('#stage').dataset.place==='dunes');
 await p.waitForFunction(()=>!document.querySelector('#stage').classList.contains('airborne'),null,{timeout:35000});
 await nap(1200)
};
