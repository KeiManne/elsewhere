// EW_SOUNDTRACK=off node production/chiefs-study.cjs /tmp/probes --camera --checkout
// node production/street-probes.cjs /tmp/probes [city|nyc|melbourne]
// Capture the lamp colours before the display pass. The game reads the
// two street views in each district without a runtime cube render.
const {chromium}=require('playwright'),setup=require('../roam/smoke.cjs');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');

function photograph(eyes){
 const {kit:T,renderer,scene}=window.counter;
 if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('HDR required to record the lamps');
 const w=counter.area==='city'?512:counter.area==='melbourne'?608:768,h=w/2;
 const light=new T.WebGLCubeRenderTarget(384,{type:T.HalfFloatType});
 const eye=new T.CubeCamera(.12,2400,light);
 scene.traverse(o=>{
   if(o.isInstancedMesh&&o.instanceMatrix.usage===T.DynamicDrawUsage||'footfall' in o.userData)o.visible=false;
   if(o.material?.uniforms?.streetReady)o.material.uniforms.streetReady.value=0
 });
 const previous=renderer.getRenderTarget(),flat=new T.WebGLRenderTarget(w,h,{depthBuffer:false});
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{power:{value:light.texture}},
   vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
     varying vec2 st;
     uniform samplerCube power;
     void main(){
       float az=6.2831853*(st.x-.5),el=3.14159265*(.5-st.y);
       vec3 n=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
       gl_FragColor=vec4(sqrt(max(vec3(0.),textureCube(power,n).rgb/5.)),1.);
     }`
 }));
 const sheet=document.createElement('canvas');
 sheet.width=w;sheet.height=h*eyes.length;
 const ctx=sheet.getContext('2d'),rgb=new Uint8Array(w*h*4);
 for(const [i,at] of eyes.entries()){
   eye.position.set(...at);eye.update(renderer,scene);
   renderer.setRenderTarget(flat);renderer.render(plane,new T.OrthographicCamera(-1,1,1,-1,0,1));
   renderer.readRenderTargetPixels(flat,0,0,w,h,rgb);
   ctx.putImageData(new ImageData(new Uint8ClampedArray(rgb.buffer),w,h),0,i*h);
   renderer.setRenderTarget(previous);
 }
 if(renderer.getContext().getError())throw Error('Invalid street render');
 // The coast uses this sheet as a soft reflection under direct glints.
 // Filter all 512 samples across the horizon before encoding the smaller mip.
 if(counter.area==='city'){
   const packed=document.createElement('canvas');
   packed.width=packed.height=192;
   const ink=packed.getContext('2d');
   ink.imageSmoothingQuality='high';ink.drawImage(sheet,0,0,packed.width,packed.height);
   return packed.toDataURL('image/webp',.9).split(',')[1]
 }
 return sheet.toDataURL('image/webp',.91).split(',')[1]
}
(async()=>{
 const dest=path.resolve(process.argv[2]),browser=await chromium.launch({channel:'chromium',args:['--enable-gpu',process.platform==='darwin'?'--use-angle=metal':'--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>{console.error(e.stack?.slice(0,320));errors.push(e.message)});
  page.on('console',m=>{if(/INVALID|Shader Error|VALIDATE_STATUS|Context Lost/i.test(m.text()))errors.push(m.text().slice(0,580))});
  await page.addInitScript(setup);
  await page.addInitScript(()=>{let x=273;Math.random=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);localStorage.setItem('km.mute','yes')});
  await page.goto(pathToFileURL(path.join(dest,'camera.html')).href);
  await page.waitForFunction(()=>!!window.counter,null,{polling:60,timeout:5200});
  await page.evaluate(()=>{click('#start');tick(54);window.drawNow=true});
  for(const [id,eyes] of Object.entries({city:[[.4,2.56,26.25],[1.28,2.56,-8.6]],nyc:[[3.8,1.38,44],[-8,1.38,-88]],melbourne:[[0,12,-205],[0,12,-339]]})){
    if(process.argv[3]&&process.argv[3]!==id)continue;
    await page.evaluate(id=>{counter.visit(id);tick(4,1000/60)},id);
    await page.waitForFunction(()=>{
      let drawing=false,opening=false;
      counter.scene.traverse(o=>{
       const u=o.material?.uniforms;
       if(counter.area==='city'&&u?.pavement?.value?.image?.width&&u?.concrete?.value?.image?.width)opening=drawing=true;
       if(u?.merchantsReady?.value&&u?.pasted?.value)opening=true;
       if(u?.opened?.value)opening=true;
       if(u?.surveyed?.value&&u?.cloudReady?.value||u?.liveLight?.value&&u?.loaded?.value.lengthSq()===2)drawing=true
      });
      return drawing&&opening
    },null,{polling:70,timeout:6000});
    await page.evaluate(()=>{tick(5);counter.draw()});
    const data=await page.evaluate(photograph,eyes);
    if(errors.length)throw Error(errors[0]);
    fs.writeFileSync(path.join(dest,id+'-lights.webp'),Buffer.from(data,'base64'));
    console.log(id,data.length)
  }
 }finally{await browser.close()}
})();
