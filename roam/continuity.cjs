// The saved route is deliberately out of menu order. Use a temporary profile.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),url=pathToFileURL(__dirname+'/index.html').href;
const folder=process.argv[2];if(folder)fs.mkdirSync(folder,{recursive:true});
async function run(b,touch){
 const p=await b.newPage({viewport:touch?{width:375,height:716}:{width:1300,height:813},offline:true,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(setup);
 await p.addInitScript(()=>{
   localStorage.setItem('km.mute','yes');
   if(!localStorage.getItem('km.elsewhere.v1')){
     localStorage.setItem('km.elsewhere.v1',JSON.stringify(['pier','podium','valley-block','altima','holdup','parcel','boss','liner-amber','house','coordinates']));
   }
   window.pier=()=>{
     click('#start');tick(6);mapTo('city');tap('KeyI');click('[data-section="4"]');click('.inspect .action');tick(8);
     // The ticket faces the boat. Turn back towards Zia on the landing.
     test(!prompted().includes('Zia'),'Zia is behind you');move('L',20);
     test(prompted()==='Talk to Zia','Zia at the ferry');tap('KeyE');
     test($('#reply').hidden,'no second ferry quest');
     return $('#subtitles span').textContent
   }
 });
 async function snap(name){
   if(!folder)return;
   await p.evaluate(()=>{drawNow=true;tick(1,16.67);drawNow=false});
   await p.screenshot({path:path.join(folder,name+(touch?'-touch':'')+'.jpg'),quality:94})
 }
 await p.goto(url);
 const hello=await p.evaluate(()=>pier());
 assert.match(hello,/Take the Lyrebird/);
 await snap('pier');
 await p.evaluate(()=>mapTo('dunes'));
 await p.reload();
 assert.equal(await p.evaluate(()=>pier()),hello);
 await p.waitForFunction(()=>$('#conversation').hidden,null,{polling:50,timeout:7500});
 await p.reload();
 assert.match(await p.evaluate(()=>pier()),/stopped asking/);
 await p.evaluate(()=>{
   mapTo('dunes');tap('KeyM');
   test($('[data-go=garage]').textContent.includes('Lucky'),'job shortcut resets');
   click('[data-go=garage]');tick(12);test(at()==='city'&&!prompted().includes('lift'),'return to garage');
   mapTo('dunes');mapTo('city');move('D',33);move('W',14,'Go upstairs');tap('KeyE');
   for(let i=0;i<44&&at()==='city';i++)tick();
   test(at()==='jazz'&&found().includes('jazz'),'enter Chiefs from the street');
   if(innerWidth<800)move('L',5);
   move('W',21);move('A',41);tick(3);test(prompted().includes('from Ren'),'reach Ren');
   tap('KeyE');tick(69);test(localStorage.getItem('km.chiefs.round')!=null,'finish the pour')
 });
 await p.reload();
 assert.match(await p.evaluate(()=>pier()),/Ren/);
 await p.evaluate(()=>{
   mapTo('dunes');tap('KeyT');
   for(let i=0;i<550&&prompted()!=='Land on Alba';i++)tick();
   tap('KeyE');tick(65);move('W',96,'Pick up the paper');tap('KeyE');
   test($('.answer [aria-label="42"]'),'read the paper');
   click('.turnNote');
   test(!$('.reverse').hidden,'turn it over');
   test([...document.querySelectorAll('.postmark')].map(m=>m.textContent).join(',')==='Salt Circuit,Blossom Vale,Port Nami,Death Star','stamp order')
 });
 await snap('postmarks');
 await p.evaluate(()=>{
   click('.turnNote');test($('.reverse').hidden,'read again');
   click('#close');tick(2);test(found().includes('ren-call')&&$('#subtitles span').textContent.includes('ice'),'radio callback');
   tap('KeyP');click('[data-job=answer]');click('#close');tick(2);test($('#conversation').hidden,'one call only')
 });
 assert.deepEqual(errors,[]);
 console.log('PASS',touch?'narrow touch layout':'desktop','ferry, interruption, save, garage, Chiefs, moon, stamps and radio');
 await p.close()
}
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader'])]});
 try{await run(b,false);await run(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
