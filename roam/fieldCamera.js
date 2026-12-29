// Elsewhere 35mm Field Camera & In-World Film Roll.
// Zero extra WebGL VRAM: live stock preview uses CSS filters, capture reads back
// synchronously inside renderLevel and grades on a short-lived 2D canvas that is
// zeroed immediately in finally for iOS Safari IOSurface hygiene.

import {places} from './places.js';
import {readPrint,writePrint,deletePrint} from './prints.js';
import {STOCKS,ASPECTS,FOCAL_STOPS,focalToFov,computeCrop,gradePixels,stampLayout} from './filmGrade.js';

export const ROLL_KEY='km.filmroll.v1';
export const PREFS_KEY='km.fieldcam.v1';
export const LAST_PRINT_KEY='km.print.last';
export const MAX_ROLL=12;

const MAX_LONG_DESKTOP=1600;
const MAX_LONG_MOBILE=1280;
const THUMB_WIDTH=320;
const OUTDOOR_RADIUS=2.2;
const OUTDOOR_DOWN=-0.65;
const OUTDOOR_UP=1.5;
const INDOOR_RADIUS=0.55;
const INDOOR_DOWN=-0.35;
const INDOOR_UP=0.45;
const MAX_PITCH=1.25;
const MAX_TILT_DEG=15;
const MAX_TILT_RAD=(MAX_TILT_DEG*Math.PI)/180;
const INDOOR_WORLDS=new Set(['house','jazz','gym','taqueria','liner']);

const FILM_SVG='<svg class="ic film" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4"/></svg>';
const TILT_LEFT_SVG='<svg class="ic" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 5 7.5 10l5 5"/></svg>';
const TILT_RIGHT_SVG='<svg class="ic" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 5 12.5 10l-5 5"/></svg>';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const getStock=id=>STOCKS.find(s=>s.id===id)||STOCKS[0];
const getAspect=id=>ASPECTS.find(a=>a.id===id)||ASPECTS[0];

export function isIndoorWorld(id,level){
 if(INDOOR_WORLDS.has(id))return true;
 if(id==='city'&&level){
   if(level.upstairs||level.indoor)return true;
   if(level.soundArea==='shop'||level.soundArea==='penthouse')return true;
   if(level.mart?.inside||level.den?.inside||level.studio?.active)return true
 }
 return false
}

function randomId(){
 if(typeof crypto!=='undefined'&&crypto.getRandomValues){
   const buf=new Uint32Array(2);
   crypto.getRandomValues(buf);
   return 'roll-'+buf[0].toString(16).padStart(8,'0')+buf[1].toString(16).slice(0,4)
 }
 return 'roll-'+Math.floor(Math.random()*0xffffffff).toString(16).padStart(8,'0')
}

