import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {headShape} from './portFaces.js';
import {cityHero} from './cityHero.js';
import {grip} from './cityGags.js';
import {propHand} from './studioHands.js';
import cast from './pierHeads.json' with {type:'json'};
import {hairCut} from './studioHair.js';
import layout from './namiHeads.json' with {type:'json'};
import {inBay,inRoom,pit,carDistance} from './pitBay.js';
import {climb,length} from './palms.js';

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['office.js'],
 bundle:true,write:false,format:'esm',loader:{'.webp':'empty','.jpg':'empty','.png':'empty','.mp4':'empty'}});
const {walkable}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('Each portrait keeps its own face and hair in the atlas, even with closed lips and eyes',()=>{
 const {columns,rows,heads}=cast;
 assert.equal(heads.length,10);
 assert.equal(new Set(heads).size,10);
 for(let face=0;face<heads.length;face++){
   const geo=headShape(T,{face,cast,skin:0x986543,hair:0x18171b,portrait:true,crown:hairCut(face)});
   const {normal:normals,position,uv,muscle,surface,color}=geo.attributes;
   for(const attribute of [uv,position,muscle,color])assert.ok(attribute.array.every(Number.isFinite));
   for(let j=0;j<uv.count;j++){
     const crown=surface.getZ(j)<0;
     assert.equal(Math.floor(uv.getX(j)*columns),face%columns);
     const row=(1-uv.getY(j))*rows;
     if(crown)assert.equal(Math.floor((row-2)*2),Math.floor(face/columns));
     else assert.equal(Math.floor(row),Math.floor(face/columns))
   }
   for(const [upper,lower] of layout.openings.slice(0,2)){
     const shut=i=>position.getY(i)+muscle.getY(i);
     for(let j=0;j<upper.length;j++)assert.ok(Math.abs(shut(upper[j])-shut(lower[j]))<1e-6)
   }
   const closed=position.getY(13)-position.getY(14);
   assert.ok(closed<.003,'Resting mouth hangs open on portrait '+face);
   assert.ok(closed+muscle.getX(13)-muscle.getX(14)>.01);
   for(let i=0;i<normals.count;i++){
     const r=Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i));
     assert.ok(Math.abs(r-1)<.001,'Missing normal on face '+face+' vertex '+i)
   }
   geo.dispose()
 }
});

test('Kev brings his supporting arm around his ribs and holds the camera as he turns',async()=>{
 const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['studioCamera.js'],
   bundle:true,write:false,format:'esm',loader:{'.webp':'empty','.jpg':'empty','.png':'empty','.mp4':'empty'}});
 const {shoulderRig}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
 const skin=0xb58669;
 const actor=cityHero(T,false,{local:26,portrait:true,cast:{...cast,map:null},face:8,crown:hairCut(8),hands:true,
   skin,hair:0x0e0d12,style:'tucked',fit:'tee',top:0x14131c,jean:0x272633,palm:(wrist,s)=>propHand(T,8,s,skin,wrist)});
 actor.hold=grip(T,actor);
 const {body,root,limbs}=actor,shoot=shoulderRig(T,actor);
 const camera=root.children.find(o=>o.name==='Viewfinder');
 const at=node=>node.getWorldPosition(new T.Vector3());
 for(const yaw of [0,.549,-.63])for(let i=0;i<=20;i++){
   const f=i/20;
   actor.update(1/60,1+f,0);body.rotation.y+=yaw;
   shoot(1+f,f,-.069,-.315*f,false,yaw);root.updateMatrixWorld(true);
   for(const {s,wrist,elbow} of limbs){
     const e=body.worldToLocal(at(elbow)),hand=body.worldToLocal(at(wrist));
     for(let j=0;j<=10;j++){
       const p=new T.Vector3().lerpVectors(e,hand,j/10);
       assert.ok(Math.hypot(p.x/.219,p.z/.154)>1.11,'Forearm inside the shirt at '+f)
     }
     const target=s===-1?new T.Vector3(-.124,-.004,-.002):new T.Vector3(.017,-.064,-.07);
     if(s===-1||f>=.55)assert.ok(camera.worldToLocal(at(wrist)).distanceTo(target)<.001)
   }
 }
});

test('Both wrists stay on a turned prop as the actor leans and looks across the room',()=>{
 for(const face of [8,9]){
   const actor=cityHero(T,false,{local:18+face,portrait:true,cast,face,crown:hairCut(face),hands:true,
     skin:0xb07356,hair:0x211519,style:'tucked',fit:face===9?'training':'tee',top:0x17161a,jean:0x242636});
   const hold=grip(T,actor),{body,limbs}=actor;
   const actual=new T.Vector3(),target=new T.Vector3(),palm=new T.Quaternion();
   for(const yaw of [-.33,.246]){
     body.rotation.set(.11,yaw,.022);
     for(const {s,arm,elbow,wrist} of limbs){
       target.set(s*.205,body.position.y+.412,-.285);
       palm.setFromEuler(new T.Euler(1.48,.072,.51*s));
       hold(s,target.x,target.y,target.z,1,palm);
       wrist.getWorldPosition(actual);
       assert.ok(actual.distanceTo(target)<1e-6);
       const q=body.quaternion.clone().multiply(arm.quaternion).multiply(elbow.quaternion).multiply(wrist.quaternion);
       assert.ok(q.angleTo(palm)<1e-6)
     }
   }
 }
});

test('The rear wing, sidepods and front wheels block the player at the angle of the car',()=>{
 for(const [a,b] of [[-2.53,0],[-1.72,.966],[0,-.78],[1.63,.93],[2.57,-.9]]){
   const {x,z}=inRoom(a,b),{u,v}=inBay(x,z);
   assert.ok(Math.abs(u-a)+Math.abs(v-b)<1e-6);
   assert.equal(carDistance(x,z),0);assert.ok(!walkable(x,z))
 }
});

test('Walk from the top of the stairs, around the car and back between it and the rail',()=>{
 let {x,z}=climb(length);
 for(const [u,v] of [[x,-8.09],[x,-11.37],[3,-11.74],[-3.01,-11.93],[-3.01,-9.1],
                     [-1.46,-8.58],[pit.x,-8.2],[4.54,-8.2],[4.54,-5.44]]){
   const n=Math.ceil(Math.hypot(u-x,v-z)*24);
   for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
     assert.ok(walkable(a,b),'Blocked at '+a+', '+b)
   }
   x=u;z=v
 }
});
