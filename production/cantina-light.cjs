// Run with an empty output directory. Reuse the .bin files to inspect another
// view without re-baking. Nothing in the released lightmaps is overwritten.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright'),es=require('esbuild'),assert=require('node:assert/strict');
async function test(dir){
 fs.mkdirSync(dir,{recursive:true});
 const file=name=>path.join(dir,name);
 if(!['red','blue'].every(c=>fs.existsSync(file(c+'.bin')))){
   execFileSync(process.execPath,[path.join(__dirname,'bake.cjs'),'256','cantina'],{env:{...process.env,EW_LIGHT_STUDY:dir},stdio:'inherit'})
 }
 const bundle=es.buildSync({stdin:{resolveDir:__dirname,contents:`
   import * as T from 'three';
   import {vault,drop} from '../roam/linerVault.js';
   import {noiseMap} from '../src/sand.js';
   import {sceneLight} from '../roam/cityLight.js';
   window.room={T,vault,drop,noiseMap,sceneLight};
 `},write:false,bundle:true});
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true});
   const errors=[];
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   await page.addScriptTag({content:bundle.outputFiles[0].text});
   const result=await page.evaluate(maps=>{
     const {T,vault,drop,noiseMap}=window.room;
     const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
     const w=960,h=540;
     renderer.setSize(w,h);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
     const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,w/h,.04,29);
     let seed=82;
     const club=new T.Group();scene.add(club);club.position.y=-drop;
     vault(T,club,noiseMap(T,()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),()=>{});
     scene.updateMatrixWorld(true);
     const point=new T.Vector3(),indices=[];
     let uniform,paint;
     club.traverse(o=>{
       if(!o.material?.uniforms?.bounceVolume||paint)return;
       const {position,color,normal}=o.geometry.attributes;
       for(let i=0;i<position.count;i++){
         point.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
         if(Math.abs(point.y-5.91)<.0001&&normal.getY(i)>.999&&
            Math.abs(Math.abs(point.x+13.52)-7.03)<.001&&Math.abs(Math.abs(point.z-45)-9.7)<.001)indices.push(i)
       }
       if(indices.length){paint=color;uniform=o.material.uniforms}
     });
     if(!paint||indices.length!==6)throw Error('Could not isolate the floor mesh ('+indices.length+')');
     const images={},measure={};
     const flat=document.createElement('canvas');flat.width=w;flat.height=h;
     const ctx=flat.getContext('2d',{willReadFrequently:true});
     function shot(name,material,light){
       const raw=Uint8Array.from(atob(maps[light]),c=>c.charCodeAt(0));
       const floor=uniform.bakedFloor.value,volume=uniform.bounceVolume.value;
       floor.image.data.set(raw.subarray(0,96*96*4));volume.image.data.set(raw.subarray(96*96*4,45056));
       uniform.roomGloss.value.image.data.set(raw.subarray(45056));uniform.roomGloss.value.needsUpdate=true;
       floor.needsUpdate=volume.needsUpdate=true;
       for(const i of indices)paint.setXYZ(i,...(material==='red'?[.76,.036,.02]:[.02,.036,.76]));
       paint.needsUpdate=true;
       renderer.render(scene,camera);
       ctx.drawImage(renderer.domElement,0,0);
       const pix=ctx.getImageData(0,0,w,h).data;
       const rgb=[0,0,0];
       for(let i=0;i<pix.length;i+=4)for(let c=0;c<3;c++)rgb[c]+=pix[i+c];
       measure[name]=rgb.map(n=>+(n/(w*h)).toFixed(2));
       images[name]=flat.toDataURL().split(',')[1];
       return pix
     }
     camera.position.set(-12.8,7.91,46.8);camera.lookAt(-13.02,8.34,53.1);
     const blue=shot('blue','blue','blue'),control=shot('control','red','blue');
     shot('red','red','red');
     // Show the changed material separately. The wall pair uses one fixed pose.
     camera.position.set(-8,9.06,41.2);camera.lookAt(-11.9,5.91,44.25);
     shot('blue-floor','blue','blue');shot('red-floor','red','red');
     // Keep the centre card constant while a bright view fills the surround.
     // Both directions end in the same dark view, at 30 and 60 frames/s.
     const exposure={};
     if(!renderer.extensions.has('EXT_color_buffer_float'))throw Error('This check needs HDR');
     renderer.setSize(192,108);
     const box=new T.Scene(),eye=new T.PerspectiveCamera(60,16/9,.05,9);
     const card=new T.Mesh(new T.PlaneGeometry(.44,.44),new T.MeshBasicMaterial({color:0x777777}));
     card.position.z=-1;box.add(card);box.background=new T.Color();
     for(const rate of [30,60]){
       const pass=window.room.sceneLight(T,box,null,'liner');
       function read(value,n,dt=1/rate){
         box.background.setRGB(value,value,value);
         while(n-->0)pass.draw(renderer,eye,null,false,dt);
         ctx.drawImage(renderer.domElement,0,0);
         return ctx.getImageData(96,54,1,1).data[0]
       }
       exposure[rate]=[read(.04,1,0),read(3,rate),read(.04,1),read(.04,rate*2-1)];
       pass.dispose()
     }
     return {images,measure,exposure,identical:control.every((n,i)=>n===blue[i])}
   },Object.fromEntries(['red','blue'].map(c=>[c,fs.readFileSync(file(c+'.bin'),'base64')])));
   for(const [name,data] of Object.entries(result.images))fs.writeFileSync(file(name+'.png'),Buffer.from(data,'base64'));
   const {measure,identical,exposure}=result;
   console.log({measure,identical,exposure});
   fs.writeFileSync(file('study.json'),JSON.stringify({measure,identical,exposure},null,2));
   assert.deepEqual(errors,[]);
   for(const [initial,bright,turned,settled] of Object.values(exposure)){
     assert.ok(initial>bright+5&&turned<initial&&settled>initial+2,'Exposure response lost');
   }
   assert.ok(exposure[30].every((v,i)=>Math.abs(v-exposure[60][i])<=2),'Frame dependent exposure');
   assert.ok(identical,'Repainting without recomputing light changed the wall view');
   // Amber light and warm plaster absorb most of the blue. Test that
   // both channels move correctly, then measure the total colour shift.
   const red=measure.red[0]-measure.blue[0],blue=measure.blue[2]-measure.red[2];
   assert.ok(red>0&&blue>0&&red+blue>3,'Bounced colour did not reach the shaded wall')
 }finally{await browser.close()}
}
test(path.resolve(process.argv[2])).catch(e=>{console.error(e);process.exitCode=1});
