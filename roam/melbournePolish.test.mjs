import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {advance,arrival,departing,platform,sprintToward} from './tramLine.js';
import {courtesyDing} from './tramBell.js';
import {boarding} from './boarding.js';
import {tramRide} from './tramRide.js';
import {lanternSwing,redGate} from './redGate.js';
import {clockAngles,dial,station} from './flinders.js';
import {townHall} from './townHall.js';
import recordings from './voices/lines.json' with {type:'json'};

const {outputFiles:bundled}=buildSync({
 stdin:{contents:"export {trams} from './tram.js';export {avenue} from './flindersTraffic.js';",resolveDir:import.meta.dirname},
 bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}
});
const {trams,avenue}=await import('data:text/javascript;base64,'+Buffer.from(bundled[0].contents).toString('base64'));

function withMockCanvas(fn){
 const saved=globalThis.document;
 const noop=()=>{};
 const ctx=()=>({
   save:noop,restore:noop,translate:noop,scale:noop,rotate:noop,setTransform:noop,
   fillRect:noop,strokeRect:noop,clearRect:noop,fillText:noop,beginPath:noop,
   closePath:noop,moveTo:noop,lineTo:noop,arc:noop,fill:noop,stroke:noop,
   createRadialGradient:()=>({addColorStop:noop})
 });
 globalThis.document={createElement:()=>({width:0,height:0,style:{},remove:noop,getContext:ctx})};
 try{return fn()}finally{if(saved)globalThis.document=saved;else delete globalThis.document}
}

test('sprinting toward closing tram doors holds them open with a friendly double ding and driver lean/wave',()=>{
 for(const s of [-1,1]){
   const car=departing(s);
   const stop=platform(1,s);
   car.at=1;car.z=stop;car.speed=0;car.wait=.55;car.open=.55;
   const p={x:car.x+s*4.2,y:10.7,z:stop-s*9.5};
   const dx=car.x+s*1.27-p.x,dz=car.z-p.z,len=Math.hypot(dx,dz);
   const feet={speed:8.6,dx:dx/len*8.6,dz:dz/len*8.6};
   assert.equal(sprintToward(car,p,feet),true);
   let dings=0;
   const dt=1/60;
   advance(car,dt,p,false,feet,false);
   assert.ok(car.held&&car.hold>2.4,'doors should hold an extra beat');
   assert.equal(car.ringing,true,'first friendly bell ding fires immediately');
   assert.ok(car.courtesy>0,'second courtesy ding is queued');
   assert.ok(car.wave>1.8,'driver starts a subtle wave');
   dings++;car.ringing=false;
   let maxOpen=car.open,maxLean=0,maxPalm=0;
   for(let i=0;i<220;i++){
     advance(car,dt,p,false,feet,false);
     courtesyDing(car,dt);
     if(car.ringing){dings++;car.ringing=false}
     maxOpen=Math.max(maxOpen,car.open);
     maxLean=Math.max(maxLean,car.lean);
     maxPalm=Math.max(maxPalm,car.palm);
     if(i===25)assert.equal(arrival(car,1),'Doors open');
     if(car.at!==1)break
   }
   assert.ok(maxOpen>.98,'closing doors reopen fully');
   assert.ok(maxLean>.6,'driver leans subtly toward the kerb window');
   assert.ok(maxPalm>.5,'driver gives a friendly wave');
   assert.equal(dings,3,'initial ding, courtesy follow-up ding, and departure ding');
   assert.equal(car.at,1-s,'tram eventually departs after the extra beat');
   assert.equal(car.hold,0);
   assert.equal(car.held,false)
 }
});

test('reduced motion still holds the doors and rings the bell without driver lean or wave motion',()=>{
 const car=departing(-1);
 const stop=platform(0,-1);
 car.at=0;car.z=stop;car.speed=0;car.wait=.5;car.open=.44;
 const p={x:-5.5,y:10.7,z:stop+8.5};
 const dx=car.x-1.27-p.x,dz=car.z-p.z,len=Math.hypot(dx,dz);
 const feet={speed:8.4,dx:dx/len*8.4,dz:dz/len*8.4};
 advance(car,1/60,p,false,feet,true);
 assert.ok(car.hold>2.4&&car.held);
 assert.equal(car.open,1,'reduced motion snaps doors open cleanly');
 assert.equal(car.ringing,true);
 assert.equal(car.wave,0);
 assert.equal(car.lean,0);
 assert.equal(car.palm,0);
 car.ringing=false;
 let secondDing=false;
 for(let i=0;i<30;i++){
   advance(car,1/60,p,false,feet,true);
   if(courtesyDing(car,1/60))secondDing=true;
   assert.equal(car.lean,0);
   assert.equal(car.palm,0)
 }
 assert.equal(secondDing,true)
});

