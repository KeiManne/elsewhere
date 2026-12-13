const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']})),setup=require('./smoke.cjs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
try{for(const mobile of [true,false]){
 const p=await b.newPage({offline:true,reducedMotion:mobile?'reduce':'no-preference',isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:375,height:720}:{width:1280,height:720}});
 const errors=[];
 p.on('pageerror',m=>errors.push(m.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_INTERNET_DISCONNECTED'))errors.push(m.text())});
 await p.addInitScript(setup);await p.goto('file://'+__dirname+'/index.html',{waitUntil:'domcontentloaded'});
 const cd=await p.context().newCDPSession(p);
 const advance=n=>p.evaluate(n=>tick(n),n);
 const touch=async s=>{const rect=await p.locator(s).boundingBox();assert(rect,s);await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);await advance(2)};
 const walk=async (x,z,n)=>{
  const stick=await p.locator('#joystick').boundingBox();const point={x:stick.x+stick.width/2+x*32,y:stick.y+stick.height/2+z*32};
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await advance(n);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await advance(2)
 };
 if(mobile){
  await touch('#start');await touch('#stay');await touch('#map');await touch('#rescue');
  await walk(-1,0,9);await advance(13);await walk(0,-1,121);await advance(18);
 }else await p.evaluate(()=>{click('#start');click('#stay');tick(3);tap('KeyR');tap('KeyF');key('KeyA');key('KeyW');key('ShiftLeft');tick(134);key('KeyW',false);tick(110);key('KeyA',false);key('KeyW',false);key('ShiftLeft',false);tick(15)});
 console.log(mobile?'phone':'desktop',await p.evaluate(()=>[at(),prompted(),found()]));
 await p.evaluate(()=>{test(prompted()==='Call the worm','reached flats');test(!found().includes('sand-song'),'before call')});
 if(mobile)await touch('#interact');else await p.keyboard.press('e');
 await p.evaluate(()=>{tick(12);test(prompted()!=='Call the worm','call accepted');tick(169);test(found().includes('sand-song'),'received song');tick(160);test(prompted()==='Call the worm','can call again')});
 if(mobile)await touch('#switch');else await p.keyboard.press('f');await advance(4);
 if(mobile)await touch('#interact');else await p.keyboard.press('e');
 await p.evaluate(()=>{tick(12);test(prompted()!=='Call the worm','second call accepted');tick(360);test(found().filter(id=>id==='sand-song').length===1,'no duplicate');test(prompted()==='Call the worm','song is repeatable')});
 assert.deepEqual(errors,[]);console.log('PASS',mobile?'touch joystick, skiff, foot and reduced motion':'keyboard, foot and skiff');
 await p.close();
}}finally{await b.close()}})();
