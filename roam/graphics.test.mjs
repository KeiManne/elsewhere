import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {monitor,createGovernor,presets,graphicsSettings,lens,renderFrame,disposeScene,contextRecovery} from './graphics.js';
import {mirrorFrame} from './reflectPlane.js';
import {simulationClock} from './simulation.js';
function replay(start,frames){
 const c=monitor(start),clock=simulationClock(),changes=[];
 let tick=0,ms=0;
 for(const dt of frames){
   if(dt==='resize'){c.reset();continue}
   if(dt>180)clock.reset();
   else clock.advance(dt/1000,{lookX:0,lookY:0},()=>{tick++});
   ms+=dt;
   const level=c.sample(dt);
   if(level)changes.push([Math.round(ms),level])
 }
 return {level:c.level,changes,tick}
}
test('fast displays spend fewer frames without losing any physics time',()=>{
 for(const [rate,expected] of [[30,30],[60,60],[75,75],[90,90],[120,60],[144,72],[165,82.5],[180,60],[240,80]]){
   const clock=simulationClock();
   let last=0,previous=0,draws=0,ticks=0;
   for(let i=1;i<=rate*4;i++){
     const now=Math.round(i*10000/rate)/10;
     const due=renderFrame(now-last,now-previous);
     previous=now;
     if(!due)continue;
     draws++;clock.advance((now-last)/1000,{lookX:0,lookY:0},()=>{ticks++});last=now
   }
   assert.equal(draws,expected*4,rate+' Hz');
   assert.equal(ticks,240)
 }
 assert.ok(renderFrame(50,50));assert.ok(renderFrame(16.6,5.6))
});

test('sustained racing overload drops two tiers without losing the streets or changing the save',()=>{
 let saved;
 const g=graphicsSettings({getItem:()=>saved,setItem:(_,v)=>saved=v},false);
 g.circuit(true);
 const size=()=>g.ratio(1512,928,2);
 const full=size();
 for(let i=0;i<10;i++)g.sample(16.67);
 g.sample(407);assert.equal(size(),full);
 for(let i=0;i<100;i++)g.sample(55);
 assert.equal(g.level,'performance');
 assert.ok(size()<.66*full);assert.equal(saved,undefined);
 g.circuit(false);assert.equal(size(),full);
 g.select('high');g.circuit(true);
 for(let i=0;i<650;i++)g.sample(52);
 assert.equal(size(),full)
});

const span=(dt,n=1800)=>Array(n).fill(dt);
test('30 Hz holds the current setting with and without a missed refresh',()=>{
 const thirty=1000/30;
 for(const preset of presets){
   const stable=replay(preset,span(thirty));
   assert.equal(stable.tick,3600);
   assert.deepEqual(stable.changes,[]);
   for(const stall of [55,178,8400,'resize'])assert.deepEqual(replay(preset,[...span(thirty,320),stall,...span(thirty)]).changes,[])
 }
});
test('a struggling 60 Hz screen cannot oscillate above a stable 30 fps',()=>{
 const overloaded=Array.from({length:510},(_,i)=>i%9===0?50:1000/30);
 const trace=replay('high',[...overloaded.slice(0,315),...span(1000/30,6000)]);
 assert.deepEqual(trace.changes.map(x=>x[1]),['balanced']);
 assert.deepEqual(replay('balanced',span(1000/30,10800)).changes,[])
});
test('demand sustained headroom before restoring detail',()=>{
 const work=span(50,200),stable=span(1000/60,1200);
 assert.deepEqual(replay('high',[...work,...stable]).changes.map(x=>x[1]),['balanced']);
 const recovery=replay('high',[...work,...stable,...stable]);
 assert.deepEqual(recovery.changes.map(x=>x[1]),['balanced','high']);
 assert.ok(recovery.changes[1][0]-recovery.changes[0][0]>30000);
 assert.deepEqual(replay('performance',stable).changes.map(x=>x[1]),['balanced']);
 assert.deepEqual(replay('high',[...span(16.67,501),67,...span(16.67,800)]).changes,[]);
 assert.deepEqual(replay('high',span(51)).changes.map(x=>x[1]),['balanced','performance'])
})

