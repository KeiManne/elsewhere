import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {racingGloves} from './racingGloves.js';
import {racingFoil,foilStamp} from './racingFoil.js';
import {startingLights} from './startingLights.js';

for(const bike of [true,false])test('the '+(bike?'bike':'kart')+' rider keeps a grip through a slide, landing and salute',()=>{
 const body=new T.Group(),rider=new T.Group(),bar=new T.Group();
 bar.position.set(0,bike?1.46:1.056,bike?-.773:-.693);
 const pose=racingGloves(T,body,rider,bar,new T.SphereGeometry(),new T.MeshPhongMaterial(),bike,0xef1108,0xfff1cc);
 const arms=body.children[0];
 function palm(index){
   const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion();
   arms.getMatrixAt(index,m);
   m.decompose(p,q,new T.Vector3());
   p.sub(new T.Vector3(0,.004,-.071).applyQuaternion(q));
   return p
 }
 for(const turn of [-1,-.5,0,.5,1])for(const lean of [-.24,0,.24])for(const up of [0,1,0]){
   rider.rotation.set(-.26,-turn*.125,lean);
   rider.position.set(.06*turn,(bike?1.139:.89)+lean*.414,0);
   pose(turn*.59,up,turn);
   assert(arms.instanceMatrix.array.every(Number.isFinite));
   for(const s of [-1,1]){
     const at=palm(s<0?7:18);
     if(up&&s<0){
       at.sub(rider.position).applyQuaternion(rider.quaternion.clone().invert());
       assert(at.x<-.94&&at.y>.74);
       continue
     }
     at.sub(bar.position).applyQuaternion(bar.quaternion.clone().invert());
     if(bike)assert(Math.abs(at.x-s*.523)<.014&&Math.hypot(at.y,at.z-.037)<.008);
     else assert(Math.abs(Math.hypot(at.x,at.y)-.443)<.001&&Math.abs(at.z)<.001);
   }
 }
});

test('drivers share the blade geometry, pitch it into braking and return it to rest at the same rate',()=>{
 const stamp=foilStamp(T),first=stamp(0xff0000,0),second=stamp(0x0000ff,0);
 assert.equal(first.attributes.position,second.attributes.position);
 assert.notDeepEqual(first.attributes.color.array,second.attributes.color.array);
 const values=[];
 for(const hz of [30,60,120]){
   const body=new T.Group(),drive=racingFoil(T,body,first,new T.MeshPhongMaterial());
   const angle=()=>body.children[0].rotation.x;
   drive(0,0,0,0,0,false);
   const rest=angle();
   for(let i=0;i<hz/5;i++)drive(1/hz,1,1,0,0,false);
   assert(angle()<rest-.45);values.push(angle());
   drive(1/hz,1,0,0,0,false);
   assert(angle()>values.at(-1)&&angle()<rest);
   drive(1/hz,1,1,0,0,true);assert.equal(angle(),rest)
 }
 assert(Math.max(...values)-Math.min(...values)<1e-9)
});

test('the countdown lights both posts and paints the same colour on the road',()=>{
 const scene=new T.Scene();
 const lamps=startingLights({T,scene,prop(){},terrain:{part(){},box(){}},road:()=>({v:new T.Vector3(),rot:new T.Quaternion()})});
 const signals=scene.children[0],color=new T.Color();
 for(const step of [0,1,2,3,4,0]){
   const spill=lamps(step),version=signals.instanceColor.version;
   lamps(step);assert.equal(signals.instanceColor.version,version);
   assert.equal(spill.r+spill.g+spill.b>0,step>0);
   for(let i=0;i<6;i++){
     signals.getColorAt(i,color);
     assert.equal(Math.max(color.r,color.g,color.b)>.15,i%3<step);
     if(i%3<step)assert.equal(color.g>color.r,spill.g>spill.r)
   }
 }
});
