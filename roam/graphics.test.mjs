import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monitor,presets,graphicsSettings,lens} from './graphics.js';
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
