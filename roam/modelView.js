import * as T from 'three';

const activeByDialog=new WeakMap();

// Photograph the actual ride with the existing renderer. The held game scene
// stays intact. Only a change in selection or a drag requires a render.
export function modelView(renderer,canvas,subject,heading=-.84,portrait=false){
 const w=portrait?760:480,h=portrait?832:340,context=canvas.getContext('2d'),pixels=new Uint8Array(w*h*4);
 canvas.width=w;canvas.height=h;
 const scene=new T.Scene(),model=subject.clone(),orbit=new T.Group();
 const lamp=new T.DirectionalLight(0xffeaca,2.1),rim=new T.DirectionalLight(0x9aceff,2.62);
 lamp.position.set(-2,5,-3);rim.position.set(2,1,4);
 scene.add(new T.HemisphereLight(0xfff8ed,0xb6b4ca,1.83),lamp,rim,orbit);
 model.visible=true;model.position.set(0,0,0);model.quaternion.identity();orbit.add(model);
 const remove=[],instances=[];
 model.traverse(o=>{
   if(o.isInstancedMesh)instances.push(o);
   if(o.isSprite||o.isPoints||o.isLight||!o.visible||o.material?.transparent&&o.geometry?.type==='PlaneGeometry')remove.push(o)
 });
 for(const o of remove)o.removeFromParent();
 const bounds=new T.Box3().setFromObject(model),centre=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
 if(portrait&&portrait!=='circuit'){centre.x=0;centre.z=0}
 model.position.sub(centre);
 const span=portrait&&portrait!=='circuit'?size.y*1.12:Math.max(size.y*1.24,Math.hypot(size.x,size.z)*(portrait?1.09:.73),.1);
 const camera=new T.OrthographicCamera(-span*w/h*.5,span*w/h*.5,span*.5,-span*.5,.01,span*10);
 camera.position.set(0,(portrait&&portrait!=='circuit'?.23:.97)*span,-3.8*span);camera.lookAt(0,0,0);
 const image=context.createImageData(w,h),background=new T.Color();
 const coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
 let target=null,disposed=false,pending=0;
 const dialog=canvas.closest?.('dialog')||null;
 function cleanup(){
   if(disposed)return;
   disposed=true;
   if(pending){cancelAnimationFrame(pending);pending=0}
   target?.dispose();target=null;
   for(const o of instances)o.dispose();
   instances.length=0;
   if(dialog){
     dialog.removeEventListener('close',cleanup);
     const list=activeByDialog.get(dialog);
     if(list){
       const idx=list.indexOf(entry);
       if(idx>=0)list.splice(idx,1);
       if(!list.length)activeByDialog.delete(dialog)
     }
   }
 }
 const entry={canvas,cleanup};
 if(dialog){
   const list=activeByDialog.get(dialog)||[];
   // Switching models inside an open dialog detaches the old canvas without firing close.
   for(let i=list.length-1;i>=0;i--)if(!list[i].canvas.isConnected)list[i].cleanup();
   list.push(entry);activeByDialog.set(dialog,list);
   dialog.addEventListener('close',cleanup,{once:true})
 }
 function draw(){
   if(disposed||renderer.getContext?.()?.isContextLost?.())return;
   orbit.rotation.y=heading;
   if(portrait&&portrait!=='circuit'){
     const close=canvas.classList.contains('closeup');
     camera.zoom=close?(portrait==='liner'?1.77:2.4):1;
     const y=close?(portrait==='liner'?.196:.277)*span:0;
     camera.position.y=y+span*.15;camera.lookAt(0,y,0);camera.updateProjectionMatrix()
   }
   target??=new T.WebGLRenderTarget(w,h,{samples:coarse?0:2,colorSpace:T.SRGBColorSpace});
   const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
   renderer.getClearColor(background);
   try{
     renderer.setRenderTarget(target);renderer.setClearColor(0x0,0);
     renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
   }finally{
     renderer.setRenderTarget(old);renderer.setClearColor(background,alpha)
   }
   for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-1-y)*4*w,(h-y)*4*w),y*4*w);
   context.putImageData(image,0,0)
 }
 draw.dispose=cleanup;
 if(portrait)canvas.onkeydown=e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
   e.preventDefault();heading+=e.key==='ArrowLeft'?-.19:.19;draw()
 };
 let x=0;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX};
 canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return;
   heading+=(e.clientX-x)*.019;x=e.clientX;
   if(!pending)pending=requestAnimationFrame(()=>{pending=0;if(!disposed&&canvas.isConnected&&canvas.closest('dialog[open]'))draw()})
 };
 draw();return draw
}