test('a succession of very slow frames or periodic uploads still lowers quality',()=>{
 for(const trace of [span(200,300),span(40,1500).map((n,i)=>i%110?n:185)]){
   assert.deepEqual(replay('high',trace).changes.map(r=>r[1]),['balanced','performance'])
 }
 assert.deepEqual(replay('high',[...span(16,260),5300,...span(16,700)]).changes,[])
});

test('a second downgrade remembers how long the first one takes to recover',()=>{
 const {changes}=replay('high',[...span(50,400),...span(1000/60,4700)]);
 assert.deepEqual(changes.map(r=>r[1]),['balanced','performance','balanced','high']);
 assert.ok(changes[3][0]-changes[2][0]>30000)
});

test('manual choices follow each player and survive a corrupt or missing preference',()=>{
 let stored;
 const settings=graphicsSettings({getItem:()=>stored,setItem:(k,v)=>{assert.equal(k,'km.graphics.v1');stored=v}},true);
 assert.equal(settings.mode,'auto');
 for(const mode of presets){
   settings.select(mode);
   for(let i=0;i<1800;i++)settings.sample(65);
   assert.equal(settings.mode,mode);
   assert.equal(settings.level,mode);
   const cap={high:1740000,balanced:1050000,performance:650000}[mode];
   for(const [w,h] of [[390,844],[1280,720],[2160,3840],[768,1024]]){
     const scale=settings.ratio(w,h,2);
     assert.ok(scale<=2&&scale>0&&Math.floor(w*scale)*Math.floor(h*scale)<=cap)
   }
 }
 stored='ultra';settings.load();assert.equal(settings.mode,'auto');
 stored='balanced';settings.load();assert.equal(settings.level,'balanced');
 settings.select('auto');assert.equal(settings.level,'high')
});
test('the regular build still applies the old automatic scale',()=>{
 const g=graphicsSettings({getItem:()=>null},false);
 for(let n=0;n<106;n++)g.sample(50);
 assert.equal(g.level,'performance');
 assert.ok(Math.abs(g.ratio(1000,800,1)-.76)<.001);
 for(let n=0;n<1000;n++)g.sample(16);
 assert.equal(g.level,'high');assert.equal(g.ratio(1000,800,1),1)
});
test('a near-square resize no longer jumps from 69 degrees to 58',()=>{
 assert.equal(lens(390/844),69);assert.equal(lens(16/9),58);
 assert.equal(lens(390/844,65,78),78);assert.equal(lens(16/9,65,78),65);
 for(let w=660;w<=900;w++){
   const diff=lens(w/900)-lens((w+1)/900);
   assert.ok(diff>=0&&diff<.09)
 }
});

