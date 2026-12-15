// node journeys.cjs output-dir [path/to/index.html] [--touch]
// Compare game cameras under the same inputs. These are seeded review shots,
// not evidence that a new player can reach the destinations unaided.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs');
const [folder,game]=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const touch=process.argv.includes('--touch');
if(!folder)throw Error('Specify a capture directory.');
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader'])]});
 try{
 const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:touch?{width:390,height:844}:{width:1366,height:810},hasTouch:touch,isMobile:touch});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(/shader error|gl_invalid|invalid_framebuffer/i.test(m.text()))errors.push(m.text())});
 await p.addInitScript(setup);
 await p.addInitScript(()=>{
   // Keep the game's adaptive quality at its normal 60 Hz setting. Long
   // routes in smoke.cjs default to a 50 ms tick to skip uninteresting frames.
   const advance=window.tick;
   window.tick=(n=1,ms=50)=>advance(ms===50?n*3:n,ms===50?1000/60:ms);
   let seed=4851;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   localStorage.setItem('km.mute','yes');
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','altima','liner-cantina','liner-pin','valley-block','circuit-box']));
   window.shortcut=id=>{tap('KeyM');click('[data-go="'+id+'"]');tick(6)}
 });
 await p.goto(pathToFileURL(path.resolve(game||__dirname+'/index.html')).href);
 const log=[];
 async function frame(name,steps){
   await p.evaluate(steps);
   const state=await p.evaluate(()=>{window.drawNow=true;tick(1,16.67);window.drawNow=false;
     return {area:at(),prompt:prompted(),flags:found()}});
   if(errors.length)throw Error(errors.join('\n'));
   await p.screenshot({path:path.join(folder,name+'.jpg'),type:'jpeg',quality:94});
   log.push({name,...state});console.log(name,state.area,state.prompt)
 }
 await frame('sirocco',()=>{click('#start');tick(100)});
 await frame('street',()=>{mapTo('city');tick(75)});
 await frame('shop',()=>{mapTo('dunes');shortcut('garage');tap('KeyE');tick(60)});
 await frame('stockroom',()=>{tap('KeyE');tick(45);move('W',38,'downstairs');packingFloor();winCooler();tick(17)});
 await frame('parcel',()=>{tap('KeyE');untilShop('Carry upstairs');test(found().includes('parcel'),'cooler')});
 await frame('suite',()=>{upstairs();tap('KeyE');tick(50);tap('KeyF');tick(42);move('W',85,'Take the lift');tap('KeyE');tick(80)});
 await frame('desk',()=>{move('W',32,'Give Boris');tick(14)});
 await frame('handoff',()=>{tap('KeyE');tick(16);test(found().includes('boss'),'delivery')});
 await frame('gym',()=>{mapTo('gym');tick(70)});
 await frame('chiefs',()=>{mapTo('jazz');tick(70)});
 await frame('ren',()=>{
   if(innerWidth<800)move('L',5);
   move('W',21);move('A',41);tick(3);
   test(prompted().includes('from Ren'),'reach Ren before ordering');
   tap('KeyE');tick(27)
 });
 await frame('record',()=>{tap('KeyR');move('W',26,'Put a record');tap('KeyE');tick(35)});
 await frame('valley',()=>{mapTo('valley');tick(60)});
 await frame('grid',()=>{mapTo('circuit');tick(45)});
 await frame('race',()=>{tap('KeyF');move('W',120)});
 await frame('hangar',()=>{mapTo('liner');tick(75)});
 await frame('bridge',()=>{move('W',178,'Ride up');tap('KeyE');tick(21);move('W',65,'star chart');tick(10)});
 await frame('band',()=>{mapTo('dunes');shortcut('cantina');tick(60)});
 await frame('house',()=>{mapTo('house');tick(70)});
 await frame('garden',()=>{move('W',52,'Water');tap('KeyE');tick(52)});
 await frame('flight',()=>{mapTo('dunes');mapTo('house');tap('KeyE');click('.notice .action');tick(112)});
 await frame('alba',()=>{
   for(let i=0;i<550&&prompted()!=='Land on Alba';i++)tick();
   tap('KeyE');tick(65);test(at()==='moon','landing')
 });
 await frame('paper',()=>{move('W',96,'Pick up the paper');tick(8)});
 fs.writeFileSync(path.join(folder,'shots.json'),JSON.stringify(log,null,1)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
