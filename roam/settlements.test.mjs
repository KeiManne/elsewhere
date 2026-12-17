import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import * as T from 'three';
import {shelter,height,steps,well} from './terrain.js';
import {patrolHeight} from './sunPatrol.js';
import {lockCamera,clearView} from './airlock.js';
import {sandstone} from './sandstone.js';
import {teaStream} from './foley.js';
import {courtLighting} from './courtyard.js';

test('the cliff doors have level, sheltered thresholds and the flats stay exposed',()=>{
 for(const site of [steps,well]){
   for(const x of [-3,0,3])for(const z of [-4,-2,0,3,4]){
     assert.ok(Math.abs(height(site.x+x,site.z+z)-site.y)<.001);
     assert.equal(shelter(site.x+x,site.z+z),1)
   }
   assert.ok(shelter(site.x,site.z+5)>.96);
   const samples=Array.from({length:40},(_,i)=>shelter(site.x,site.z+i*.5));
   for(let i=1;i<samples.length;i++)assert.ok(samples[i]<=samples[i-1]&&samples[i]>samples[i-1]-.08);
   assert.equal(samples.at(-1),0)
 }
 assert.equal(shelter(-81,-45),0);
 assert.equal(shelter(0,2),0)
});

test('a broken shelf still faces the sun on top and has continuous beds around the back',()=>{
 for(const [beds,taper,round] of [[7,0],[7,.34],[7,.69],[8,.31,true],[0,0]]){
   const n=31,g=sandstone(T,3.2,n,beds,taper,round),p=g.attributes.position,normal=g.attributes.normal;
   assert.ok(normal.getY(p.count-1)>.91);
   assert.ok([...normal.array].every(Number.isFinite));
   const edges=new Map();
   for(let i=0;i<g.index.count;i++){
     const a=g.index.getX(i),b=g.index.getX(i%3===2?i-2:i+1);
     assert.ok(a!==b&&a<p.count&&b<p.count);
     const key=Math.min(a,b)*p.count+Math.max(a,b);
     edges.set(key,(edges.get(key)||0)+(a<b?1:-1))
   }
   const open=[...edges].filter(([,net])=>net!==0);
   assert.equal(open.length,n,'only the buried bottom ring is open');
   for(const [k] of open)assert.ok(k%p.count<n);
   g.dispose()
 }
});

test('a second visit owns separate sun maps and does not wrap a shared material twice',()=>{
 const first=courtLighting(T),next=courtLighting(T);
 const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
 first.light(mesh);
 const before=mesh.material.onBeforeCompile;
 first.light(mesh);
 assert.equal(before,mesh.material.onBeforeCompile);
 assert.notEqual(mesh.material.stepsGI,mesh.material.wellGI);
 for(const key of ['stepsFloor','wellFloor','quayFloor']){
   const floor=first.floors[key].value;
   assert.notEqual(floor,next.floors[key].value);
   assert.equal(floor.image.data.byteLength,96*96*4);
   for(const m of [floor,next.floors[key].value])m.dispose()
 }
});

 const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['sietch.js'],bundle:true,write:false,format:'esm',loader:{'.jpg':'empty'}});
 const {sietches}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
test('backing up to the rock keeps the lens outside the crag on both sides',()=>{
 const site=sietches(T,new T.Scene(),{has:()=>false},{ground:height});
 const wall=(x,z)=>site.blocked(x,z,false),reach=lockCamera();
 for(const o of [steps,well])for(const side of [-1,1]){
   let count=0;
   for(let j=-55;j<=54;j++){
     const x=o.x+side*(17.5+j*.084),sign=o===steps?1:-1;
     let z=o.z+sign*11;
     for(let i=0;i<210&&!wall(x,z-sign*.07);i++)z-=sign*.07;
     if(!wall(x,z-sign*.07))continue;
     const length=reach(x,z,height(x,z)+1.79,0,sign>0?Math.PI:0,6.6,wall,0);
     assert.ok(length<.08&&!wall(x,z-sign*length),'lens through '+[x,z,length]);
     count++
   }
   assert.ok(count>=20, 'swept '+count+' positions along '+o.name)
 }
});