test('phone Auto cuts the pixels actually drawn on dense screens and holds at 30 Hz',()=>{
 for(const [w,h,dpr] of [[320,568,3],[390,844,3],[932,430,3.5],[800,1280,2],[412,892,1]]){
   const g=graphicsSettings({getItem:()=>null},false,true);
   const pixels=()=>Math.floor(w*g.ratio(w,h,dpr))*Math.floor(h*g.ratio(w,h,dpr));
   const high=pixels();
   assert.ok(high<=750000&&high>0);
   assert.equal(g.ratio(w,h,dpr),g.ratio(h,w,dpr));
   for(let n=0;n<900;n++)assert.equal(g.sample(1000/30),false);
   assert.equal(pixels(),high);
   assert.equal(g.telemetry().droppedFrames,0);
   const steps=[];
   for(let n=0;n<550;n++)if(g.sample(50))steps.push([pixels(),g.telemetry().pixelScale]);
   assert.ok(steps.length>=2&&steps.length<=9,'expected 2..9 quantized steps, got '+steps.length);
   for(const [,ps] of steps)assert.ok(Math.abs(Math.round(ps*25)-ps*25)<1e-6,'quantized 0.04 step');
   const finalScale=steps[steps.length-1][1],finalPixels=steps[steps.length-1][0];
   assert.ok(finalScale<=.68,'reached <=0.68 pixelScale, got '+finalScale);
   assert.ok(finalPixels<=.56*high,'reduced pixels <= 0.56 * high');
   for(let n=0;n<1600;n++)g.sample(1000/30);
   assert.equal(pixels(),finalPixels)
 }
});
test('touch Auto handles missed refreshes without overriding manual High or changing the save',()=>{
 let saved;
 const g=graphicsSettings({getItem:()=>saved,setItem:(_,v)=>saved=v},false,true);
 for(let n=0;n<210;n++)g.sample(n%3?1000/60:1000/30);
 assert.equal(g.level,'balanced');
 assert.equal(saved,undefined);
 const heldScale=g.telemetry().pixelScale;
 g.reset();
 for(let n=0;n<10;n++)g.sample(70);
 assert.equal(g.level,'balanced');
 assert.equal(g.telemetry().pixelScale,heldScale);
 g.select('high');
 assert.equal(g.ratio(430,932,3),1.75);
 for(let n=0;n<620;n++)g.sample(50);
 assert.equal(g.level,'high');
 assert.equal(g.ratio(430,932,3),1.75);
 g.select('auto');
 assert.ok(g.ratio(430,932,3)<1.75)
});
test('desktop Auto scales down from the cap on a high density display',()=>{
 const g=graphicsSettings({getItem:()=>null},false);
 for(let n=0;n<52;n++)g.sample(50);
 assert.equal(g.ratio(420,900,3),1.75*.88)
});
test('desktop Auto recognises regular missed refreshes, while a steady 30 Hz holds detail',()=>{
 const g=graphicsSettings({getItem:()=>null},false);
 for(let i=0;i<900;i++)g.sample(1000/30);
 assert.equal(g.level,'high');
 g.reset();
 for(let i=0;i<120;i++)g.sample(i%3?1000/60:1000/30);
 assert.equal(g.level,'balanced');
 for(let i=0;i<600;i++)g.sample(1000/30);
 assert.equal(g.level,'balanced')
});

test('phone Auto responds to sustained overload before the first flight',()=>{
 for(const ms of [35,36,38,40,50,1000/15,100,200]){
   const g=graphicsSettings({getItem:()=>null},false,true);
   const changes=[];
   for(let i=0;i<240;i++){
     if(g.sample(ms))changes.push([(i+1)*ms,g.level,g.telemetry().pixelScale])
   }
   assert.ok(changes.length>=2&&changes.length<=6,'expected quantized steps for '+ms+' ms');
   assert.ok(changes[0][0]>=1800&&changes[0][0]<=Math.max(2000,20*ms),'first step timing for '+ms+' ms');
   assert.equal(g.level,'performance');
   assert.ok(g.telemetry().pixelScale<=.68)
 }
});

test('mid-session 60 to 30 Hz switch holds pixelScale without false downgrade and still catches real overload',()=>{
 // Test both exact 30 Hz and realistic +/-0.8 ms cadence jitter after 60 Hz warmup.
 for(const jitter of [0,0.8]){
   const gov=createGovernor(true);
   for(let i=0;i<150;i++)assert.equal(gov.sample(1000/60),false);
   assert.equal(gov.scale,1);
   assert.equal(gov.level,'high');
   for(let i=0;i<300;i++){
     const dt=1000/30+(jitter?((i%3)-1)*jitter:0);
     assert.equal(gov.sample(dt),false,'unexpected resize at 30 Hz frame '+i);
   }
   assert.equal(gov.scale,1);
   assert.equal(gov.level,'high');
   assert.equal(gov.metrics.burstCount,0);
   // Returning to 60 Hz must also stay clean without spurious downgrades.
   for(let i=0;i<120;i++)assert.equal(gov.sample(1000/60),false,'unexpected resize on 30 to 60 Hz return '+i);
   assert.equal(gov.scale,1);
   // Switching back to 30 Hz and then encountering real 45 ms overload must downgrade cleanly.
   for(let i=0;i<90;i++)assert.equal(gov.sample(1000/30),false);
   let dropped=false;
   for(let i=0;i<120;i++)if(gov.sample(45)){dropped=true;break}
   assert.equal(dropped,true,'real 45 ms overload after steady 30 Hz must still downgrade');
   assert.ok(gov.scale<1)
 }
});

