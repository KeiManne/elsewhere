// Bake indirect light, then the 64 reflection probes for Salt Circuit. Capture only fixed
// scenery, before adding the grid, boxes, traffic and riders.
const fs=require('node:fs'),path=require('node:path'),es=require('esbuild');
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process'),os=require('node:os');
const dir=path.join(__dirname,'../roam');
async function lightStudy(page){
 const width=256,height=80;
 const raw=await page.evaluate(async({width,height})=>{
   const {T,buildCircuit,section}=window.track,scene=new T.Scene();
   let resolve,reject;
   const pending=new Promise((yes,no)=>{resolve=yes;reject=no});
   T.DefaultLoadingManager.onLoad=resolve;
   T.DefaultLoadingManager.onError=()=>reject(Error('Missing circuit texture'));
   const build=buildCircuit(T,scene,new T.PerspectiveCamera(),{reduced:true});
   let next=build.next();while(!next.done)next=build.next();
   const {road,length,sunlight,tunnelStart,tunnelEnd}=next.value;await pending;
   window.stage={scene,road,length};
   const span=tunnelEnd-tunnelStart,field=[],lamps=[],faces=[];
   for(let j=0;j<14;j++){
     const p=road(tunnelStart+span*(j+.5)/14,3.62,7.31).v;
     lamps.push(...p.toArray(),1.51,1.22,.87)
   }
   for(let i=0;i<width;i++){
     const s=tunnelStart+span*(i+.5)/width;
     const frame=road(s),{up,right}=frame;
     for(let j=0;j<height;j++){
       const [x,y,a,b]=j<32?[(j+.5)*.5-8,0,0,1]:section((j-31.5)*32/48-4,.108);
       const side=up.clone().multiplyScalar(b).addScaledVector(right,a).normalize();
       const p=frame.v.clone().addScaledVector(right,x).addScaledVector(up,y);
       p.addScaledVector(side,.092);
       const start=(i+j*width)*6;
       p.toArray(field,start);side.toArray(field,start+3)
     }
   }
   const mesh=scene.getObjectByName('Salt Gallery');
   const asphalt=scene.children.find(o=>o.material?.isMeshStandardMaterial&&o.material.vertexColors&&o.material.bumpMap);
   if(!asphalt||!mesh)throw Error('Missing tunnel surface');
   for(const obj of [mesh,asphalt]){
     const {attributes:{position,color},index}=obj.geometry;
     const k=i=>index?index.getX(i):i;
     for(let i=0;i<(index?index.count:position.count);i+=3){
       const p=k(i);
       if(obj===asphalt&&(position.getX(p)<114||position.getZ(p)>-21))continue;
       for(const q of [p,k(i+1),k(i+2)])faces.push(position.getX(q),position.getY(q),position.getZ(q));
       const scale=obj===asphalt?.67:.86;
       faces.push(color.getX(p)*scale,color.getY(p)*scale,color.getZ(p)*scale)
     }
   }
   const values=new Float32Array([...sunlight.toArray(),width,height,32,0,...lamps,...field,...faces]);
   new Int32Array(values.buffer)[6]=lamps.length/6;
   let text='';const bytes=new Uint8Array(values.buffer);
   for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
   return btoa(text)
 },{width,height});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'salt-')),binary=path.join(tmp,'bake');
 try{
   execFileSync(process.env.CXX||'c++',['-O3','-std=c++17',path.join(__dirname,'bounce.cpp'),'-o',binary]);
   const map=execFileSync(binary,['13',process.env.EW_RAYS||'192'],{input:Buffer.from(raw,'base64'),stdio:['pipe','pipe','inherit']});
   if(map.length!==width*height*4)throw Error('Incomplete baked light');
   return {width,height,data:map.toString('base64')}
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
async function bake(){
 const code=fs.readFileSync(path.join(dir,'circuit.js'),'utf8');
 const cut=code.indexOf('terrain.finish();');
 if(cut<0)throw Error('Missing track geometry');
 const entry=code.slice(0,cut)+`terrain.finish();packet(0,0,-ramp,false,true);return {...setup,tunnelStart,tunnelEnd,sunlight}}
 import {section} from './saltGallery.js';
  import * as T from 'three';
 window.track={T,buildCircuit,section}`;
 const build=es.buildSync({stdin:{contents:entry,resolveDir:dir},write:false,bundle:true,
   loader:{'.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'},format:'iife'});
 const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=metal']});
 try{
   const page=await browser.newPage({offline:true});
   const errors=[];
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.addScriptTag({content:build.outputFiles[0].text});
   const baked=await lightStudy(page);
   const {image,metres}=await page.evaluate(async light=>{
     const {T}=window.track,{road,length,scene}=window.stage;
     const tex=scene.getObjectByName('Salt Gallery').material.bounce;
     tex.image={width:light.width,height:light.height,data:Uint8Array.from(atob(light.data),c=>c.charCodeAt(0))};
     tex.needsUpdate=true;
     const render=new T.WebGLRenderer({preserveDrawingBuffer:true});
     render.setSize(1024,512,false);
     render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
     if(!render.extensions.has('EXT_color_buffer_float'))throw Error('Needs HDR rendering');
     const cube=new T.WebGLCubeRenderTarget(88,{type:T.HalfFloatType});
     const rig=new T.CubeCamera(.1,700,cube);
     const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
       uniforms:{sky:{value:cube.texture}},
       vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
       fragmentShader:`varying vec2 st;uniform samplerCube sky;
        void main(){
          // Two texels of wrap at both ends keep the seam inside each tile.
          vec2 uv=(st*vec2(128.,64.)-2.)/vec2(124.,60.);
          float a=(uv.x-.5)*6.2831853,b=(uv.y-.5)*3.14159265;
          vec3 d=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
          vec3 hdr=max(vec3(0.),textureCube(sky,d).rgb);
          gl_FragColor=vec4(sqrt(hdr/(hdr+1.)),1.);
        }`
     }));
     quad.frustumCulled=false;
     const cam=new T.Camera();render.autoClear=false;
     for(let i=0;i<64;i++){
       rig.position.copy(road(length*i/64,0,1.33).v);
       render.autoClear=true;rig.update(render,scene);
       render.autoClear=false;
       render.setViewport((i%8)*128,(i>>3)*64,128,64);render.render(quad,cam)
     }
     if(render.getContext().getError())throw Error('WebGL error during capture');
     return {image:render.domElement.toDataURL('image/webp',.935),metres:Math.round(length)}
   },baked);
   if(errors.length)throw Error(errors.join('\n'));
   const data=Buffer.from(image.split(',')[1],'base64');
   if(!image.startsWith('data:image/webp;')||data.length<12000)throw Error('Check probe capture');
   fs.writeFileSync(path.join(dir,'surfaces/harbour.webp'),data);
   fs.writeFileSync(path.join(dir,'galleryLight.json'),JSON.stringify(baked)+'\n');
   console.log('64 probes in',metres,'m,',data.length,'bytes')
 }finally{await browser.close()}
}
bake().catch(e=>{console.error(e);process.exitCode=1});