test('the sightline clears a walker and both patrol heights between the traveller and the lens',()=>{
 for(const range of [5.45,6.6])for(const height of [1.85,1.99,2.17]){
   for(let d=.6;d<range;d+=.05){
     const shoulder=(x,z,ray)=>{
       const r=x*x+(d-z)**2;
       return height===1.85?2.06-.31*r:patrolHeight(r,height>2,ray)
     };
     const y=clearView(0,0,0,1.79,0,range,()=>0,shoulder);
     assert.ok(1.79+(y-1.79)*d/range>=height,'obstructed at '+d)
   }
 }
});

test('the exposed cliff stops a traveller and walkable flakes support a boot at both villages',()=>{
 const scene=new T.Scene();
 const site=sietches(T,scene,{has:()=>false},{ground:height});
 scene.updateMatrixWorld(true);
 const v=new T.Vector3();
 for(const origin of [steps,well]){
   const rock=scene.getObjectByName(origin.name).getObjectByName('Outcrop');
   const vertices=rock.geometry.attributes.position;
   let walls=0,stones=0;
   for(let i=0;i<vertices.count;i++){
     v.fromBufferAttribute(vertices,i).applyMatrix4(rock.matrixWorld);
     const {x,y,z}=v;
     if(Math.abs(x-origin.x)<11.79)continue;
     const sand=height(x,z),rise=y-sand;
     if(rise>.34&&rise<2.47){
       assert.ok(site.blocked(x,z),origin.name+' cliff '+x+','+z);
       walls++
     }else if(rise>.017&&rise<=.34&&!site.blocked(x,z)){
       assert.ok(y-Math.max(sand,site.rockTop(x,z))<.075,origin.name+' loose stone '+x+','+z);
       stones++
     }
   }
   assert.ok(walls>1200&&stones>1800);
   const counter=origin===steps?7.986:6.69;
   const x=origin.x+counter,z=origin.z+(origin===steps?1.02:-1.02);
   assert.ok(site.blocked(x,z));
   assert.equal(site.blocked(x,z,false),false,'the camera can see over the jars');
   assert.ok(site.shoulder(x,z)>height(x,z)+1.85);
   for(let i=-4;i<12;i+=.25){
     // Pass on the right of Ama’s kettle, which occupies the centre.
     const side=origin===steps?1:-1,x=origin.x+.92*side,z=origin.z+i*side;
     assert.equal(site.blocked(x,z),false,'keep the shutter approach clear');
     assert.equal(site.rockTop(x,z),-Infinity)
   }
 }
});

test('Ama can look both ways without pulling the linen off her shoulders',()=>{
 const api={has:()=>false,mouth:()=>0};
 const site=sietches(T,new T.Scene(),api,{ground:height},new T.PerspectiveCamera());
 const traveller=new T.Group(),p=new T.Vector3(steps.x,steps.y,steps.z);
 const tick=t=>site.update(1/60,t,p,false,traveller);
 tick(0);p.copy(site.host);p.x+=2.1;tick(.01);
 let hood,collar;
 site.figure.traverse(o=>{
   const a=o.geometry?.attributes;
   if(a?.normal.usage===T.DynamicDrawUsage)hood=o;
   if(a?.color.usage===T.DynamicDrawUsage)collar=o
 });
 const {position}=hood.geometry.attributes,head=hood.parent;
 const {start,count}=position.updateRanges[0];
 const vertex=i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(head.matrix);
 head.updateMatrix();
 let toe=start/3,top=toe;
 for(let i=toe;i<(start+count)/3;i++){
   if(vertex(i).y<vertex(toe).y)toe=i;
   if(position.getY(i)>.193&&position.getZ(i)<position.getZ(top))top=i
 }
 const seam=vertex(toe),crown=vertex(top);
 const previous=collar.geometry.attributes.color.array.slice();
 p.copy(site.host);p.x-=2.1;
 for(let i=1;i<=5;i++)tick(i/60);
 head.updateMatrix();
 assert.ok(seam.distanceTo(vertex(toe))<.00001);
 assert.ok(crown.distanceTo(vertex(top))>.009);
 assert.ok(collar.geometry.attributes.color.array.some((c,i)=>Math.abs(c-previous[i])>.003))
});

