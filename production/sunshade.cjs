// node production/sunshade.cjs [samples] [width]. No scene capture or
// camera presets. Trace the entire fixed landscape in world coordinates.
// Append --alba for the 384 m landing site at the postal coordinates.
const {buildSync}=require('esbuild');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {crc32,deflateSync}=require('node:zlib');
const alba=process.argv.includes('--alba');
const rays=Number(process.argv[2]||32),width=Number(process.argv[3]||1280);
if(!Number.isInteger(width)||width<64||width>4096||!Number.isInteger(rays)||rays<1)throw Error('Bad sample count or resolution');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sirocco-'));
try{
 const main=path.join(dir,'export.cjs'),exe=path.join(dir,'bounce');
 buildSync({stdin:{contents:`
   import * as T from 'three';
   import {buildNow} from '../roam/construct.js';
   import {lunarField} from '../roam/moon.js';
   import {buildBasin} from '../roam/basin.js';
   import {surfaceSun} from '../roam/sky.js';
   import {sietches} from '../roam/sietch.js';
   import {steps,well} from '../roam/terrain.js';
   import {sunport} from '../roam/sunport.js';
   import {places} from '../roam/places.js';
   T.TextureLoader.prototype.load=()=>new T.Texture();
   const scene=new T.Scene();
   if(${alba}){
     const {frame}=buildNow(lunarField(T,scene));
     scene.updateMatrixWorld(true);
     const objects=scene.children.filter(o=>o.isMesh&&o.castShadow);
     module.exports={objects,surfaceSun:frame.sun.toArray(),T}
   }else{
     const area=buildNow(buildBasin(T,scene,new T.PerspectiveCamera()));
     const objects=scene.children.filter(o=>o.isMesh&&(o.isInstancedMesh&&o.material.isMeshStandardMaterial||o.geometry.attributes.lee));
     const api={has:()=>false};
     sietches(T,scene,api,area);
     const {shuttle}=sunport(T,scene,area.ground,api,...places.liner.pos);
     for(const group of [scene.getObjectByName(steps.name),scene.getObjectByName(well.name),shuttle.parent]){
       for(const mesh of group.children)if(mesh.isMesh&&mesh.castShadow)objects.push(mesh)
     }
     shuttle.traverse(m=>{if(m.isMesh&&m.castShadow)objects.push(m)});
     scene.updateMatrixWorld(true);
     module.exports={objects,surfaceSun,T}
   }
 `,resolveDir:__dirname},platform:'node',bundle:true,loader:{'.jpg':'empty','.png':'empty','.webp':'empty'},outfile:main});
 const {objects,T,surfaceSun}=require(main);
 const calls=o=>o.isInstancedMesh?o.count:1;
 const n=objects.reduce((sum,o)=>sum+(o.geometry.index||o.geometry.attributes.position).count*calls(o),0);
 const out=new Float32Array(7+n*4);
 out.set([...surfaceSun,width,alba?384:704,0,0]);
 const v=new T.Vector3(),m=new T.Matrix4();
 let k=7;
 for(const mesh of objects){
   const g=mesh.geometry,p=g.attributes.position,tri=g.index;
   for(let i=0;i<calls(mesh);i++){
     if(mesh.isInstancedMesh){mesh.getMatrixAt(i,m);m.premultiply(mesh.matrixWorld)}
     else m.copy(mesh.matrixWorld);
     for(let j=0;j<(tri||p).count;j++){
       v.fromBufferAttribute(p,tri?tri.getX(j):j).applyMatrix4(m);
       out[k++]=v.x;out[k++]=v.y;out[k++]=v.z;
       if(j%3===2){out[k++]=(g.attributes.lee||alba&&mesh===objects[0])?-1:1;k+=2}
     }
   }
 }
 if(k!==out.length)throw Error('Wrong triangle count');
 execFileSync(process.env.CXX||'c++',['-O3','-std=c++17',path.join(__dirname,'bounce.cpp'),'-o',exe]);
 const data=execFileSync(exe,['8',String(rays)],{input:Buffer.from(out.buffer),maxBuffer:width*width*4,stdio:['pipe','pipe','inherit']});
 if(data.length!==width*width*3)throw Error('Short bake');
 // Preserve the shadow line. Blur only diffuse occlusion and bounce, then
 // quantise them to suppress sampling noise on an uninterrupted dune face.
 const image=Buffer.alloc(width*(1+width*3));
 for(let y=0;y<width;y++)for(let x=0;x<width;x++){
   const i=(y*width+x)*3,d=i+y+1;
   image[d]=data[i];
   for(let c=1;c<3;c++){
     let sum=0;
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
       const p=x+a<0||x+a>=width||y+b<0||y+b>=width?i:i+(b*width+a)*3;
       sum+=data[p+c]*(a?1:2)*(b?1:2)
     }
     image[d+c]=Math.min(255,8*Math.round(sum/128))
   }
 }
 const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
 function chunk(name,bytes){
   const raw=Buffer.concat([Buffer.from(name),bytes]);
   return Buffer.concat([word(bytes.length),raw,word(crc32(raw))])
 }
 const ihdr=Buffer.concat([word(width),word(width),Buffer.from([8,2,0,0,0])]);
 const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),
   chunk('IDAT',deflateSync(image,{level:9})),chunk('IEND',Buffer.alloc(0))]);
 const file=process.env.EW_SUN_MAP||path.join(__dirname,alba?'../roam/surfaces/alba.png':'../roam/surfaces/sundial.png');
 fs.writeFileSync(file,png);
 console.log(file,png.length,'bytes')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
