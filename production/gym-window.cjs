// Bake the gym beyond the shopfront and the street for a direct map visit.
// Keep the fixed cameras and hidden player out of the playable build.
// node production/gym-window.cjs <output-folder>
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const setup=require('../roam/smoke.cjs');
const root=path.resolve(__dirname,'..'),output=path.resolve(process.argv[2]||'gym-views');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ew-gym-'));
function build(){
 const dir=path.join(temp,'roam');
 fs.mkdirSync(dir);
 for(const name of ['assets','src','sun','node_modules'])fs.symlinkSync(path.join(root,name),path.join(temp,name));
 const edits={
   'city.js':[' function render(renderer,...args){',` function render(renderer,...args){
     if(window.bakeWindow){
       const target=streetView(T,renderer,scene,gymDoor.z,.38,96);
       const {width,height}=target,rgba=new Uint8Array(width*height*4);
       renderer.readRenderTargetPixels(target,0,0,width,height,rgba);
       target.dispose();
       window.bakeWindow({width,height,rgba});window.bakeWindow=null
     }`],
   'gym.js':['   room.update(dt,t,p,',`   me.root.visible=false;
   camera.position.set(0,1.68,1.73);camera.rotation.set(0,0,0);lens(65);
   room.update(dt,t,p,`]
 };
 for(const name of fs.readdirSync(path.join(root,'roam'))){
   const file=path.join(root,'roam',name),target=path.join(dir,name);
   if(name==='index.html'||name==='inline.html')continue;
   if(name in edits){
     const [before,after]=edits[name],code=fs.readFileSync(file,'utf8');
     assert.equal(code.split(before).length,2,name);
     const extra=name==='city.js'?"import {streetView} from './streetView.js';\n":'';
     fs.writeFileSync(target,extra+code.replace(before,after))
   }else if(name==='build.cjs'||name.endsWith('.js'))fs.copyFileSync(file,target);
   else fs.symlinkSync(file,target)
 }
 execFileSync(process.execPath,['build.cjs'],{cwd:dir});
 return pathToFileURL(path.join(dir,'index.html')).href
}

async function bake(){
 const game=build();
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({offline:true,viewport:{width:1344,height:576},reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(setup);
   await p.addInitScript(()=>{
     localStorage.setItem('km.elsewhere.v1',JSON.stringify(['dunes','house','jazz','valley-block','altima','liner-blade']));
     localStorage.setItem('km.mute','yes');localStorage.setItem('km.graphics.v1','high');
     let seed=4851;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   });
   await p.goto(game);
   await p.evaluate(()=>{click('#start');tick(22);$('#arrival button')?.click();mapTo('gym');tick(25)});
   await p.waitForFunction(()=>{tick(1);return at()==='gym'&&!$('#stage').inert});
   await p.waitForTimeout(470);
   const data=await p.evaluate(()=>{
     window.drawNow=true;$('#arrival button')?.click();tick(12,1000/60);
     const c=$('#world canvas'),gl=c.getContext('webgl2');
     test(c.width===1344&&c.height===576&&!gl.getError()&&!gl.isContextLost(),'gym drawing buffer');
     return c.toDataURL('image/webp',.9).split(',')[1]
   });
   assert.deepEqual(errors,[]);
   fs.mkdirSync(output,{recursive:true});
   fs.writeFileSync(path.join(output,'dojo.webp'),Buffer.from(data,'base64'));
   await p.evaluate(()=>{window.drawNow=false;mapTo('city');tick(10)});
   await p.waitForTimeout(470);
   const street=await p.evaluate(()=>{
     let encoded;
     window.bakeWindow=({width,height,rgba})=>{
       const image=new ImageData(width,height);
       const srgb=new Uint8ClampedArray(256).map((_,i)=>{
         const v=i/255;
         return 255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)
       });
       for(let y=0;y<height;y++)for(let x=0;x<width*4;x++)
          image.data[(height-1-y)*width*4+x]=srgb[rgba[y*width*4+x]];
       const canvas=document.createElement('canvas');
       canvas.width=width;canvas.height=height;canvas.getContext('2d').putImageData(image,0,0);
       encoded=canvas.toDataURL('image/webp',.92).split(',')[1]
     };
     window.drawNow=true;tick(2,1000/60);
     return encoded
   });
   assert.deepEqual(errors,[]);
   fs.writeFileSync(path.join(output,'ocean-drive.webp'),Buffer.from(street,'base64'))
 }finally{await browser.close()}
}
bake().finally(()=>fs.rmSync(temp,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1});