test('both couriers stop for a rider at the outer edge of talking distance',()=>{
 for(const [name,origin,direction]of [['Tali',steps,1],['Nim',well,-1]]){
   const api={has:()=>false,mouth:()=>0,speak:n=>api.speaker=n};
   const site=sietches(T,new T.Scene(),api,{ground:height},new T.PerspectiveCamera());
   const pilot=new T.Group(),player=new T.Vector3(origin.x,origin.y,origin.z);
   const tick=i=>site.update(1/60,i/60,player,true,pilot);
   tick(0);const start=site.speaker(name).clone();
   player.copy(start);player.z+=4.73*direction;
   assert.equal(tick(1),'Talk to '+name);
   assert.ok(site.use());assert.equal(api.speaker,name);
   for(let i=2;i<=150;i++)tick(i);
   assert.equal(site.speaker(name).distanceTo(start),0);
   player.z+=3*direction;api.speaker=null;tick(151);
   assert.ok(site.speaker(name).distanceTo(start)>.001)
 }
});

test('couriers make room for an approaching skiff without jumping across the path',()=>{
 for(const [name,origin,direction] of [['Tali',steps,1],['Nim',well,-1]]){
   const api={has:()=>false,mouth:()=>0};
   const site=sietches(T,new T.Scene(),api,{ground:height},new T.PerspectiveCamera());
   const pilot=new T.Group(),player=new T.Vector3(origin.x,origin.y,origin.z);
   site.update(1/60,0,player,true,pilot);
   const courier=site.speaker(name),start=courier.clone(),previous=start.clone();
   let nearest=Infinity;
   for(let i=0;i<=63;i++){
     player.copy(start);player.z+=direction*(9-14*i/60);
     site.update(1/60,i/60,player,true,pilot,null,0,-14*direction);
     nearest=Math.min(nearest,Math.hypot(player.x-courier.x,player.z-courier.z));
     assert.ok(Math.hypot(previous.x-courier.x,previous.z-courier.z)<.05,name+' stepped too far');
     previous.copy(courier)
   }
   assert.ok(nearest>.9,name+' only cleared '+nearest+' m');
   for(let i=64;i<132;i++)site.update(1/60,i/60,player,true,pilot);
   assert.ok(Math.abs(courier.x-start.x)<.4,name+' stayed off the footpath')
 }
});

test('quiet camera mode keeps the sound of pouring and rescue leaves a full cup',()=>{
 for(const abort of [true,false]){
   const save=new Set(['water-errand','water-flask']),heard=[];
   const api={reduced:true,has:key=>save.has(key),discover:key=>save.add(key),foley:id=>heard.push(id),mouth:()=>0,speak:(name,text,button,run)=>run()};
   const site=sietches(T,new T.Scene(),api,{ground:height},new T.PerspectiveCamera());
   const pilot=new T.Group(),pos=new T.Vector3(-99,0,-76);
   const tick=i=>site.update(1/60,i/60,pos,false,pilot);
   assert.equal(tick(0),'Give Ama her flask');site.use();
   for(let i=1;i<=240;i++){
     if(i===21&&abort)site.leave();
     const prompt=tick(i);
     if(i===21&&abort)assert.equal(prompt,'Take the tea')
   }
   assert.ok(save.has('water-run'));
   assert.deepEqual(heard,abort?['tea']:['tea','mint','tea']);
   assert.equal(tick(241),'Take the tea')
 }
});

test('a pour can be interrupted and revisited without replaying the sounds or losing the flask',()=>{
 const save=new Set(['water-errand','water-flask']),heard=[];
 let reply;
 const camera=new T.PerspectiveCamera();camera.position.set(-97,1.9,-75);camera.updateMatrixWorld();
 const items=new Map();
 const storage={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)};
 const api={storage,note(){},has:key=>save.has(key),discover:key=>save.add(key),foley:(id,k,p)=>heard.push({id,k,p}),mouth:()=>0,speak:(name,text,button,run)=>{reply=run}};
 const visit=()=>sietches(T,new T.Scene(),api,{ground:height},camera);
 const pilot=new T.Group(),pos=new T.Vector3(-99,0,-76);
 const site=visit();
 const tick=(i)=>site.update(1/60,i/60,pos,false,pilot);
 assert.equal(tick(0),'Give Ama her flask');
 assert.equal(site.blocked(site.host.x,site.host.z),true);
 assert.ok(site.use());reply();
 assert.ok(save.has('water-run'));
 for(let i=1;i<116;i++)tick(i);
 assert.ok(site.pouring>.99);
 assert.deepEqual(heard.map(e=>e.id),['tea','mint']);
 assert.ok(heard.every(e=>Number.isFinite(e.p)&&Math.abs(e.p)<=1));
 const again=visit();
 assert.equal(again.update(.01,0,pos,false,pilot),'Take the tea');
 assert.equal(again.pouring,0);
 assert.equal(heard.length,2);
 for(let i=116;i<316;i++)tick(i);
 assert.equal(site.pouring,0);
 assert.deepEqual(heard.map(e=>e.id),['tea','mint','tea']);
 assert.ok(again.use());
 const step=dt=>again.update(dt,0,pos,false,pilot);
 step(.96);again.putDown();
 assert.equal(step(.01),'Take the tea');
 assert.equal(items.get('km.ama.cup'),'full');
 assert.ok(again.use());step(1.32);step(.57);again.leave();
 assert.equal(items.get('km.ama.cup'),'empty');
 assert.equal(heard.filter(e=>e.id==='sip').length,1);
 assert.equal(visit().update(.01,0,pos,false,pilot),'Talk to Ama');
 // Old profiles finished the job before the cup was interactive.
 items.clear();
 assert.equal(visit().update(.01,0,pos,false,pilot),'Talk to Ama')
});

