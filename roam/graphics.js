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

// Smooth mobile frame-time governor: combines EMA + missed-refresh burst
// detection with quantized pixelScale steps and steady-30Hz immunity so
// WebKit IOSurfaces never thrash while preventing >33 ms frame-time spikes.
export function createGovernor(touch=false){
 const ring=new Float32Array(90),sorted=new Float32Array(90);
 let filled=0,head=0,emaMs=0,p75Ms=0,p10Ms=0,p90Ms=0,run30=0;
 let burstScore=0,burstCount=0,droppedFrames=0;
 let downCooldown=1800,upCooldown=6000,peakFailed=1.01;
 let pixelScale=1,memoryPressure='normal';
 const quantize=v=>Math.max(.64,Math.min(1,Math.round(v*25)/25));
 function reset(ms=1800){
   downCooldown=Math.max(downCooldown,ms);
   upCooldown=Math.max(upCooldown,ms+3600);
   burstScore=0;filled=head=run30=0;emaMs=p75Ms=p10Ms=p90Ms=0
 }
 function setMemoryPressure(level,clamp=true){
   memoryPressure=level;
   if(clamp&&touch&&level==='high'&&pixelScale>.76){
     pixelScale=.76;downCooldown=1800;upCooldown=9000;return true
   }
   return false
 }
 function sample(dt){
   if(!(dt>0))return false;
   dt=Math.min(dt,180);
   const prevEma=emaMs;
   emaMs=emaMs?emaMs*.88+dt*.12:dt;
   ring[head]=dt;head=(head+1)%90;if(filled<90)filled++;
   if(filled>=30){
     sorted.set(ring.subarray(0,filled));
     sorted.subarray(0,filled).sort();
     p10Ms=sorted[Math.floor(filled*.1)];
     p75Ms=sorted[Math.floor(filled*.75)];
     p90Ms=sorted[Math.floor(filled*.9)]
   }
   const recentN=Math.min(filled,12);
   let rMin=Infinity,rMax=0;
   for(let i=0;i<recentN;i++){
     const v=ring[(head-1-i+90)%90];
     if(v<rMin)rMin=v;
     if(v>rMax)rMax=v
   }
   const recentSteady30=recentN===12&&rMin>=29&&rMax<=34.5&&(rMax-rMin)<2.8;
   if(dt>=29&&dt<=34.5){
     run30=Math.min(12,run30+1);
     let sMin=Infinity,sMax=0;
     for(let i=0;i<run30;i++){
       const v=ring[(head-1-i+90)%90];
       if(v<sMin)sMin=v;
       if(v>sMax)sMax=v
     }
     if(sMax-sMin>=2.8)run30=1
   }else run30=0;
   const steady30=(filled>=30&&p10Ms>=29&&p75Ms<=34.5&&(p90Ms-p10Ms)<2.8&&emaMs<=34.5)||recentSteady30;
   const settling30=!steady30&&run30>=4;
   const warming30=filled<30&&dt>=29&&dt<=35&&(!prevEma||Math.abs(prevEma-dt)<2.8);
   if(!steady30&&!settling30&&!warming30&&dt>25)droppedFrames++;
   if(downCooldown>0)downCooldown=Math.max(0,downCooldown-dt);
   if(upCooldown>0)upCooldown=Math.max(0,upCooldown-dt);
   if(recentSteady30)burstScore=0;
   else if(touch&&!steady30&&!settling30){
     if(dt>36)burstScore=Math.min(10,burstScore+2.5);
     else if(dt>24.5&&emaMs<29)burstScore=Math.min(10,burstScore+1);
     else if(dt<=19.5)burstScore=Math.max(0,burstScore-.35)
   }
   const overloaded=touch&&!steady30&&!settling30&&(dt>20||emaMs>23.5)&&(burstScore>=6||emaMs>34.5||(filled>=45&&emaMs>23.5&&p75Ms>24.5));
   if(overloaded&&downCooldown<=0&&pixelScale>.64){
     if(burstScore>=6)burstCount++;
     const step=emaMs>44?.12:.08;
     peakFailed=Math.min(peakFailed,pixelScale);
     pixelScale=quantize(pixelScale-step);
     burstScore=0;downCooldown=1800;upCooldown=6000;
     return true
   }
   if(touch&&pixelScale<1&&upCooldown<=0&&downCooldown<=0&&memoryPressure==='normal'&&
      filled>=60&&emaMs<17.8&&p75Ms<18.5&&burstScore===0){
     const next=quantize(pixelScale+.04);
     pixelScale=next;
     upCooldown=next>=peakFailed?12000:6000;
     return true
   }
   return false
 }
 const band=()=>pixelScale>=.92?'high':pixelScale>=.76?'balanced':'performance';
 return {
   sample,reset,setMemoryPressure,
   get scale(){return pixelScale},
   get level(){return band()},
   get metrics(){return {emaMs,p75Ms,burstCount,droppedFrames,pixelScale,memoryPressure}}
 }
}

