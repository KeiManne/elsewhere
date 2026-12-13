// Exercise the real colour and depth buffers, including the direct-render path.
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const setup=require('./smoke.cjs');
async function street(browser,fallback){
 const p=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:710}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(/GL_INVALID|Framebuffer is incomplete|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text())});
 await p.addInitScript(setup);
 if(fallback)await p.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype,extension=proto.getExtension;
   proto.getExtension=function(name){return name==='EXT_color_buffer_float'?null:extension.call(this,name)}
 });
 await p.goto(pathToFileURL(__dirname+'/index.html').href);
 await p.evaluate(()=>{click('#start');if(!$('#departures').hidden)click('#stay');tick(3);click('#map');click('[data-go=garage]');tick(2)});
 for(const [width,height,place] of [[390,710],[900,464],[436,520,'ridge'],[902,500,'garage']]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(w=>$('#world canvas').width===w,width,{polling:40,timeout:5000});
   await p.evaluate(place=>{
     if(place){click('#map');click('[data-go='+place+']');tick(2)}
     test(at()===(place==='ridge'?'dunes':'city'),'travel');
     window.drawNow=true;tick(1);window.drawNow=false;
     const gl=$('#world canvas').getContext('webgl2'),sample=new Uint8Array(4),colours=new Set();
     for(let x=1;x<6;x++)for(let y=1;y<5;y++){
       gl.readPixels(gl.drawingBufferWidth*x/6,gl.drawingBufferHeight*y/5,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
       colours.add(sample.join())
     }
     test(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,'WebGL error');
     test(colours.size>5,'empty or flat render')
   },place)
 }
 assert.deepEqual(errors,[]);await p.close();
 console.log('PASS street, rotation and return from dunes',fallback?'without float buffers':'with native extensions')
}
(async()=>{
 const browser=await chromium.launch(process.platform==='darwin'?{channel:'chromium',args:['--enable-gpu','--use-angle=metal']}:{args:['--enable-unsafe-swiftshader']});
 try{await street(browser,false);await street(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
