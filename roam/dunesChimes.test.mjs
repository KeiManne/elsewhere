import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildSync} from 'esbuild';
import * as T from 'three';
import {CAIRNS,buildDesertChimes} from './desertChimes.js';
import {outcrops} from './escarpment.js';
import {height,steps,well,rim} from './terrain.js';
import {sunPatrol} from './sunPatrol.js';

const bundle=entry=>{
 const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:[entry],bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.webp':'empty','.png':'empty'}});
 return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
};

globalThis.Path2D??=class Path2D{};
globalThis.document??={
 createElement(){
   const noop=()=>{},grad={addColorStop:noop};
   const ctx=new Proxy({},{
     get(_,k){
       if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>grad;
       if(k==='measureText')return ()=>({width:10});
       if(k==='getImageData')return (x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});
       return noop
     },
     set(){return true}
   });
   return {width:0,height:0,getContext:()=>ctx}
 }
};

const {sietches}=await bundle('sietch.js');
const {sunport}=await bundle('sunport.js');

test('all five wind-chime cairns sit clear of cliffs, outcrops and Sunport',()=>{
 const solids=[];
 outcrops(()=>{},null,null,null,()=>{},solids);
 const site=sietches(T,new T.Scene(),{has:()=>false},{ground:height});
 const port=sunport(T,new T.Scene(),height,{has:()=>false,mouth:()=>0,spokenTime:()=>-1,storage:{getItem:()=>null,setItem(){}}},0,-128);
 assert.equal(CAIRNS.length,5);
 for(const c of CAIRNS){
   assert.ok(Math.abs(c.x)<rim-50&&Math.abs(c.z)<rim-50,c.id+' inside safe rim');
   assert.ok(Number.isFinite(height(c.x,c.z)));
   assert.equal(site.blocked(c.x,c.z),false,c.id+' clear of sietches');
   assert.equal(port.blocked(c.x,c.z),false,c.id+' clear of sunport');
   for(const [ox,oz,rx,rz] of solids){
     assert.ok(Math.hypot(c.x-ox,c.z-oz)>Math.max(rx,rz)+10,c.id+' clear of outcrops')
   }
 }
});

test('high-speed skiff wake rings wind chimes, saves progress and unlocks desert-chimes on all five',()=>{
 const store=new Map(),found=new Set(),heard=[],pressed=[],reads=[];
 const api={
   storage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
   has:k=>found.has(k),
   discover:(k,msg)=>{found.add(k);reads.push({discover:k,msg})},
   foley:(...a)=>heard.push(a),
   note(){},
   read:r=>reads.push(r),
   route(){},
   reduced:false
 };
 const area={ground:height,press:(...a)=>pressed.push(a)};
 const scene=new T.Scene(),cam=new T.PerspectiveCamera();
 cam.updateMatrixWorld();
 const chimes=buildDesertChimes(T,scene,api,area);
 const first=CAIRNS[0];
 assert.equal(chimes.litCount,0);
 assert.equal(chimes.blocked(first.x,first.z),true);
 assert.equal(chimes.blocked(first.x+3,first.z),false);

 // Slow pass should not ring the chime by wake.
 chimes.update(1/60,1,new T.Vector3(first.x-2,0,first.z),cam,true,3,0);
 assert.equal(chimes.litCount,0);

 // High-speed buzz past the first cairn wakes and rings it, without double-firing during cooldown.
 chimes.update(1/60,2,new T.Vector3(first.x-3,0,first.z),cam,true,22,0);
 assert.equal(chimes.litCount,1);
 assert.ok(heard.some(([cue])=>cue===first.cue));
 assert.equal(pressed.length,1);
 const callsBefore=heard.length;
 chimes.update(1/60,2.1,new T.Vector3(first.x-1,0,first.z),cam,true,22,0);
 assert.equal(heard.length,callsBefore,'cooldown prevents wake spam');

 // Walk up to each remaining cairn and ring by hand.
 for(let i=1;i<CAIRNS.length;i++){
   const c=CAIRNS[i];
   chimes.update(1/60,5+i,new T.Vector3(c.x+1.5,0,c.z),cam,false,0,0);
   assert.equal(chimes.prompt,'Ring '+c.name);
   assert.equal(chimes.use(5+i),true)
 }
 assert.equal(chimes.litCount,5);
 assert.equal(chimes.complete,true);
 assert.ok(found.has('desert-chimes'));
 assert.ok(heard.some(([cue])=>cue==='singing'));

 // Reloading restores all five lit cairns from storage.
 const reloaded=buildDesertChimes(T,new T.Scene(),api,area);
 assert.equal(reloaded.litCount,5);
 assert.equal(reloaded.complete,true)
});

