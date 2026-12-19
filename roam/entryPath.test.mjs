import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {neighbours,inOrbit} from './ephemeris.js';
import {entryPath,entryEye,entryHeight,entryPitch,horizon} from './entryPath.js';
import {launchFrom} from './launchArc.js';
import {surveyTerrain} from './surveyTerrain.js';
import {terrainFlight} from './terrainFlight.js';

const V=(...a)=>new T.Vector3(...a);
const bodies=neighbours.filter(b=>b.ground).map(b=>({...b,centre:V(b.x,b.y,b.z)}));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

test('arrivals on either side of each planet share sunlight, elevation and a continuous camera',()=>{
 for(const b of bodies){
   const {axes,sun,origin}=horizon(T,b);
   const vertical=V(0,1,0).applyMatrix3(axes),north=V(0,0,-1).applyMatrix3(axes);
   close(axes.determinant(),1);
   close(sun.clone().applyMatrix3(axes).dot(b.centre.clone().normalize()),-1);
   close(origin.distanceTo(b.centre),b.r);
   for(let bearing=0;bearing<12;bearing++){
     const from=vertical.clone().applyAxisAngle(north,bearing*Math.PI/6);
     const course=north.clone().applyAxisAngle(from,bearing*.43);
     const fly=entryPath(T,from,course,axes);
     const n=V(),f=V(),last=from.clone(),ahead=course.clone();
     for(let i=0;i<=154;i++){
       fly(i/154,n,f);
       close(n.length(),1);close(f.length(),1);close(n.dot(f),0);
       assert.ok(last.angleTo(n)<.05&&ahead.angleTo(f)<.05);
       last.copy(n);ahead.copy(f)
     }
     close(n.dot(vertical),1);close(f.dot(north),1);
     for(const back of [9.3,14.3]){
       const orbital=origin.clone().addScaledVector(n,entryHeight*.001+3.8+back*Math.sin(entryPitch)).addScaledVector(f,-back*Math.cos(entryPitch));
       const camera=entryEye(back);
       const ground=V(0,entryHeight*.001+camera.rise,camera.back).applyMatrix3(axes).add(origin);
       close(orbital.distanceTo(ground),0)
     }
   }
 }
});

test('orbit climbs keep a banked wing off the Martian cliff and exit along the actual heading',()=>{
 const root=new T.Object3D(),camera=new T.PerspectiveCamera(58,1.76,.04,4000),tip=V();
 for(const b of bodies){
   const {height:ground}=surveyTerrain(b.key),frame=horizon(T,b);
   const pilot=terrainFlight(0,0,-.78,ground,(x,z)=>ground(x,z)+1.4);
   for(let i=0;i<=800;i++){
     const p=pilot.p;
     pilot.step(1/60,{x:i>320?.58*Math.sin(i*.0071):0,z:1,boost:true,lookX:0,lookY:0});
     if(i!==256&&i!==800)continue;
     root.position.set(p.x,p.y-.11,p.z);root.rotation.set(p.pitch,p.yaw,p.bank,'YXZ');
     camera.position.copy(root.position);camera.position.y+=4;
     const lift=launchFrom(T,b,frame,{root},camera,p,{ground},false);
     let previous=0;
     for(let k=0;k<200;k++){
       if(lift.step(1/60,1))break;
       const {x,y,z}=camera.position;
       assert.ok(y>ground(x,z));
       if(k<92)for(const w of [-3.42,-1.6,0,1.6,3.42]){
         tip.set(w,w?.71:.21,w?Math.abs(w)*.41:-1.42).applyQuaternion(root.quaternion).add(root.position);
         assert.ok(tip.y>ground(tip.x,tip.z),b.key+' '+i+' '+k+' '+w)
       }
       if(lift.age>1.57)assert.ok(lift.arc.metres>=previous);
       previous=lift.arc.metres
     }
     const {forward,angle,dir,lift:radial,height}=lift.arc;
     close(height+b.r,inOrbit(b));close(radial.dot(forward),0);close(radial.length(),1);
     close(forward.dot(dir.clone().applyMatrix3(frame.axes)),Math.cos(angle));
     close(V(0,0,-1).applyQuaternion(root.quaternion).applyMatrix3(frame.axes).dot(forward),1)
   }
 }
});
