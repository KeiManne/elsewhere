// Sample 90 active frames at a time. Keep scene switches and resizes
// out of the decision, especially on slower mobile browsers.
export const presets=['performance','balanced','high'];
export function monitor(start='high',touch=false){
 let tier=presets.indexOf(start),count=0,slow=0,fast=0,failed=-1,rest=2400,pressure=0;
 const window=new Float32Array(90);
 function reset(ms=2000){rest=ms;slow=fast=count=pressure=0}
 function drop(){
   failed=Math.max(failed,tier);tier--;reset(4200);
   return presets[tier]
 }
 function sample(dt){
   if(!(dt>0))return;
   // Explicit visibility and resize events reset the window. Clamping a
   // long upload still lets repeated slow frames reach the decision.
   dt=Math.min(dt,180);
   // Two full windows take 15.6 s at 20 fps. On touch, respond to two
   // seconds of sustained overload even during the recovery interval.
   // One stalled frame adds at most 100 ms. A clean 30 Hz drains it.
   if(touch&&tier>0){
     pressure=Math.max(0,pressure+(dt>=35?Math.min(dt,100):-3*dt));
     if(pressure>=2000)return drop()
   }
   if(rest>0){rest-=dt;return}
   window[count++]=dt;
   if(count<90)return;
   count=0;window.sort();
   // A clean 33 ms interval can mean 30 Hz with spare time or a GPU
   // missing every second refresh. Neither justifies moving up.
   const p75=window[67];
   slow=p75>34.5||window[9]<20&&p75>24||window[81]>45?slow+1:0;
   fast=p75<18.5&&slow===0?fast+1:0;
   if(tier>0&&(p75>47||slow>=2))return drop();
   if(tier<2&&fast>=(tier<failed?18:6)){
     tier++;reset(5100)
   }else return;
   return presets[tier]
 }
 return {sample,reset,get level(){return presets[tier]}}
}

// Desktop retains the continuous scale unless the trial is selected.
function original(){
 let total=0,frames=0,quick=0,late=0,scale=1;
 function reset(){total=frames=quick=late=0}
 return {
   reset,
   sample(ms){
     if(!(ms>0))return;
     total+=Math.min(ms,180);frames++;
     if(ms<20)quick++;
     if(ms>28)late++;
     if(total<=2500)return;
     const fps=1000*frames/total,old=scale;
     // A mix of short and long frames exposes a struggling fast screen.
     // A steady 30 Hz panel will never meet both conditions.
     if(fps<29||quick>frames*.1&&late>frames*.25)scale=Math.max(.66,scale-.12);
     else if(fps>53)scale=Math.min(1,scale+.06);
     reset();
     return scale!==old
   },
   get level(){return scale<.85?'performance':scale<1?'balanced':'high'},
   get scale(){return scale}
 }
}

// Poll at the display rate but avoid issuing 120 or 180 complete
// world renders for the 60 physics ticks in a second. Wait for a
// whole number of refreshes. Slow screens never owe an extra frame.
export function renderFrame(elapsed,refresh){
 return refresh>=9.8||elapsed>=11.8
}

export function lens(aspect,wide=58,narrow=69){
 const t=Math.max(0,Math.min(1,(.98-aspect)/.22));
 return wide+(narrow-wide)*t*t*(3-2*t)
}

