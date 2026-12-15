// node production/threshold.cjs <empty folder> [--measure]
// Check the actual lighting path from either side of each internal opening.
// A private copy of the offline build gets a fixed eye. The game never does.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const setup=require('../roam/smoke.cjs');
const out=path.resolve(process.argv[2]),file=key=>path.join(out,key);
const source=path.resolve(__dirname,'..');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ew-walk-'));

function build(){
 const dir=path.join(temp,'roam');
 fs.mkdirSync(dir);
 for(const name of ['assets','src','sun','node_modules'])fs.symlinkSync(path.join(source,name),path.join(temp,name));
 // Skip both output files, including those left by an earlier build.
 for(const name of fs.readdirSync(path.join(source,'roam'))){
   if(name==='index.html'||name==='inline.html')continue;
   const src=path.join(source,'roam',name),dst=path.join(dir,name);
   if(['main.js','liner.js','build.cjs'].includes(name))fs.copyFileSync(src,dst);
   else fs.symlinkSync(src,dst)
 }
 const inject=(name,at,what)=>{
   const f=path.join(dir,name),text=fs.readFileSync(f,'utf8');
   assert.equal(text.split(at).length,2,'missing test insertion in '+name);
   fs.writeFileSync(f,text.replace(at,()=>what+'\n'+at))
 };
 inject('liner.js',' return {portrait:actor.model,arrive:flotilla.lock.enter',`
   window.walkArm=(start,end,lane,pan,speed,hz)=>{
     const dt=1/hz,followThrough=follow(T,camera,false);
     const run=Math.abs(end-start),frames=Math.ceil(run*hz/speed);
     let last=null,skip=0,turn=0,minimum=100,clipped=0,worst=0;
     for(let i=-hz;i<=frames;i++){
       const u=Math.max(0,i/frames);
       x=start+(end-start)*u;z=lane;
       const y=floorAtBar(x,z);
       followThrough(dt,x,y,z,pan,-.105,0,0,0,wall,false,speed,x< -4.5);
       const eye=camera.position;
       if(last){
         const jump=last.eye.distanceTo(eye);
         if(jump>skip){skip=jump;worst=x}
         turn=Math.max(turn,last.q.angleTo(camera.quaternion)*180/Math.PI)
       }
       last={eye:eye.clone(),q:camera.quaternion.clone()};
       minimum=Math.min(minimum,Math.hypot(eye.x-x,eye.z-z));
       for(let n=1;n<=24;n++){
         const f=n/24,a=x+(eye.x-x)*f,b=z+(eye.z-z)*f,h=y+1.13+(eye.y-y-1.13)*f;
         if(a>20.33&&a<21.68&&(Math.abs(b-42)>2.21||h>11.35)||
           a< -4.49&&a> -5.22&&(Math.abs(b-45.68)>2.74||h>11.45)){clipped++;break}
       }
     }
     return {start,end,lane,pan,speed,hz,skip,turn,minimum,clipped,worst}
   };
   window.eye=(a,b,c,tilt)=>{
     x=a;z=b;yaw=c;pitch=tilt;first=true;alt=vx=vz=vy=0;
     return blocked(x,z)
   };
 `);
 inject('main.js',' function renderLevel(dt=0)',`
   window.still=(at,lens)=>{
     const blocked=window.eye(...at);
     level.update(0,12.78,{x:0,z:0,lookX:0,lookY:0});
     if(lens)camera.position.y-=1.61;
     camera.updateMatrixWorld();
     renderLevel(0);
     return {blocked,eye:camera.position.toArray(),calls:renderer.info.render.calls}
   };
 `);
 execFileSync(process.execPath,[path.join(dir,'build.cjs')]);
 return pathToFileURL(path.join(dir,'index.html')).href
}

// x, z, travel axis and side of the postal deck facing the next room.
const stops=[
 ['ramp',0,30,0,1],['arch',-4.5,45.68,-1,0],['stair',-6,45.68,-1,0],
 ['records',12,42,1,0],['berths',20,42,1,0],['window',30,42,1,0],
 ['garden',0,52,0,1],['glass',0,58.8,0,1],['seal',0,62.48,0,1],
 ['bedside',24,42,1,0],['sprouts',0,64,0,1],['aisle',0,66,0,1],
 ['landing',0,19,0,1],['foot',0,20,0,1],['rise',0,23,0,1],['alcove',13,42,1,0],
 ['tread',21.5,42,1,0],['gasket',0,59,0,1],['planter',0,69,0,1]
];

