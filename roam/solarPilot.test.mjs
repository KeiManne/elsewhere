import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ringCrossing} from './flyby.js';
import {findPlanet,solarPilot} from './solarPilot.js';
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
test('a late pull-out climbs continuously to orbit and releases the warning',()=>{
 for(const body of bodies){
   const start=body.index===sun?.056*body.r:13.2;
   const {pilot,p,f,up,tick}=approach(body.index,start,875);
   pilot.target(body.index);
   assert.equal(pilot.mode,'climb');
   const previous=p.clone();
   let steps=0;
   while(pilot.mode!=='orbit'&&steps++<240){
     tick();assert.equal(pilot.loss,'');assert.equal(pilot.warning,'');
     assert.ok(p.distanceTo(body.centre)>=previous.distanceTo(body.centre)-1e-7);
     assert.ok(p.distanceTo(previous)<.008*body.r,body.name+' skipped part of the climb');
     assert.ok(Math.abs(f.dot(up))<1e-7);
     assert.ok(Math.abs(f.length()-1)<1e-7);
     previous.copy(p)
   }
   assert.equal(pilot.mode,'orbit');
   assert.ok(Math.abs(p.distanceTo(body.centre)-inOrbit(body))<1e-6);
   assert.ok(Math.abs(pilot.speed-.134*inOrbit(body))<.01)
 }
});

test('you can take control during a rescue and change your destination',()=>{
 const {pilot,p,tick}=approach(sun,800,1000);
 pilot.target(sun);tick(18);
 assert.equal(pilot.mode,'climb');
 tick(1,{...idle,x:.7});
 assert.equal(pilot.locked,false);assert.equal(pilot.mode,'flight');
 assert.match(pilot.warning,/Solar heat/);
 const here=p.clone();pilot.target(earth);tick();
 assert.ok(p.distanceTo(here)<60);
 tick(1260);assert.equal(pilot.mode,'orbit');assert.equal(pilot.course,earth);
 assert.equal(pilot.loss,'')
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

test('flybys stay clear of the clouds, bank into the signal and level out on both sides',()=>{
 for(const id of [7,8,9,10])for(const hold of [0,620,1490,2303])for(const steer of [-1,0,1]){
   const {pilot,p,f,up,tick,sounds}=fly(id);
   tick(1270);assert.equal(pilot.mode,'orbit');
   tick(hold);sounds.length=0;pilot.startPass();
   const pass=pilot.pass,prev=f.clone(),sky=up.clone();
   let range=Infinity;
   const stick={...idle,x:steer,boost:steer>0,jump:steer<0};
   for(let i=0;i<1100&&pilot.pass;i++){
     tick(1,stick);
     assert.ok(p.distanceTo(bodies[id-earth].centre)>bodies[id-earth].r+13);
     assert.ok(Math.abs(f.dot(up))<.0001,'pilot axes');
     if(pilot.pass){
       assert.ok(f.angleTo(prev)<.036&&up.angleTo(sky)<.036,'turn limit');
       range=Math.min(range,pass.distance)
     }
     prev.copy(f);sky.copy(up)
   }
   assert.ok(pass.reached,id+' missed by '+range);
   assert.equal(pilot.loss,'');
   assert.equal(pilot.mode,'orbit');
   if(id===8)assert.ok(sounds.includes('ringIce'))
 }
});

test('an early pull-out cannot log a pass or strand the next course',()=>{
 for(const id of [7,8,9,10]){
   const {pilot,tick}=fly(id);
   tick(1270);pilot.startPass();
   const pass=pilot.pass;
   tick(90);pilot.target(id);tick(320);
   assert.equal(pilot.pass,null);
   assert.equal(pilot.mode,'orbit');assert.equal(pass.reached,false);
   pilot.startPass();tick(70);pilot.target(earth);tick(1270);
   assert.equal(pilot.mode,'orbit');assert.equal(pilot.course,earth)
 }
});

test('a single long step cannot skip the rings or hit the gaps',()=>{
 const b=bodies[8-earth],theta=b.tilt*Math.PI/180;
 const point=(r,h)=>b.centre.clone().add(new T.Vector3(Math.sin(theta)*h,Math.cos(theta)*h,r*b.r));
 for(const r of [1.5,1.79,1.95,2,2.19,2.7]){
   assert.equal(ringCrossing(b,point(r,380),point(r,-152)),[1.5,1.79,2].includes(r));
   assert.equal(ringCrossing(b,point(r,-254),point(r,-152)),false)
 }
});

test('a finger can select a distant planet, but never through a closer one',()=>{
 const eye=new T.Vector3(40,8,2),ahead=new T.Vector3(0,0,-1);
 const ball=(x,d,r)=>({centre:eye.clone().add(new T.Vector3(x,0,-d)),r});
 const large=ball(3,5400,1800),small=ball(1,306,6),behind=ball(0,-1,.9);
 const rim=ball(10.05,207,9),tiny=ball(200,30000,103);
 assert.equal(findPlanet([large,small],eye,ahead,.021),small);
 assert.equal(findPlanet([behind,small,large],eye,ahead,.021),small);
 assert.equal(findPlanet([behind,large,rim],eye,ahead,.021),large);
 assert.equal(findPlanet([behind],eye,ahead,.3),null);
 assert.equal(findPlanet([rim],eye,ahead,.002),null);
 assert.equal(findPlanet([tiny],eye,ahead,.004),tiny);
 assert.equal(findPlanet([tiny,rim],eye,ahead,.02),tiny);
 assert.equal(findPlanet([tiny],eye,ahead,.0023,tiny),tiny)
});
