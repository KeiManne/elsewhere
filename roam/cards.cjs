// Recapture the four stamps with the real game cameras after an art change.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs');
const folder=path.join(__dirname,'departures');
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'chromium',args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:['--enable-unsafe-swiftshader'])]});
 try{
 const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:630,height:495}});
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
 await p.goto(pathToFileURL(path.resolve(__dirname+'/index.html')).href);
 async function photo(name,steps){
  await p.evaluate(steps);
  const webp=await p.evaluate(()=>{window.drawNow=true;tick(1,16.67);window.drawNow=false;
   return $('#world canvas').toDataURL('image/webp',.84).split(',')[1]
  });
  if(errors.length)throw Error(errors.join(' '));
  fs.writeFileSync(path.join(folder,name+'.webp'),Buffer.from(webp,'base64'));
 }
 await p.evaluate(()=>{click('#start');tick(90);mapTo('city');tick(32);shortcut('beach')});
 await photo('city',()=>move('W',39));
 await photo('valley',()=>{mapTo('valley');tick(50)});
 await photo('circuit',()=>{mapTo('circuit');tick(42)});
 await photo('liner',()=>{
   mapTo('dunes');tap('KeyI');click('[data-item=station]');click('.inspect .action');
   for(let i=0;i<680&&$('#boundary').hidden;i++)tick();
   test(!$('#boundary').hidden,'station approach')
 });
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
