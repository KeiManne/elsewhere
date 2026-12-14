// Test flight controls with the terrain and the actual station radius.
import * as T from 'three';
import {flight} from './flight.js';
import {height} from './terrain.js';
import {stationSite,surfaceSun,orbitalSun} from './sky.js';
import assert from 'node:assert/strict';
const item={firstChild:{},setAttribute(){},classList:{add(){},remove(){}},textContent:'',style:{},dataset:{},querySelector(){return {...this}},insertBefore(){},appendChild(){},remove(){},focus(){}};
globalThis.document={createElement:()=>({...item})};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,16/9,.046,14500);
scene.fog=new T.FogExp2(0xc18e68,.0063);
scene.add(new T.HemisphereLight(0xffe1d4,0xe58874,1.58));
const homeLight=new T.Vector3(...surfaceSun).normalize(),spaceLight=new T.Vector3(...orbitalSun).normalize();
const lightAxis={value:homeLight.clone()};
const sky=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms:{lightAxis,ascent:{value:0},twilight:{value:0}}}));
const area={loadLunarAtlas(){},sun:new T.DirectionalLight(),station:new T.Group(),sky,space:{value:0},ground:height,press(){},update(){}};
const ship={root:new T.Group(),update(){}};ship.root.add(new T.Group());
scene.add(sky,ship.root,area.sun,area.station);
let arrived=false;
const api={root:item,hud:item,icons:{},mobile:()=>false,motion:{amount:1,speed:1,impacts:1},markers:{},beep(){},note(){},discardNext(){},vehicle(){},has:()=>true,prompt(){},foley(){},discover(){arrived=true}};
const player=new T.Vector3(),air=flight(T,scene,camera,api,area,ship,player,()=>{});
const input={x:0,z:0,jump:false,crouch:false,boost:false,lookX:0,lookY:0},last=new T.Quaternion(),oldPos=new T.Vector3();
let routes=0,gap=1e4,spin=0,jump=0,t=0,worst;
function tick(){
 last.copy(camera.quaternion);oldPos.copy(air.position);
 air.update(1/60,t+=1/60,input);
 const q=camera.quaternion.angleTo(last)*180/Math.PI;
 assert.ok(Number.isFinite(q),'invalid camera');
 assert.ok(Math.abs(lightAxis.value.lengthSq()-1)<1e-6,'invalid solar direction');
 if(area.space.value===1)assert.ok(lightAxis.value.distanceTo(spaceLight)<1e-6,'orbital sunlight');
 if(!air.active)return;
 if(q>spin){spin=q;worst=[routes,air.position.toArray(),player.toArray(),t]}
 jump=Math.max(jump,air.position.distanceTo(oldPos));
 gap=Math.min(gap,air.position.distanceTo(stationSite)-stationSite.airspace)
}
const rows=[-260,-195,-130,-65,0,65,130,195,260];
for(const x of rows)for(const z of rows)for(const boost of [true,false])for(const target of [0,1]){
 player.set(x,height(x,z),z);input.boost=boost;arrived=false;
 air.begin(0,target);camera.quaternion.identity();
 for(let i=0;i<2600&&!arrived;i++)tick();
 assert.ok(arrived,'unreachable moon '+JSON.stringify({x,z,boost,target}));
 for(let i=0;i<90;i++)tick();
 air.target(2);
 for(let i=0;i<3000&&air.active;i++)tick();
 assert.ok(!air.active,'cannot return '+JSON.stringify({x,z,boost,target}));
 assert.ok(lightAxis.value.distanceTo(homeLight)<1e-6,'sun direction after return');
 routes++
}
assert.equal(routes,324);
assert.ok(gap>0,'autopilot entered the patrol radius');
assert.ok(spin<3,'camera swung at '+JSON.stringify(worst));
assert.ok(jump<11,'one step travelled more than 11 metres');
// Walkers launch from the same lunar pad, but their home positions differ.
// Switching from the tangent plane to world space is not a simulation step.
let launches=0;
for(const x of rows)for(const z of rows)for(const boost of [true,false]){
 player.set(x,height(x,z),z);input.boost=boost;arrived=false;
 air.begin(0);
 for(let i=0;i<2600&&!arrived;i++)tick();
 assert.ok(arrived);
 air.park();air.departAlba();
 air.update(1/60,t+=1/60,input);
 assert.equal(air.targetIndex,2);
 for(let n=0;n<3000&&air.active;n++)tick();
 assert.ok(!air.active&&air.position.distanceTo(player)<.001,'wrong home pad '+[x,z,boost]);
 launches++
}
assert.equal(launches,162);
assert.ok(gap>0&&jump<11&&spin<3,'unsafe departure '+[gap,jump,spin]);
console.log({routes,launches,minimumClearance:gap,maxTurn:spin,maxTravel:jump});

// Looking through the stern camera must not move the convoy or repeat its call.
input.boost=false;
function crossing(rear){
 let calls=0;
 api.foley=kind=>{if(kind==='postRun')calls++};
 player.set(-138.5,height(-138.5,115.4),115.4);
 air.begin(.19);camera.quaternion.identity();
 const samples=[];
 for(let i=0;i<800;i++){
   if(rear&&(i===480||i===694))air.command('view');
   tick();
   samples.push(air.position.x,air.position.y,air.position.z,area.sun.intensity)
 }
 air.finish();
 assert.equal(calls,1,'one transponder per crossing');
 return samples
}
assert.deepEqual(crossing(true),crossing(false));
