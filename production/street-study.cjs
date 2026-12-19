// EW_SOUNDTRACK=off node production/chiefs-study.cjs <folder> --camera --checkout
// node production/street-study.cjs <folder> [city|melbourne|nyc] [--desk|--touch]
// Fixed aims and clock. The walking tests in street.cjs keep player framing.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),setup=require('../roam/smoke.cjs');
const views={
 city:{
   canvas:[-16.38,1.18,-31.78,-21.93,1.31,-35.61,53],
   hems:[-20.11,.405,-33.698,-19.317,.179,-34.874,51],
   lifesavers:[-24.512,1.56,-42.81,-30,2.521,-39,60],
   under:[-22.376,1.399,-34.217,-21.69,2.039,-32.391,63],
   wash:[-38.32,.622,-38.74,-43.87,.08,-38.164,59],
   crossing:[-4.37,1.58,17.42,-1.86,1.53,8.31,55],
   quay:[-4.47,.91,16.49,-3.81,.69,14.75,53],
   wheelie:[-5.09,1.16,8.36,-4.67,.65,6.43,49],
   reflectors:[-2.32,.65,41.28,-2.85,.371,39.49,48],
   lids:[2.54,1.492,40.64,4.12,.796,39.81,52],
   brass:[4.08,1.351,7.69,5.87,1.76,9.54,53],
   stucco:[3.98,1.75,10.42,5.95,3.55,4.14,58],
   boulevard:[.28,1.51,-2.45,5.97,3.42,-9.22,58],
   front:[4.17,1.55,-3.91,5.75,1.62,-6.61,54],
   high:[-2.06,1.535,28.77,6.894,3.108,24.31,61],
   crowd:[-4.17,1.68,33.45,-4.28,1.54,40.02,52],
   tips:[-2.15,.367,16.347,-3.711,.751,14.916,43]
 },
 melbourne:{
   kiosk:[-12.423,12.08,-139.742,-14.311,12.17,-141.75,56],
   counter:[-11.756,12.056,-138.31,-14.437,12.51,-137.63,54],
   coffee:[-12.285,11.99,-73.243,-14.355,12.18,-73.31,54],
   records:[-12.127,12.176,-122.114,-14.324,12.057,-121.48,54],
   books:[-12.197,12.16,-153.194,-14.424,12.47,-153.67,53],
   petals:[-11.645,12.16,-105.184,-14.478,12.17,-105.27,57],
   station:[-10.464,12.142,-131.362,-14.973,12.66,-143.26,54],
   screen:[5.039,12.115,-178.275,18.5,16.479,-188.54,62],
   gallery:[29.42,12.087,-176.994,31.467,13.024,-182.726,58],
   shard:[19.56,12.145,-161.99,82.74,19.67,-154.41,64],
   atrium:[52.21,12.018,-178.57,66.94,18.81,-178.726,61],
   north:[32.64,12.16,-201.414,26.47,13.883,-194.663,62],
   panels:[40.729,12.17,-208.873,31.034,19.415,-194.2,53],
   bank:[-9.787,12.225,-192.241,19.724,18.503,-188.267,49],
   market:[-4.906,12.16,-222.75,16.44,14.45,-196.46,58],
   tracks:[.421,11.73,-153,.74,10.868,-165,59],
   rail:[2.99,10.859,-154,1.69,10.44,-156.7,55],
   stop:[-4.415,12.052,-140,.11,11.39,-145,56],
   platform:[-7.86,12.099,-162,-4.1,11.805,-144,48],
   junction:[-5.511,11.457,-218,-1.85,10.611,-205,52],
   stone:[-8.211,11.23,-320,-5.68,10.701,-315,55],
   plane:[9.558,11.627,-338,8.414,10.63,-341.59,58],
   tramway:[3.778,11.653,-333,2.418,11.531,-354,55]
 },
 nyc:{
   gallery:[-14.337,1.621,51,-17.212,1.812,47,60],
   theatre:[21.442,1.121,60,24.24,1.219,55,57],
   shop:[11.432,1.552,-39,13.55,1.743,-42,53],
   arc:[-26.072,1.274,-31,-28.791,2.198,-35,57],
   curbside:[10.167,1.181,70.274,8.43,.64,69.471,52],
   streetlight:[8.811,1.17,67.474,7.392,.701,65.27,49],
   crossingWest:[-7.824,.937,-110.093,-6.52,.582,-112.13,48],
   seventh:[6.338,1.71,55,-1.33,6.69,-12.44,62],
   candles:[-5.021,1.29,-71,1.42,4.77,-55,63],
   steps:[-4.41,1.76,-86.246,1.46,6.22,-20,63],
   edge:[7.222,.73,54,4.939,.255,48.607,54],
   crossing:[12.416,1.19,60,6.11,.61,67.945,61]
 }
};
const dir=path.resolve(process.argv[2]),route=process.argv[3];
async function shoot(browser,id,touch){
 const label=touch?'touch':'desk',errors=[];
 const page=await browser.newPage({offline:true,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1,viewport:touch?{width:390,height:844}:{width:1280,height:720}});
 try{
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/INVALID|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(-940))});
   await page.addInitScript(setup);await page.addInitScript(require('./allocations.cjs'));
   await page.addInitScript(()=>{
     let x=273;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
     localStorage.setItem('km.mute','yes')
   });
   await page.goto(pathToFileURL(path.join(dir,'camera.html')).href);
   await page.waitForFunction(()=>!!window.counter,null,{timeout:8500}).catch(e=>{throw errors.length?Error(errors[0]):e});
   await page.evaluate(id=>{
     click('#start');tick(54,1000/60);counter.visit(id);tick(61,1000/60);
     window.drawNow=true;tick(2,1000/60);window.drawNow=false
   },id);
   // Decode all district plates and initialise the ambient light.
   await page.waitForTimeout(781);
   await page.evaluate(()=>{window.drawNow=true;tick(8,1000/60);window.drawNow=false});
   for(const [name,pose] of Object.entries(views[id])){
     const jpeg=await page.evaluate(({pose,touch})=>{
       if(touch)pose[6]+=12;
       window.drawNow=true;counter.render(pose);counter.render(pose);
       const gl=counter.renderer.getContext();
       if(gl.getError()||gl.isContextLost())throw Error('WebGL failed');
       const data=counter.renderer.domElement.toDataURL('image/jpeg',.967);
       window.drawNow=false;
       if(data.length<gl.drawingBufferWidth*gl.drawingBufferHeight/55)throw Error('Blank capture');
       return data.split(',')[1]
     },{pose,touch});
     if(errors.length)throw Error(errors[0]);
     fs.writeFileSync(path.join(dir,id+'-'+label+'-'+name+'.jpg'),Buffer.from(jpeg,'base64'))
   }
   const stats=await page.evaluate(()=>{
     const {render,programs,memory}=counter.renderer.info;
     return {...allocation(),programs:programs.length,...memory,calls:render.calls,triangles:render.triangles}
   });
   fs.writeFileSync(path.join(dir,id+'-'+label+'.json'),JSON.stringify(stats,null,2));
   console.log(id,label,'peak MiB',+(stats.peak/1048576).toFixed(2),'programs',stats.programs,stats.unknown)
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{
   for(const id of route in views?[route]:Object.keys(views))
     for(const touch of [false,true])if(!process.argv.includes(touch?'--desk':'--touch'))await shoot(browser,id,touch)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