test('the kettle has a local reflection with distance and a fresh copy on return',()=>{
 const maps=[0,1].map(()=>{
   const mesh=new T.Mesh(new T.SphereGeometry(),new T.MeshStandardMaterial());
   mesh.material.userData.reflection='steps';
   courtLighting(T).light(mesh);
   const {glossMap}=mesh.material;
   assert.equal(glossMap.image.data.length,128*64*4);
   const distance=glossMap.image.data.filter((x,i)=>i%4===3);
   assert.ok(distance.some(s=>s>235)&&distance.some(s=>s<70));
   assert.equal(glossMap.wrapS,T.RepeatWrapping);
   assert.ok(glossMap.generateMipmaps);
   return glossMap
 });
 assert.notEqual(...maps);
 for(const map of maps)map.dispose()
});

test('the stream ends in two drops without clipping on common audio clocks',()=>{
 for(const rate of [32000,44100,48000,96000]){
   const a=teaStream(rate);
   const peak=(start,end)=>a.subarray(start*rate,end*rate).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
   assert.ok(peak(0,1.32)<.99);
   assert.ok(peak(.12,.75)>.1);
   assert.ok(peak(1.08,1.14)>.02&&peak(1.21,1.26)>.02);
   assert.ok(peak(1.3,1.32)<.001)
 }
});

test('only water that reaches the mint leaves a mark on a return trip',()=>{
 for(const reduced of [false,true]){
   const save=new Set(['dunes','water-flask']),heard=[];
   const api={has:k=>save.has(k),remember:k=>save.add(k),mouth:()=>0,foley:key=>heard.push(key),note(){},reduced};
   const pilot=new T.Group(),position=new T.Vector3(steps.x,steps.y,steps.z-4);
   const build=()=>sietches(T,new T.Scene(),api,{ground:height},new T.PerspectiveCamera());
   let site=build();
   const tick=(dt=1/60,ride=false)=>site.update(dt,dt,position,ride,pilot);
   assert.equal(tick(),'Check the mint');
   assert.ok(site.use());assert.equal(site.focus.bed,true);
   tick(4);assert.deepEqual(heard,[]);
   save.add('water-run');
   assert.equal(tick(.1,true),'');
   assert.equal(tick(),'Water the mint');
   assert.ok(site.use());
   if(!reduced){
     tick(.33);position.z+=1.9;tick(.51);
     assert.equal(site.checking,false);position.z-=1.9;
     assert.ok(!save.has('mint-watered'));
     assert.equal(tick(),'Water the mint');site.use();
     tick(.33);site.leave();
     assert.ok(!save.has('mint-watered'));
     assert.equal(tick(),'Water the mint');site.use();
     tick(.33);assert.equal(tick(.33),'');
     assert.ok(!save.has('mint-watered'));
     tick(.02)
   }
   assert.ok(save.has('mint-watered'));
   tick(.15);assert.equal(heard.filter(k=>k==='drip').length,1);
   site.leave();site=build();
   assert.equal(tick(),'Check the mint');site.use();tick(4);
   assert.equal(heard.filter(k=>k==='drip').length,1);
   assert.equal(save.size,4)
 }
});
