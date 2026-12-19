import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {solarPilot} from './solarPilot.js';
import {neighbours,earth,sun,inOrbit} from './ephemeris.js';
import {sites,surveyTerrain} from './surveyTerrain.js';

const bodies=neighbours.map(b=>({...b,centre:new T.Vector3(b.x,b.y,b.z)}));
const idle={x:0,z:0,lookX:0,lookY:0,jump:false,crouch:false};
function fly(id,returning=false){
 const p=new T.Vector3(),f=p.clone(),up=p.clone(),sounds=[];
 const pilot=solarPilot(T,bodies,p,f,up,id,{foley:name=>sounds.push(name)},returning);
 const tick=(n=1,controls=idle)=>{
   for(let i=0;i<n&&!pilot.loss;i++)pilot.update(1/60,controls)
 };
 return {pilot,p,f,up,tick,sounds}
}

test('every pair of planets, the Moon and the Sun at both speeds, departing on either side',()=>{
 for(const boost of [true,false])for(const from of bodies)for(const to of bodies)for(const wait of [0,495]){
   const {pilot,p,f,up,tick}=fly(from.index);
   const run=b=>{
     const controls={...idle,boost};
     for(let i=0;i<1270&&pilot.mode!=='orbit'&&!pilot.loss;i++)tick(1,controls);
     assert.equal(pilot.loss,'');
     assert.equal(pilot.mode,'orbit',from.name+' to '+b.name);
     assert.equal(pilot.course,b.index);
     assert.ok(p.distanceTo(b.centre)>b.r);
     assert.ok(p.distanceTo(b.centre)<inOrbit(b)+Math.max(8,b.r*.04));
     assert.ok(Math.abs(f.dot(up))<.0001)
   };
   run(from);tick(wait,{...idle,boost});
   pilot.target(to.index);run(to)
 }
});

function approach(id,clearance,speed){
 const flight=fly(id);
 const {p,f,up,pilot}=flight;
 const b=bodies[id-earth];
 f.set(0,0,-1);up.set(0,1,0);
 p.copy(b.centre).addScaledVector(f,-(b.r+clearance));
 pilot.locked=false;pilot.speed=speed;
 return flight
}
test('manual approaches give a warning, a bounce, a gentle capture or a crash',()=>{
 for(const b of bodies.slice(0,-1)){
   const fast=approach(b.index,140,375);
   fast.tick();assert.match(fast.pilot.warning,/Impact/);fast.tick(60);
   assert.match(fast.pilot.loss,/Impact|Lost/);
   const slow=approach(b.index,13.1,16);
   slow.tick(1,{...idle,z:-1});
   assert.equal(slow.pilot.mode,'orbit');assert.equal(slow.pilot.locked,true);
   const bounce=approach(b.index,13.1,56);
   bounce.tick(1,{...idle,z:-1});
   assert.equal(bounce.pilot.loss,'');assert.equal(bounce.pilot.locked,false);
   assert.equal(bounce.sounds.filter(s=>s==='bodywork').length,1);
   assert.ok(bounce.f.z>.99)
 }
});
test('a high speed pass clips the lunar rim between frames',()=>{
 const {pilot,p,f,tick}=approach(5,0,26780);
 p.copy(bodies[1].centre);p.x+=bodies[1].r+8;p.z+=140;
 f.set(0,0,-1);tick();
 assert.equal(pilot.loss,'Impact on Moon');assert.ok(p.z>bodies[1].z)
});
test('a controlled solar approach lets you brake and pull away before the fatal layer',()=>{
 const danger=approach(sun,3000,780);
 danger.tick();assert.match(danger.pilot.warning,/Solar heat/);assert.ok(danger.pilot.heat>0);
 danger.tick(105,{...idle,z:-1});assert.ok(danger.pilot.speed<1);assert.equal(danger.pilot.loss,'');
 danger.pilot.target(earth);
 danger.tick(930);assert.equal(danger.pilot.mode,'orbit');assert.equal(danger.pilot.loss,'');
 const dive=approach(sun,2900,3300);
 dive.tick(360);assert.equal(dive.pilot.loss,'Burned up in the Sun')
});
test('return launch, manual steering and braking are reversible',()=>{
 const {pilot,p,up,f,tick}=fly(earth,true);
 assert.equal(pilot.mode,'orbit');tick(60,{...idle,x:1,z:1});
 assert.equal(pilot.locked,false);
 tick(60,{...idle,z:-1});assert.ok(pilot.speed<6);
 tick(136,{...idle,jump:true});
 assert.ok(Math.abs(f.dot(up))<1e-5);
 pilot.target(earth);tick(900);
 assert.equal(pilot.mode,'orbit');assert.ok(p.distanceTo(bodies[0].centre)>bodies[0].r)
});
test('all four flight pads and survey paths are continuous, with different gravity and terrain',()=>{
 for(const [key,site] of Object.entries(sites)){
   const {height,goal}=surveyTerrain(key);
   assert.ok(site.gravity>1&&site.gravity<10);
   assert.equal(Math.abs(height(.6,.8)),0);
   assert.equal(Math.abs(height(1,goal)),0);
   for(let z=0;z>goal;z-=.12)assert.ok(Math.abs(height(0,z)-height(0,z-.12))<.18,key);
   assert.notEqual(height(10,4),height(-10,4))
 }
})
