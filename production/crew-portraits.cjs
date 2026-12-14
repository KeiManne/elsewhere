// node production/crew-portraits.cjs after changing the knight or Pip.
// Photograph both models once. No portrait render targets or GPU readback
// are needed on the way to the hangar.
const fs=require('node:fs'),path=require('node:path'),{buildSync}=require('esbuild');
const {chromium}=require('playwright');
(async()=>{
 const code=buildSync({
   stdin:{contents:`
     import * as T from 'three';
     import {knight} from '../roam/linerCourier.js';
     import {companion} from '../roam/linerCantina.js';
     window.studio={T,knight,companion};
   `,resolveDir:__dirname},
   bundle:true,format:'iife',write:false,loader:{'.webp':'dataurl','.jpg':'dataurl','.png':'dataurl'}
 }).outputFiles[0].text;
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage({offline:true}),errors=[];
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))});
   await page.addScriptTag({content:code});
   const stills=await page.evaluate(()=>{
     const {T,knight,companion}=window.studio,size=228;
     const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
     renderer.setSize(size*3,size*3);renderer.setClearColor(0,0);
     const scene=new T.Scene(),store=new T.Group();
     const key=new T.DirectionalLight(0xffdfc2,2.12),rim=new T.DirectionalLight(0x7feeff,3.08);
     key.position.set(-4,7,4);rim.position.set(3,2,-3);
     scene.add(key,rim,new T.HemisphereLight(0xffefff,0xc68064,1.24));
     function image(model,angle,y,r){
       model.visible=true;model.position.set(0,0,0);
       model.scale.setScalar(1);model.rotation.set(0,angle,0);
       scene.add(model);
       const lens=new T.OrthographicCamera(-r,r,r,-r,.01,18);
       lens.position.set(0,y+.75,5);lens.lookAt(0,y,0);
       renderer.render(scene,lens);
       const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
       const ctx=canvas.getContext('2d');
       ctx.imageSmoothingQuality='high';
       ctx.drawImage(renderer.domElement,0,0,size,size);
       const alpha=ctx.getImageData(0,0,size,size).data;
       let total=0;
       for(let i=3;i<alpha.length;i+=4)if(alpha[i])total++;
       if(total<size*size*.1)throw Error('Empty crew portrait');
       scene.remove(model);
       return canvas.toDataURL('image/webp',.95).split(',')[1]
     }
     const actor=knight(T,store,null,true,0);
     actor.update(0,0,0,0,0,0,0,0,0,false,0,false,false,0,false,{look:null,chain:0,hurt:0});
     return {knight:image(actor.model,Math.PI-.33,1.696,.454),
             pip:image(companion(T,store).pip,-Math.PI/2-.47,.566,1.092)}
   });
   if(errors.length)throw Error(errors.join('\n'));
   for(const [name,data] of Object.entries(stills)){
     const bytes=Buffer.from(data,'base64');
     if(bytes.subarray(8,12).toString()!=='WEBP')throw Error(name+' invalid image');
     fs.writeFileSync(path.join(__dirname,'../roam/surfaces/'+name+'.webp'),bytes);
     console.log(name, bytes.length)
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
