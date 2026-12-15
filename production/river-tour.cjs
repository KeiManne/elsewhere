module.exports=async({page,phone,resize,tick,act,turn,use,stop})=>{
 const view=async(label,prompt)=>{
   await page.evaluate(()=>{drawNow=true;frames60(5);drawNow=false});
   await stop(label,prompt);
   if(process.argv.includes('--memory')){
     const {live,peak,texture,buffer,renderbuffer,unknown}=await page.evaluate(()=>window.allocation());
     if(unknown.length)throw Error('Unknown format '+unknown);
     console.log(label,'MiB',[live,peak,texture,buffer,renderbuffer].map(x=>+(x/1048576).toFixed(2)))
   }
   const sample=await page.evaluate(()=>window.survey?.());
   if(sample)console.log(label,sample)
 };
 const photos=process.argv.includes('--photos');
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
     await use('#interact');await tick(8);await view('ring');
     await tick(1780);await view('off');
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