export function graphicsSettings(storage,pilot,touch=false){
 const key='km.graphics.v1';
 let mode,auto,race,gov,racing=false;
 const budgetState={tier:'high',pixelScale:1,particleScale:1,reflectionScale:1,aoScale:1};
 const active=()=>racing?race:auto;
 function syncBudget(){
   const lvl=mode==='auto'?(touch?gov.level:active().level):mode;
   const ps=mode==='auto'?(touch?gov.scale:(!pilot&&!racing?auto.scale:(lvl==='high'?1:lvl==='balanced'?.84:.68))):
     (mode==='high'?1:mode==='balanced'?.84:.68);
   budgetState.tier=lvl;
   budgetState.pixelScale=ps;
   budgetState.particleScale=lvl==='high'?1:lvl==='balanced'?.65:.35;
   budgetState.reflectionScale=lvl==='high'?1:lvl==='balanced'?.66:.4;
   budgetState.aoScale=lvl==='high'?1:lvl==='balanced'?.75:.55;
   if(mode==='auto'&&touch&&gov.metrics.memoryPressure==='high'){
     budgetState.particleScale=Math.min(budgetState.particleScale,.35);
     budgetState.reflectionScale=Math.min(budgetState.reflectionScale,.35)
   }
   return budgetState
 }
 function load(){
   const saved=storage.getItem(key);
   mode=presets.includes(saved)?saved:'auto';
   auto=touch||pilot?monitor('high',touch):original();
   race=monitor('high',true);
   gov=createGovernor(touch);
   syncBudget()
 }
 load();
 function select(value){
   if(value!==mode){
     storage.setItem(key,value);load()
   }
 }
 function ratio(w,h,dpr){
   const full=Math.sqrt(1740000/(w*h));
   // Scale the capped image. Reducing devicePixelRatio first can leave
   // a 3x phone rendering exactly the same number of pixels after a drop.
   if(mode==='auto'&&touch){
     const native=Math.min(dpr,1.5,Math.sqrt(750000/(w*h)));
     return native*gov.scale
   }
   if(mode==='auto'&&!pilot&&!racing)return Math.min(dpr,1.75,full)*auto.scale;
   const level=mode==='auto'?active().level:mode;
   if(level==='balanced')return Math.min(mode==='auto'?dpr*.86:dpr,1.5,Math.sqrt(1050000/(w*h)));
   if(level==='performance')return Math.min(mode==='auto'?dpr*.66:dpr,1.16,Math.sqrt(650000/(w*h)));
   return Math.min(dpr,1.75,full)
 }
 function sample(ms){
   if(mode!=='auto')return false;
   const changed=touch?gov.sample(ms):active().sample(ms);
   if(!touch)gov.sample(ms);
   if(changed)syncBudget();
   return changed
 }
 function observeMemory(info){
   if(!info)return false;
   const {textures=0,geometries=0,jsHeapMiB=0}=info;
   const pressure=(textures>95||geometries>260||(jsHeapMiB>0&&jsHeapMiB>220))?'high':
     (textures>70||geometries>200)?'elevated':'normal';
   const changed=gov.setMemoryPressure(pressure,mode==='auto');
   syncBudget();
   return changed
 }
 return {
   load,select,ratio,sample,observeMemory,
   circuit(on){racing=on&&!touch},
   reset:(ms)=>{active().reset(ms);gov.reset(ms)},
   budget:syncBudget,
   telemetry:()=>{const b=syncBudget(),m=gov.metrics;return {mode,tier:b.tier,emaMs:+m.emaMs.toFixed(2),p75Ms:+m.p75Ms.toFixed(2),burstCount:m.burstCount,droppedFrames:m.droppedFrames,pixelScale:b.pixelScale,particleScale:b.particleScale,reflectionScale:b.reflectionScale,memoryPressure:m.memoryPressure}},
   get mode(){return mode},
   get level(){return mode==='auto'?(touch?gov.level:active().level):mode}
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
   addMaterial(resource.overrideMaterial);
   resource.traverse?.(o=>{
     if(o.geometry)all.add(o.geometry);
     if(o.isInstancedMesh||o.isReflector)all.add(o);
     if(o.isReflector){
       const rt=o.getRenderTarget?.();
       if(rt){
         all.add(rt);
         if(rt.depthTexture)all.add(rt.depthTexture)
       }
     }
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
