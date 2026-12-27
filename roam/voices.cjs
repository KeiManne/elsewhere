// Run after build.cjs. Use --site [folder] after npm run web or packaging the site.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const setup=require('./smoke.cjs');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const siteArg=process.argv.indexOf('--site');
const local=siteArg>0&&process.argv[siteArg+1]?path.resolve(process.argv[siteArg+1]):path.resolve(__dirname,'../dist');
const identity=source=>JSON.parse(source.match(/id="voice-bank">([^<]+)/)[1]);
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const site of siteArg>0?[false,true]:[false]){
   const p=await browser.newPage({offline:!site,reducedMotion:'reduce',viewport:site?{width:390,height:844}:{width:994,height:700},hasTouch:site});
   const errors=[],requested=[];
   p.on('pageerror',e=>errors.push(e.message));
   const file=site?local+'/elsewhere.html':__dirname+'/index.html';
   const lines=identity(fs.readFileSync(file,'utf8'));
   const manifest=require('./voices/lines.json'),clips=[];
   assert.deepEqual(Object.keys(lines),Object.keys(manifest));
   for(const [text,id] of Object.entries(manifest)){
    const mp3=fs.readFileSync(__dirname+'/voices/'+id+'.mp3');
    const hash=require('node:crypto').createHash('sha256').update(mp3).digest('hex').slice(0,12);
    clips.push([mp3.length,hash]);
    if(site){
     const url=new URL(lines[text],'https://play.test/elsewhere');
     assert.equal(url.href,'https://play.test/assets/elsewhere/voices/'+hash+'.mp3');
     assert.deepEqual(fs.readFileSync(local+url.pathname),mp3)
    }else assert.equal(lines[text],'data:audio/mpeg;base64,'+mp3.toString('base64'))
   }
   if(site)await p.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='https://play.test')return route.abort();
    if(u.pathname.startsWith('/assets/elsewhere/voices/'))requested.push(u.pathname);
    const file=u.pathname==='/elsewhere'?local+'/elsewhere.html':local+u.pathname;
    return fs.existsSync(file)?route.fulfill({path:file}):route.abort()
   });
   await p.addInitScript(setup);
   await p.addInitScript(clips=>{
    const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
    const decoded=new WeakSet(),decode=AudioContext.prototype.decodeAudioData;
    // Portable clips go straight from base64 to decodeAudioData, bypassing
    // fetch. Identify the bytes in both builds before the decoder takes them.
    const sizes=new Set(clips.map(([length])=>length)),ids=new Set(clips.map(([,id])=>id));
    AudioContext.prototype.decodeAudioData=async function(data,...args){
     const fingerprint=sizes.has(data.byteLength)&&crypto.subtle.digest('SHA-256',data);
     const buffer=await decode.call(this,data,...args);
     if(fingerprint){
       const id=Array.from(new Uint8Array(await fingerprint,0,6),v=>v.toString(16).padStart(2,'0')).join('');
       if(ids.has(id))decoded.add(buffer)
     }
     return buffer
    };
    window.spoken=[];
    AudioBufferSourceNode.prototype.start=function(...args){
     if(decoded.has(this.buffer))spoken.push(this);
     return start.apply(this,args)
    };
    AudioBufferSourceNode.prototype.stop=function(...args){
     this.stopped=true;this.release=args[0]-this.context.currentTime;return stop.apply(this,args)
    }
   },clips);
   await p.goto(site?'https://play.test/elsewhere':require('node:url').pathToFileURL(file).href,{waitUntil:'domcontentloaded'});
   await p.evaluate(()=>{tick(4);click('#start');if(!$('#departures').hidden)click('#stay');tick(3);mapTo('city');test(!spoken.length,'quiet arrival')});
   assert.equal(requested.length,0);
   await p.evaluate(()=>{tap('KeyE');test(!$('#reply').hidden&&!$('#book').open,'in-world response')});
   await p.waitForFunction(()=>spoken.length===1,null,{polling:50,timeout:4400});
   if(site)assert.equal(requested.length,1);
   await p.evaluate(()=>{
    tick(3);test($('#subtitles').hidden,'speech by default');
    move('S',36);test(spoken[0].stopped&&$('#conversation').hidden,'walking away stops the voice');
    test(spoken[0].release>.01&&spoken[0].release<.04,'short fade on interruption');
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
