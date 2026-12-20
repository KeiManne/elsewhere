import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {brine,saltSpray} from './circuitLight.js';
import {separateField,railContact,treadProfile,bikeHalfWidth,bikeRadius,bikeAxle,seatBike,footprints,tyreHeight,roadTravel} from './kartContact.js';
import {jumpStep,compression,passingLane,crossingTime,finishCall} from './kartMotion.js';
import {lapBook} from './circuitGhost.js';

test('the right tyres ride the kerb while the inside tyres stay on the asphalt',()=>{
 const travel=footprints();
 for(let i=0;i<30;i++)roadTravel(travel,false,5,6.11,0,1,0,1/60,100,[]);
 const [left,right]=travel.h;
 assert.ok(!left&&right>.063&&right<.072);
 assert.deepEqual(travel.h,[left,right,left,right]);
 assert.ok(travel.roll>.031&&travel.pitch===0&&Math.abs(travel.rise-right/2)<.0001);
 roadTravel(travel,false,5,6.11,0,1,1,1/60,100,[]);
 assert.deepEqual(travel,footprints());
 roadTravel(travel,false,5,6.11,0,.51,0,1/60,100,[]);
 assert.deepEqual(travel,footprints())
});

test('yaw swaps the tyres touching a boost plate and the rider follows the front contact',()=>{
 const pad=[{s:50,x:0}],travel=footprints();
 assert.equal(tyreHeight(50,.87,100,pad),.112);
 assert.equal(tyreHeight(50,3,100,pad),0);
 assert.equal(tyreHeight(-.12,0,100,pad),tyreHeight(99.88,0,100,pad));
 roadTravel(travel,false,50,-2,0,1,0,1/60,100,pad);
 const [a,b,c,d]=travel.h;
 assert.ok(!a&&!c&&b>0&&d>0);
 roadTravel(travel,false,50,-2,Math.PI,1,0,1/60,100,pad);
 assert.deepEqual(travel.h,[d,c,b,a]);
 let expected;
 for(const hz of [30,60,120]){
   const bike=footprints();
   for(let i=0;i<hz/10;i++)roadTravel(bike,true,46,0,0,1,0,1/hz,100,pad);
   assert.ok(bike.pitch>0&&bike.rise>0&&bike.h[0]>0&&!bike.h[2]);
   assert.equal(bike.roll,0);
   if(hz===30)expected=bike.pitch;
   else assert.ok(Math.abs(bike.pitch-expected)<1e-8)
 }
});

test('the bike rolls onto its shoulder and lifts only the front hub during a boost',()=>{
 const offset=new T.Vector3(),point=new T.Vector3(),rotation=new T.Quaternion();
 for(let a=-15;a<=15;a++)for(let b=0;b<=15;b++){
   const roll=a*.03,pitch=b*.02;
   const lift=seatBike(offset,roll,pitch);
   rotation.setFromEuler(new T.Euler(pitch,0,roll,'ZXY'));
   // Check all 32 segments of the actual mesh profile against the local bank.
   let low=Infinity;
   for(const [r,x] of treadProfile)for(let k=0;k<32;k++){
     const angle=Math.PI*k/16;
     point.set(bikeHalfWidth*x/.657,bikeRadius*(1+r*Math.cos(angle)),bikeAxle+bikeRadius*r*Math.sin(angle));
     low=Math.min(low,point.applyQuaternion(rotation).add(offset).y)
   }
   assert.ok(Math.abs(low)<.003,'rear contact at '+[roll,pitch,low]);
   const hub=z=>point.set(0,bikeRadius,z).applyQuaternion(rotation).add(offset).y;
   assert.ok(Math.abs(hub(-bikeAxle)-hub(bikeAxle)-lift)<1e-6);
   assert.equal(lift>0,pitch>0)
 }
});

test('puddles share the road texture and the tyre spray cannot jump a gap or replay',()=>{
 const field=new Uint8Array(4*8*8),noise=new T.DataTexture(field,8,8);
 field.fill(255);
 for(const [a,b] of [[.025,.105],[.414,.519],[.555,.653]]){
   assert.equal(brine(a,noise,-1,15),0);
   assert.equal(brine((a+b)/2,noise,-1,15),1);
   assert.equal(brine(b,noise,-1,15),0)
 }
 field.fill(0);assert.equal(brine(.08,noise,-1,15),0);
 const scene=new T.Scene(),spray=saltSpray(T,scene,new T.Vector3(0,1,0),noise);
 const rig={tyres:[new T.Vector3(-1,0,0),new T.Vector3(1,0,0)],speed:36,vx:0,direction:new T.Vector3(0,0,1)};
 const mesh=scene.children[0],p={up:new T.Vector3(0,1,0)};
 function drive(t,z){
   for(const heel of rig.tyres)heel.z=z;
   spray.wake(rig,p,1,1,t);spray.update(t,true)
 }
 drive(1,0);drive(1+1/60,-.6);assert(mesh.visible);
 const {drop}=mesh.geometry.attributes;
 const written=()=>drop.array.filter((v,i)=>i%4===2&&v>0).length;
 const n=written();assert(n>0);
 drive(1+2/60,-20);assert.equal(written(),n);
 drive(1.4,-20.6);assert.equal(written(),n);
 spray.update(1.6,true);assert(!mesh.visible);
 spray.reset();spray.update(0,true);
 assert.equal(written(),0);assert(!mesh.visible)
});