test('non-sprint walking, sprinting away, distant runners, river-level runners, and riders do not trigger door hold',()=>{
 const stop=platform(0,-1);
 const makeCar=()=>Object.assign(departing(-1),{at:0,z:stop,speed:0,wait:.55,open:.55});
 const pNear={x:-4.4,y:10.7,z:stop+8};
 // Normal walk (5.25 m/s) should not trigger.
 let car=makeCar();
 advance(car,1/60,pNear,false,{speed:5.25,dx:0,dz:-5.25},false);
 assert.equal(car.hold,0);assert.equal(car.held,false);
 // Sprinting away from the tram should not trigger.
 car=makeCar();
 advance(car,1/60,pNear,false,{speed:8.8,dx:0,dz:8.8},false);
 assert.equal(car.hold,0);
 // Sprinting more than 14.5 m away should not trigger.
 car=makeCar();
 advance(car,1/60,{x:-4.4,y:10.7,z:stop+18},false,{speed:8.8,dx:0,dz:-8.8},false);
 assert.equal(car.hold,0);
 // Sprinting down on the riverside quay below Princes Bridge should not trigger.
 car=makeCar();
 advance(car,1/60,{x:-4.4,y:2.56,z:stop+8},false,{speed:8.8,dx:0,dz:-8.8},false);
 assert.equal(car.hold,0);
 // Already riding the tram should not trigger.
 car=makeCar();
 advance(car,1/60,pNear,true,{speed:8.8,dx:0,dz:-8.8},false);
 assert.equal(car.hold,0)
});

test('boarding a held tram keeps passengers steady and lets the sprinter step straight aboard',()=>{
 withMockCanvas(()=>{
   const car=departing(-1),stop=platform(0,-1);
   car.at=0;car.z=stop;car.speed=0;car.wait=.55;car.open=.55;
   const place=()=>({x:0,z:0,yaw:0});
   const rider=place(),queue=[place(),place(),place()];
   const move=boarding(car,rider,queue);
   move(0);
   const p={x:-4.29,y:10.706,z:stop+6,set(x,y,z){Object.assign(this,{x,y,z})}};
   const feet={speed:8.5,dx:0,dz:-8.5};
   advance(car,1/60,p,false,feet,false);
   move(1/60);
   assert.ok(car.hold>2.4);
   // Boarding NPC should never walk backwards during a door hold.
   const xBefore=queue[0].x;
   for(let i=0;i<30;i++){advance(car,1/60,p,false,feet,false);move(1/60)}
   assert.ok(Math.abs(queue[0].x-xBefore)<.05);
   // Reach the platform and press Use to board the held tram seamlessly.
   p.z=stop;
   const flags=new Set();flags.remove=n=>flags.delete(n);
   const api={reduced:false,motion:{amount:1},hud:{append(){},classList:flags},storage:{getItem(){}},
     clear(){},note(){},speak(_,text){assert.ok(recordings[text],text)}};
   const ride=tramRide(api,{fleet:[car,departing(1)]},p);
   ride.use();
   assert.equal(ride.car,car);
   assert.ok(car.hold>=3,'boarding tops up hold time so doors stay open through step-in');
   for(let i=0;i<140;i++){
     advance(car,1/60,p,true,null,false);
     ride.update(1/60,i/60,{lookX:0,lookY:0})
   }
   assert.ok(car.z===stop||car.at===1);
   ride.dispose()
 })
});