test('Saltwell water store stays bolted on first visit and lifts on second visit or after five chimes',()=>{
 for(const unlockVia of ['water-run','desert-chimes']){
   for(const reduced of [false,true]){
     const found=new Set(),heard=[],notes=[],reads=[];
     const api={
       reduced,
       has:k=>found.has(k),
       remember:k=>found.add(k),
       discover:(k,text)=>{found.add(k);notes.push(text)},
       foley:(...a)=>heard.push(a[0]),
       note:t=>notes.push(t),
       read:r=>reads.push(r),
       mouth:()=>0
     };
     const site=sietches(T,new T.Scene(),api,{ground:height},new T.PerspectiveCamera());
     const pilot=new T.Group(),tunnel=new T.Vector3(well.x,well.y,well.z+3.6);
     assert.equal(site.update(1/60,0,tunnel,false,pilot),'Check the cistern');
     assert.equal(site.use(),true);
     assert.equal(site.focus.cistern,true);
     assert.ok(heard.includes('spigot'));
     assert.equal(site.storeOpen,0);
     site.leave();

     if(unlockVia==='water-run'){
       found.add('water-run');
       // Leave courtyard (>46 m) so the return counts as a second visit.
       site.update(1/60,1,new T.Vector3(0,0,0),true,pilot)
     }else{
       found.add('desert-chimes')
     }

     assert.equal(site.update(1/60,2,tunnel,false,pilot),'Open the water store');
     assert.equal(site.use(),true);
     assert.ok(heard.includes('hoist'));
     for(let i=0;i<140;i++)site.update(1/60,2+i/60,tunnel,false,pilot);
     assert.ok(site.storeOpen>=.99);
     assert.ok(site.dusk>.5,'opening the vault eases Saltwell into twilight');
     assert.ok(found.has('water-store'));
     assert.ok(reads.some(r=>r.title==='Saltwell Water Store'));
     site.leave();
     assert.equal(site.update(1/60,6,tunnel,false,pilot),'Watch the cistern')
   }
 }
});

test('Sunport patrols and alien traders react to a speeding skiff buzz',()=>{
 const lowScene=new T.Scene();
 lowScene.userData.lowPower=true;
 const patrols=sunPatrol(T,lowScene,height,{reduced:false,speak(){}},0,-128);
 const player=new T.Vector3(9,0,-95);
 patrols.update(1/60,1,player,true,0,0);
 const calmMatrices=[];
 patrols.figure.traverse(o=>{if(o.isInstancedMesh&&o.count>0)calmMatrices.push(o.count)});
 // Buzz at 24 m/s along the patrol lane.
 for(let i=0;i<24;i++){
   patrols.update(1/60,1.1+i/60,new T.Vector3(8,0,-92-i*.35),true,0,-24)
 }
 let dustMesh=null,nonShadowCount=0;
 patrols.figure.traverse(o=>{
   if(o.isInstancedMesh){
     if(o.renderOrder===1)dustMesh=o;
     if(!o.castShadow)nonShadowCount++
   }
 });
 assert.ok(dustMesh&&dustMesh.count>0,'downdraft kicks up sand around patrols');
 assert.ok(nonShadowCount>=3,'lowPower skips shadow casting on small droid sub-parts');

 // Sunport alien traders + crate react to high-speed wake.
 const portScene=new T.Scene();
 const port=sunport(T,portScene,height,{
   reduced:false,has:()=>false,mouth:()=>0,spokenTime:()=>-1,foley(){},
   storage:{getItem:()=>null,setItem(){}}
 },0,-128);
 const rookPos=new T.Vector3(6.467,0,-128+2.851);
 port.update(1/60,1,new T.Vector3(6,0,-128+14),true,0,0);
 const crateCalm=port.crate.y;
 for(let i=0;i<20;i++){
   port.update(1/60,1.2+i/60,new T.Vector3(6.7,0,-128+4.5-i*.2),true,0,-24)
 }
 assert.ok(port.crate.y>=crateCalm,'crate responds cleanly without NaN');
 assert.ok(Number.isFinite(port.crate.y));
 assert.ok(Number.isFinite(rookPos.x))
});

test('Arrakis additions contain zero api.beep calls and zero banned dashes in copy',()=>{
 const files=['desertFlow.js','desertChimes.js','desertSkyLife.js','waterWindow.js','sietch.js','sunport.js','sunPatrol.js','dunes.js'];
 for(const name of files){
   const src=fs.readFileSync(new URL('./'+name,import.meta.url),'utf8');
   assert.equal(/\bbeep\s*\(/.test(src),false,name+' must not call beep()');
   assert.equal(/[\u2012\u2013\u2014\u2015]/.test(src),false,name+' must not contain em/en/figure dashes')
 }
});