function car(s,x,speed,bike=false){
 return {s,x,speed,bike,vx:0,lift:0,air:0,vy:0,hit:0,twist:0,slow:0,width:bike?.668:1.29,
   half:bike?1.69:1.58,inverse:bike?1.29:1,limit:bike?6.12:6.055}
}
test('a kart at the rail and a bike at the lap seam exchange one impulse',()=>{
 const a=car(999,6,40),b=car(1,5.95,26,true);
 const force=separateField([a,b],1000,false);
 assert.ok(force>.5&&a.speed<40&&b.speed>26);
 assert.ok(b.s+1000-a.s>=a.half+b.half);
 assert.equal(separateField([a,b],1000,false),0);
 const c=car(3,4.65,20,true),d=car(3,6.04,21);
 c.vx=8;separateField([c,d],1000,false);
 assert.ok(d.x<=d.limit&&d.x-c.x>=d.width+c.width);
 assert.ok(c.vx<0)
});
test('rail cost depends on angle and protection, touching again does not reflect twice',()=>{
 function brush(vx,bike=false,shield=false){
   const r={...car(1,6.21,33,bike),vx};
   const impact=railContact(r,shield,true);
   assert.equal(impact.side,1);assert.ok(r.vx<=0&&r.x<=r.limit);
   assert.equal(railContact(r,false,false),null);return r.speed
 }
 assert.ok(brush(1)>32);assert.ok(brush(12)<26);
 assert.ok(brush(12,true)<brush(12));assert.equal(brush(12,true,true),33)
});
test('air time follows gravity, distance follows entry speed and the next lap re-arms',()=>{
 function jump(speed,hz){
   const r=car(99.83,0,speed);
   let hits=0,peak=0;
   for(let f=0;f<hz*2;f++){
     const before=r.s;r.s+=speed/hz;
     const event=jumpStep(r,before,100,1/hz);
     if(event==='launch')hits++;
     peak=Math.max(peak,r.lift);
     if(event==='land'){
       assert.equal(r.lift,0);assert.equal(hits,1);assert(!r.air);
       r.s=1100.2;assert.equal(jumpStep(r,1099.8,1100,1/hz),'launch');
       return {peak,range:before-100}
     }
   }
   assert.fail('No touchdown')
 }
 const low=jump(18,60),high=jump(45,60);
 assert.ok(low.peak<high.peak&&high.range>low.range*2);
 assert.ok(Math.abs(high.peak-jump(45,30).peak)<.02);
 assert.ok(Math.abs(high.range-jump(45,120).range)<.9)
});
test('only a moving racer on the gold side of the last lap cuts the bend',()=>{
 function run(x,second,speed=35,hz=60){
   const a=car(99.9,x,speed);
   a.s+=speed/hz;
   assert.equal(jumpStep(a,99.9,100,1/hz,second),'launch');
   const express=a.express;
   let peak=0;
   for(let i=0;i<hz*2;i++){
     const before=a.s;a.s+=(express?49:speed)/hz;
     if(jumpStep(a,before,100,1/hz,second)==='land'){
       assert.equal(a.express,false);
       return {express,peak,distance:a.s-100}
     }
     peak=Math.max(peak,a.lift)
   }
   assert.fail('Missed the landing')
 }
 const gold=run(-4,true);
 assert.ok(gold.express&&gold.peak>5&&gold.peak<6&&gold.distance<70);
 assert.ok(!run(-4,false).express&&!run(1,true).express&&!run(-4,true,16).express);
 assert.ok(Math.abs(gold.peak-run(-4,true,49,30).peak)<.02)
});
test('overlapping lanes are clear when a rival is overhead',()=>{
 const a=car(21,0,42),b=car(21,0,30);a.lift=3;
 assert.equal(separateField([a,b],1000,false),0);assert.equal(a.x,0)
});
test('the suspension compresses on landing, rebounds and settles',()=>{
 const r={spring:0,springV:0};
 let low=0,high=0;
 for(let i=0;i<90;i++){
   const y=compression(r,i===0?1:0,1/60);low=Math.min(low,y);high=Math.max(high,y);
   if(i<2)assert.ok(y<0)
 }
 assert.ok(low<-.065&&low>-.18&&high>.003);
 assert.ok(Math.abs(r.spring)<.0001)
});
test('a slower kart ahead leaves a pass to the right, blocked rivals brake',()=>{
 const a=car(10,0,35),b=car(18,-.1,19),left=car(15,-3.8,27),right=car(15,3.8,27);
 assert.ok(passingLane(a,b,[a,b,left],1000)>2);
 assert.equal(passingLane(a,b,[a,b,left,right],1000),null)
});

