// node bake.cjs [paths per floor texel] [room names]. Rebuild the lightmaps and probes.
// Uses the actual game meshes. No running game, server or player data needed.
const path=require('node:path'),os=require('node:os'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const es=require('esbuild');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const rooms={
 cantina:{origin:[-20.55,5.91,35.3],size:[16.16,7.65,19.4]},
 house:{origin:[-5.6,0,-4.7],size:[11.2,4.2,9.4]},
 jazz:{origin:[-4.7,0,-3.4],size:[8.7,3.66,7.2]},
 mart:{origin:[5.4,.019,-12.91],size:[12.2,3.75,12.92]},
 volga:{origin:[-7.2,.019,-5.9],size:[14.4,5.35,11.8]}
};
async function extract(page,name,room){
 const raw=await page.evaluate(({name,origin,size})=>{
   const {T,create,house,market,suite,vault,drop}=window.source;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera();
   const lamps=[];
   let shell=scene;
   if(name==='cantina'){
     const club=new T.Group();scene.add(club);club.position.y=-drop;
     vault(T,club,new T.Texture(),()=>{});
     shell={children:[]};
     club.traverse(o=>{if(o.isMesh&&o.material.isShaderMaterial)shell.children.push(o)});
     for(const z of [41.5,45.59,49.68])lamps.push([-18.4,9.18,z,4.5,2.15,.86]);
     lamps.push([-9.9,9.13,37.14,1.2,2.1,3.1],[-8.22,8,50.9,1.45,.67,.24],[-13,8,51.25,1.23,.58,.21])
   }else if(name==='house'){
     Array.from(house(T,scene,camera,{has:()=>false,post:{stamps:[]},reduced:true,photos:[],icons:new Proxy({},{get:()=>''})}))
   }else if(name==='mart'){
     market(T,scene,camera,{reduced:true});
     shell=scene.children[0];shell.updateMatrixWorld(true);
     // The till and the ice room face along world X. Place the emitters in
     // the fixture's local space, just clear of the diffuser geometry.
     const light=(x,y,z,...rgb)=>lamps.push([...shell.localToWorld(new T.Vector3(x,y,z)).toArray(),...rgb]);
     for(const x of [-3.38,0,3.38])for(const z of [-2.458,.01,2.435])light(x,3.27,z,.91,1.04,1.28);
     light(0,2.63,-5.94,.51,2.51,3.39);
     light(0,1.92,4.38,4.66,2.08,.89);
     light(-3.12,2.68,3.122,1.75,.96,.42);
   }else if(name==='volga'){
     shell=suite(T,scene,true).room;
     for(const o of shell.children)if(o.isPointLight&&o.intensity>0){
       lamps.push([...o.position.toArray(),...o.color.toArray().map(k=>k*o.intensity*.51)])
     }
     lamps.push([0,4.11,-.77,2.69,1.62,.61],[-4.1,2.52,.21,.96,.63,.25]);
   }else{
     create({THREE:T,scene,camera,externalGait:true});
     lamps.push([-1.82,2.47,-.67,2.65,1.44,.54],[-1.91,2.78,-2.38,2.95,1.18,.28],[-3.88,1.47,-.82,.83,.43,.17],
       [2.54,1.16,-.82,.85,.43,.13],[-3.41,2.35,1.48,1.8,.68,.22],
       [2.05,2.28,-3,.39,.93,1.66],[.38,2.63,3.32,1.15,.68,.27])
   }
   scene.updateMatrixWorld(true);
   const faces=[],a=new T.Vector3(),b=a.clone(),c=b.clone(),u=a.clone(),v=b.clone();
   const m=new T.Matrix4(),albedo=new T.Color();
   for(const mesh of shell.children){
     const mat=mesh.material;
     if(!mesh.isMesh||mat.transparent||mat.isShaderMaterial&&name!=='cantina'||!mat.vertexColors&&!mesh.isInstancedMesh)continue;
     if(mat.isMeshBasicMaterial&&!mat.vertexColors&&!(name==='mart'&&mesh.isInstancedMesh&&mat.userData.shop))continue;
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
         if(name==='volga'&&Math.max(a.z,b.z,c.z)< -6)continue;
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
     b.onLoad({filter:/[/\\]roomLight\.js$/},()=>({contents:'export function roomLight(){} export function roomMaps(){return {}}'}))
   }};
   const result=await es.build({plugins:[skipLight],stdin:{contents:"import * as T from 'three';import {create} from '../src/jazz.js';import {buildHouse as house} from '../roam/house.js';import {market} from '../roam/mart.js';import {suite} from '../roam/penthouse.js';import {vault,drop} from '../roam/linerVault.js';window.source={T,create,house,market,suite,vault,drop}",resolveDir:__dirname},bundle:true,loader:{'.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'},format:'iife',write:false});
   const code=result.outputFiles[0].text;
   await p.addScriptTag({content:code});
   const file=path.join(__dirname,'../roam/roomLight.json'),only=process.argv.slice(3);
   const previous=only.length?JSON.parse(fs.readFileSync(file)):{};
   for(const name of only)if(!Object.hasOwn(rooms,name))throw Error('Unknown room '+name);
   for(const [name,room] of Object.entries(rooms)){
     if(only.length&&!only.includes(name)&&previous[name]){rooms[name]=previous[name];continue}
     const input=await extract(p,name,room);
     const bake=()=>execFileSync(exe,[({house:'1',volga:'2',mart:'3',cantina:'4'})[name]||'0',process.argv[2]||'192'],{input,stdio:['pipe','pipe','inherit']});
     if(name==='cantina'&&process.env.EW_LIGHT_STUDY){
       // Same scene, emitters and seeds. Paint just the walking face of the slab.
       const f=new Float32Array(input.buffer,input.byteOffset,input.length/4);
       const start=7+input.readInt32LE(24)*6;
       for(const [paint,rgb] of Object.entries({blue:[.02,.036,.76],red:[.76,.036,.02]})){
         let n=0;
         for(let i=start;i<f.length;i+=12){
           if(![1,4,7].every(j=>Math.abs(f[i+j]-room.origin[1])<.0001))continue;
           // Ignore coplanar bases of the furniture.
           if(Math.max(f[i],f[i+3],f[i+6])-Math.min(f[i],f[i+3],f[i+6])<14)continue;
           if(Math.max(f[i+2],f[i+5],f[i+8])-Math.min(f[i+2],f[i+5],f[i+8])<19)continue;
           f.set(rgb,i+9);n++
         }
         if(n!==2)throw Error('Expected two floor triangles, found '+n);
         fs.writeFileSync(path.join(process.env.EW_LIGHT_STUDY,paint+'.bin'),bake())
       }
       return
     }
     const pixels=bake();
     if(pixels.length!==45056)throw Error('Incomplete bake in '+name);
     room.data=pixels.toString('base64');
     const red=pixels.filter((_,i)=>i%4===0);
     console.log(name,'red range',Math.min(...red),Math.max(...red),'mean',Math.round(red.reduce((x,y)=>x+y,0)/red.length))
   }
   fs.writeFileSync(file,JSON.stringify(rooms)+'\n')
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