test('burst detector responds to intermittent 42 ms bursts within 2000 ms, respects down-cooldown and recovers after 6000 ms',()=>{
 const gov=createGovernor(true);
 let elapsed=0,firstDropAt=-1,drops=0;
 // Every 4th frame stalls at 42 ms while other frames run at 16.67 ms.
 for(let i=0;i<160;i++){
   const dt=i%4===3?42:1000/60;
   elapsed+=dt;
   if(gov.sample(dt)){
     drops++;
     if(firstDropAt<0)firstDropAt=elapsed
   }
   if(firstDropAt>0&&elapsed-firstDropAt>=1600)break
 }
 assert.ok(firstDropAt>0&&firstDropAt<=2000,'expected burst response <= 2000 ms, got '+firstDropAt);
 assert.equal(drops,1,'down-cooldown prevents thrash within 1800 ms');
 assert.equal(gov.metrics.burstCount,1);
 const droppedScale=gov.scale;
 assert.ok(droppedScale<1&&droppedScale>=.64);

 // Clean 60 fps frames: must hold at least 6000 ms from the drop before stepping up +0.04,
 // and must never spuriously step down on clean 16.67 ms frames.
 let sinceDrop=elapsed-firstDropAt,steppedUpAt=-1;
 for(let i=0;i<420;i++){
   const dt=1000/60;
   sinceDrop+=dt;
   if(gov.sample(dt)){
     assert.ok(gov.scale>droppedScale,'clean frames must step up, not down');
     steppedUpAt=sinceDrop;
     break
   }
 }
 assert.ok(steppedUpAt>=5990,'must wait 6000 ms since drop before step-up, got '+steppedUpAt);
 assert.ok(Math.abs(gov.scale-(droppedScale+.04))<1e-6)
});

test('observeMemory high pressure clamps touch Auto without overriding manual Crisp or storage',()=>{
 let saved;
 const storage={getItem:()=>saved,setItem:(_,v)=>saved=v};
 const g=graphicsSettings(storage,false,true);
 assert.equal(g.observeMemory({textures:80,geometries:100}),false);
 assert.equal(g.telemetry().memoryPressure,'elevated');
 assert.equal(g.budget().pixelScale,1);

 // High texture pressure immediately clamps pixelScale <= 0.76 and reflection/particle <= 0.35.
 assert.equal(g.observeMemory({textures:110,geometries:100}),true);
 const b=g.budget();
 assert.ok(b.pixelScale<=.76);
 assert.ok(b.reflectionScale<=.35);
 assert.ok(b.particleScale<=.35);
 assert.equal(g.telemetry().memoryPressure,'high');
 assert.equal(saved,undefined);

 // Manual Crisp ('high') is never clamped by memory pressure.
 g.select('high');
 assert.equal(g.observeMemory({textures:140,geometries:320,jsHeapMiB:260}),false);
 assert.equal(g.budget().pixelScale,1);
 assert.equal(g.budget().reflectionScale,1);
 assert.equal(g.budget().particleScale,1);
 assert.equal(g.telemetry().memoryPressure,'high')
});

test('telemetry() returns finite deterministic fields and budget() reuses one object',()=>{
 const g=graphicsSettings({getItem:()=>null},false,true);
 const b1=g.budget();
 for(let i=0;i<70;i++)g.sample(16.67);
 const b2=g.budget();
 assert.equal(b1,b2,'budget() reuses mutable object without per-frame allocations');
 const t=g.telemetry();
 for(const k of ['emaMs','p75Ms','burstCount','droppedFrames','pixelScale','particleScale','reflectionScale']){
   assert.equal(typeof t[k],'number',k);
   assert.ok(Number.isFinite(t[k]),k+' finite')
 }
 assert.equal(t.mode,'auto');
 assert.equal(t.tier,'high');
 assert.equal(t.memoryPressure,'normal')
});