test('lap two reuses the ghost from the grid without changing the live rider',()=>{
 const scene=new T.Scene(),body=new T.Group(),paint=new T.MeshBasicMaterial();
 const front=new T.InstancedMesh(new T.BoxGeometry(),paint,2);body.add(front);
 const lap=lapBook({T,scene,length:512,road:s=>({v:new T.Vector3(s,0,0),rot:new T.Quaternion()})},
   {getItem:()=>null,setItem:()=>{}},()=>({body}),7);
 lap.prepare(3,false);
 const echo=scene.children[0];
 assert.equal(echo.visible,false);
 assert.notEqual(echo.children[0].material,paint);
 assert.equal(echo.children[0].geometry,front.geometry);
 assert.equal(front.material,paint);
 assert.equal(lap.fastest,undefined);
 const me={s:0,x:0,lift:0,i:3,bike:false};
 for(let i=0;i<=512;i++){
   me.s=i;lap.cross(me,i-1,i/40,1/40,0)
 }
 lap.show(me,13.1);
 assert.equal(scene.children.length,1);assert.equal(scene.children[0],echo);
 assert.equal(echo.visible,true);
 lap.reset();assert.equal(echo.visible,false);
 let released=0;
 echo.children[0].addEventListener('dispose',()=>released++);
 lap.prepare(4,true);
 assert.equal(released,1);assert.equal(scene.children.length,1);
 assert.equal(scene.children[0].visible,false)
});

test('the ghost records two exact crossings and plays the saved driver to the finish',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const make=()=>lapBook({T,length:1024,scene:new T.Scene(),road:s=>({v:new T.Vector3(s,0,0),rot:new T.Quaternion()})},storage,()=>({body:new T.Group()}),7);
 const laps=make(),r={s:-1,x:0,lift:0,i:6,bike:true};
 for(let i=1;i<=1025;i++){
   r.s+=2;r.x=i%17/10;
   laps.cross(r,r.s-2,i*.05,.05,0,i===257?[0,82,1,1]:i===258?[0,51,1,1]:null)
 }
 assert.deepEqual(laps.times,[25600,25600]);
 assert.equal(laps.runUp,25);
 const replay=make();assert.equal(replay.fastest,25600);assert.equal(replay.driver,6);assert(replay.bike);
 assert.equal(replay.sample(0).s,0);
 assert.equal(replay.sample(25600).s,1024);
 assert.equal(replay.sample(33300).s,1024);
 assert.equal(replay.sample(12800).s,512);
 assert.equal(replay.sample(12800).speed,40);
 assert.ok(Math.abs(replay.sample(12825).twist-.665)<.0001);
 assert.equal(replay.sample(12850).twist,.51);
 assert.deepEqual(replay.sample(1234),laps.sample(1234));
 const s={s:0,x:0,lift:0};
 replay.cross(s,-1,0,.05,0);
 assert.equal(replay.show(s,12.8).x,512);
 assert.equal(replay.show(s,25.6),undefined);
 replay.toggle();assert.equal(replay.show(s,5),undefined);
 assert.equal(replay.delta,null);
 replay.reset();assert.equal(replay.times.length,0);
 assert.equal(replay.fastest,25600);
 const record=JSON.parse(store.get('km.salt.splits.v1'));
 record.moves[111]=[0,340,0,0];store.set('km.salt.splits.v1',JSON.stringify(record));
 assert.equal(make().sample(12850).twist,0);
 delete record.moves;delete record.lap;store.set('km.salt.splits.v1',JSON.stringify(record));
 assert.equal(make().fastest,25600);assert.equal(make().finalLap,false);
 record.rows[300][0]=1;
 store.set('km.salt.splits.v1',JSON.stringify(record));assert.equal(make().fastest,undefined)
});

test('Two drivers cross in the same tick. Interpolate at the stripe, not at the end of the tick',()=>{
 const slow={previous:99.97,s:100.1},fast={previous:99.65,s:100.25};
 const finish=(field,best=0)=>finishCall(field,100,60,1/60,best);
 for(const r of [slow,fast])crossingTime(r,100,60,1/60);
 assert.ok(slow.finish<fast.finish);
 assert.deepEqual(finish([slow,fast]),{rank:1,line:'You won it by a whisker!'});
 assert.deepEqual(finish([fast,slow]),{rank:2,line:'Oh, that was close.'});
 const time=slow.finish;
 slow.s=99.89;crossingTime(slow,100,61,1/60);
 slow.s=100.6;crossingTime(slow,100,62,1/60);
 assert.equal(slow.finish,time);
 assert.equal(finish([fast,slow]).rank,2);
 assert.equal(finish([fast,{...fast}]).rank,1)
});

test('Race control calls a new record only after beating a saved time',()=>{
 const player={s:101,previous:99},other={s:97,previous:96};
 assert.equal(crossingTime(player,100,60,1/30),60-1/60);
 assert.equal(crossingTime(other,100,60,1/30),undefined);
 const finish=best=>finishCall([player,other],100,60,1/30,best);
 assert.deepEqual(finish(0),{rank:1,line:'First place!'});
 assert.equal(finish(61).line,'That’s a new record!');
 other.finish=57;
 assert.deepEqual(finish(55),{rank:2,line:'And that’s the finish.'})
});
