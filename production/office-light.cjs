// EW_RAYS=128 node production/office-light.cjs [--taqueria]
// Use the furnished room itself, before the crew and the projected film.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const es=require('esbuild');
const kitchen=process.argv.includes('--taqueria');
const source=path.join(__dirname,'../roam');
async function capture(page){
 const js=await es.build({stdin:{contents:`
   import * as T from 'three';
   import {furnish} from './${kitchen?'taqueriaRoom':'officeRoom'}.js';
   import {studioChart,extent,volumeStart,levels,${kitchen?'depth':'officeDepth as depth'},across} from './officeChart.js';
   window.studio={T,furnish,studioChart,extent,volumeStart,levels,depth,across}
 `,resolveDir:source},bundle:true,plugins:[{name:'skip-result',setup(build){
   build.onResolve({filter:/(loft|comal)\.webp$/},args=>({path:args.path,namespace:'bake'}));
   build.onLoad({filter:/.*/,namespace:'bake'},()=>({contents:'export default ""'}))
 }}],format:'iife',loader:{'.jpg':'dataurl','.png':'dataurl','.webp':'dataurl','.mp4':'dataurl'},write:false});
 await page.addScriptTag({content:js.outputFiles[0].text});
 return page.evaluate(()=>{
   const {T,furnish,studioChart,extent,volumeStart,levels,depth,across}=window.studio;
   const build=furnish(T);
   let state;do{state=build.next()}while(!state.done);
   const {root,sources,occluders}=state.value;
   root.rotation.set(0,0,0);root.position.set(0,0,0);
   const lights=[],faces=[];
   if(sources)lights.push(...sources);
   else{
     for(const z of [-4.18,-8.39]){
       for(const x of [-2.01,-3.44,-4.91])lights.push(x,2.397,z,.732,.53,.346)
     }
     lights.push(2.136,1.691,-3.232,1.19,.74,.363);
     for(const z of [-8.81,-11.54]){
       for(let i=-2;i<=2;i++)lights.push(i*1.31,3.876,z,1.21,1.085,.972)
     }
   }
   const v=new T.Vector3(),n=new T.Vector3(),m=new T.Matrix4(),c=new T.Color();
   const data=new Float32Array(6*extent*extent);
   studioChart(T,root,({o,i,j,u,v:axis,w,h,side:inside,position,normal,pixel},left,top)=>{
     if(position){
       n.fromBufferAttribute(normal,i);
       v.fromBufferAttribute(position,i).addScaledVector(n,.004);
       v.toArray(data,pixel*6);n.toArray(data,pixel*6+3);
       return
     }
     o.getMatrixAt(i,m);
     const coords=[0,0,0];
     for(let side=0;side<(inside?1:2);side++){
       coords[j]=inside?inside*.5:side-.5;
       n.fromArray(coords).transformDirection(m);
       for(let a=0;a<w;a++)for(let b=0;b<h;b++){
         const index=(top+b+1)*extent+left+side*(w+2)+1+a;
         coords[u]=(a+.5)/w-.5;coords[axis]=(b+.5)/h-.5;
         v.fromArray(coords).applyMatrix4(m).addScaledVector(n,.0038);
         v.toArray(data,index*6);n.toArray(data,index*6+3)
       }
       coords[u]=coords[axis]=0
     }
   });
   // Keep a half-metre grid of the light from each direction. Characters
   // sample this volume on the GPU as they move under the high windows.
   const rows=extent;
   for(let face=0;face<6;face++)for(let level=0;level<levels;level++){
     const row=volumeStart+face*levels+level;
     for(let x=0;x<across;x++)for(let z=0;z<depth;z++){
       const offset=6*(row*extent+z*across+x);
       v.set(x*.5-5.75,level*.5+.21,(z-depth+1)*.5-1.25).toArray(data,offset);
       data[offset+3+(face>>1)]=face%2?1:-1
     }
   }
   occluders?.(T,root);
   if(!sources){
     // The street owns the window frames and the tiled roof. Include them
     // in the shadow test even though we bake without the rest of the city.
     const wall=(x,y,z,w,h,d)=>{
       const b=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:0xd1b694}));
       b.position.set(x,y,z);root.add(b)
     };
     for(let i=-2;i<=2;i++){
       const x=2.58*i;
       for(const j of [-1.098,0,1.098])wall(x+j,2.29,-1.05,.049,4.512,.073);
       for(const y of [.236,1.678,3.386,4.384])wall(x,y,-1.05,2.58,.045,.067);
     }
     wall(0,4.93,-6.56,13.1,.163,14.13);
     wall(0,.236,-.236,12.97,.471,.378);
   }
   root.updateMatrixWorld(true);
   root.traverse(o=>{
     if(!o.isMesh||o.material.transparent||o.material.map||o.userData.loose)return;
     const g=o.geometry,{position,color,dye}=g.attributes;
     const idx=i=>g.index?g.index.getX(i):i;
     for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
       if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);if(o.instanceColor)o.getColorAt(i,c)}
       else{m.copy(o.matrixWorld);c.set(o.material.color||0xeddccd)}
       for(let k=0;k<(g.index||position).count;k+=3){
         if(color)c.fromBufferAttribute(color,idx(k));
         if(dye){
           const v=idx(k);
           c.setRGB(dye.getX(v)/255,dye.getY(v)/255,dye.getZ(v)/255,T.SRGBColorSpace)
         }
         for(let q=0;q<3;q++){
           v.fromBufferAttribute(position,idx(k+q)).applyMatrix4(m);
           faces.push(v.x,v.y,v.z)
         }
         faces.push(.73*c.r,.73*c.g,.73*c.b)
       }
     }
   });
   const head=new Float32Array([-1,.205,.21,extent,rows,0,0,...lights]);
   new Int32Array(head.buffer)[6]=lights.length/6;
   const blocks=[head,data.subarray(0,extent*rows*6),new Float32Array(faces)];
   const encode=f=>{
     let text='';const bytes=new Uint8Array(f.buffer,0,f.byteLength);
     for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
     return btoa(text)
   };
   return {rows,extent,blocks:blocks.map(encode)}
 })
}
async function go(){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'palms-')),file=path.join(folder,'light');
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   const {rows,extent,blocks}=await capture(page);
   console.log('Studio lightmap',extent,'x',rows);
   execFileSync(process.env.CXX||'c++',['-O3','-std=c++17',path.join(__dirname,'bounce.cpp'),'-o',file]);
   const input=Buffer.concat(blocks.map(s=>Buffer.from(s,'base64')));
   const map=execFileSync(file,[kitchen?'15':'14',process.env.EW_RAYS||'128'],{input,maxBuffer:extent*extent*5,stdio:['pipe','pipe','inherit']});
   if(map.length!==4*extent*rows)throw Error('Incomplete studio lightmap');
   const webp=await page.evaluate(({rows,extent,source})=>{
     const canvas=document.createElement('canvas');canvas.width=canvas.height=extent;
     const ctx=canvas.getContext('2d'),img=ctx.createImageData(extent,extent);
     const out=img.data;out.set(Uint8Array.from(atob(source),c=>c.charCodeAt(0)));
     // Extend one pixel past each surface so bilinear reads on the edge
     // stay on this face. Discard the unused fourth channel before WebP.
     for(let i=0;i<out.length;i+=4){
       if(!out[i+3]&&out[i]+out[i+1]+out[i+2]===0)continue;
       out[i+3]=255
     }
     for(const offset of [4,4*extent]){
       for(let k=0;k<rows*extent*4;k+=4)if(!out[k+3]){
         const i=out[k+3-offset]===255?k-offset:k+offset;
         if(out[i+3]===255){out.set(out.subarray(i,i+3),k);out[k+3]=1}
       }
       for(let i=3;i<rows*extent*4;i+=4)if(out[i]===1)out[i]=255
     }
     for(let i=3;i<out.length;i+=4)out[i]=255;
     ctx.putImageData(img,0,0);
     return canvas.toDataURL('image/webp',.961).split(',')[1]
   },{rows,extent,source:map.toString('base64')});
   fs.writeFileSync(process.env.EW_BAKE||path.join(source,kitchen?'surfaces/comal.webp':'surfaces/loft.webp'),Buffer.from(webp,'base64'))
 }finally{
   await browser.close();
   fs.rmSync(folder,{force:true,recursive:true})
 }
}
go().catch(e=>{console.error(e);process.exitCode=1});
