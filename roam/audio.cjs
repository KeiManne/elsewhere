// Run after build.cjs. Game time is stepped, but Web Audio runs on its real
// clock. Inspect the output of the built game, including notes after mute.
const setup=require('./smoke.cjs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
function monitor(){
 localStorage.setItem('km.elsewhere.v1',JSON.stringify(['house','jazz','coordinates']));
 const links=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 const loops=new Set(),filters=new WeakMap(),outputs=[];
 let skid;
 window.skidVolume=()=>skid?.value;
 AudioNode.prototype.connect=function(dest,...args){
   // The two cabin loops and the two gym loops have different filters.
   // Record them before the mixer starts modulating each frequency.
   if(this instanceof AudioBufferSourceNode&&!filters.has(this))filters.set(this,dest.frequency?.value??dest.constructor.name);
   if(this instanceof BiquadFilterNode&&this.frequency.value===871)skid=dest.gain;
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
 window.audioState=()=>outputs[0]?.context.state;
 window.measure=async waitForNote=>{
   const samples=new Float32Array(4096),meter=outputs[0];let peak=0;
   // The first piano note on Sweden lands just over a second in. Listen
   // through the lead-in on a quiet arrival without relaxing the mute test.
   for(let i=0;i<14||waitForNote&&peak<=.001&&i<65;i++){
     await new Promise(done=>setTimeout(done,37));tick();
     meter?.getFloatTimeDomainData(samples);
     for(const v of samples)peak=Math.max(peak,Math.abs(v))
   }
   return {outputs:outputs.length,bands:[...loops].map(node=>filters.get(node)).sort(),peak,place:at(),sound:$('#sound').getAttribute('aria-pressed')}
 }
}
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({offline:true,viewport:{width:850,height:550},reducedMotion:'reduce'});
   // A failed normalisation can leave a perfectly decodable line too quiet
   // to hear over the room. Check every take, including rare return lines.
   const files=Object.entries(require('./voices/lines.json')).map(([line,id])=>
     [line,require('node:fs').readFileSync(__dirname+'/voices/'+id+'.mp3','base64')]);
   const acoustics=require('node:fs').readFileSync(__dirname+'/acoustics.js','base64');
   const {quiet,cues,mix}=await p.evaluate(async ({files,acoustics})=>{
     const {voicePath}=await import('data:text/javascript;base64,'+acoustics);
     const mix={peak:0,quiet:0,loud:-Infinity,failures:[]};
     const ctx=new OfflineAudioContext(1,1,24000),quiet=[],cues={};
     for(const [line,data] of files){
       const buf=await ctx.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
       const samples=buf.getChannelData(0);
       let energy=0;
       for(const x of samples)energy+=x*x;
       const db=10*Math.log10(energy/samples.length);
       if(!(db>=-30))quiet.push([line,db.toFixed(1)]);
       // One quantised mouth opening per 50 ms, usable without fetching audio.
       let track='';
       for(let i=0;i<samples.length;i+=1200){
         let sum=0;
         for(let k=i;k<Math.min(i+1200,samples.length);k+=8)sum+=Math.abs(samples[k]);
         track+=Math.min(15,Math.round(sum)).toString(16)
       }
       cues[line]=track;
       // Render the closest voice with the strongest room reflections.
       // A soft attack must not conceal a peak later in the line.
       const render=new OfflineAudioContext(2,buf.length+1920,24000);
       const source=render.createBufferSource();source.buffer=buf;
       voicePath(source,render.destination,'liner');source.start();
       const out=await render.startRendering();
       let peak=0,sum=0;
       for(let i=0;i<2;i++)for(const x of out.getChannelData(i)){peak=Math.max(peak,Math.abs(x));sum+=x*x}
       const rms=10*Math.log10(.5*sum/buf.length);
       if(!(peak<.9&&rms>=-30&&rms< -17))mix.failures.push({line,peak,rms});
       mix.peak=Math.max(peak,mix.peak);mix.quiet=Math.min(rms,mix.quiet);mix.loud=Math.max(rms,mix.loud)
     }
     return {quiet,cues,mix}
   },{files,acoustics});
   assert.deepEqual(quiet,[],'Lines below -30 dB RMS: '+JSON.stringify(quiet));
   assert.deepEqual(mix.failures,[],'Voice mix: '+JSON.stringify(mix));
   console.log('PASS voice levels',files.length,mix);
   const path=__dirname+'/voices/mouth.json';
   if(process.argv.includes('--bake')){
     require('node:fs').writeFileSync(path,JSON.stringify(cues,null,1)+'\n');
     return
   }
   assert.deepEqual(cues,require(path),'Update the silent performances with node roam/audio.cjs --bake');
   if(process.argv.includes('--voices'))return;
   // The car starter used to take the skiff branch, and the laptop
   // played both bounces of the coffee lid. Check what reaches the ear.
   const sounds=await p.evaluate(async src=>{
     const {effects}=await import('data:text/javascript;base64,'+src),rate=24000;
     async function play(id,volume=1){
       const ctx=new OfflineAudioContext(1,2*rate,rate);
       const grain=ctx.createBuffer(1,2*rate,rate);
       let seed=15;
       const noise=grain.getChannelData(0);
       for(let i=0;i<noise.length;i++)noise[i]=(seed=seed*16807%2147483647)/1073741824-1;
       // Each noise source chooses a start point in the same grain.
       const random=Math.random;
       Math.random=()=>.5;
       try{effects(ctx.destination,grain)(id,volume)}finally{Math.random=random}
       const x=(await ctx.startRendering()).getChannelData(0);
       let end=0,peak=0;
       for(let i=0;i<x.length;i++)if(Math.abs(x[i])>.001){end=i/rate;peak=Math.max(peak,Math.abs(x[i]))}
       return {end,peak}
     }
     return {lid:await play('lid'),laptop:await play('laptop'),car:await play('starter'),
       skiff:await play('ignition'),forge:await play('ignition',.51)}
   },require('node:fs').readFileSync(__dirname+'/foley.js','base64'));
   assert(sounds.laptop.end>0&&sounds.laptop.end<.2&&sounds.lid.end>.6,'Lid impact and rebound');
   assert(sounds.car.end>.4&&sounds.car.end<1&&sounds.skiff.end>1.25,'Starter and thrusters');
   assert(Math.abs(sounds.forge.peak/sounds.skiff.peak-.51)<.02,'Mercury furnace volume');
   console.log('PASS gym, laptop, car, skiff and furnace',sounds);
   await require('./sfx.cjs')(p);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(setup);await p.addInitScript(monitor);
   await p.goto(pathToFileURL(__dirname+'/index.html').href,{waitUntil:'domcontentloaded'});
   const bands={
     dunes:[891,187,740,1730],street:[224,162,478,984,242,663,871,1287,3150,3260],shop:[287,1783],gym:[214,1130],
     race:[350,3840,2760,1930],cabin:[415,109],shelf:[510,2340,415,109],ice:[510,2340],liner:[845],noLoops:[],muted:[]
   };
   const check=async(place,route,mix='noLoops')=>{
     const muted=mix==='muted';
     await p.evaluate(route,place);await p.waitForTimeout(420);
     const m=await p.evaluate(wait=>measure(wait),mix==='noLoops');
     assert.equal(m.place,place,JSON.stringify(m));assert.deepEqual(errors,[]);
     assert.equal(m.outputs,1,'All game sound should pass through one output');
     assert.deepEqual(m.bands,[...bands[mix]].sort(),'Unexpected ambience '+JSON.stringify(m));
     assert.equal(m.sound,String(!muted));
     assert(muted?m.peak<.0001:m.peak>.001,JSON.stringify(m));
     console.log('PASS',place,mix,m.bands,'peak',m.peak.toFixed(4))
   };
   await check('dunes',()=>{tick(3);click('#start');tick(4)},'dunes');
   await check('city',()=>mapTo('city'),'street');
   // On narrow screens the camera looks along the kerb towards the car.
   await check('city',()=>{if(innerWidth/innerHeight<.73)move('J',6);move('W',73);move('D',32);tap('KeyE');tick(38);test(prompted().includes('Soda'),'inside the shop')},'shop');
   await check('city',()=>{click('#map');click('[data-go=beach]');tick(6);test($('#switch span').textContent==='Get out','driving')},'street');
   // The two tyre bands share a fader. Sitting at the wheel should be
   // silent until the back tyres slide. They release as the wheels grip.
   assert.equal(await p.evaluate(()=>skidVolume()),0);
   await p.evaluate(()=>{key('KeyW');tick(43);key('Space');key('KeyD');tick(7)});
   await p.waitForFunction(()=>skidVolume()>.019,null,{polling:30,timeout:1600});
   await p.evaluate(()=>{key('KeyD',false);key('Space',false);key('KeyW',false);tick(62)});
   await p.waitForFunction(()=>skidVolume()<.001,null,{polling:30,timeout:2100});
   console.log('PASS handbrake tyre sound and release');
   await check('dunes',()=>{tap('KeyQ');tick(10)},'dunes');
   await check('city',()=>{key('KeyS');for(let i=0;i<60&&at()==='dunes';i++)tick();key('KeyS',false);tick(2)},'street');
   await check('gym',()=>mapTo('gym'),'gym');
   await check('circuit',()=>mapTo('circuit'));
   await check('circuit',()=>{key('KeyW');tick(8)},'race');
   await check('circuit',()=>{click('#sound');tick(4)},'muted');
   await check('circuit',()=>{click('#sound');tick(4)},'race');
   await check('circuit',()=>{key('KeyW',false);tap('KeyR');tick(2)},'race');
   for(const id of ['valley','house'])await check(id,destination=>mapTo(destination));
   await check('liner',()=>mapTo('liner'),'liner');
   await check('liner',()=>{click('#map');click('[data-go=cantina]');tick(6);test(found().includes('liner-cantina'),'cantina')});
   await check('liner',()=>{tap('KeyI');click('[data-item=shuttle]');click('.inspect .action');tick(8)},'cabin');
   await check('jazz',()=>mapTo('jazz'));
   await check('jazz',()=>{tap('KeyI');click('[data-item=keys]');click('.inspect .action');tick(2);click('#sound')},'muted');
   await check('dunes',()=>mapTo('dunes'),'muted');
   await check('city',()=>{mapTo('city');click('#sound');tick(5)},'street');
   // Leave the game in an article, then scroll back with each sound preference.
   for(const audible of [true,false]){
     if(!audible)await p.evaluate(()=>click('#sound'));
     await p.evaluate(()=>{
       document.body.style.paddingBottom='105vh';
       scrollTo(0,innerHeight+5)
     });
     await p.waitForFunction(()=>$('#stage').getBoundingClientRect().bottom<0,null,{polling:50,timeout:1500});
     await p.waitForTimeout(650);
     assert.equal(await p.evaluate(()=>audioState()),'suspended','offscreen audio');
     assert.equal(await p.getAttribute('#sound','aria-pressed'),String(audible));
     await check('city',()=>{scrollTo(0,0);document.body.style.paddingBottom=''},audible?'street':'muted')
   }
   await p.evaluate(()=>click('#sound'));
   await check('dunes',()=>{mapTo('dunes');tap('KeyT');tick(48)},'cabin');
   await check('dunes',()=>{
     tap('KeyF');
     for(let i=0;i<900&&prompted()!=='Land on Vesper';i++)tick();
     test(prompted()==='Land on Vesper','ice approach');tap('KeyE');tick(33)
   },'cabin');
   // The cabin wind should decay under the first sounds of the mast.
   // The mixer runs on the real audio clock, independent of tick().
   await check('dunes',()=>tick(97),'shelf');
   await p.waitForTimeout(1090);
   await check('dunes',()=>test(prompted()==='Take off','walk on ice'),'ice');
   await check('dunes',()=>{tap('KeyF');tick(51)},'shelf');
   await p.waitForTimeout(1090);
   await check('dunes',()=>tick(52),'cabin');
   await check('moon',()=>{for(let i=0;i<820&&!prompted().includes('Land');i++)tick();tap('KeyE');tick(8)});
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,630));process.exitCode=1})