test('mirrorFrame optional cadenceScale throttles reflection frequency and clamps at 4 Hz',()=>{
 const eye=new T.PerspectiveCamera(68,.46,.04,500);
 eye.position.set(0,1.72,0);eye.updateMatrixWorld();
 const countAt=scale=>{
   const frame=mirrorFrame(T,15,1.1);
   let n=0;
   for(let i=0;i<120;i++)if(frame(eye,i/60,0,scale))n++;
   return n
 };
 assert.equal(countAt(undefined),30);
 assert.equal(countAt(1),30);
 assert.equal(countAt(.4),12);
 // Floor clamp at 4 Hz over 2 seconds = 8 refreshes
 assert.equal(countAt(.1),8)
});
test('short stalls, pauses and resizes cannot add up to a phone quality cut',()=>{
 const g=graphicsSettings({getItem:()=>null},false,true);
 for(let k=0;k<6;k++){
   for(let i=0;i<30;i++)g.sample(50);
   g.reset()
 }
 g.sample(8000);
 for(let i=0;i<900;i++)g.sample(i===21?66:1000/30);
 assert.equal(g.level,'high')
});
test('desktop Auto ignores pre-pause debt and holds a recovered 30 Hz instead of increasing load',()=>{
 const g=graphicsSettings({getItem:()=>null},false);
 for(let i=0;i<24;i++)g.sample(100);
 g.reset();
 for(let i=0;i<155;i++)g.sample(1000/60);
 assert.equal(g.ratio(1280,720,1),1);
 for(let i=0;i<90;i++)g.sample(36);
 const lower=g.ratio(1280,720,1);
 assert.ok(lower<1);
 for(let i=0;i<600;i++)g.sample(1000/30);
 assert.equal(g.ratio(1280,720,1),lower);
 for(let i=0;i<35;i++)g.sample(300);
 assert.equal(g.level,'performance')
});
test('auto racing reduces actual render size even on a low density laptop',()=>{
 const g=graphicsSettings({getItem:()=>null},false);
 g.circuit(true);
 for(const expected of ['high','balanced','performance']){
   assert.equal(g.level,expected);
   const scale=g.ratio(1280,720,1);
   assert.ok(Math.abs(scale-({high:1,balanced:.86,performance:.66})[expected])<1e-6);
   for(let i=0;i<41;i++)g.sample(50)
 }
 g.circuit(false);
 assert.equal(g.ratio(1280,720,1),1)
});