function slug(text){
 return String(text||'Elsewhere')
   .replace(/['’]/g,'')
   .replace(/[^a-zA-Z0-9]+/g,'-')
   .replace(/^-+|-+$/g,'')||'Elsewhere'
}

function esc(text){
 return String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}

function isCoarsePointer(){
 return typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
}

function canvasToBlob(canvas,type,quality){
 return new Promise(resolve=>{
   if(!canvas||typeof canvas.toBlob!=='function'){resolve(null);return}
   canvas.toBlob(blob=>resolve(blob),type,quality)
 })
}

async function decodeImage(blob){
 if(typeof createImageBitmap==='function'){
   const bmp=await createImageBitmap(blob);
   return {source:bmp,width:bmp.width,height:bmp.height,close:()=>bmp.close?.()}
 }
 if(typeof Image==='undefined'||typeof URL==='undefined'||typeof URL.createObjectURL!=='function'){
   throw Error('Image decode unavailable')
 }
 const url=URL.createObjectURL(blob);
 try{
   const img=await new Promise((resolve,reject)=>{
     const el=new Image();
     el.onload=()=>resolve(el);
     el.onerror=()=>reject(Error('Image decode failed'));
     el.src=url
   });
   return {source:img,width:img.naturalWidth||img.width,height:img.naturalHeight||img.height,close(){}}
 }finally{
   URL.revokeObjectURL(url)
 }
}

async function jpegToPngBlob(jpegBlob){
 if(typeof document==='undefined')throw Error('Canvas unavailable');
 const decoded=await decodeImage(jpegBlob);
 const canvas=document.createElement('canvas');
 canvas.width=decoded.width;
 canvas.height=decoded.height;
 try{
   const ctx=canvas.getContext('2d');
   if(!ctx)throw Error('2D context unavailable');
   ctx.drawImage(decoded.source,0,0,canvas.width,canvas.height);
   const png=await canvasToBlob(canvas,'image/png');
   if(!png)throw Error('PNG encode failed');
   return png
 }finally{
   decoded.close();
   canvas.width=canvas.height=0
 }
}

export function createFieldCamera(T,$,api,inputs,hooks={}){
 const io={
   readPrint:hooks.io?.readPrint||readPrint,
   writePrint:hooks.io?.writePrint||writePrint,
   deletePrint:hooks.io?.deletePrint||deletePrint
 };
 const createCanvas=hooks.createCanvas||(()=>(typeof document!=='undefined'?document.createElement('canvas'):null));
 const toBlobFn=hooks.canvasToBlob||canvasToBlob;
 const convertToPng=hooks.jpegToPngBlob||jpegToPngBlob;

 let active=false;
 let pendingShot=false;
 let capturing=false;
 let hudHidden=false;
 let drawerOpen=false;
 let saved=null;

 let anchorYaw=0,anchorPitch=0;
 let yaw=0,pitch=0,rollRad=0;
 let targetYaw=0,targetPitch=0,targetRollRad=0;
 let focal=35,targetFocal=35;
 let offset={x:0,y:0,z:0};
 let targetOffset={x:0,y:0,z:0};
 let dragDx=0,dragDy=0;
 let viewW=0,viewH=0;

 const heldKeys=new Set();
 const pointers=new Map();
 let pinchDist=0,pinchStartFocal=35;

 const activeUrls=new Set();
 const badgeUrls=new Set();
 const postShotUrls=new Set();
 const timers=new Set();
 let postShotTimer=null;
 let bookCloseBound=false;
 let warmedPng=null;
 let warmSerial=0;
 let rollSerial=0;
 let badgeSerial=0;

 const euler=new T.Euler(0,0,0,'YXZ');

 let prefs={stock:'natural',aspect:'3:2',stamp:true,grid:true};
 let roll=[];

 function schedule(fn,ms){
   const id=setTimeout(()=>{timers.delete(id);fn()},ms);
   timers.add(id);
   return id
 }

 function clearTimers(){
   for(const id of timers)clearTimeout(id);
   timers.clear();
   postShotTimer=null
 }

 function trackUrl(blob,bucket=activeUrls){
   if(!blob||typeof URL==='undefined'||typeof URL.createObjectURL!=='function')return '';
   const url=URL.createObjectURL(blob);
   bucket.add(url);
   return url
 }

 function revokeBucket(bucket){
   if(typeof URL==='undefined'||typeof URL.revokeObjectURL!=='function'){
     bucket.clear();return
   }
   for(const url of bucket)URL.revokeObjectURL(url);
   bucket.clear()
 }

 function revokeUrls(){
   revokeBucket(activeUrls);
   warmedPng=null;
   warmSerial++
 }

 function sanitizeRoll(raw){
   if(!Array.isArray(raw))return [];
   const out=[];
   const seen=new Set();
   for(const item of raw){
     if(!item||typeof item!=='object'||Array.isArray(item))continue;
     if(typeof item.id!=='string'||!item.id.startsWith('roll-')||seen.has(item.id))continue;
     seen.add(item.id);
     const place=typeof item.place==='string'&&item.place?item.place:'dunes';
     const title=typeof item.title==='string'&&item.title.trim()?item.title.trim().slice(0,60):(places[place]?.name||'Elsewhere');
     const stock=getStock(item.stock).id;
     const aspect=getAspect(item.aspect).id;
     const focalMm=Number.isFinite(item.focal)?clamp(Math.round(item.focal),24,85):35;
     const at=Number.isFinite(item.at)&&item.at>0?Math.round(item.at):0;
     const w=Number.isFinite(item.w)&&item.w>0?Math.round(item.w):1200;
     const h=Number.isFinite(item.h)&&item.h>0?Math.round(item.h):800;
     out.push({id:item.id,place,title,stock,aspect,focal:focalMm,at,w,h});
     if(out.length>=MAX_ROLL)break
   }
   return out
 }

 function loadRoll(){
   try{
     const raw=api.storage?.getItem(ROLL_KEY);
     roll=raw?sanitizeRoll(JSON.parse(raw)):[]
   }catch{
     roll=[]
   }
 }

 function saveRoll(){
   try{
     api.storage?.setItem(ROLL_KEY,JSON.stringify(roll))
   }catch{}
 }

 function loadPrefs(){
   const next={stock:'natural',aspect:'3:2',stamp:true,grid:true};
   try{
     const raw=api.storage?.getItem(PREFS_KEY);
     const parsed=raw?JSON.parse(raw):null;
     if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed)){
       if(STOCKS.some(s=>s.id===parsed.stock))next.stock=parsed.stock;
       if(ASPECTS.some(a=>a.id===parsed.aspect))next.aspect=parsed.aspect;
       if(typeof parsed.stamp==='boolean')next.stamp=parsed.stamp;
       if(typeof parsed.grid==='boolean')next.grid=parsed.grid
     }
   }catch{}
   prefs=next
 }

 function savePrefs(){
   try{
     api.storage?.setItem(PREFS_KEY,JSON.stringify(prefs))
   }catch{}
 }

 loadPrefs();
 loadRoll();

 // --- Viewfinder DOM construction (skipped cleanly in headless Node) ---
 let ui=null;
 function buildUi(){
   if(typeof document==='undefined'||!api.root?.append)return null;
   const el=document.createElement('section');
   el.id='field-cam';
   el.setAttribute('aria-label','Field camera');
   el.hidden=true;

   const stockBtns=STOCKS.map(s=>`<button type="button" data-stock="${s.id}" aria-pressed="${s.id===prefs.stock}">${esc(s.label)}</button>`).join('');
   const focalBtns=FOCAL_STOPS.map(mm=>`<button type="button" data-focal="${mm}" aria-pressed="${mm===35}">${mm}mm</button>`).join('');
   const aspectBtns=ASPECTS.map(a=>`<button type="button" data-aspect="${a.id}" aria-pressed="${a.id===prefs.aspect}">${esc(a.label)}</button>`).join('');
   const filmIcon=api.icons?.film||FILM_SVG;

   el.innerHTML=
     '<div class="fc-tint" aria-hidden="true"></div>'+
     '<div class="fc-gesture" aria-label="Drag to frame photo. Pinch or scroll to zoom."></div>'+
     '<div class="fc-matte" aria-hidden="true">'+
       '<div class="fc-frame">'+
         '<i class="fc-corner"></i><i class="fc-corner"></i><i class="fc-corner"></i><i class="fc-corner"></i>'+
         '<div class="fc-grid"></div>'+
         '<div class="fc-stamp-preview"></div>'+
       '</div>'+
     '</div>'+
     '<div class="fc-flash" aria-hidden="true"></div>'+
     '<div class="fc-top">'+
       '<div class="fc-readout"><span class="fc-place"></span><span class="fc-meta"></span></div>'+
       '<div class="fc-top-actions">'+
         '<button type="button" class="fc-btn fc-grid-btn" aria-pressed="true" title="Toggle grid (G)" aria-label="Framing grid">Grid</button>'+
         '<button type="button" class="fc-btn fc-stamp-btn" aria-pressed="true" title="Toggle location stamp" aria-label="Location stamp">Stamp</button>'+
         '<button type="button" class="fc-btn fc-reset-btn" title="Reset framing (R)">Reset</button>'+
         '<button type="button" class="fc-btn fc-hide-btn" title="Hide controls (H)" aria-label="Hide controls">Hide controls</button>'+
         '<button type="button" class="fc-btn fc-close-btn" title="Close camera (Esc)">Close</button>'+
       '</div>'+
     '</div>'+
     '<button type="button" class="fc-show-btn" aria-label="Show controls" title="Show controls (H)">Show controls</button>'+
     '<div class="fc-postshot" hidden>'+
       '<button type="button" class="fc-postshot-open" aria-label="Inspect latest photo"><img alt=""><span>Inspect</span></button>'+
       '<button type="button" class="fc-postshot-save">Save PNG</button>'+
     '</div>'+
     '<div class="fc-dock">'+
       '<button type="button" class="fc-roll-btn" aria-label="Open film roll" title="Film roll">'+
         '<img class="fc-roll-thumb" alt="" hidden>'+
         '<span class="fc-roll-icon" aria-hidden="true">'+filmIcon+'</span>'+
         '<span class="fc-roll-count">0/12</span>'+
       '</button>'+
       '<div class="fc-controls" data-drawer="closed">'+
         '<div class="fc-group fc-stocks" role="group" aria-label="Film stock">'+stockBtns+'</div>'+
         '<div class="fc-row">'+
           '<div class="fc-group fc-focals" role="group" aria-label="Focal length">'+focalBtns+'</div>'+
           '<div class="fc-group fc-aspects" role="group" aria-label="Aspect ratio">'+aspectBtns+'</div>'+
           '<div class="fc-group fc-tilt" role="group" aria-label="Horizon tilt">'+
             '<button type="button" class="fc-tilt-step" data-delta="-3" aria-label="Tilt left">'+TILT_LEFT_SVG+'</button>'+
             '<button type="button" class="fc-tilt-read" aria-label="Reset horizon tilt">Tilt 0°</button>'+
             '<button type="button" class="fc-tilt-step" data-delta="3" aria-label="Tilt right">'+TILT_RIGHT_SVG+'</button>'+
           '</div>'+
           '<div class="fc-group fc-mobile-tools" role="group" aria-label="Camera tools">'+
             '<button type="button" class="fc-grid-btn" aria-pressed="true" aria-label="Framing grid">Grid</button>'+
             '<button type="button" class="fc-stamp-btn" aria-pressed="true" aria-label="Location stamp">Stamp</button>'+
             '<button type="button" class="fc-reset-btn">Reset</button>'+
           '</div>'+
         '</div>'+
       '</div>'+
       '<button type="button" class="fc-shutter" aria-label="Take photo" title="Take photo (Space)"><span></span></button>'+
       '<button type="button" class="fc-drawer-btn" aria-expanded="false" aria-label="Lens and film settings" title="Lens and film">Lens</button>'+
     '</div>';

   api.root.append(el);
   const q=s=>el.querySelector(s);
   const qAll=s=>Array.from(el.querySelectorAll(s));
   const refs={
     el,
     tint:q('.fc-tint'),
     gesture:q('.fc-gesture'),
     frame:q('.fc-frame'),
     grid:q('.fc-grid'),
     stampPreview:q('.fc-stamp-preview'),
     flash:q('.fc-flash'),
     place:q('.fc-place'),
     meta:q('.fc-meta'),
     hideBtn:q('.fc-hide-btn'),
     showBtn:q('.fc-show-btn'),
     closeBtn:q('.fc-close-btn'),
     postshot:q('.fc-postshot'),
     postshotOpen:q('.fc-postshot-open'),
     postshotImg:q('.fc-postshot img'),
     postshotSave:q('.fc-postshot-save'),
     rollBtn:q('.fc-roll-btn'),
     rollThumb:q('.fc-roll-thumb'),
     rollCount:q('.fc-roll-count'),
     controls:q('.fc-controls'),
     shutter:q('.fc-shutter'),
     drawerBtn:q('.fc-drawer-btn'),
     tiltRead:q('.fc-tilt-read'),
     stockBtns:qAll('[data-stock]'),
     focalBtns:qAll('[data-focal]'),
     aspectBtns:qAll('[data-aspect]'),
     gridBtns:qAll('.fc-grid-btn'),
     stampBtns:qAll('.fc-stamp-btn'),
     resetBtns:qAll('.fc-reset-btn'),
     tiltSteps:qAll('.fc-tilt-step')
   };

   for(const b of refs.stockBtns)b.onclick=()=>setStock(b.dataset.stock);
   for(const b of refs.focalBtns)b.onclick=()=>setFocal(Number(b.dataset.focal),true);
   for(const b of refs.aspectBtns)b.onclick=()=>setAspect(b.dataset.aspect);
   for(const b of refs.gridBtns)b.onclick=()=>setGrid(!prefs.grid);
   for(const b of refs.stampBtns)b.onclick=()=>setStamp(!prefs.stamp);
   for(const b of refs.resetBtns)b.onclick=()=>resetFraming();
   for(const b of refs.tiltSteps)b.onclick=()=>nudgeTilt(Number(b.dataset.delta));
   refs.tiltRead.onclick=()=>setTilt(0,true);
   refs.hideBtn.onclick=()=>setHudHidden(true);
   refs.showBtn.onclick=()=>setHudHidden(false);
   refs.closeBtn.onclick=()=>close();
   refs.shutter.onclick=()=>shoot();
   refs.drawerBtn.onclick=()=>{
     drawerOpen=!drawerOpen;
     api.foley('switch',0.58);
     syncDrawer()
   };
   refs.rollBtn.onclick=()=>openRoll();

   // Gesture surface: drag to pan/tilt, two-finger pinch or wheel to zoom.
   refs.gesture.onpointerdown=e=>{
     if(!active||e.button===2)return;
     try{refs.gesture.setPointerCapture?.(e.pointerId)}catch{}
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});
     if(pointers.size===2){
       const pts=[...pointers.values()];
       pinchDist=Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y);
       pinchStartFocal=targetFocal
     }
   };
   refs.gesture.onpointermove=e=>{
     if(!active||!pointers.has(e.pointerId))return;
     const prev=pointers.get(e.pointerId);
     if(pointers.size===1){
       const gain=prev.type==='touch'?1.45:1;
       dragDx+=(e.clientX-prev.x)*gain;
       dragDy+=(e.clientY-prev.y)*gain;
       prev.x=e.clientX;prev.y=e.clientY
     }else{
       prev.x=e.clientX;prev.y=e.clientY;
       const pts=[...pointers.values()];
       const dist=Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y);
       if(pinchDist>8&&dist>0){
         targetFocal=clamp(pinchStartFocal*(dist/pinchDist),24,85);
         syncReadout()
       }
     }
   };
   const endPointer=e=>{
     pointers.delete(e.pointerId);
     if(pointers.size<2)pinchDist=0
   };
   refs.gesture.onpointerup=endPointer;
   refs.gesture.onpointercancel=endPointer;
   refs.gesture.onlostpointercapture=endPointer;
   refs.gesture.addEventListener('wheel',e=>{
     if(!active)return;
     e.preventDefault();
     const factor=e.deltaY>0?0.92:1.09;
     targetFocal=clamp(targetFocal*factor,24,85);
     syncReadout()
   },{passive:false});

   return refs
 }

 ui=buildUi();

 function getPlaceTitle(){
   const ctx=hooks.getContext?.()||{};
   const placeId=ctx.id||api.root?.dataset?.place||'dunes';
   return places[placeId]?.name||'Elsewhere'
 }

 function applyStockVisual(){
   const stock=getStock(prefs.stock);
   const worldEl=$?.('#world');
   if(worldEl?.style)worldEl.style.filter=active?(stock.filter==='none'?'':stock.filter):'';
   if(ui?.tint)ui.tint.style.background=active?stock.veil:''
 }

 function syncDrawer(){
   if(!ui)return;
   ui.controls.dataset.drawer=drawerOpen?'open':'closed';
   ui.drawerBtn.setAttribute('aria-expanded',String(drawerOpen))
 }

 function syncReadout(){
   if(!ui)return;
   const title=getPlaceTitle();
   const stock=getStock(prefs.stock);
   const mm=Math.round(targetFocal);
   const deg=Math.round((targetRollRad*180)/Math.PI);
   ui.place.textContent=title;
   ui.meta.textContent=mm+'mm / '+stock.label;
   ui.tiltRead.textContent='Tilt '+(deg>0?'+'+deg:deg)+'°';
   const st=stampLayout(1200,800,title,stock.label);
   ui.stampPreview.textContent=st.text;
   ui.stampPreview.hidden=!prefs.stamp;
   ui.grid.hidden=!prefs.grid;
   for(const b of ui.stockBtns)b.setAttribute('aria-pressed',String(b.dataset.stock===prefs.stock));
   for(const b of ui.aspectBtns)b.setAttribute('aria-pressed',String(b.dataset.aspect===prefs.aspect));
   for(const b of ui.focalBtns){
     const stop=Number(b.dataset.focal);
     b.setAttribute('aria-pressed',String(Math.abs(targetFocal-stop)<2))
   }
   for(const b of ui.gridBtns)b.setAttribute('aria-pressed',String(prefs.grid));
   for(const b of ui.stampBtns)b.setAttribute('aria-pressed',String(prefs.stamp))
 }

 function syncFrameBox(w,h){
   if(!ui)return;
   const stageW=w||viewW||api.root?.clientWidth||0;
   const stageH=h||viewH||api.root?.clientHeight||0;
   if(!stageW||!stageH)return;
   const crop=computeCrop(stageW,stageH,prefs.aspect);
   const isFull=prefs.aspect==='full';
   ui.frame.dataset.full=String(isFull);
   ui.frame.style.left=(isFull?0:crop.sx)+'px';
   ui.frame.style.top=(isFull?0:crop.sy)+'px';
   ui.frame.style.width=(isFull?stageW:crop.sw)+'px';
   ui.frame.style.height=(isFull?stageH:crop.sh)+'px'
 }

 async function syncBadge(){
   if(!ui)return;
   const ticket=++badgeSerial;
   ui.rollCount.textContent=roll.length+'/'+MAX_ROLL;
   ui.rollBtn.setAttribute('aria-label','Open film roll ('+roll.length+' of '+MAX_ROLL+')');
   const latest=roll[0];
   if(!latest){
     revokeBucket(badgeUrls);
     ui.rollThumb.hidden=true;
     ui.rollThumb.removeAttribute('src');
     return
   }
   let blob;
   try{
     blob=(await io.readPrint('thumb:'+latest.id))||(await io.readPrint(latest.id))
   }catch{}
   if(ticket!==badgeSerial)return;
   revokeBucket(badgeUrls);
   if(blob){
     const url=trackUrl(blob,badgeUrls);
     if(url){
       ui.rollThumb.src=url;
       ui.rollThumb.hidden=false;
       return
     }
   }
   ui.rollThumb.hidden=true;
   ui.rollThumb.removeAttribute('src')
 }

 function hidePostShot(){
   if(postShotTimer){clearTimeout(postShotTimer);timers.delete(postShotTimer);postShotTimer=null}
   revokeBucket(postShotUrls);
   if(ui?.postshot){
     ui.postshot.hidden=true;
     ui.postshotImg.removeAttribute('src')
   }
 }

 function showPostShot(entry,thumbBlob,fullBlob){
   if(!ui||!active)return;
   hidePostShot();
   const url=trackUrl(thumbBlob||fullBlob,postShotUrls);
   if(url)ui.postshotImg.src=url;
   ui.postshot.hidden=false;
   ui.postshotOpen.onclick=()=>openRoll(entry.id);
   ui.postshotSave.onclick=()=>exportFramePng(entry,fullBlob);
   prewarmPng(entry,fullBlob);
   postShotTimer=schedule(()=>hidePostShot(),4500)
 }

 // --- Control setters ---
 function setStock(stockId,silent=false){
   const next=getStock(stockId).id;
   if(prefs.stock===next)return;
   prefs.stock=next;
   savePrefs();
   if(!silent)api.foley('escapement',0.62);
   applyStockVisual();
   syncReadout()
 }

 function cycleStock(dir=1){
   const idx=STOCKS.findIndex(s=>s.id===prefs.stock);
   const next=STOCKS[(idx+dir+STOCKS.length)%STOCKS.length].id;
   setStock(next)
 }

 function setAspect(aspectId,silent=false){
   const next=getAspect(aspectId).id;
   if(prefs.aspect===next)return;
   prefs.aspect=next;
   savePrefs();
   if(!silent)api.foley('escapement',0.62);
   syncFrameBox();
   syncReadout()
 }

 function setFocal(mm,detent=false){
   const next=clamp(Number(mm)||35,24,85);
   if(Math.abs(targetFocal-next)<0.05)return;
   targetFocal=next;
   if(detent)api.foley('escapement',0.62);
   syncReadout()
 }

 function stepFocal(dir){
   let idx=0,best=Infinity;
   for(let i=0;i<FOCAL_STOPS.length;i++){
     const d=Math.abs(targetFocal-FOCAL_STOPS[i]);
     if(d<best){best=d;idx=i}
   }
   const nextIdx=clamp(idx+dir,0,FOCAL_STOPS.length-1);
   setFocal(FOCAL_STOPS[nextIdx],true)
 }

 function setTilt(deg,sound=false){
   const rad=clamp((Number(deg)||0)*Math.PI/180,-MAX_TILT_RAD,MAX_TILT_RAD);
   if(Math.abs(targetRollRad-rad)<1e-4)return;
   targetRollRad=rad;
   if(sound)api.foley('switch',0.58);
   syncReadout()
 }

 function nudgeTilt(deltaDeg){
   const currentDeg=Math.round((targetRollRad*180)/Math.PI);
   setTilt(currentDeg+deltaDeg,true)
 }

 function setStamp(on,silent=false){
   prefs.stamp=!!on;
   savePrefs();
   if(!silent)api.foley('switch',0.58);
   syncReadout()
 }

 function setGrid(on,silent=false){
   prefs.grid=!!on;
   savePrefs();
   if(!silent)api.foley('switch',0.58);
   syncReadout()
 }

 function setHudHidden(on,silent=false){
   const next=!!on;
   if(hudHidden===next)return;
   hudHidden=next;
   api.root?.classList?.toggle('field-cam-clean',hudHidden);
   if(!silent)api.foley('switch',0.58)
 }

 function resetFraming(silent=false){
   targetYaw=anchorYaw;
   targetPitch=anchorPitch;
   targetRollRad=0;
   targetFocal=35;
   targetOffset.x=targetOffset.y=targetOffset.z=0;
   if(!silent)api.foley('switch',0.58);
   syncReadout()
 }

 // --- Isolated keyboard listeners while viewfinder is active ---
 const CAMERA_MOVE_KEYS=new Set([
   'KeyW','KeyA','KeyS','KeyD',
   'ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
   'KeyQ','KeyE','ShiftLeft','ShiftRight','KeyC'
 ]);

 function onKeyDown(e){
   if(!active||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
   const k=e.code||e.key;
   if(k==='Escape'){
     e.preventDefault();e.stopImmediatePropagation?.();
     if(hudHidden)setHudHidden(false);else close();
     return
   }
   if(k==='KeyO'){
     e.preventDefault();e.stopImmediatePropagation?.();
     close();
     return
   }
   if(k==='KeyH'){
     e.preventDefault();e.stopImmediatePropagation?.();
     setHudHidden(!hudHidden);
     return
   }
   if(k==='Space'){
     e.preventDefault();e.stopImmediatePropagation?.();
     if(!e.repeat)shoot();
     return
   }
   if(k==='Enter'){
     if(e.target?.closest?.('button,a,select,input')&&!e.target.closest('.fc-shutter'))return;
     e.preventDefault();e.stopImmediatePropagation?.();
     if(!e.repeat)shoot();
     return
   }
   if(k==='KeyF'){
     e.preventDefault();e.stopImmediatePropagation?.();
     if(!e.repeat)cycleStock(1);
     return
   }
   if(k==='KeyG'){
     e.preventDefault();e.stopImmediatePropagation?.();
     if(!e.repeat)setGrid(!prefs.grid);
     return
   }
   if(k==='KeyR'){
     e.preventDefault();e.stopImmediatePropagation?.();
     if(!e.repeat)resetFraming();
     return
   }
   if(k==='BracketLeft'||k==='BracketRight'){
     e.preventDefault();e.stopImmediatePropagation?.();
     stepFocal(k==='BracketLeft'?-1:1);
     return
   }
   if(CAMERA_MOVE_KEYS.has(k)){
     if(k.startsWith('Arrow'))e.preventDefault();
     heldKeys.add(k)
   }
 }

 function onKeyUp(e){
   heldKeys.delete(e.code||e.key)
 }

 function onBlur(){
   heldKeys.clear();
   pointers.clear();
   pinchDist=0
 }

 let listening=false;
 function attachListeners(){
   if(listening||typeof addEventListener!=='function')return;
   listening=true;
   addEventListener('keydown',onKeyDown,true);
   addEventListener('keyup',onKeyUp,true);
   addEventListener('blur',onBlur)
 }

 function detachListeners(){
   if(!listening||typeof removeEventListener!=='function')return;
   listening=false;
   removeEventListener('keydown',onKeyDown,true);
   removeEventListener('keyup',onKeyUp,true);
   removeEventListener('blur',onBlur);
   heldKeys.clear();
   pointers.clear();
   pinchDist=0
 }

 // --- Open / Close / Toggle ---
 function canOpen(){
   if(active)return false;
   const ctx=hooks.getContext?.()||{};
   if(ctx.cover||ctx.busy||ctx.crossing||ctx.arcade||ctx.guideActive||ctx.guide||ctx.filmPlaying||ctx.film)return false;
   if(ctx.level?.caught||ctx.level?.locked||ctx.level?.entering)return false;
   if(!ctx.camera)return false;
   return true
 }

 function open(){
   if(!canOpen())return false;
   const bookEl=$?.('#book');
   if(bookEl?.open)api.closePanel?.();
   const ctx=hooks.getContext();
   ctx.level?.cancelPhoto?.();
   inputs?.free?.();
   api.stopVoice?.();
   api.note?.('');
   ctx.level?.photoMode?.(true);

   saved={
     camera:ctx.camera,
     pos:ctx.camera.position.clone(),
     quat:ctx.camera.quaternion.clone(),
     fov:ctx.camera.fov,
     aspect:ctx.camera.aspect
   };
   euler.setFromQuaternion(saved.quat,'YXZ');
   anchorYaw=yaw=targetYaw=euler.y;
   anchorPitch=pitch=targetPitch=clamp(euler.x,-MAX_PITCH,MAX_PITCH);
   rollRad=targetRollRad=clamp(euler.z,-MAX_TILT_RAD,MAX_TILT_RAD);
   focal=targetFocal=35;
   offset={x:0,y:0,z:0};
   targetOffset={x:0,y:0,z:0};
   dragDx=dragDy=0;
   hudHidden=false;
   drawerOpen=false;
   pendingShot=false;
   active=true;

   ctx.camera.fov=focalToFov(focal,ctx.camera.aspect);
   ctx.camera.updateProjectionMatrix?.();

   api.root?.classList?.add('field-cam');
   api.root?.classList?.remove('field-cam-clean');
   if(ui){
     ui.el.hidden=false;
     hidePostShot();
     syncDrawer();
     syncFrameBox();
     syncReadout();
     void syncBadge()
   }
   applyStockVisual();
   attachListeners();
   api.foley('latch',0.55);
   hooks.onOpen?.();
   return true
 }

 function closeInternal(silent=false){
   if(!active)return false;
   active=false;
   pendingShot=false;
   hudHidden=false;
   drawerOpen=false;
   detachListeners();
   hidePostShot();

   const ctx=hooks.getContext?.()||{};
   const cam=saved?.camera||ctx.camera;
   if(saved&&cam){
     cam.position.copy(saved.pos);
     cam.quaternion.copy(saved.quat);
     cam.fov=saved.fov;
     cam.updateProjectionMatrix?.()
   }
   saved=null;

   const worldEl=$?.('#world');
   if(worldEl?.style)worldEl.style.filter='';
   if(ui){
     ui.tint.style.background='';
     ui.el.hidden=true
   }
   api.root?.classList?.remove('field-cam','field-cam-clean');
   ctx.level?.photoMode?.(false);
   if(!silent)api.foley('stow',0.52);
   hooks.onClose?.();
   if(!hooks.onClose)worldEl?.focus?.({preventScroll:true});
   return true
 }

 function close(){
   return closeInternal(false)
 }

 function toggle(){
   return active?close():open()
 }

 // --- Per-frame freeze-frame gimbal + bounded tripod dolly ---
 function update(dt,input,camera,id,level){
   if(!active||!camera||!saved)return;
   const step=Math.max(0,Math.min(Number(dt)||0,0.1));
   const k=code=>heldKeys.has(code)?1:0;

   const arrowYaw=k('ArrowLeft')-k('ArrowRight');
   const arrowPitch=k('ArrowUp')-k('ArrowDown');
   const zoomScale=35/Math.max(24,focal);
   const lookSens=0.0042*zoomScale;
   const totalLookX=dragDx+(input?.lookX||0);
   const totalLookY=dragDy+(input?.lookY||0);
   dragDx=dragDy=0;

   if(totalLookX||arrowYaw){
     targetYaw-=totalLookX*lookSens;
     targetYaw+=arrowYaw*1.35*zoomScale*step
   }
   if(totalLookY||arrowPitch){
     targetPitch=clamp(targetPitch-totalLookY*lookSens+arrowPitch*1.15*zoomScale*step,-MAX_PITCH,MAX_PITCH)
   }

   const tiltInput=k('KeyQ')-k('KeyE');
   if(tiltInput&&step>0){
     targetRollRad=clamp(targetRollRad+tiltInput*0.75*step,-MAX_TILT_RAD,MAX_TILT_RAD);
     syncReadout()
   }

   const indoor=isIndoorWorld(id,level);
   const moveSpeed=indoor?1.2:3.2;
   const pedSpeed=indoor?0.7:1.5;
   const moveRight=clamp((k('KeyD')-k('KeyA'))+(input?.x||0),-1,1);
   const moveFwd=clamp((k('KeyW')-k('KeyS'))+(input?.z||0),-1,1);
   const moveUp=clamp((k('ShiftLeft')||k('ShiftRight')?1:0)-(k('KeyC')||(input?.crouch?1:0)),-1,1);

   if((moveRight||moveFwd||moveUp)&&step>0){
     const fwdX=-Math.sin(targetYaw),fwdZ=-Math.cos(targetYaw);
     const rightX=Math.cos(targetYaw),rightZ=-Math.sin(targetYaw);
     targetOffset.x+=(rightX*moveRight+fwdX*moveFwd)*moveSpeed*step;
     targetOffset.z+=(rightZ*moveRight+fwdZ*moveFwd)*moveSpeed*step;
     targetOffset.y+=moveUp*pedSpeed*step
   }

   const maxR=indoor?INDOOR_RADIUS:OUTDOOR_RADIUS;
   const minY=indoor?INDOOR_DOWN:OUTDOOR_DOWN;
   const maxY=indoor?INDOOR_UP:OUTDOOR_UP;
   targetOffset.y=clamp(targetOffset.y,minY,maxY);
   const dist=Math.hypot(targetOffset.x,targetOffset.y,targetOffset.z);
   if(dist>maxR){
     const s=maxR/dist;
     targetOffset.x*=s;targetOffset.y*=s;targetOffset.z*=s
   }

   const instant=api.reduced||!(api.motion?.amount>0)||step===0;
   const alpha=instant?1:1-Math.exp(-step*18);

   yaw+=(targetYaw-yaw)*alpha;
   pitch+=(targetPitch-pitch)*alpha;
   rollRad+=(targetRollRad-rollRad)*alpha;
   focal+=(targetFocal-focal)*alpha;
   offset.x+=(targetOffset.x-offset.x)*alpha;
   offset.y+=(targetOffset.y-offset.y)*alpha;
   offset.z+=(targetOffset.z-offset.z)*alpha;

   // Enforce hard clamp on applied offset as well.
   offset.y=clamp(offset.y,minY,maxY);
   const appliedDist=Math.hypot(offset.x,offset.y,offset.z);
   if(appliedDist>maxR){
     const s=maxR/appliedDist;
     offset.x*=s;offset.y*=s;offset.z*=s
   }

   camera.position.set(saved.pos.x+offset.x,saved.pos.y+offset.y,saved.pos.z+offset.z);
   euler.set(pitch,yaw,rollRad,'YXZ');
   camera.quaternion.setFromEuler(euler);

   const nextFov=focalToFov(focal,camera.aspect);
   if(Math.abs(camera.fov-nextFov)>1e-4){
     camera.fov=nextFov;
     camera.updateProjectionMatrix?.()
   }
 }

 function resize(w,h,camera){
   viewW=w||0;viewH=h||0;
   if(!active)return;
   if(camera&&w&&h){
     camera.aspect=w/h;
     camera.fov=focalToFov(focal,camera.aspect);
     camera.updateProjectionMatrix?.()
   }
   syncFrameBox(w,h)
 }

 // --- Shutter trigger & synchronous WebGL readback ---
 function playFlash(){
   if(!ui?.flash)return;
   const flash=ui.flash;
   if(typeof flash.animate==='function'){
     for(const anim of flash.getAnimations?.()||[])anim.cancel();
     if(api.reduced){
       flash.animate([{opacity:0.22},{opacity:0}],{duration:90,easing:'ease-out'})
     }else{
       flash.animate([{opacity:0.68},{opacity:0}],{duration:190,easing:'ease-out'})
     }
   }
 }

 function shoot(){
   if(!active||pendingShot||capturing)return false;
   pendingShot=true;
   api.foley('shutter',0.88);
   schedule(()=>{if(active)api.foley('ratchet',0.42)},170);
   playFlash();
   return true
 }

 async function commitFrame({owner,placeId,placeTitle,stockId,aspectId,focalMm,w,h,fullBlob,thumbBlob}){
   if(api.player!==owner)return null;
   const id=randomId();
   const entry={
     id,
     place:placeId,
     title:placeTitle,
     stock:stockId,
     aspect:aspectId,
     focal:focalMm,
     at:Date.now(),
     w,
     h
   };

   let persisted=true;
   try{await io.writePrint(id,fullBlob)}catch{persisted=false}
   try{await io.writePrint('thumb:'+id,thumbBlob)}catch{persisted=false}

   roll.unshift(entry);
   let evictedAny=false;
   while(roll.length>MAX_ROLL){
     const old=roll.pop();
     evictedAny=true;
     if(old?.id?.startsWith('roll-')){
       void io.deletePrint(old.id);
       void io.deletePrint('thumb:'+old.id)
     }
   }
   saveRoll();
   try{api.storage?.setItem(LAST_PRINT_KEY,id)}catch{}

   if(!persisted){
     api.note('Saved to your roll for this session. Download it to keep it.',4.6)
   }else if(evictedAny){
     api.note('Saved to your film roll. Replaced the oldest shot.',3.4)
   }else{
     api.note('Saved to your film roll.',2.8)
   }

   hooks.onCountChange?.(roll.length);
   void syncBadge();
   showPostShot(entry,thumbBlob,fullBlob);
   return entry
 }

 function expose(glCanvas){
   if(!pendingShot)return false;
   pendingShot=false;
   if(!glCanvas||!glCanvas.width||!glCanvas.height){
     api.note("Couldn't take that photo. Try again.");
     return false
   }
   const gl=glCanvas.getContext?.('webgl2')||glCanvas.getContext?.('webgl');
   if(gl?.isContextLost?.()){
     api.note("Couldn't take that photo. Try again.");
     return false
   }

   const ctx=hooks.getContext?.()||{};
   const placeId=ctx.id||api.root?.dataset?.place||'dunes';
   const placeTitle=places[placeId]?.name||'Elsewhere';
   const stockId=prefs.stock;
   const stockObj=getStock(stockId);
   const aspectId=prefs.aspect;
   const focalMm=Math.round(focal);
   const stampOn=prefs.stamp;
   const owner=api.player;

   const crop=computeCrop(glCanvas.width,glCanvas.height,aspectId);
   const maxLong=isCoarsePointer()?MAX_LONG_MOBILE:MAX_LONG_DESKTOP;
   const scale=Math.min(1,maxLong/Math.max(crop.sw,crop.sh));
   const outW=Math.max(2,Math.round((crop.sw*scale)/2)*2);
   const outH=Math.max(2,Math.round((crop.sh*scale)/2)*2);
   const thumbW=Math.min(THUMB_WIDTH,outW);
   const thumbH=Math.max(2,Math.round((thumbW*outH)/outW));

   const full=createCanvas();
   const thumb=createCanvas();
   if(!full||!thumb){
     api.note("Couldn't take that photo. Try again.");
     return false
   }
   full.width=outW;full.height=outH;
   thumb.width=thumbW;thumb.height=thumbH;

   const fctx=full.getContext('2d',{willReadFrequently:stockId!=='natural'});
   const tctx=thumb.getContext('2d');
   if(!fctx||!tctx){
     full.width=full.height=0;
     thumb.width=thumb.height=0;
     api.note("Couldn't take that photo. Try again.");
     return false
   }

   // Synchronous readback before WebGL swaps or discards the drawing buffer.
   try{
     fctx.drawImage(glCanvas,crop.sx,crop.sy,crop.sw,crop.sh,0,0,outW,outH);
     if(stockId!=='natural'&&typeof fctx.getImageData==='function'&&typeof fctx.putImageData==='function'){
       const imgData=fctx.getImageData(0,0,outW,outH);
       const seed=(Date.now()^(outW<<11)^(outH<<3))>>>0;
       gradePixels(imgData.data,outW,outH,stockId,seed);
       fctx.putImageData(imgData,0,0)
     }
     if(stampOn&&typeof fctx.fillText==='function'){
       const st=stampLayout(outW,outH,placeTitle,stockObj.label);
       fctx.save?.();
       fctx.font=st.font;
       fctx.textAlign='right';
       fctx.textBaseline='alphabetic';
       fctx.fillStyle=st.color;
       fctx.shadowColor=st.shadowColor;
       fctx.shadowBlur=st.shadowBlur;
       fctx.shadowOffsetX=0;
       fctx.shadowOffsetY=st.shadowOffsetY;
       fctx.fillText(st.text,st.x,st.y);
       fctx.restore?.()
     }
     tctx.drawImage(full,0,0,thumbW,thumbH)
   }catch{
     full.width=full.height=0;
     thumb.width=thumb.height=0;
     api.note("Couldn't take that photo. Try again.");
     return false
   }

   capturing=true;
   return (async()=>{
     try{
       const [fullBlob,thumbBlob]=await Promise.all([
         toBlobFn(full,'image/jpeg',0.91),
         toBlobFn(thumb,'image/jpeg',0.76)
       ]);
       if(!fullBlob||fullBlob.type!=='image/jpeg'){
         api.note("Couldn't take that photo. Try again.");
         return null
       }
       const safeThumb=thumbBlob&&thumbBlob.type==='image/jpeg'?thumbBlob:fullBlob;
       return await commitFrame({
         owner,placeId,placeTitle,stockId,aspectId,focalMm,
         w:outW,h:outH,fullBlob,thumbBlob:safeThumb
       })
     }catch{
       api.note("Couldn't take that photo. Try again.");
       return null
     }finally{
       full.width=full.height=0;
       thumb.width=thumb.height=0;
       capturing=false
     }
   })()
 }

 // --- PNG export (iOS Safari share sheet pre-warm + deferred-revoke fallback) ---
 function pngFilename(entry){
   const stock=getStock(entry.stock);
   const parts=['Elsewhere',slug(entry.title)];
   if(stock.id!=='natural')parts.push(slug(stock.label));
   parts.push((entry.focal||35)+'mm');
   return parts.join('-')+'.png'
 }

 function prewarmPng(entry,jpegBlob){
   if(!entry||!jpegBlob)return;
   const ticket=++warmSerial;
   const filename=pngFilename(entry);
   const title='Elsewhere: '+entry.title;
   convertToPng(jpegBlob).then(pngBlob=>{
     if(ticket!==warmSerial||!pngBlob)return;
     const file=typeof File==='function'?new File([pngBlob],filename,{type:'image/png'}):null;
     warmedPng={id:entry.id,blob:pngBlob,file,filename,title}
   }).catch(()=>{})
 }

 async function exportFramePng(entry,knownBlob=null){
   try{
     const filename=pngFilename(entry);
     const title='Elsewhere: '+entry.title;
     const coarse=isCoarsePointer();

     // Use pre-warmed File synchronously inside user gesture on iOS WebKit.
     if(coarse&&warmedPng?.id===entry.id&&warmedPng.file&&typeof navigator!=='undefined'&&navigator.canShare?.({files:[warmedPng.file]})){
       try{
         await navigator.share({files:[warmedPng.file],title});
         return true
       }catch(err){
         if(err?.name==='AbortError')return false
       }
     }

     let pngBlob=warmedPng?.id===entry.id?warmedPng.blob:null;
     if(!pngBlob){
       const source=knownBlob||(await io.readPrint(entry.id));
       if(!source)throw Error('Missing frame blob');
       pngBlob=await convertToPng(source)
     }

     if(coarse&&typeof File==='function'&&typeof navigator!=='undefined'){
       const file=new File([pngBlob],filename,{type:'image/png'});
       if(navigator.canShare?.({files:[file]})){
         try{
           await navigator.share({files:[file],title});
           return true
         }catch(err){
           if(err?.name==='AbortError')return false
         }
       }
     }

     const url=URL.createObjectURL(pngBlob);
     const a=document.createElement('a');
     a.href=url;
     a.download=filename;
     document.body?.appendChild?.(a);
     a.click();
     a.remove?.();
     // Defer revocation so Safari never aborts an active file download.
     schedule(()=>URL.revokeObjectURL(url),60000);
     return true
   }catch{
     api.note("Couldn't save the PNG on this browser. Try again.");
     return false
   }
 }

 // --- Film Roll Contact Sheet & Lightbox (#book.filmroll) ---
 function removeFrame(entryId){
   const idx=roll.findIndex(r=>r.id===entryId);
   if(idx<0)return false;
   const [removed]=roll.splice(idx,1);
   api.foley('card',0.48);
   if(removed.id.startsWith('roll-')){
     void io.deletePrint(removed.id);
     void io.deletePrint('thumb:'+removed.id)
   }
   saveRoll();
   try{
     if(api.storage?.getItem(LAST_PRINT_KEY)===removed.id){
       api.storage.setItem(LAST_PRINT_KEY,roll[0]?.id||'')
     }
   }catch{}
   hooks.onCountChange?.(roll.length);
   void syncBadge();
   return true
 }

 function openRoll(selectedId){
   if(active)closeInternal(true);
   api.foley('paper',0.55);
   renderRollView(selectedId)
 }

 function renderRollView(selectedId){
   const ticket=++rollSerial;
   revokeUrls();

   const header='Film roll / '+roll.length+' of '+MAX_ROLL;
   const bookEl=$?.('#book');
   if(bookEl&&!bookCloseBound&&typeof bookEl.addEventListener==='function'){
     bookCloseBound=true;
     bookEl.addEventListener('close',()=>{bookCloseBound=false;revokeUrls()},{once:true})
   }

   const selectedIdx=selectedId?roll.findIndex(r=>r.id===selectedId):-1;

   if(!roll.length){
     const copy=api.mobile?.()
       ?'No photos on this roll yet. Tap the camera icon anywhere to take a shot.'
       :'No photos on this roll yet. Press O anywhere to open the camera.';
     const inside=api.openPanel(header,
       '<div class="fc-roll-head"><h2 id="heading">Your film roll</h2></div>'+
       '<div class="fc-empty"><p>'+copy+'</p><button type="button" class="fc-roll-open-cam">Open camera</button></div>',
       'filmroll');
     const btn=inside?.querySelector?.('.fc-roll-open-cam');
     if(btn)btn.onclick=()=>{api.closePanel?.();open()};
     return
   }

   if(selectedIdx>=0){
     const entry=roll[selectedIdx];
     const stock=getStock(entry.stock);
     const caption=esc(entry.title)+' / '+esc(stock.label)+' / '+(entry.focal||35)+'mm';
     const hasMulti=roll.length>1;
     const inside=api.openPanel(header,
       '<div class="fc-lightbox">'+
         '<h2 id="heading">'+esc(entry.title)+'</h2>'+
         '<div class="fc-lightbox-stage"><img class="fc-lightbox-img" alt="'+esc(entry.title)+'"></div>'+
         '<p class="fc-lightbox-meta">'+caption+'</p>'+
         '<div class="fc-lightbox-bar">'+
           '<div class="fc-lightbox-actions">'+
             '<button type="button" class="fc-save-png">Save PNG</button>'+
             '<button type="button" class="fc-remove-shot">Remove</button>'+
             '<button type="button" class="fc-back-roll">Back to roll</button>'+
           '</div>'+
           '<div class="fc-lightbox-nav">'+
             '<button type="button" class="fc-prev-shot"'+(hasMulti?'':' disabled')+'>Previous</button>'+
             '<button type="button" class="fc-next-shot"'+(hasMulti?'':' disabled')+'>Next</button>'+
           '</div>'+
         '</div>'+
         '<p class="fc-roll-foot">Your latest photo also hangs on the cabinet at Keith\'s house.</p>'+
       '</div>',
       'filmroll');

     const imgEl=inside?.querySelector?.('.fc-lightbox-img');
     const stageEl=inside?.querySelector?.('.fc-lightbox-stage');
     const saveBtn=inside?.querySelector?.('.fc-save-png');
     const removeBtn=inside?.querySelector?.('.fc-remove-shot');
     const backBtn=inside?.querySelector?.('.fc-back-roll');
     const prevBtn=inside?.querySelector?.('.fc-prev-shot');
     const nextBtn=inside?.querySelector?.('.fc-next-shot');

     let loadedBlob=null;
     io.readPrint(entry.id).then(blob=>{
       if(ticket!==rollSerial)return;
       if(!blob){
         if(imgEl)imgEl.hidden=true;
         if(stageEl&&typeof document!=='undefined'){
           const msg=document.createElement('p');
           msg.className='fc-lightbox-missing';
           msg.textContent="This photo isn't on this device anymore.";
           stageEl.append(msg)
         }
         if(saveBtn)saveBtn.disabled=true;
         return
       }
       loadedBlob=blob;
       const url=trackUrl(blob,activeUrls);
       if(imgEl&&url)imgEl.src=url;
       prewarmPng(entry,blob)
     }).catch(()=>{});

     if(saveBtn)saveBtn.onclick=()=>exportFramePng(entry,loadedBlob);
     if(backBtn)backBtn.onclick=()=>{api.foley('paper',0.55);renderRollView()};
     const step=delta=>{
       if(roll.length<2)return;
       const nextIdx=(selectedIdx+delta+roll.length)%roll.length;
       api.foley('paper',0.55);
       renderRollView(roll[nextIdx].id)
     };
     if(prevBtn)prevBtn.onclick=()=>step(-1);
     if(nextBtn)nextBtn.onclick=()=>step(1);
     if(removeBtn)removeBtn.onclick=()=>{
       removeFrame(entry.id);
       if(!roll.length){renderRollView();return}
       renderRollView(roll[Math.min(selectedIdx,roll.length-1)].id)
     };
     if(bookEl){
       bookEl.onkeydown=e=>{
         if(e.metaKey||e.ctrlKey||e.altKey)return;
         if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}
         else if(e.key==='ArrowRight'){e.preventDefault();step(1)}
       }
     }
     return
   }

   // Contact sheet view
   const cards=roll.map((item,i)=>{
     const stock=getStock(item.stock);
     const num=String(i+1).padStart(2,'0');
     return '<button type="button" class="fc-card" data-frame="'+esc(item.id)+'">'+
       '<span class="fc-card-media"><img alt="" loading="lazy"><span class="fc-card-num">'+num+'</span></span>'+
       '<span class="fc-card-caption"><strong>'+esc(item.title)+'</strong><small>'+esc(stock.label)+' / '+(item.focal||35)+'mm</small></span>'+
     '</button>'
   }).join('');

   const inside=api.openPanel(header,
     '<div class="fc-roll-head"><h2 id="heading">Your film roll</h2><button type="button" class="fc-roll-open-cam">Open camera</button></div>'+
     '<div class="fc-sheet">'+cards+'</div>'+
     '<p class="fc-roll-foot">Your latest photo also hangs on the cabinet at Keith\'s house.</p>',
     'filmroll');

   const openBtn=inside?.querySelector?.('.fc-roll-open-cam');
   if(openBtn)openBtn.onclick=()=>{api.closePanel?.();open()};

   for(const card of inside?.querySelectorAll?.('.fc-card')||[]){
     const frameId=card.dataset.frame;
     const img=card.querySelector('img');
     card.onclick=()=>{api.foley('paper',0.55);renderRollView(frameId)};
     Promise.resolve(io.readPrint('thumb:'+frameId)).then(t=>t||io.readPrint(frameId)).then(blob=>{
       if(ticket!==rollSerial||!blob||!img)return;
       const url=trackUrl(blob,activeUrls);
       if(url)img.src=url
     }).catch(()=>{})
   }
 }

 // --- Profile switch reload & cleanup ---
 function reload(){
   if(active)closeInternal(true);
   revokeUrls();
   loadPrefs();
   loadRoll();
   void syncBadge();
   hooks.onCountChange?.(roll.length)
 }

 function dispose(){
   if(active)closeInternal(true);
   detachListeners();
   clearTimers();
   revokeUrls();
   revokeBucket(badgeUrls);
   revokeBucket(postShotUrls);
   ui?.el?.remove?.();
   ui=null
 }

 return {
   open,
   close,
   toggle,
   openRoll,
   update,
   expose,
   resize,
   reload,
   revokeUrls,
   dispose,
   shoot,
   setStock,
   setAspect,
   setFocal,
   setTilt,
   setStamp,
   setGrid,
   setHudHidden,
   resetFraming,
   removeFrame,
   get active(){return active},
   get count(){return roll.length},
   get roll(){return roll.map(r=>({...r}))},
   get state(){return {stock:prefs.stock,aspect:prefs.aspect,stamp:prefs.stamp,grid:prefs.grid,focal,tiltDeg:Math.round((rollRad*180)/Math.PI),hudHidden}}
 }
}
