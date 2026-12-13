// Run after build.cjs. Game time is stepped, but Web Audio runs on its real
// clock. Inspect the output of the built game, including notes after mute.
const setup=require('./smoke.cjs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
function monitor(){
 localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','coordinates']));
 const links=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 const loops=new Set(),outputs=[];
 AudioNode.prototype.connect=function(dest,...args){
   if(dest===this.context.destination){
     const m=this.context.createAnalyser();m.fftSize=4096;
     links.call(this,m);outputs.push(m)
   }
   return links.call(this,dest,...args)
 };
 AudioBufferSourceNode.prototype.start=function(...args){
   if(this.loop){loops.add(this);this.addEventListener('ended',()=>loops.delete(this))}
   return start.apply(this,args)
 };
 window.measure=async()=>{
   const samples=new Float32Array(4096),meter=outputs[0];let peak=0;
   for(let i=0;i<14;i++){
     await new Promise(done=>setTimeout(done,37));tick();
     meter?.getFloatTimeDomainData(samples);
     for(const v of samples)peak=Math.max(peak,Math.abs(v))
   }
   return {outputs:outputs.length,loops:loops.size,peak,place:at(),sound:$('#sound').getAttribute('aria-pressed')}
 }
}
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({offline:true,viewport:{width:850,height:550},reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(setup);await p.addInitScript(monitor);
   await p.goto(pathToFileURL(__dirname+'/index.html').href,{waitUntil:'domcontentloaded'});
   const check=async(place,route,wind=false,muted=false)=>{
     await p.evaluate(route,place);await p.waitForTimeout(420);
     const m=await p.evaluate(()=>measure());
     assert.equal(m.place,place,JSON.stringify(m));assert.deepEqual(errors,[]);
     assert.equal(m.outputs,1,'All game sound should pass through one output');
     assert.equal(m.loops,wind===true?2:wind||0,'Unexpected wind '+JSON.stringify(m));
     assert.equal(m.sound,String(!muted));
     assert(muted?m.peak<.0001:m.peak>.001,JSON.stringify(m));
     console.log('PASS',place,'wind',m.loops,'peak',m.peak.toFixed(4))
   };
   await check('dunes',()=>{tick(3);click('#start');tick(4)},true);
   await check('city',()=>mapTo('city'));
   // On narrow screens the camera looks along the kerb towards the car.
   await check('city',()=>{if(innerWidth/innerHeight<.73)move('J',6);move('W',73);move('D',32);tap('KeyE');tick(38);test(prompted().includes('Soda'),'inside the shop')});
   await check('city',()=>{click('#map');click('[data-go=beach]');tick(6);test($('#switch span').textContent==='Get out','driving')});
   await check('dunes',()=>{tap('KeyQ');tick(10)},true);
   await check('city',()=>{key('KeyS');for(let i=0;i<60&&at()==='dunes';i++)tick();key('KeyS',false);tick(2)});
   for(const id of ['gym','circuit'])await check(id,destination=>mapTo(destination));
   await check('circuit',()=>{key('KeyW');tick(8)},2);
   await check('circuit',()=>{click('#sound');tick(4)},false,true);
   await check('circuit',()=>{click('#sound');tick(4)},2);
   await check('circuit',()=>{key('KeyW',false);tap('KeyR');tick(2)},2);
   for(const id of ['valley','house','liner'])await check(id,destination=>mapTo(destination));
   await check('liner',()=>{click('#map');click('[data-go=cantina]');tick(6);test(found().includes('liner-cantina'),'cantina')});
   await check('liner',()=>{tap('KeyI');click('[data-item=shuttle]');click('.inspect .action');tick(8)});
   await check('jazz',()=>mapTo('jazz'));
   await check('jazz',()=>{tap('KeyI');click('[data-item=keys]');click('.inspect .action');tick(2);click('#sound')},false,true);
   await check('dunes',()=>mapTo('dunes'),false,true);
   await check('city',()=>{mapTo('city');click('#sound');tick(5)});
   await check('dunes',()=>{mapTo('dunes');tap('KeyT');tick(48)});
   await check('dunes',()=>{
     tap('KeyF');
     for(let i=0;i<900&&prompted()!=='Land on Vesper';i++)tick();
     test(prompted()==='Land on Vesper','ice approach');tap('KeyE');tick(144)
   },1);
   await check('dunes',()=>{tap('KeyF');tick(117)});
   await check('moon',()=>{for(let i=0;i<820&&!prompted().includes('Land');i++)tick();tap('KeyE');tick(8)});
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,630));process.exitCode=1})

