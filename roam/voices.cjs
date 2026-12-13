// Run after build.cjs. Pass --site to check the independently packaged audio too.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const setup=require('./smoke.cjs');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const local=path.resolve(__dirname,'../../../mockups');
const identity=source=>JSON.parse(source.match(/id="voice-bank">([^<]+)/)[1]);
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const site of process.argv.includes('--site')?[false,true]:[false]){
   const p=await browser.newPage({offline:!site,reducedMotion:'reduce',viewport:site?{width:390,height:844}:{width:994,height:700},hasTouch:site});
   const errors=[],requested=[];
   p.on('pageerror',e=>errors.push(e.message));
   const file=site?local+'/elsewhere.html':__dirname+'/index.html';
   const lines=identity(fs.readFileSync(file,'utf8'));
   const manifest=require('./voices/lines.json');
   assert.deepEqual(Object.keys(lines),Object.keys(manifest));
   for(const [text,id] of Object.entries(manifest)){
    const mp3=fs.readFileSync(__dirname+'/voices/'+id+'.mp3');
    if(site){
     assert.equal(lines[text],'/assets/elsewhere/voices/'+id+'.mp3');
     assert.deepEqual(fs.readFileSync(local+lines[text]),mp3)
    }else assert.equal(lines[text],'data:audio/mpeg;base64,'+mp3.toString('base64'))
   }
   if(site)await p.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='https://play.test')return route.abort();
    if(u.pathname.endsWith('.mp3'))requested.push(u.pathname);
    const file=u.pathname==='/elsewhere'?local+'/elsewhere.html':local+u.pathname;
    return fs.existsSync(file)?route.fulfill({path:file}):route.abort()
   });
   await p.addInitScript(setup);
   await p.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    const decoded=new WeakSet(),decode=AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData=async function(...args){
     const buffer=await decode.apply(this,args);decoded.add(buffer);return buffer
    };
    window.spoken=[];
    AudioBufferSourceNode.prototype.start=function(...args){
     if(decoded.has(this.buffer))spoken.push(this);
     return start.apply(this,args)
    };
    AudioBufferSourceNode.prototype.stop=function(...args){this.stopped=true;return stop.apply(this,args)}
   });
   await p.goto(site?'https://play.test/elsewhere':require('node:url').pathToFileURL(file).href,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{tick(4);click('#start');if(!$('#departures').hidden)click('#stay');tick(3);mapTo('city');test(!spoken.length,'quiet arrival')});
   assert.equal(requested.length,0);
   await p.evaluate(()=>{tap('KeyE');test(!$('#reply').hidden&&!$('#book').open,'in-world response')});
   await p.waitForFunction(()=>spoken.length===1,null,{polling:50,timeout:4400});
   if(site)assert.equal(requested.length,1);
   await p.evaluate(()=>{
    tick(3);test($('#subtitles').hidden,'speech by default');
    move('S',36);test(spoken[0].stopped&&$('#conversation').hidden,'walking away stops the voice');
    mapTo('dunes');mapTo('city');tap('KeyE')
   });
   await p.waitForFunction(()=>spoken.length===2,null,{polling:50,timeout:4400});
   await p.evaluate(()=>{
    mapTo('valley');test(spoken[1].stopped&&$('#conversation').hidden,'map stops the voice');
    mapTo('city');click('#sound');tap('KeyE');
    test(!$('#subtitles').hidden&&$('#subtitles b').textContent==='Zia'&&spoken.length===2,'muted captions');
    click('#reply');test($('#conversation').hidden,'answer without audio')
   });
   if(!site)await p.evaluate(async lines=>{
    const ctx=new AudioContext();
    for(const [line,url] of Object.entries(lines)){
     const audio=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
     const pcm=audio.getChannelData(0);
     let sum=0;
     for(const n of pcm)sum+=n*n;
     test(Math.sqrt(sum/pcm.length)>.025,'quiet line '+line)
    }
    await ctx.close()
   },lines);
   assert.deepEqual(errors,[]);
   console.log('PASS',site?'web':'standalone',Object.keys(lines).length,'dialogue clips, playback, dismissal and muted replies');
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
