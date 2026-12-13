// node bake.cjs [paths per floor texel]. Rebuild the room lightmaps and probes.
// Uses the actual game meshes. No running game, server or player data needed.
const path=require('node:path'),os=require('node:os'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const es=require('esbuild');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const rooms={
 house:{origin:[-5.6,0,-4.7],size:[11.2,4.2,9.4]},
 jazz:{origin:[-4.7,0,-3.4],size:[8.7,3.66,7.2]}
};
async function extract(page,name,room){
 const raw=await page.evaluate(({name,origin,size})=>{
   const {T,create,house}=window.source;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera();
   const lamps=[];
   if(name==='house'){
     house(T,scene,camera,{has:()=>false,post:{stamps:[]},reduced:true,photos:[],icons:new Proxy({},{get:()=>''})})
   }else{
     create({THREE:T,scene,camera,externalGait:true});
     lamps.push([-1.82,2.47,-.67,2.65,1.44,.54],[-2.16,2.93,-2.39,1.51,.74,.29],
       [2.54,1.16,-.82,.85,.43,.13],[-3.41,2.35,1.48,1.8,.68,.22],
       [2.05,2.28,-3,.39,.93,1.66],[.38,2.63,3.32,1.15,.68,.27])
   }
   scene.updateMatrixWorld(true);
   const faces=[],a=new T.Vector3(),b=a.clone(),c=b.clone(),u=a.clone(),v=b.clone();
   const m=new T.Matrix4(),albedo=new T.Color();
   for(const mesh of scene.children){
     const mat=mesh.material;
     if(!mesh.isMesh||mat.transparent||mat.isShaderMaterial||!mat.vertexColors&&!mesh.isInstancedMesh)continue;
     if(mat.isMeshBasicMaterial&&!mat.vertexColors)continue;
     const {index,attributes:{position,color}}=mesh.geometry;
     const vertices=index?index.count:position.count;
     for(let instance=0;instance<(mesh.isInstancedMesh?mesh.count:1);instance++){
       if(mesh.isInstancedMesh){
         mesh.getMatrixAt(instance,m);m.premultiply(mesh.matrixWorld);
         if(mesh.instanceColor)mesh.getColorAt(instance,albedo);else albedo.copy(mat.color)
       }else m.copy(mesh.matrixWorld);
       for(let i=0;i<vertices;i+=3){
         const k=index?index.getX(i):i;
         a.fromBufferAttribute(position,k).applyMatrix4(m);
         b.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(m);
         c.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(m);
         if(name==='jazz'&&(Math.max(a.z,b.z,c.z)< -3.73||Math.min(a.z,b.z,c.z)>4.04||Math.min(a.x,b.x,c.x)>4.26))continue;
         if(name==='house'&&Math.max(a.z,b.z,c.z)< -5.1)continue;
         // Filaments, bottle labels and foliage smaller than a few cm have
         // negligible diffuse influence at the sample spacing used here.
         if(u.subVectors(b,a).cross(v.subVectors(c,a)).lengthSq()<1e-5)continue;
         if(color)albedo.fromBufferAttribute(color,k);
         const kMap=mat.map?.isCanvasTexture?.69:.88;
         faces.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,...albedo.toArray().map(k=>Math.min(.79,k*kMap)))
       }
     }
   }
   // Encode as little-endian floats for the native baker.
   const f=new Float32Array([...origin,...size,0,...lamps.flat(),...faces]);
   new Int32Array(f.buffer)[6]=lamps.length;
   let s='';const bytes=new Uint8Array(f.buffer);
   for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
   return btoa(s)
 },{name,...room});
 return Buffer.from(raw,'base64')
}
(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-light-')),exe=path.join(tmp,'light');
 const browser=await chromium.launch();
 try{
   execFileSync(process.env.CXX||'c++',['-O3','-std=c++17',path.join(__dirname,'bounce.cpp'),'-o',exe]);
   const p=await browser.newPage({offline:true});
   // A clean checkout can bake without the previous probe data.
   const skipLight={name:'unlit',setup(b){
     b.onLoad({filter:/[/\\]roomLight\.js$/},()=>({contents:'export function roomLight(){}'}))
   }};
   const result=await es.build({plugins:[skipLight],stdin:{contents:"import * as T from 'three';import {create} from '../src/jazz.js';import {house} from '../roam/house.js';window.source={T,create,house}",resolveDir:__dirname},bundle:true,loader:{'.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'},format:'iife',write:false});
   const code=result.outputFiles[0].text;
   await p.addScriptTag({content:code});
   for(const [name,room] of Object.entries(rooms)){
     const input=await extract(p,name,room);
     const pixels=execFileSync(exe,[name==='house'?'1':'0',process.argv[2]||'192'],{input,stdio:['pipe','pipe','inherit']});
     if(pixels.length!==45056)throw Error('Incomplete bake in '+name);
     room.data=pixels.toString('base64');
     const red=pixels.filter((_,i)=>i%4===0);
     console.log(name,'red range',Math.min(...red),Math.max(...red),'mean',Math.round(red.reduce((x,y)=>x+y,0)/red.length))
   }
   fs.writeFileSync(path.join(__dirname,'../roam/roomLight.json'),JSON.stringify(rooms)+'\n')
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
