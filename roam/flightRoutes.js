// Test flight controls with the terrain and the actual station radius.
import * as T from 'three';
import {flight} from './flight.js';
import {height} from './terrain.js';
import {entry,lens,setback,lunarTurn} from './lunarTurn.js';
import {bodies,landingFrame,stationSite,surfaceSun,orbitalSun} from './sky.js';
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
let surfaceRequests=0;
area.station.userData.loadSurface=()=>surfaceRequests++;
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
 const before=surfaceRequests;
 air.begin(0,target);camera.quaternion.identity();
 assert.equal(surfaceRequests,before+1,'Queue the station surface on takeoff');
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
assert.ok(jump<=1580/60+.001,'one step travelled further than full boost');
// Walkers launch from the same lunar pad, but their home positions differ.
// Switching from the tangent plane to world space is not a simulation step.
let launches=0,transfer=false,call='',longest=0;
const frame=landingFrame(T),local=frame.axes.clone().transpose(),atlas=bodies[0];
const point=new T.Vector3(entry.x,entry.y,entry.z);
api.cross=(id,data)=>{assert.equal(id,'moon');assert(data.approach);transfer=true};
api.prompt=text=>{call=text};
for(const x of rows)for(const z of rows)for(const boost of [true,false]){
 player.set(x,height(x,z),z);input.boost=boost;arrived=false;
 air.begin(0);
 for(let i=0;i<2600&&!arrived;i++)tick();
 assert.ok(arrived);
 camera.aspect=boost?390/844:16/9;
 // Meet the landing slope from different parts of the orbit.
 for(let i=0;i<(launches*53)%1297;i++)tick();
 if(launches%3===0){
   air.command('use');assert.equal(call,'Pull up');
   const cancelAt=[4,44,124][launches/3%3];
   for(let i=0;i<cancelAt;i++)tick();
   air.command('view');air.command('use');assert.equal(call,'Land on Alba');
   for(let i=0;i<45;i++)tick();
   assert(!transfer)
 }
 api.motion.amount=launches%4===1?.4:1;
 if(launches%7===5){
   air.command('view');air.update(1/60,t+=1/60,input);
   const stern=camera.quaternion.clone();
   air.command('use');
   assert.ok(stern.angleTo(camera.quaternion)>3.13,'stay forward through the approach')
 }else air.command('use');
 assert.equal(call,'Pull up');
 let elapsed=0;
 while(!transfer&&elapsed++<510){
   tick();
   assert.ok(area.sun.target.position.distanceTo(air.position)<.0001,'light must follow the skiff');
   assert.ok(air.position.distanceTo(atlas)-atlas.r>80,'clipped lunar terrain')
 }
 assert(transfer,'the lunar approach timed out');transfer=false;
 assert(ship.root.position.clone().sub(frame.origin).applyMatrix3(local).distanceTo(point)<.00001,'entry position');
 const eye=camera.position.clone().sub(frame.origin).applyMatrix3(local);
 assert.ok(eye.distanceTo(point.clone().add(new T.Vector3(0,7.8,-setback(boost))))<.00001,'arrival camera');
 assert.ok(area.sun.intensity>4,'still in shadow at the pad');
 assert.equal(camera.fov,lens(boost,api.motion.amount));api.motion.amount=1;longest=Math.max(longest,elapsed);
 air.park();air.departAlba();
 air.update(1/60,t+=1/60,input);
 assert.equal(air.targetIndex,2);
 for(let n=0;n<3000&&air.active;n++)tick();
 assert.ok(!air.active&&air.position.distanceTo(player)<.001,'wrong home pad '+[x,z,boost]);
 launches++
}
assert.equal(launches,162);
assert.ok(gap>0&&jump<=1580/60+.001&&spin<3,'unsafe departure '+[gap,jump,spin]);
console.log({routes,launches,longest,minimumClearance:gap,maxTurn:spin,maxTravel:jump});

// The automatic route from Sirocco enters on the bright side. Set up a
// manual approach behind the moon to exercise the full eclipse.
air.begin(0);arrived=false;
for(let i=0;i<2600&&!arrived;i++)tick();
air.position.copy(atlas).addScaledVector(spaceLight,-atlas.r*1.17);
tick();assert.ok(area.sun.intensity<.2);
air.command('use');
for(let i=0;i<510&&!transfer;i++)tick();
assert.ok(transfer&&area.sun.intensity>4,'shadow across lunar approach');
transfer=false;air.finish();

for(const cmd of ['switch','launch']){
 player.set(0,height(0,0),0);arrived=false;
 air.begin(0);
 for(let i=0;i<2600&&!arrived;i++)tick();
 air.command('use');assert.equal(call,'Pull up');
 for(let i=0;i<89;i++)tick();
 air.command(cmd);assert.equal(air.targetIndex,cmd==='switch'?1:2);
 for(let i=0;i<165;i++)tick();
 assert(!transfer&&call!=='Pull up','aborted landing');
 air.finish()
}

// Sample the incoming tangent just before the simulation changes frames.
{
 const root=new T.Group(),camera=new T.PerspectiveCamera();
 root.position.set(0,123,-127).applyMatrix3(frame.axes).add(frame.origin);
 camera.position.copy(root.position);
 const body={centre:new T.Vector3().copy(atlas)};
 const follow=lunarTurn(T,body,root,camera,99,new T.Vector3(1,0,0).applyMatrix3(frame.axes));
 const p=new T.Vector3(),dt=.0001;
 follow(2.15-dt,p,1);
 const before=p.clone();
 assert.equal(follow(dt,p,1),1);
 const tangent=p.sub(before).applyMatrix3(local).divideScalar(dt);
 assert.ok(tangent.distanceTo(new T.Vector3(7.45,-44.86,56.13))<.12,'incoming velocity '+tangent.toArray())
}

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