test('Red Gate lanterns sway in staggered breeze phases and stay still in reduced motion',()=>{
 assert.deepEqual(lanternSwing(4.2,0,true),[0,0]);
 const a=lanternSwing(2.3,0,false),b=lanternSwing(2.3,3,false);
 assert.ok(Math.abs(a[0])+Math.abs(a[1])>.005);
 assert.notDeepEqual(a,b);
 withMockCanvas(()=>{
   const scene=new T.Scene(),mat=new T.MeshBasicMaterial();
   const sway=redGate(T,scene,mat);
   const instanced=scene.children.find(o=>o.isInstancedMesh);
   assert.ok(instanced&&instanced.count===7);
   assert.equal(instanced.castShadow,false);
   const m0=new T.Matrix4(),m1=new T.Matrix4();
   instanced.getMatrixAt(0,m0);
   sway(1.7,{x:21,z:-794},false);
   instanced.getMatrixAt(0,m1);
   assert.notDeepEqual(Array.from(m0.elements),Array.from(m1.elements));
   sway(1.7,{x:21,z:-794},true);
   instanced.getMatrixAt(0,m1);
   assert.deepEqual(Array.from(m0.elements),Array.from(m1.elements))
 })
});

test('Flinders Street clocks keep accurate fractional hand angles and preserve live canvas textures',()=>{
 const a=clockAngles(18,22,30);
 assert.ok(Math.abs(a.second-Math.PI)<1e-6);
 assert.ok(Math.abs(a.minute-22.5/60*2*Math.PI)<1e-6);
 assert.ok(Math.abs(a.hour-(6+22.5/60)/12*2*Math.PI)<1e-6);
 withMockCanvas(()=>{
   const scene=new T.Scene();scene.userData.touchAuto=true;
   const mat=new T.MeshBasicMaterial(),panes=new T.MeshBasicMaterial();
   const gen=station(T,scene,mat,panes);
   let step=gen.next();while(!step.done)step=gen.next();
   const tick=step.value;
   assert.equal(typeof tick,'function');
   const kept=scene.children.filter(o=>o.material?.map?.userData?.keepCanvas);
   assert.ok(kept.length>=2,'live clocks mark keepCanvas=true so cityLight does not clear them');
   // Both faces of the Elizabeth Street tower share one CanvasTexture.
   const towerFaces=scene.children.filter(o=>Math.abs(o.position.x+220.38)<6&&o.material?.map);
   assert.equal(towerFaces.length,2);
   assert.equal(towerFaces[0].material,towerFaces[1].material);
   tick(15,{x:-33,z:-188},false);
   tick(75,{x:-33,z:-188},true);
   // Verify dial accepts optional second hand cleanly.
   const ctx=globalThis.document.createElement().getContext();
   dial(ctx,128,18,22,true,45)
 })
});

test('Melbourne mobile mode shares geometries, Town Hall clock textures, and trims shadow casters',()=>{
 withMockCanvas(()=>{
   const scene=new T.Scene();scene.userData.touchAuto=true;
   const ink=new T.MeshBasicMaterial();
   const {fleet}=trams(T,scene,{},ink,false);
   const straps=fleet.map(c=>c.rig.children.find(o=>o.isInstancedMesh));
   assert.equal(straps[0].geometry,straps[1].geometry,'both trams share one strap BufferGeometry');
   const trucks=fleet.map(c=>c.frame.children[1]);
   assert.ok(trucks.every(t=>!t.castShadow),'tram wheel bogies skip shadow pass on mobile');
   // Traffic signals share 3 lens geometries across all 4 poles (12 lenses).
   const trafficScene=new T.Scene();
   avenue(T,trafficScene,ink,{});
   const lenses=trafficScene.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.material===ink&&!o.castShadow);
   assert.equal(lenses.length,12);
   assert.equal(new Set(lenses.map(o=>o.geometry)).size,3);
   // Town Hall shares one clock texture across all 4 turret faces and drops turret shadows on mobile.
   const hallScene=new T.Scene();hallScene.userData.touchAuto=true;
   const gen=townHall(T,hallScene,ink);
   while(!gen.next().done){}
   const clocks=hallScene.children.filter(o=>o.isMesh&&o.material?.map&&Math.abs(o.position.y-(10.5+23.167))<.1);
   assert.equal(clocks.length,4);
   assert.equal(new Set(clocks.map(o=>o.material.map)).size,1);
   const nonShadowMasonry=hallScene.children.filter(o=>o.isMesh&&o.material===ink&&!o.castShadow);
   assert.equal(nonShadowMasonry.length,1)
 })
});
