// Capture the game's controls with the real website bridge in place. The edit adds the pointer.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const root=path.resolve(__dirname,'../..'),bar=path.resolve(process.argv[2]),setup=require('../../roam/smoke.cjs');
const out=path.resolve(process.argv[3]);
fs.mkdirSync(out,{recursive:true});
const {chromium}=require('playwright');
async function record(browser,room){
 const p=await browser.newPage({viewport:{width:1600,height:900},offline:true});
 const name=room?'realbar':'cover';
 const bridge=fs.readFileSync(root+'/../../tools/elsewhere-bridge.js','utf8');
 p.on('pageerror',e=>console.log(String(e).slice(0,141)));
 await p.addInitScript(setup);
 await p.addInitScript(()=>{window.drawNow=true;let seed=6;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)});
 await p.goto(pathToFileURL(room?bar+'/camera.html':root+'/roam/index.html').href);
 await p.evaluate(bridge);
 await p.evaluate(room=>{
   tick(8,16.66667);
   if(room){click('#start');if($('#sound').getAttribute('aria-pressed')==='true')click('#sound')}
   window.drawNow=false;tick(room?146:64,1000/60);window.drawNow=true;
 },room);
 await p.evaluate(()=>document.fonts.ready.then(()=>true));await p.waitForTimeout(680);
 const start=await p.locator(room?'nav [data-site]':'#start').boundingBox();
 const aim=[start.x+start.width*.64,start.y+start.height*.59];
 const label=await p.locator(room?'nav [data-site]':'#start').innerText();
 if(!label.toLowerCase().includes(room?'back to site':'start playing'))throw Error('Site controls changed: '+label);
 console.log(name,label,aim);
 fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({aim,label}));
 const ff=spawn(process.env.FFMPEG||'ffmpeg',['-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-threads','4','-crf','13','-y',path.join(out,name+'.mp4')],{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'exit');
 try{
  const n=room?156:100;
  for(let i=0;i<n;i++){
   if(!room&&i===72)await p.mouse.move(...aim);
   if(!room&&i===80)await p.mouse.down();
   if(room&&i===93)await p.mouse.move(...aim);
   await p.evaluate(([room,i])=>{
     tick(2,1000/60);
     if(room){
       const u=i/155;
       counter.render([.086-.128*u,1.565,.604-.2*u,-3.35+.16*u,1.41,-1.127,61,3.84,.14])
     }
   },[room,i]);
   const shot=await p.screenshot({type:'jpeg',quality:97});
   if(!ff.stdin.write(shot))await once(ff.stdin,'drain')
  }
 }finally{ff.stdin.end();await p.close()}
 if((await done)[0])throw Error('encoder')
}
(async()=>{const b=await chromium.launch({args:['--use-angle=metal']});try{for(const room of [true,false])await record(b,room)}finally{await b.close()}})().catch(e=>{console.error(e.stack.slice(0,512));process.exitCode=1});