test('disposeScene releases geometries, custom depth materials, uniform texture arrays, skeletons, backgrounds and non-shared canvases',()=>{
 const scene=new T.Scene();
 const disposed=[];
 const track=(obj,label)=>{
   const prev=obj.dispose?.bind(obj);
   obj.dispose=()=>{disposed.push(label);prev?.()};
   return obj
 };
 const bgTex=track(new T.Texture(),'bg');
 const envTex=track(new T.Texture(),'env');
 scene.background=bgTex;scene.environment=envTex;

 const geo=track(new T.BoxGeometry(),'geo');
 const mapTex=track(new T.Texture(),'map');
 const uTexA=track(new T.Texture(),'uA'),uTexB=track(new T.Texture(),'uB');
 const canvasOwned={tagName:'CANVAS',width:256,height:256};
 const canvasShared={tagName:'CANVAS',width:128,height:128};
 const ownedTex=track(new T.CanvasTexture(canvasOwned),'ownedCanvas');
 const sharedTex=track(new T.CanvasTexture(canvasShared),'sharedCanvas');
 sharedTex.userData.sharedCanvas=true;
 const depthTex=track(new T.Texture(),'depthTex');
 const mat=track(new T.ShaderMaterial({uniforms:{single:{value:ownedTex},arr:{value:[uTexA,uTexB]},shared:{value:sharedTex}}}),'mat');
 mat.map=mapTex;
 const depthMat=track(new T.MeshDepthMaterial({map:depthTex}),'depthMat');
 const distMat=track(new T.MeshDistanceMaterial(),'distMat');
 const overrideMat=track(new T.MeshBasicMaterial(),'overrideMat');
 scene.overrideMaterial=overrideMat;
 const mesh=new T.Mesh(geo,mat);
 mesh.customDepthMaterial=depthMat;
 mesh.customDistanceMaterial=distMat;

 const reflDepthTex=track(new T.Texture(),'reflDepthTex');
 const reflRt=track({depthTexture:reflDepthTex,dispose(){}},'reflRt');
 const reflMat=track(new T.ShaderMaterial(),'reflMat');
 const reflector=new T.Mesh(track(new T.PlaneGeometry(),'reflGeo'),reflMat);
 reflector.isReflector=true;
 reflector.getRenderTarget=()=>reflRt;
 reflector.dispose=()=>{disposed.push('reflector')};

 const skeleton={dispose(){disposed.push('skeleton')}};
 const skinned=new T.SkinnedMesh(geo,mat);
 skinned.skeleton=skeleton;

 const sun=new T.DirectionalLight();
 track(sun.shadow,'shadow');
 scene.add(mesh,skinned,sun,reflector);

 let listsCleared=0;
 const renderer={renderLists:{dispose(){listsCleared++}}};
 const cleanup=disposeScene(scene,renderer);
 cleanup();
 // Double call is a safe no-op.
 cleanup();

 for(const key of ['bg','env','geo','map','uA','uB','ownedCanvas','sharedCanvas','depthTex','mat','depthMat','distMat','overrideMat','reflGeo','reflMat','reflRt','reflDepthTex','reflector','skeleton','shadow']){
   assert.equal(disposed.filter(k=>k===key).length,1,'expected one dispose for '+key)
 }
 assert.equal(canvasOwned.width,0);assert.equal(canvasOwned.height,0);
 assert.equal(canvasShared.width,128);assert.equal(canvasShared.height,128);
 assert.equal(scene.children.length,0);
 assert.equal(listsCleared,1)
});

test('contextRecovery handles WebGL context loss, restore, failure fallback and listener cleanup',()=>{
 const canvas=new EventTarget();
 const log=[];
 let shouldFail=false;
 const guard=contextRecovery(canvas,{
   onLost(){log.push('lost')},
   onRestore(){
     log.push('restore');
     if(shouldFail)throw Error('gpu unavailable')
   },
   onRestoreFailed(err){log.push('failed:'+err.message)}
 });
 assert.equal(guard.lost,false);
 let prevented=0;
 const lostEvent=new Event('webglcontextlost');
 lostEvent.preventDefault=()=>{prevented++};
 canvas.dispatchEvent(lostEvent);
 // Duplicate lost event while already lost still calls preventDefault but does not re-run onLost.
 canvas.dispatchEvent(lostEvent);
 assert.equal(prevented,2);
 assert.equal(guard.lost,true);
 assert.deepEqual(log,['lost']);

 canvas.dispatchEvent(new Event('webglcontextrestored'));
 assert.equal(guard.lost,false);
 assert.deepEqual(log,['lost','restore']);

 // Failed restore keeps lost === true and notifies onRestoreFailed.
 shouldFail=true;
 canvas.dispatchEvent(lostEvent);
 canvas.dispatchEvent(new Event('webglcontextrestored'));
 assert.equal(guard.lost,true);
 assert.deepEqual(log,['lost','restore','lost','restore','failed:gpu unavailable']);

 // Disposal detaches listeners cleanly.
 guard.dispose();
 canvas.dispatchEvent(new Event('webglcontextrestored'));
 assert.equal(log.length,5)
});
