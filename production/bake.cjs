// node bake.cjs [paths per floor texel] [room names]. Rebuild the lightmaps and probes.
// Uses the actual game meshes. No running game, server or player data needed.
const path=require('node:path'),os=require('node:os'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const es=require('esbuild');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.HOME+'/.claude/skills/gstack']}));
const rooms={
 hangar:{origin:[-26,0,-42],size:[52,25,72]},
 quarters:{origin:[21.4,6.45,30.1],size:[29.5,7.61,27.4],eye:[37.55,8.57,42.83]},
 hold:{origin:[-21.5,6.45,29],size:[43,7.5,30]},
 bridge:{origin:[-22,26.1,-40],size:[44,9.6,36]},
 steps:{origin:[-12,0,-5.6],size:[24,9,14.4],eye:[-.27,1.03,1.31]},
 quay:{origin:[-20,0,-146],size:[40,10,46]},
 well:{origin:[-12,0,-5.6],size:[24,9,14.4]},
 cantina:{origin:[-20.55,5.91,35.3],size:[16.16,7.65,19.4],eye:[-10.884,8.413,39.197]},
 house:{origin:[-5.6,0,-4.7],size:[11.2,4.2,9.4]},
 gym:{origin:[-9,0,-25],size:[18,4.8,25],eye:[-.65,2.12,-11.4]},
 jazz:{origin:[-4.7,0,-3.4],size:[8.7,3.66,7.2],eye:[-2.624,1.636,-1.177]},
 mart:{origin:[5.4,.019,-12.91],size:[12.2,3.75,12.92]},
 volga:{origin:[-7.2,.019,-5.9],size:[14.4,5.35,11.8]}
};
async function extract(page,name,room){
 const raw=await page.evaluate(({name,origin,size})=>{
   const {T,create,house,market,suite,vault,drop,sietches,height,steps,well,sunport,buildLiner,gymRoom}=window.source;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera();
   const lamps=[];
   let shell=scene;
   if(name==='hangar'||name==='hold'||name==='quarters'||name==='bridge'){
     const root=document.createElement('div'),hud=root.appendChild(document.createElement('div'));
     Array.from(buildLiner(T,scene,camera,{root,hud,camp:{},has:()=>false,mobile:()=>false,storage:{getItem:()=>null},motion:{amount:0},reduced:true}));
     shell={children:[]};
     const include=o=>{if(o.isMesh)shell.children.push(o)};
     scene.getObjectByName(name).traverse(include);
     if(name==='hangar'){
       for(const o of scene.children)if(o.name.startsWith('parked-'))o.traverse(include);
       for(const s of [-1,1]){
         for(const z of [-20,-3,14])lamps.push([s*19.7,6.55,z,26,10.9,3.6]);
         for(const z of [-29,-9,11])lamps.push([s*9.3,22.8,z,17.2,35,56]);
         for(const z of [10,16,22])lamps.push([s*4.01,(z-6.6)*.38+.44,z,.92,2.7,4.35])
       }
       lamps.push([-13.6,7.88,22.96,12.3,5.31,1.31],[0,2,-32,5.1,13.3,18.9])
     }
     if(name==='hold'){
       for(const z of [32.8,38.4,49.6,55.2])for(const s of [-1,1])lamps.push([s*3.1,12.71,z,13.45,6.71,2.36]);
       lamps.push([-11.4,10.1,44.53,8.2,3.1,1.27],[0,9.3,56.6,4.23,11.58,16.4],
         [10,10,33.89,6.35,3.6,2.2],[14.4,10.23,42.8,3.6,9.5,11.7],[18,9.2,52.76,8.6,4.41,1.96])
     }
     if(name==='quarters'){
       scene.getObjectByName('bunk').traverse(include);
       lamps.push([32,9.86,31.39,10.5,6.29,21.3],[34,7.89,43,1.55,8.54,11.5],
         [24.54,8.7,32.76,3.74,1.26,.4],[25.58,8.41,38.91,3.47,1.89,.7],
         [43,9.34,31.73,7.9,3.7,1.3]);
       for(const z of [48.67,50.9,53.14])lamps.push([25.22,10.77,z,7.63,3.28,.92]);
       for(const z of [36.42,44.1,52.13])lamps.push([39,12.95,z,4.72,6.8,10.29],[28,12.95,z,6.24,3.48,1.61])
     }
     if(name==='bridge'){
       lamps.push([0,29.05,-15,6.1,22.8,33.65],[0,28.1,-31,4.5,5.6,8.97],[-2.17,28.62,-26,8.56,3.55,1.29]);
       for(const s of [-1,1])for(const z of [-9,-22,-31])lamps.push([s*13,33.55,z,7.32,11.4,17.2])
     }
   }else if(name==='steps'||name==='well'){
     const origin=name==='steps'?steps:well;
     sietches(T,scene,{has:()=>false},{ground:height});
     shell=scene.getObjectByName(origin.name);
     // Work in courtyard coordinates. The second door faces the opposite
     // way, so the native baker uses the reversed horizontal sun vector.
     shell.position.set(0,0,0);shell.rotation.y=0;
     const apron=new T.PlaneGeometry(56,40,56,40).rotateX(-Math.PI/2);
     const p=apron.attributes.position,side=name==='steps'?1:-1,colour=[];
     for(let i=0;i<p.count;i++){
       const x=origin.x+side*p.getX(i),z=origin.z+side*p.getZ(i);
       p.setY(i,height(x,z)-origin.y-.011);
       colour.push(.63,.393,.194)
     }
     apron.setAttribute('color',new T.Float32BufferAttribute(colour,3));
     shell.add(new T.Mesh(apron,new T.MeshStandardMaterial({vertexColors:true})));
     for(const x of [-2.11,2.11])for(const w of [-.64,-1.82,-3.04,-4.27])lamps.push([x,2.12,w,2.44,1.13,.41]);
     for(const z of [-.37,-1.58,-2.79])lamps.push([0,3.29,z,2.53,1.73,.74]);
     for(const x of [-2.53,2.53])lamps.push([x,2.17,.24,2.62,1.31,.48]);
     // The recessed growing light spills onto the wet ledge and flagstones.
     for(const x of [-.87,0,.87])lamps.push([x,2.17,-4.932,.46,1.12,1.04]);
     lamps.push([name==='steps'?7.9:-6.69,2.72,1.3,3.42,1.64,.75])
   }else if(name==='quay'){
     const {shuttle}=sunport(T,scene,height,{},0,-128);
     const street=shuttle.parent;
     shell={children:street.children.filter(m=>m.isMesh)};
     shuttle.traverse(m=>{if(m.isMesh)shell.children.push(m)});
     const deck=new T.PlaneGeometry(64,64).rotateX(-Math.PI/2);
     deck.translate(0,-.014,-128);
     deck.setAttribute('color',new T.Float32BufferAttribute(Array(4).fill([.54,.329,.165]).flat(),3));
     shell.children.push(new T.Mesh(deck,new T.MeshStandardMaterial({vertexColors:true})));
     for(const s of [-1,1]){
       lamps.push([7.2*s,3.26,-132.88,1.64,4.26,5.4]);
       for(let k=0;k<4;k++)lamps.push([s*1.22,1.8,-128-k,.85,.61,.38])
     }
     for(const [x,z] of [[-8.96,-121.58],[10.14,-105.93]])lamps.push([x,2.46,z,2.31,1.454,.56])
   }else if(name==='cantina'){
     const club=new T.Group();scene.add(club);club.position.y=-drop;
     vault(T,club,new T.Texture(),()=>{});
     shell={children:[]};
     club.traverse(o=>{if(o.isMesh&&o.material.isShaderMaterial)shell.children.push(o)});
     for(const z of [41.5,45.59,49.68])lamps.push([-17.395,z===45.59?11.13:10.096,z,5.11,2.99,1.42]);
     for(const x of [-14.353,-6.737])lamps.push([x,8.781,38.28,1.14,1.23,1.16]);
     lamps.push([-10.08,9.68,38.307,1.63,2.28,3.1],[-8.22,8,50.9,1.45,.67,.24],[-13,8,51.25,1.23,.58,.21])
   }else if(name==='gym'){
     Array.from(gymRoom(T,scene,camera,{reduced:true,storage:{getItem:()=>null}}));
     // Fixed ring, mats and trusses. Keep both fighters, the swinging
     // bags and the loose shields out of the static bounce field.
     shell=scene.children[0];
     for(const x of [-5.744,-.65,4.772])for(let i=0;i<6;i++){
       const z=-2.047-4.071*i;
       if(x>0&&(i+1)%3===0)lamps.push([x,4.16,z,3.1,5.2,8.8]);
       else lamps.push([x,3.61,z,...(x===-.65&&i===2?[11.4,9.67,7.97]:[2.44,2.69,3.07])])
     }
     lamps.push([.92,1.7,-.27,5.3,2.37,1.17])
   }else if(name==='house'){
     Array.from(house(T,scene,camera,{has:()=>false,post:{stamps:[]},reduced:true,photos:[],icons:new Proxy({},{get:()=>''})}))
   }else if(name==='mart'){
     const shop=market(T,scene,camera,{reduced:true});while(!shop.next().done){}
     shell=scene.children[0];shell.updateMatrixWorld(true);
     // The till and the ice room face along world X. Place the emitters in
     // the fixture's local space, just clear of the diffuser geometry.
     const light=(x,y,z,...rgb)=>lamps.push([...shell.localToWorld(new T.Vector3(x,y,z)).toArray(),...rgb]);
     for(const x of [-3.38,0,3.38])for(const z of [-2.458,.01,2.435])light(x,3.27,z,.69,.746,.829);
     light(0,2.63,-5.94,.47,2.64,3.81);
     for(const side of [-1,1]){
       light(3.13*side,2.03,-3.45,.36,1.41,2.34);
       for(const x of [-3.21,0,3.21])light(4.95*side,2.443,x,1.19,.691,.334)
     }
     light(0,1.92,4.38,4.66,2.08,.89);
     light(-3.12,2.68,3.122,1.75,.96,.42);
   }else if(name==='volga'){
     const room=suite(T,scene,true);
     let part;do{part=room.next()}while(!part.done);
     shell=part.value.room;
     for(const o of shell.children)if(o.isPointLight&&o.intensity>0){
       lamps.push([...o.position.toArray(),...o.color.toArray().map(k=>k*o.intensity*.51)])
     }
     lamps.push([0,4.11,-.77,2.69,1.62,.61],[-4.1,2.52,.21,.96,.63,.25]);
   }else{
     create({THREE:T,scene,camera,externalGait:true});
     // Bake the usual closed door. The moving leaf is built separately in the game.
     const door=new T.InstancedMesh(new T.BoxGeometry(1.15,2.406,.057),new T.MeshStandardMaterial({color:0x733c29}),1);
     door.position.set(-4.014,1.203,3.74);
     shell.add(door);
     lamps.push([-1.82,2.47,-.67,2.65,1.44,.54],[-2.163,2.091,-3.084,3.7,1.31,.203],[-3.88,1.47,-.82,.83,.43,.17],
       [2.54,1.16,-.82,.85,.43,.13],[-3.41,2.35,1.48,1.8,.68,.22],
       [2.05,2.28,-3,.39,.93,1.66],[.38,2.63,3.32,1.15,.68,.27])
   }
   scene.updateMatrixWorld(true);
   const faces=[],a=new T.Vector3(),b=a.clone(),c=b.clone(),u=a.clone(),v=b.clone();
   const m=new T.Matrix4(),albedo=new T.Color(),tint=new T.Color();
   for(const mesh of shell.children){
     const mat=mesh.material;
     const surface=name==='gym'&&mesh.isMesh&&mat.isMeshStandardMaterial&&mesh.geometry.type==='PlaneGeometry';
     // Include the woven rug's mean reflectance. The shader multiplies
     // fabric vertex colours by the tint of each cushion and leaf.
     const rug=name==='house'&&mesh.name==='Kilim';
     if(!mesh.isMesh||mat.transparent||mat.isShaderMaterial&&name!=='cantina'||!mat.vertexColors&&!mesh.isInstancedMesh&&!surface&&!rug)continue;
     if(rug){
       const g=document.createElement('canvas').getContext('2d');
       g.drawImage(mat.map.image,0,0,1,1);
       const [red,green,blue]=g.getImageData(0,0,1,1).data;
       albedo.setRGB(red/255,green/255,blue/255,T.SRGBColorSpace)
     }
     if(mat.isMeshBasicMaterial&&!mat.vertexColors&&!(name==='mart'&&mesh.isInstancedMesh&&mat.userData.shop))continue;
     const {index,attributes:{position,color}}=mesh.geometry;
     const vertices=index?index.count:position.count;
     for(let instance=0;instance<(mesh.isInstancedMesh?mesh.count:1);instance++){
       if(mesh.isInstancedMesh){
         mesh.getMatrixAt(instance,m);m.premultiply(mesh.matrixWorld);
         if(mesh.instanceColor)mesh.getColorAt(instance,albedo);else albedo.copy(mat.color)
       }else{
         m.copy(mesh.matrixWorld);
         if(surface)albedo.setHex(mesh.position.y>.4?0xeeeae4:0x747883)
       }
       tint.copy(albedo);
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
         if(color){
           albedo.fromBufferAttribute(color,k);
           if(mesh.instanceColor)albedo.multiply(tint)
         }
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
 const {packLight}=await import('../roam/lightBytes.js');
 const encode=data=>Buffer.from(packLight(data)).toString('base64');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-light-')),exe=path.join(tmp,'light');
 const browser=await chromium.launch();
 try{
   execFileSync(process.env.CXX||'c++',['-O3','-std=c++17',path.join(__dirname,'bounce.cpp'),'-o',exe]);
   const p=await browser.newPage({offline:true});
   // A clean checkout can bake without the previous probe data.
   const skipLight={name:'unlit',setup(b){
     b.onLoad({filter:/[/\\]roomLight\.js$/},()=>({contents:'export const glossGLSL="";export function roomLight(){} export function roomMaps(){return {bakedFloor:{},bounceVolume:{}}}'}))
   }};
   const result=await es.build({plugins:[skipLight],stdin:{contents:"import * as T from 'three';import {create} from '../src/jazz.js';import {gymRoom} from '../roam/gymRoom.js';import {buildHouse as house} from '../roam/house.js';import {market} from '../roam/mart.js';import {suite} from '../roam/penthouse.js';import {vault,drop} from '../roam/linerVault.js';import {sietches} from '../roam/sietch.js';import {height,steps,well} from '../roam/terrain.js';import {sunport} from '../roam/sunport.js';import {buildLiner} from '../roam/liner.js';window.source={T,create,house,market,suite,vault,drop,sietches,height,steps,well,sunport,buildLiner,gymRoom}",resolveDir:__dirname},bundle:true,loader:{'.mp3':'dataurl','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'},format:'iife',write:false});
   const code=result.outputFiles[0].text;
   await p.addScriptTag({content:code});
   const file=path.join(__dirname,'../roam/roomLight.json'),only=process.argv.slice(3);
   const previous=only.length?JSON.parse(fs.readFileSync(file)):{};
   for(const name of only)if(!Object.hasOwn(rooms,name))throw Error('Unknown room '+name);
   for(const [name,room] of Object.entries(rooms)){
     if(only.length&&!only.includes(name)&&previous[name]){rooms[name]=previous[name];continue}
     const input=await extract(p,name,room);
     const bake=()=>execFileSync(exe,[({house:'1',volga:'2',mart:'3',cantina:'4',steps:'5',well:'6',quay:'7',hangar:'9',hold:'10',bridge:'11',quarters:'12'})[name]||'0',process.argv[2]||'192',...(room.eye||[]).map(String)],{input,stdio:['pipe','pipe','inherit']});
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
     if(pixels.length!==45056+(room.eye?128*64*4:0))throw Error('Incomplete bake in '+name);
     room.data=encode(pixels.subarray(0,45056));
     if(room.eye)room.gloss=encode(pixels.subarray(45056));
     const red=pixels.subarray(0,45056).filter((_,i)=>i%4===0);
     console.log(name,'red range',Math.min(...red),Math.max(...red),'mean',Math.round(red.reduce((x,y)=>x+y,0)/red.length))
   }
   fs.writeFileSync(file,JSON.stringify(rooms)+'\n')
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
