// node production/street.cjs folder [route] [--desk|--touch]
// Replay the player controls at 60 Hz. The normal-speed recorder measures timing.
const engine=process.env.EW_BROWSER||'chromium',pw=require('playwright')[engine];
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const setup=require('../roam/smoke.cjs');
const game=pathToFileURL(path.resolve(process.env.EW_GAME||__dirname+'/../roam/index.html')).href;
const folder=process.argv[2],route=process.argv.slice(3).find(v=>!v.startsWith('-'));
fs.mkdirSync(folder,{recursive:true});
async function visit(browser,phone,id){
 const side=phone?'touch':'desktop';
 const studio=id==='studio';
 if(studio)id='garage';
 const arcade=id==='passage';if(arcade)id='city';
 const lift=id==='lift';
 if(lift)id='garage';
 const coffee=id==='takeaway',avenue=id==='avenue',locals=id==='locals'||avenue||coffee,witness=id==='witness',withoutTicket=id==='landing';
 if(locals||witness||withoutTicket)id='city';
 const page=await browser.newPage({offline:true,viewport:phone?{width:390,height:844}:{width:1280,height:720},
     hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1,reducedMotion:process.argv.includes('--reduce')?'reduce':'no-preference'});
 const errors=[];
 if(process.env.EW_TRACE)page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.error(m.text().slice(0,1640))});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,350))});
 await page.addInitScript(setup);
 if(id==='nyc'&&process.argv.includes('--lyrebird'))await page.addInitScript(()=>{
   // Watch the uniforms actually sent to the glass and the shop interior.
   const gl=WebGL2RenderingContext.prototype,loc=gl.getUniformLocation,send=gl.uniform4fv,reply=new WeakSet();
   window.lamps=[];window.shopDrawn=false;
   gl.getUniformLocation=function(program,name){
     const r=loc.call(this,program,name);
     if(r&&name==='reply')reply.add(r);
     return r
   };
   gl.uniform4fv=function(r,v,...rest){
     if(reply.has(r)){
       window.shopDrawn=true;
       const i=v.findIndex(x=>x>.5);
       if(i!==-1&&i!==lamps.at(-1))lamps.push(i)
     }
     return send.call(this,r,v,...rest)
   }
 });
 if(id==='nyc'&&process.argv.includes('--lunch'))await page.addInitScript(()=>{
   // ACES can turn tyres and coats fully black on a wide night shot.
   // Tag non-finite HDR samples before they reach the tone curve.
   const gl=WebGL2RenderingContext.prototype,compile=gl.shaderSource;
   gl.shaderSource=function(shader,src){
     const out='vec3 graded=max(lit,vec3(0.))*finish.z;';
     if(src.includes(out)){
       window.testNight=true;
       src=src.replace(out,`
         if(any(isnan(lit))||any(isinf(lit))||any(isnan(surface))||any(isinf(surface))){
           gl_FragColor=vec4(0.,1.,4./255.,1.);return;
         }
       `+out)
     }
     compile.call(this,shader,src)
   }
 });
 if(studio&&process.argv.includes('--saved-take'))await page.addInitScript(()=>localStorage.setItem('km.fastlane.take','spin'));
 if(studio&&process.argv.includes('--pit'))await page.addInitScript(()=>{
   const play=HTMLVideoElement.prototype.play;
   HTMLVideoElement.prototype.play=function(){window.officeFilm=this;return play.call(this)};
   const source=AudioContext.prototype.createMediaElementSource;
   AudioContext.prototype.createMediaElementSource=function(video){
     const elem=source.call(this,video),probe=this.createAnalyser(),samples=new Float32Array(probe.fftSize);
     elem.connect(probe);
     video.signal=()=>{
       probe.getFloatTimeDomainData(samples);
       return samples.some(x=>Math.abs(x)>.002)
     };
     return elem
   }
 });
 if((studio||id==='melbourne'||id==='nyc')&&process.argv.includes('--memory'))await page.addInitScript(require('./allocations.cjs'));
 await page.addInitScript(({witness,locals,steady,lift,album})=>{
   if(steady)localStorage.setItem('km.camera.v1','{"amount":0}');
   if(locals)localStorage.setItem('km.mute','yes');
   let seed=4851;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   localStorage.setItem('km.elsewhere.v1',JSON.stringify(album?['dunes','house','jazz']:lift?['dunes','jazz','altima','parcel']:witness?['dunes','house','jazz']:['dunes','jazz']));
   localStorage.setItem('km.captions','on');
   window.frames60=n=>tick(n,1000/60)
 },{witness,lift,album:process.argv.includes('--photos'),locals:locals||id==='garage'||process.argv.includes('--lunch')||process.argv.includes('--tickets'),steady:process.argv.includes('--steady')});
 if(process.argv.includes('--slow-print'))await page.addInitScript(()=>{
   const method=HTMLCanvasElement.prototype.toBlob;
   HTMLCanvasElement.prototype.toBlob=function(done,...args){return method.call(this,b=>setTimeout(()=>done(b),900),...args)};
   Object.defineProperty(window,'indexedDB',{value:null})
 });
 await page.goto(game);
 const tick=n=>page.evaluate(n=>frames60(n),n);
 const use=async selector=>{
   const b=page.locator(selector);
   if(phone)await b.tap();else await b.click()
 };
 const resize=async(width,height)=>{
   await page.setViewportSize({width,height});
   // ResizeObserver changes the drawing buffer on a real browser
   // frame. Wait for that before advancing our controlled clock.
   await page.waitForFunction(()=>{
     const box=$('#world'),screen=box.querySelector('canvas');
     return screen.width&&Math.abs(screen.width/screen.height-box.clientWidth/box.clientHeight)<.004
   },null,{polling:16,timeout:1400});
 };
 const stop=async(label,expect)=>{
   const msg=await page.evaluate(label=>{
     drawNow=true;frames60(1);drawNow=false;
     const gl=$('#world canvas').getContext('webgl2');
     test(!gl.getError()&&!gl.isContextLost(),'WebGL');
     if(['clerk','counter','question','rita','lou'].includes(label)&&gl.getExtension('EXT_color_buffer_float')){
       const night=label==='rita'||label==='lou';
       if(night)test(window.testNight,'Night lighting probe');
       const w=gl.drawingBufferWidth,h=Math.floor(gl.drawingBufferHeight*.45);
       const pixels=new Uint8Array(w*h*4);
       gl.readPixels(0,label==='clerk'||label==='counter'?0:Math.floor(h*.58),w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       let black=0,invalid=0;
       for(let i=0;i<pixels.length;i+=4){
         if(!(pixels[i]|pixels[i+1]|pixels[i+2]))black++;
         if(!pixels[i]&&pixels[i+1]===255&&pixels[i+2]===4)invalid++
       }
       if(night)test(!invalid,invalid+' non-finite pixels at '+label);
       if(!night||!matchMedia('(prefers-reduced-motion: reduce)').matches)test(black<12,black+' dead pixels at '+label)
     }
     return [prompted(),$('#switch span')?.textContent].join(' / ')
   },label);
   console.log(side,label,msg);
   if(expect)assert.ok(msg.includes(expect),expect);
   await page.screenshot({path:path.join(folder,side+'-'+label+'.jpg'),type:'jpeg',quality:91,animations:'disabled'});
   assert.deepEqual(errors,[])
 };
 const act=(keys,n=1,until='')=>page.evaluate(([keys,n,until])=>{
   for(const c of keys)key('Key'+c);
   for(let i=0;i<n;i++){frames60(1);if(until&&prompted().includes(until))break}
   for(const c of keys)key('Key'+c,false);
   if(until)test(prompted().includes(until),'Expected '+until)
 },[keys,n,until]);
 const turn=require('./turn.cjs')({p:page,c:phone?await page.context().newCDPSession(page):null,touch:phone,nap:()=>tick(1)});
 try{
   await page.evaluate(id=>{
     frames60(2);click('#start');$('#arrival button')?.click();frames60(4);click('#map');click('[data-go='+id+']')
   },id);
   await page.waitForFunction(place=>{frames60(1);return at()===place&&!$('#stage').inert},id==='melbourne'||id==='nyc'?id:'city',{polling:30,timeout:7000});
   await page.evaluate(()=>{frames60(3);$('#arrival button')?.click();frames60(43)});
   const armory=async(stowed,choice='none')=>{
     if(phone)await use('#weapons');else await page.keyboard.press('Tab');
     assert.equal(await page.locator('dialog[open] [data-weapon]').count(),5);
     assert.equal(await page.isVisible('#weapons[data-stowed]'),stowed);
     await use('[data-weapon="'+choice+'"]');await tick(6)
   };
   if(arcade){
     const arrived=async place=>page.waitForFunction(place=>{frames60(1);return at()===place&&!$('#stage').inert},place,{polling:30,timeout:10000});
     if(phone)await turn(-23);
     await act('S',144);await tick(24);await turn(321,-9);await tick(24);
     const see=async(name,expect)=>{
       await stop(name,expect);
       await page.evaluate(()=>window.here?.()).then(a=>a&&console.log(name,a))
     };
     await see('inland');
     await act('W',681);await tick(14);await see('laneway');
     await act('A',58);await tick(17);await see('edge');
     const park=process.argv.includes('--park');
     if(park){
       await use('#bag');await use('[data-section="0"]');await use('#book .after');await use('#book .inspect .action');
       await tick(90);await see('car');
       await use('#switch');await tick(81);await see('park');
       await turn(641);await act('W',54);await tick(14);await act('A',44);await tick(12);await see('past')
     }
     await act('W',park?78:136);await tick(17);await see('portico','Walk to Melbourne');
     await use('#interact');await arrived('melbourne');await tick(65);await stop('southbank');
     await turn(-641);await tick(15);await act('W',36,'Walk to South Beach');await tick(15);await see('out','Walk to South Beach');
     await use('#interact');await arrived('city');await tick(28);await see('beach');
     await act('W',park?128:227);await tick(18);
     if(park){
       await act('A',12);await tick(12);
       await see('outside');
       await page.evaluate(()=>test($('#switch').textContent.includes('Night Cab'),'Find the same car'));
       await use('#switch');await tick(155);await see('driver');
       await page.evaluate(()=>test($('#switch').textContent.includes('Get out'),'Re-enter the car'));
       await act('W',81);await tick(6);await see('leave')
     }else await see('outside');
     return
   }
   if(id==='nyc')return await require('./broadway.cjs')({page,phone,resize,tick,act,turn,use,stop});
   if(id==='melbourne')return await require('./river-tour.cjs')({page,phone,resize,tick,act,turn,use,stop});
   if(studio)return await require('./studio-tour.cjs')({page,phone,tick,act,turn,use,stop,resize});
   if(avenue){
     if(phone)await turn(-23);
     await act('W',470,'Idris');await use('#interact');await tick(54);await stop('basketball');
     await act('W',530,'Mira');await tick(16);await stop('directions');
     await use('#interact');await tick(60);await stop('dunes');
     return
   }
   if(coffee){
     if(phone)await turn(-23);
     await act('D',114);await tick(15);await stop('cross');
     for(const [label,time] of [['chiefs',148],['arcade',199],['lip',105],['bay',139],['doors',111],['coffee',100],['wall',108],['corner',89]]){
      await act('CW',time);await stop(label)
     }
     await turn(257);await tick(31);await stop('opposite');
     await turn(400);await tick(30);await stop('back');
     await act('W',25);await tick(10);await stop('north1');await act('W',23);await tick(11);await stop('north2');
     await act('W',23);await tick(11);await stop('north3','Talk to Mae');
     const remembered=()=>page.evaluate(()=>localStorage.getItem('km.mae.cup'));
     const subtitle=()=>page.locator('#subtitles').textContent();
     const pending=async()=>{
      await tick(14);assert.equal(await remembered(),null);
      assert.ok(await page.locator('#interact').isVisible());
      await use('#interact');await tick(36);assert.match(await subtitle(),/eight years/)
     };
     await pending();await tick(310);await use('#later');
     await pending();await use('#reply');await tick(55);await stop('interrupt');
     await page.keyboard.press('Escape');
     await pending();await tick(131);await stop('show');
     await tick(99);await stop('may');
     await use('#reply');await tick(64);await stop('write');
     await tick(121);await stop('thanks');
     await tick(50);assert.equal(await remembered(),'1');
     await use('#interact');await tick(162);await stop('own');
     assert.match(await subtitle(),/my own cup/);await tick(116);
     await act('W',25);await tick(10);await stop('north4');
     await turn(-321);await tick(15);await stop('transom');await act('W',32);await tick(28);await stop('hello','Leave shop');
     await act('W',25);await tick(12);await stop('till','Soda Job');
     await turn(647);await tick(32);await stop('inside');
     for(let i=0;i<9;i++){await act('W',8);await tick(1);await stop('out'+i)}
     await tick(26);await stop('road');
     assert.doesNotMatch(await page.evaluate(()=>prompted()),/Leave shop|Enter Afterglow Mart/);
     return
   }
   if(locals){
     await stop('approach','Zia');await use('#interact');await tick(58);await stop('eyes');
     await tick(66);await stop('glance');await tick(157);await stop('stubs');
     await tick(117);await stop('hold');
     if(phone){
       for(const [width,height,label] of [[320,568,'short'],[844,390,'landscape'],[390,844,'upright']]){
         await resize(width,height);
         await tick(9);await stop(label);
         const b=await page.locator('#conversation').boundingBox();
         assert.ok(b.x>=0&&b.x+b.width<=width+.5&&b.y>=0&&b.y+b.height<=height+.5,'Offscreen replies at '+label);
         assert.ok(width>height?b.y>=.54*height:b.y+b.height<.41*height,'Replies cover Zia at '+label)
       }
     }
     await use('#later');await tick(24);
     await stop('declined','Zia');await use('#interact');await tick(79);
     await act('S',84);await tick(25);await stop('released');
     await page.evaluate(()=>test($('#conversation').hidden&&!found().includes('pier'),'decline or leave ends invitation'));
     await turn(642);await tick(24);await stop('dent');
     if(!await page.evaluate(()=>prompted().includes('Eli')))await act('W',164,'Eli');
     await use('#interact');await tick(85);await stop('lucky-eli');
     return
   }
   if(withoutTicket){
     await act('S',85);await tick(23);await turn(phone?-344:-321);await tick(36);
     await act('W',419,'Check tickets');await tick(18);await stop('closed','Check tickets');
     await use('#interact');await tick(64);await stop('find-zia','Check tickets');
     await page.evaluate(()=>test(!found().includes('pier')&&$('#stage').innerText.includes('spare ticket'),'guide to Zia'));
     return
   }
   if(witness){
     await stop('greeting','Zia');
     await armory(false,'glock');await tick(30);await turn(phone?7:32);await tick(13);
     await stop('crossing');
     if(phone)await use('#thumbs [data-control=swing]');else await page.keyboard.press('x');
     await tick(15);await stop('block');await tick(19);await stop('drop');
     await tick(66);await stop('evacuation');await tick(180);await stop('after');
     await act('W',32);await tick(5);await turn(0,166);await tick(22);await stop('below');
     await tick(905);await stop('quiet');
     await page.evaluate(()=>{
       test(!prompted().includes('Zia')&&!found().includes('pier'),'visit stayed interrupted');
       click('#map');click('[data-go=house]')
     });
     const enter=async id=>{
       await page.waitForFunction(id=>{frames60(1);return at()===id&&!$('#stage').inert},id,{polling:30,timeout:7600});
       await page.evaluate(()=>{frames60(3);$('#arrival button')?.click();frames60(43)})
     };
     await enter('house');
     await page.evaluate(()=>{click('#map');click('[data-go=city]')});
     await enter('city');await stop('restart','Zia');
     return
   }
   if(id==='city'){
     await stop('street','Zia');await use('#interact');await tick(41);await stop('question');await use('#reply');await tick(22);
     await stop('ticket');await act('F');await tick(41);await stop('pickup');await tick(85);await stop('passenger-door');await tick(54);await stop('passenger');
     await act('W',104);await stop('fare');await act('W',80);await stop('north');
     await act('W',25,'Drop Zia');await stop('pier');
     await use('#interact');await tick(54);await stop('drop');await tick(39);await stop('alight');await tick(45);await stop('hand');await tick(49);await stop('kerbside');await tick(176);await stop('return');
     await tick(407);await stop('departed','Get out');
     await page.evaluate(()=>test(found().includes('pier'),'ferry ticket'));
     await act('F');await tick(103);await turn(-321);await tick(25);await stop('boardwalk');
     await act('W',65);await stop('planks');
     await act('W',210,'Zia');await stop('platform');
     await use('#interact');await tick(66);await stop('news');
     await tick(228);await act('W',55);await stop('bow');
     await turn(642);await tick(53);await stop('quay');
     await turn(-642);await tick(55);await act('W',80,'Ferry to Pier 8');
     await stop('landing');await use('#interact');await tick(83);await stop('ramp');
     await act('E');await tick(118);await stop('aboard','Skip crossing');
     await tick(340);await stop('channel');await tick(255);await stop('waterfront');
     await tick(530);await stop('berth');await tick(159);await stop('gangway');
     await tick(152);await stop('pier8');
     const onFoot=async(byCar=false)=>{
       await page.evaluate(byCar=>{
         test($('#switch').hidden!==byCar&&!$('#weapons').hasAttribute('data-stowed'),'land controls');
         test(found().includes('pier')&&!found().includes('altima'),'ticket is separate from stamp')
       },byCar)
     };
     await onFoot();
     const faceGate=async()=>{await turn(-641);await tick(52);await act('W',52,'Ferry to North Pier')};
     await faceGate();await use('#interact');await tick(253);
     if(phone)await use('[data-control=view]');else await act('V');
     await tick(301);await stop('bridge-view','Skip crossing');
     await use('#interact');await tick(206);await stop('north-return');await onFoot();
     // Leave a boat at Pier 8. Use the ticket shortcut to call it back.
     await turn(-641);await tick(52);await act('W',52,'Ferry to Pier 8');await use('#interact');
     await tick(221);await use('#interact');await tick(226);
     await use('#bag');await use('[data-section="4"]');await use('.inspect .action');await tick(25);
     await act('W',71,'Call the ferry');await use('#interact');await tick(329);await stop('call','Skip wait');
     await use('#interact');await tick(24);await stop('here','Ferry to Pier 8');
     // A change of district halfway through must leave a usable landing.
     await use('#interact');await tick(580);await use('#map');await use('[data-go=dunes]');
     for(const place of ['dunes','city']){
       await page.waitForFunction(place=>{frames60(1);return at()===place&&!$('#stage').inert},place,{polling:28,timeout:7200});
       await page.evaluate(()=>{frames60(4);$('#arrival button')?.click();frames60(52)});
       if(place==='dunes'){await use('#map');await use('[data-go=city]')}
     }
     await stop('interrupted','Drive Solstice');await onFoot(true);
     await use('#bag');await use('[data-section="4"]');await use('.inspect .action');await tick(26);
     await act('W',70,'Ferry to Pier 8');await stop('reboard');await onFoot()
   }
   if(id==='beach'){
     await stop('gate');
     for(const label of ['ocean','palms','junction','lights','cars','bay','taxis','traffic']){await act('W',26);await stop(label)}
     await act('F');await tick(194);await stop('out');await turn(-1088);await tick(50);await stop('south');
     await turn(555);await tick(46);await stop('water')
   }
   if(lift){
     if(process.argv.includes('--seam')){
       // Compare like pixels on either side of the ride, apart from the HUD.
       const distances=async(label,n)=>{
        const changes=await page.evaluate(n=>{
          const gl=$('#world canvas').getContext('webgl2');
          const {drawingBufferWidth:w,drawingBufferHeight:h}=gl;
          const bytes=new Uint8Array(w*h*4),copy=new Uint8Array(bytes.length),gaps=[];
          drawNow=true;
          for(let i=0;i<n;i++){
            frames60(1);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
            let diff=0,brightness=0,count=0;
            for(let j=0;j<bytes.length;j+=4*83){
              for(let c=j;c<j+3;c++){
                diff+=Math.abs(copy[c]-bytes[c]);copy[c]=bytes[c];
                brightness+=bytes[c];count++
              }
            }
            gaps.push([i+1,+(diff/(count*2.55)).toFixed(3),+(brightness/count).toFixed(2)])
          }
          test(!gl.getError()&&!gl.isContextLost(),'lift WebGL');
          drawNow=false;return gaps
        },n);
        fs.writeFileSync(path.join(folder,side+'-'+label+'.json'),JSON.stringify(changes))
       };
       await stop('outside','lift to Boris');
       await act('E');await distances('enter',193);await tick(57);
       await act('S',69,'Take the lift down');await act('E');await distances('leave',151);await tick(51);
       await stop('left','lift to Boris');
       assert.deepEqual(errors,[]);
       return
     }
     // An old save resumes on foot outside the Volga with the cooler.
     await stop('street','lift to Boris');
     await act('E');
     let frame=0;
     const sequence=async (label,points)=>{
       for(const step of points){
         await tick(step-frame-1);await stop(label+step);
         frame=step
       }
     };
     await sequence('up',[7,19,36,49,61,72,78,87,123,140,148,155,161,169,184,263]);
     await act('S',68,'Take the lift down');await act('E');frame=0;
     await sequence('down',[6,15,25,49,63,67,78,84,95,103,133,181]);
     await stop('kerb','lift to Boris');
     return
   }
   if(id==='garage'){
     await stop('lucky');await act('E');await tick(38);await stop('handle');await tick(37);await stop('closing');
     await tick(79);await stop('garage');await act('W',61);await act('WD',11);await act('W',36);await act('WA',19);await stop('merge');
     await act('W',190,'Afterglow');await stop('mart');await act('E');await tick(63);await stop('kerb');
     await tick(58);await stop('foyer');await tick(45);await stop('mat');await tick(100);await stop('clerk','Hold up');await armory(true);
     await act('E');await tick(58);await stop('counter');await tick(83);await stop('recognised');await tick(129);await stop('fridge');await tick(118);await act('W',120,'downstairs');await stop('cold');
     await page.evaluate(()=>packingFloor());await tick(44);await stop('shift');
     await page.evaluate(()=>winCooler());await stop('locker','Take Daydream');
     await act('E');await tick(34);await stop('grip');await page.evaluate(()=>untilShop('Carry upstairs'));await stop('parcel','Carry upstairs');
     await page.evaluate(()=>upstairs());await tick(27);await stop('shutter','Leave');await act('E');await tick(76);await stop('reverse');
     await tick(84);await stop('outside','Get back');await act('F');await tick(240);
     await act('W',650,'Take the lift');await stop('tower');await act('E');await tick(104);await stop('reception');
     await tick(81);await stop('lift');await tick(63);await stop('opening');await tick(123);await stop('salon');await armory(true);
     await act('W',120,'Give Boris');await stop('desk');await act('E');
     if(process.argv.includes('--reduce')){await stop('first-frame');await stop('second-frame');await tick(37)}
     else await tick(39);
     await stop('pull');await tick(35);await stop('check');await tick(36);await stop('gift');await tick(14);await stop('offer');await tick(17);await stop('pass');await tick(52);await stop('boris');await tick(169);await stop('boss-ready','Talk to Boris');
     await use('#interact');await tick(142);await stop('ranks');await tick(222);await stop('mum');await tick(177);
     await act('A',48,'Call red');await tick(26);await act('E');await tick(47);await stop('roulette');await tick(86);await stop('spin');await tick(62);await stop('dealer');await tick(455);
     await act('S',56,'Call black');await act('E');await tick(58);await stop('black');await tick(490);
     await act('S',80,'Read the');await tick(15);await act('E');await tick(25);await stop('receipt');
     await act('W',74,'Call red');await act('D',100,'Applaud');await tick(29);await stop('stage');await act('E');await tick(69);await stop('bow');await tick(51);await stop('encore');
     await act('A',26);await act('S',120,'Take the lift down');await act('E');await tick(87);await stop('street-door');
     await tick(126);await stop('depart','lift to Boris');await act('D',480,'Afterglow');await act('E');await tick(154);
     await stop('changed','Talk to the clerk');await use('#interact');await tick(89);await stop('copy');
     await tick(169);await use('#interact');await tick(94);await stop('taxes')
   }
 }finally{await page.close()}
}
(async()=>{
 if(engine!=='chromium')assert(process.argv.includes('--desk'),'Use --desk outside Chromium. The touch swipes require CDP.');
 const browser=await pw.launch(engine==='chromium'?{channel:'chromium',executablePath:process.env.BROWSER_BIN,args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}:{});
 try{
   for(const touch of process.argv.includes('--desk')?[false]:process.argv.includes('--touch')?[true]:[false,true])
    for(const id of route?[route]:['city','beach','garage'])await visit(browser,touch,id)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
