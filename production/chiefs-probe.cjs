// Make a parallax-corrected reflection for the drink. No in-game cubemap
// captures. The fourth channel stores distance to the first opaque hit.
const {chromium}=require('playwright'),setup=require('../roam/smoke.cjs');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const sharp=require('sharp');
function photograph(){
 const {kit:T,renderer,scene}=window.counter;
 if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('HDR required to make the reflection');
 const size=448,width=1280,height=640;
 const light=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType});
 const depth=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType});
 const camera=new T.CubeCamera(.009,85,light);
 camera.position.set(-3.119,1.181,-.693);
 // No bartender or glass. Their poses are live, even on a paused record.
 for(const o of scene.children)if(o.userData.service||o.isReflector||o.name==='Last local')o.visible=false;
 const previous=renderer.getRenderTarget();
 const coloured=scene.getObjectByName('Chiefs bar').material.uniforms;
 for(const key of ['lit','printed','counterReady','hideReady','veneerReady','exposed']){
   if(!coloured[key].value)throw Error('Texture still missing '+key)
 }
 camera.update(renderer,scene);
 const gauge=new T.ShaderMaterial({
   vertexShader:'varying vec3 pt; void main(){vec4 q=modelViewMatrix*vec4(position,1.);pt=q.xyz;gl_Position=projectionMatrix*q;}',
   fragmentShader:'varying vec3 pt; void main(){ gl_FragColor=vec4(vec3(length(pt)),1.); }'
 });
 scene.traverse(o=>{if(o.material?.transparent)o.visible=false});
 scene.overrideMaterial=gauge;scene.background=new T.Color().setRGB(24,24,24);
 camera.renderTarget=depth;camera.update(renderer,scene);
 const flat=new T.WebGLRenderTarget(width,height,{depthBuffer:false});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{power:{value:light.texture},room:{value:depth.texture}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
     varying vec2 st;
     uniform samplerCube power,room;
     void main(){
       float lon=6.2831853*(st.x-.5),lat=3.14159265*(.5-st.y);
       vec3 n=vec3(cos(lon)*cos(lat),sin(lat),sin(lon)*cos(lat));
       gl_FragColor=sqrt(max(vec4(0.),vec4(textureCube(power,n).rgb/4.25,textureCube(room,n).r/24.)));
     }`
 }));
 renderer.setRenderTarget(flat);renderer.render(plane,new T.OrthographicCamera(-1,1,1,-1,0,1));
 const rgb=new Uint8Array(width*height*4);
 renderer.readRenderTargetPixels(flat,0,0,width,height,rgb);
 renderer.setRenderTarget(previous);
 let bytes='';
 for(let i=0;i<rgb.length;i+=24576)bytes+=String.fromCharCode(...rgb.subarray(i,i+24576));
 return {width,height,base64:btoa(bytes)}
}
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
   page.on('pageerror',e=>console.error(e.message));
   await page.addInitScript(setup);
   await page.goto(pathToFileURL(path.join(path.resolve(process.argv[2]),'camera.html')).href);
   await page.waitForFunction(()=>window.counter,{polling:60});
   await page.evaluate(()=>{click('#start');tick(54)});
   await page.waitForFunction(()=>window.counter.scene.getObjectByName('Chiefs bar').material.uniforms.exposed.value,{polling:60});
   await page.evaluate(()=>{window.drawNow=true;tick(2)});
   const {width,height,base64}=await page.evaluate(photograph);
   const image=sharp(Buffer.from(base64,'base64'),{raw:{width,height,channels:4}});
   const result=await image.webp({quality:93,alphaQuality:92,smartSubsample:true}).toFile(path.join(__dirname,'../roam/surfaces/cut-glass.webp'));
   console.log('Chiefs at the bar',width,height,result.size)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