async function walk(browser,url,touch){
 const mode=touch?'touch':'desk',errors=[];
 const page=await browser.newPage({offline:true,deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch,
   viewport:touch?{width:390,height:844}:{width:1280,height:720}});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(-400))});
 try{
   await page.addInitScript(setup);
   if(process.argv.includes('--memory'))await page.addInitScript(require('./allocations.cjs'));
   await page.addInitScript(()=>{
     let i=2531;Math.random=()=>((i=Math.imul(1664525,i)+1013904223>>>0)/4294967296);
     localStorage.setItem('km.mute','yes');
     localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','liner','liner-garden','liner-cantina']));
   });
   await page.goto(url);
   await page.evaluate(()=>{tick(3);click('#start');tick(3);$('#arrival button')?.click();tick(4);
     click('#map');click('[data-go=cantina]')
   });
   await page.waitForFunction(()=>{tick(1,1000/60);return at()==='liner'&&!$('#stage').inert},null,{polling:35,timeout:8500});
   await page.evaluate(async()=>{
     $('#arrival button')?.click();tick(40,1000/60);window.drawNow=true;
     await Promise.allSettled(Array.from(document.images,i=>i.decode()));
     tick(2,1000/60)
   });
   await page.waitForTimeout(230);
   const moves=await page.evaluate(()=>{
     const rows=[];
     for(const [a,b,z] of [[12,29,42],[2,-11,45.68]])for(const offset of [0,-.76,.76,-1.45,1.45]){
       for(const side of [1,-1])for(let pan=0;pan<Math.PI*2;pan+=Math.PI/4){
         for(const speed of [6.85,12.7])for(const hz of [30,60]){
           rows.push(walkArm(side===1?a:b,side===1?b:a,z+offset,pan,speed,hz))
         }
       }
     }
     return rows
   });
   fs.writeFileSync(file(mode+'-arm.json'),JSON.stringify(moves,null,2)+'\n');
   console.log(mode,'arm',Math.max(...moves.map(m=>m.skip)).toFixed(3),'m',Math.max(...moves.map(m=>m.turn)).toFixed(2),'deg',
     moves.filter(m=>m.clipped).length,'obstructions');
   if(!process.argv.includes('--measure'))for(const move of moves){
     assert.equal(move.clipped,0,JSON.stringify(move));
     assert(move.skip<28/move.hz&&move.turn<132/move.hz,JSON.stringify(move))
   }
   if(process.argv.includes('--arm'))return [];
   const rows=[];
   for(const [name,x,z,dx,dz] of stops)for(const direction of [1,-1])for(const low of [false,true]){
     const label=[mode,name,direction===1?'in':'out',low?'floor':'eye'].join('-');
     const {a,b,stats}=await page.evaluate(({x,z,dx,dz,direction,low})=>{
       const view=document.querySelector('#world canvas');
       const {width:w,height:h}=view;
       const c=document.createElement('canvas');c.width=w;c.height=h;
       const ctx=c.getContext('2d',{willReadFrequently:true});
       const shoot=sign=>{
         const info=still([x+sign*dx*5e-6,z+sign*dz*5e-6,Math.atan2(-dx*direction,-dz*direction),low?-.063:-.139],low);
         ctx.drawImage(view,0,0);
         return {info,data:ctx.getImageData(0,0,w,h).data}
       };
       shoot(-1);shoot(-1);
       const a=shoot(-1),first=c.toDataURL('image/jpeg',.94).split(',')[1];
       const b=shoot(1),second=c.toDataURL('image/jpeg',.94).split(',')[1];
       const control=shoot(1);
       function diff(p,q){
         let changed=0,sum=0,peak=0;
         for(let i=0;i<p.length;i+=4){
           const delta=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));
           if(delta>16)changed++;
           sum+=delta;peak=Math.max(peak,delta)
         }
         return {percent:+(changed*100/(w*h)).toFixed(4),mean:+(sum/(w*h)).toFixed(4),peak}
       }
       return {a:first,b:second,stats:{resolution:[w,h],blocked:a.info.blocked||b.info.blocked,
         eye:a.info.eye,diff:diff(a.data,b.data),control:diff(b.data,control.data)}}
     },{x,z,dx,dz,direction,low});
     for(const [side,image] of [['a',a],['b',b]])fs.writeFileSync(file(label+'-'+side+'.jpg'),Buffer.from(image,'base64'));
     rows.push({label,...stats});
     if(stats.diff.percent>.5||stats.control.percent>.1||stats.blocked)console.log(label,stats.diff,stats.control,stats.blocked)
   }
   assert.deepEqual(errors,[]);
   if(process.argv.includes('--memory')){
     const bytes=await page.evaluate(()=>window.allocation());
     fs.writeFileSync(file(mode+'-storage.json'),JSON.stringify(bytes,null,2)+'\n');
     console.log(mode,Math.round(bytes.peak/1048576*10)/10,'MiB',bytes.unknown);
     if(!process.argv.includes('--measure')){
       assert.deepEqual(bytes.unknown,[]);
       if(touch)assert(bytes.peak<160*1048576,'station exceeds the touch memory budget')
     }
   }
   return rows
 }finally{await page.close()}
}

(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const url=build();
 const browser=await chromium.launch({channel:'chromium',args:['--use-angle=metal']});
 try{
   const rows=[...await walk(browser,url,false),...await walk(browser,url,true)];
   const summary={method:'Frozen simulation and exposure. Percent counts pixels with a change above 16 in any sRGB channel. Control repeats the second view.',browser:browser.version(),rows};
   fs.writeFileSync(file('threshold.json'),JSON.stringify(summary,null,2)+'\n');
   if(!process.argv.includes('--measure'))for(const r of rows){
     assert(!r.blocked,r.label+' is outside the passage');
     assert(r.control.percent<.1,r.label+' unstable repeat');
     assert(r.diff.percent<.5,r.label+' discontinuity')
   }
   console.log(rows.length+' pairs')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(temp,{recursive:true,force:true}));