export function graphicsSettings(storage,pilot,touch=false){
 const key='km.graphics.v1';
 let mode,auto,race,racing=false;
 function load(){
   const saved=storage.getItem(key);
   mode=presets.includes(saved)?saved:'auto';
   auto=touch||pilot?monitor('high',touch):original();
   race=monitor('high',true)
 }
 load();
 function select(value){
   if(value!==mode){
     storage.setItem(key,value);load()
   }
 }
 const active=()=>racing?race:auto;
 function ratio(w,h,dpr){
   const full=Math.sqrt(1740000/(w*h));
   // Scale the capped image. Reducing devicePixelRatio first can leave
   // a 3x phone rendering exactly the same number of pixels after a drop.
   if(mode==='auto'&&touch){
     const native=Math.min(dpr,1.5,Math.sqrt(750000/(w*h)));
     return native*(auto.level==='high'?1:auto.level==='balanced'?.84:.68)
   }
   if(mode==='auto'&&!pilot&&!racing)return Math.min(dpr,1.75,full)*auto.scale;
   const level=mode==='auto'?active().level:mode;
   if(level==='balanced')return Math.min(mode==='auto'?dpr*.86:dpr,1.5,Math.sqrt(1050000/(w*h)));
   if(level==='performance')return Math.min(mode==='auto'?dpr*.66:dpr,1.16,Math.sqrt(650000/(w*h)));
   return Math.min(dpr,1.75,full)
 }
 return {
   load,select,ratio,
   circuit(on){racing=on&&!touch},
   sample:ms=>mode==='auto'&&active().sample(ms),
   reset:()=>active().reset(),
   get mode(){return mode},
   get level(){return mode==='auto'?active().level:mode}
 }
}

// Collect every GPU resource owned by a scene or detached group (geometries,
// materials, depth overrides, textures including uniform arrays, skeletons,
// shadows, reflectors and non-shared 2D canvases) and return a single cleanup
// callback that can run immediately or after pending shader links retire.
export function disposeScene(resource,renderer){
 const all=new Set();
 const addMaterial=m=>{
   if(!m)return;
   all.add(m);
   for(const v of Object.values(m))if(v?.isTexture)all.add(v);
   for(const x of Object.values(m.uniforms||{})){
     const val=x?.value;
     if(val?.isTexture)all.add(val);
     else if(Array.isArray(val))for(const item of val)if(item?.isTexture)all.add(item)
   }
 };
 if(resource){
   if(resource.background?.isTexture)all.add(resource.background);
   if(resource.environment?.isTexture)all.add(resource.environment);
   resource.traverse?.(o=>{
     if(o.geometry)all.add(o.geometry);
     if(o.isInstancedMesh||o.isReflector)all.add(o);
     if(o.isSkinnedMesh&&o.skeleton)all.add(o.skeleton);
     if(o.shadow)all.add(o.shadow);
     for(const m of [].concat(o.material||[]))addMaterial(m);
     addMaterial(o.customDepthMaterial);
     addMaterial(o.customDistanceMaterial)
   })
 }
 let done=false;
 return ()=>{
   if(done)return;
   done=true;
   for(const r of all){
     r.dispose?.();
     if(r.isCanvasTexture&&r.image?.tagName==='CANVAS'&&!r.userData?.sharedCanvas){
       r.image.width=r.image.height=0
     }
   }
   all.clear();
   resource?.clear?.();
   renderer?.renderLists?.dispose?.()
 }
}

// Coordinate WebGL context loss and restoration on a canvas without leaking
// listeners or letting duplicate loss events overwrite recovery state.
export function contextRecovery(canvas,{onLost,onRestore,onRestoreFailed}={}){
 let lost=false,disposed=false;
 function handleLost(event){
   event?.preventDefault?.();
   if(disposed||lost)return;
   lost=true;
   onLost?.(event)
 }
 function handleRestored(event){
   if(disposed||!lost)return;
   lost=false;
   try{onRestore?.(event)}
   catch(error){
     lost=true;
     onRestoreFailed?.(error)
   }
 }
 canvas?.addEventListener?.('webglcontextlost',handleLost);
 canvas?.addEventListener?.('webglcontextrestored',handleRestored);
 return {
   get lost(){return lost},
   dispose(){
     if(disposed)return;
     disposed=true;
     canvas?.removeEventListener?.('webglcontextlost',handleLost);
     canvas?.removeEventListener?.('webglcontextrestored',handleRestored)
   }
 }
}
