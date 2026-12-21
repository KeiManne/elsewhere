// node approach.cjs /tmp/landings [--boots] [--ice] [--touch] [--low] [--quick] [--reel] [--motion] [--fleet] [--turns] [--retune] [--icing]
// Fixed 60 Hz reference cameras, using the real controls with a seeded save.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs'),touch=process.argv.includes('--touch'),low=process.argv.includes('--low'),quick=process.argv.includes('--quick');
const reel=process.argv.includes('--reel'),reduced=touch&&!process.argv.includes('--motion');
const folder=path.resolve(process.argv[2]+(touch?'-touch':'')+(low?'-low':''));fs.mkdirSync(folder,{recursive:true});
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
try{
 const p=await b.newPage({offline:true,reducedMotion:reduced?'reduce':'no-preference',viewport:touch?{width:390,height:844}:reel?{width:1280,height:720}:{width:1152,height:684},hasTouch:touch,isMobile:touch});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 p.on('console',m=>{if(/shader error|gl_invalid|invalid_framebuffer/i.test(m.text())){errors.push(m.text());console.error(m.text())}});
 await p.addInitScript(setup);
 await p.addInitScript(({low})=>{
   const advance=window.tick;
   window.tick=(n=1,ms=1000/60)=>advance(n,ms);
   if(low){
      const proto=WebGL2RenderingContext.prototype,get=proto.getExtension;
      proto.getExtension=function(a){return a==='EXT_color_buffer_float'?null:get.call(this,a)}
   }
   let seed=4851;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   localStorage.setItem('km.mute','yes');
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','coordinates','altima','liner-blade','valley-block','circuit-box']));
 },{low});
 await p.goto(pathToFileURL(process.env.EW_GAME||__dirname+'/index.html').href);await p.waitForTimeout(180);
 async function frame(name,n=0){
   if(typeof n==='function')await p.evaluate(n);else await p.evaluate(n=>tick(n),n);
   const state=await p.evaluate(()=>{window.drawNow=true;tick();window.drawNow=false;return [at(),prompted(),$('.flight output')?.textContent]});
   if(errors.length)throw Error(errors.join('\n'));console.log(name,state.join(' '));
   if(name==='letter'||name==='stamps')await p.waitForTimeout(name==='letter'?710:410);
   await p.screenshot({path:path.join(folder,name+'.jpg'),type:'jpeg',quality:94});
 }
 // Shader linking may need several real frames. Advance the simulated
 // clock only up to scene entry so the approach starts on the same tick.
 const entered=place=>p.waitForFunction(place=>{if(at()!==place)tick();return at()===place},place,{polling:16,timeout:6500});
 await p.evaluate(()=>{click('#start');tick(270);tap('KeyM');click('[data-go=house]')});await entered('house');
 await p.evaluate(()=>{tick(219);tap('KeyP');click('[data-job=launch]')});await entered('dunes');
 // Capture every other simulation frame. Encode as 30 fps for normal speed.
 if(reel){
   let n=0;
   const clip=async count=>{
     for(let i=0;i<count;i++){
       await p.evaluate(()=>{window.drawNow=true;tick(2);window.drawNow=false});
       if(errors.length)throw Error(errors.join('\n'));
       await p.screenshot({path:path.join(folder,String(n++).padStart(4,'0')+'.jpg'),type:'jpeg',quality:94})
     }
     console.log(n,await p.evaluate(()=>[at(),prompted()]))
   };
   await clip(276);
   await p.evaluate(()=>{for(let i=0;i<2400&&prompted()!=='Land on Alba';i++)tick();test(prompted()==='Land on Alba','Alba orbit');tick(80)});
   await clip(45);
   await p.evaluate(()=>tap('KeyE'));await p.waitForTimeout(620);
   await clip(181);
   await p.evaluate(()=>{tap('KeyR');tick(4);tap('KeyM');click('[data-go=dunes]')});await p.waitForTimeout(610);
   await p.evaluate(()=>{tick(270);tap('KeyI');click('[data-item=vesper]');click('.inspect .action');for(let i=0;i<2300&&prompted()!=='Land on Vesper';i++)tick();test(prompted()==='Land on Vesper','ice orbit');tick(70)});
   await clip(36);
   await p.evaluate(()=>tap('KeyE'));await clip(236);
   return
 }
 if(process.argv.includes('--icing')){
   // Fixed ticks through both cloud decks. Keep the full flight HUD and
   // the exact lens used on the route from the house to the shelf.
   for(const [name,n] of [['eaves',46],['pale',22],['lower',16],['furnace',14],['embers',12],['upper',15],['crown',13],['thin',12],['limb',21]])await frame(name,n);
   await frame('turn',()=>{tap('KeyF');for(let n=0;n<2400&&prompted()!=='Land on Vesper';n++)tick();test(prompted()==='Land on Vesper','ice orbit');tick(45)});
   await p.evaluate(()=>tap('KeyE'));
   if(!reduced){
     await frame('braking',41);
     await frame('blind',55)
   }
   for(const [name,n] of [['reveal',19],['vapour',16],['peak',18],['crest',16],['shadow',16],['gap',16],['thaw',19],['shelf',36],['feet',104],['settle',46]])await frame(name,n);
   await frame('mast',()=>{move('W',410,'Read the weather log');test(prompted()==='Read the weather log','weather station');move('W',71);tap('KeyE');tick(6)});
   await frame('ruts',83);
   await p.evaluate(()=>{move('S',465,'Take off');test(prompted()==='Take off','back at the skiff');tap('KeyE')});
   for(const [name,n] of [['weight',60],['climb',51],['gale',17],['mist',14],['ascent',11],['escape',9],['out',28],['return',57]])await frame(name,n);
   if(!reduced)await p.evaluate(()=>test(prompted()==='Land on Vesper'&&$('#thumbs').textContent.includes('Boost'),'back in orbit'));
   return
 }
 if(process.argv.includes('--fleet')){
   await frame('lane',419);
   await frame('hull',72);
   await frame('locks',37);
   await frame('eclipse',27);
   await frame('wake',()=>{tap('KeyV');tick(39)});
   await frame('convoy',84);
   await frame('course',()=>{tap('KeyV');tick(10)});
   return
 }
 if(process.argv.includes('--retune')){
   await p.evaluate(touch=>{
     const set=value=>{
       tap('KeyM');
       const option=$('#camera-settings select');
       option.value=String(value);option.dispatchEvent(new Event('change',{bubbles:true}));
       tap('KeyM');tick(2)
     };
     set(touch?0:1);
     for(let i=0;i<2400&&prompted()!=='Land on Alba';i++)tick();
     test(prompted()==='Land on Alba','orbit before changing motion');tick(120);
     set(touch?.4:0);tap('KeyV');tick(4);tap('KeyE');
     test(touch?prompted()==='Pull up':at()==='moon','use current camera setting');
     for(let i=0;i<515&&at()!=='moon';i++)tick();
     test(at()==='moon','arrival after changing motion');
     tick(210);
     test($('#arrival').hidden!==touch,'landing length after changing motion');
     tick(225);move('W',280,'Pick up the paper');test(prompted()==='Pick up the paper','walking after landing')
   },touch);
   if(errors.length)throw Error(errors.join('\\n'));
   console.log('PASS landing after changing motion in orbit');return
 }
 if(process.argv.includes('--turns')){
   await p.evaluate(()=>{
     const waitFor=label=>{for(let n=0;n<2400&&prompted()!==label;n++)tick();test(prompted()===label,label)};
     tick(60);tap('KeyF');waitFor('Land on Vesper');tap('KeyE');tick(12);tap('KeyV');
     const rear=$('.reverse'),safe=rear.hidden&&rear.getAttribute('aria-pressed')!=='true';
     tap('KeyE');tick(3);const restored=!rear.hidden&&prompted()==='Land on Vesper';
     tap('KeyE');waitFor('Take off');move('W',78);tick(22);
     const pedals=()=>$('#thumbs').textContent;
     test($('#interact').hidden&&pedals()==='Run','open ice has only the running control');
     tap('KeyF');tick(13);test(prompted()==='Land again'&&!pedals(),'no running while boarding');
     tap('KeyE');tick(72);
     const clear=$('#interact').hidden&&$('.flight small').textContent==='On foot'&&pedals()==='Run';
     test(safe&&restored&&clear,JSON.stringify({safe,restored,clear,prompt:prompted()}));
     move('W',380,'Read the weather log');test(prompted()==='Read the weather log','walk after abort')
   });
   if(errors.length)throw Error(errors.join('\n'));
   console.log('PASS braking view, pull-up and cancelled boarding on open ice');return
 }
 if(process.argv.includes('--ice')){
   await frame('iceOrbit',()=>{tick(60);tap('KeyF');for(let i=0;i<2400&&prompted()!=='Land on Vesper';i++)tick();test(prompted()==='Land on Vesper','Vesper orbit');tick(45)});
   await frame('iceApproach',()=>{tap('KeyE');tick(26+(matchMedia('(prefers-reduced-motion: reduce)').matches?0:97))});
   await frame('iceClouds',32);
   await frame('iceShelf',85);
   await frame('icePad',104);
   await frame('iceWalk',90);
   await frame('iceWeather',()=>{move('W',410,'Read the weather log');test(prompted()==='Read the weather log','weather station');move('W',71);tap('KeyE');tick(4);test(found().includes('ice-log'),'log')});
   await frame('iceFeed',9);
   await frame('icePrint',44);
   await frame('iceGust',51);
   await frame('iceBack',()=>{tap('KeyE');tick(47)});
   await frame('iceString',()=>{tap('KeyE');tick(38)});
   await frame('iceReturn',()=>{move('S',465,'Take off');test(prompted()==='Take off','skiff');tap('KeyE');tick(137)});
   await frame('iceLift',()=>{tick(110);test(prompted()==='Land on Vesper','orbit restored')});
   await frame('sandAgain',()=>{tap('KeyT');for(let i=0;i<2400&&$('#stage').classList.contains('airborne');i++)tick();test(!$('#stage').classList.contains('airborne'),'return from Vesper');tick(3)});
   return
 }
 await frame('launch',4);await frame('start',48);await frame('low',33);await frame('lower',12);await frame('climb',13);await frame('rise',26);await frame('orbitEdge',35);await frame('flight',170);await frame('behind',()=>tap('KeyV'));await p.evaluate(()=>tap('KeyV'));
 if(!quick) await frame('approach',450);
 await frame('orbit',()=>{for(let i=0;i<2200&&prompted()!=='Land on Alba';i++)tick();test(prompted()==='Land on Alba','orbit');tick(100)});
 if(!quick)await frame('earthrise',()=>{key('KeyW');tick(460);key('KeyW',false)});
 await p.evaluate(()=>tap('KeyE'));
 if(!reduced){
   await frame('insertion',35);
   await frame('arc',46);
   await p.evaluate(()=>{for(let i=0;i<500&&at()!=='moon';i++)tick();test(at()==='moon','follow the lunar arc')})
 }
 await p.waitForTimeout(650);
 if(!reduced){await frame('handoff',0);await frame('highBasin',43);await frame('shelf',76);await frame('landing',98);await frame('settle',66);await frame('touchdown',32);await frame('basin',84)}else await frame('basin',4);
 if(process.argv.includes('--boots')){
   await frame('idle',()=>{tap('KeyV');tick(70)});
   await frame('push',()=>{key('KeyW');tick(13)});
   await frame('stride',19);
   await frame('jump',()=>{tap('Space');tick(17)});
   await frame('float',58);
   await frame('fall',65);
   await frame('land',23);
   await frame('gravel',()=>{key('KeyW',false);tick(15)});
   await frame('rest',210);
   await p.evaluate(()=>{tap('KeyV');tap('KeyR');tick(5);test(at()==='moon','back at landing site')})
 }
 await frame('paper',()=>{move('W',280,'Pick up the paper');tick(32)});
 await frame('letter',()=>{tap('KeyE');test(found().includes('answer'),'note')});
 await frame('stamps',()=>{click('.turnNote');test(document.querySelectorAll('.routeMarks .postmark').length===4,'all stamps')});
 await frame('weight',()=>{click('#close');tick(12)});
 await frame('pickup',32);
 if(!quick){
   await frame('tracks',()=>{tap('KeyV');tick(24)});
   await p.evaluate(()=>{tap('KeyV');tap('KeyR');tick(5);key('KeyA');key('KeyW');for(let i=0;i<105&&!prompted().includes('Arrakis');i++)tick();key('KeyA',false);key('KeyW',false);tick(5);test(prompted().includes('Arrakis'),'return pad')});
   await frame('pad',2);await p.evaluate(()=>tap('KeyE'));
   if(!reduced){await frame('depart',47);await frame('takeoff',32);await frame('climbOut',81);await p.evaluate(()=>tick(60))}
   await p.waitForTimeout(520);
   await frame('homeward',()=>{tick(30);test(at()==='dunes'&&$('#stage').classList.contains('airborne'),'physical flight home')});
   await frame('return',()=>{for(let n=0;n<2400&&$('#stage').classList.contains('airborne');n++)tick();test(!$('#stage').classList.contains('airborne'),'returned from Alba');tick(12)});
   await frame('station',()=>{tap('KeyI');click('[data-item=station]');click('.inspect .action');for(let i=0;i<980&&$('#boundary').hidden;i++)tick();test(!$('#boundary').hidden,'station alert');tick(35)});
   await frame('escape',()=>{tap('KeyE');tick(97)});
   await frame('manual',()=>{move('A',24);test(prompted()==='Resume course','steering');tick(16)});
   await frame('descending',()=>{tap('KeyT');for(let i=0;i<2400&&$('.flight small').textContent!=='Descending';i++)tick();test($('.flight small').textContent==='Descending','descent');tick(41)});
   await frame('descent',26);
   await frame('back',136);
   await p.evaluate(()=>{test(!$('#stage').classList.contains('airborne'),'return to sand');tap('KeyT');tick(115);tap('KeyT');tick(22);tap('KeyF');tap('KeyF');tick(94);test($('#stage').classList.contains('airborne'),'second climb');key('KeyW');for(let i=0;i<1600&&!found().includes('vesper');i++)tick();test(found().includes('vesper'),'Vesper');key('KeyW',false);tick(34)});
   await frame('vesper',33);
   await p.evaluate(()=>{tap('KeyT');for(let i=0;i<2400&&$('#stage').classList.contains('airborne');i++)tick();test(!$('#stage').classList.contains('airborne'),'return from Vesper')});
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
