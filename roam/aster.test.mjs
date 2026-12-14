import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildSync} from 'esbuild';

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['linerFleet.js'],
 bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}});
const {fleet}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

function fixture(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,16/9,.05,660),sun=new T.DirectionalLight();
 scene.fog=new T.FogExp2(0x536479,.0076);
 sun.position.set(-16,22,-68);sun.target.position.set(0,0,-6);
 const jobs=[],noop=()=>{};
 const root={classList:{add:noop,remove:noop},querySelector:()=>null};
 const api={foley:noop,root,note:noop,mobile:()=>camera.aspect<1,vehicle:noop,prompt:noop,discover:key=>jobs.push(key)};
 const trip=fleet(T,scene,camera,api,new T.Texture(),new T.Texture(),false,null,sun);
 const get=name=>scene.getObjectByName(name);
 const cargo=get('Freighter'),hull=new T.Box3();
 cargo.traverse(child=>{
   if(child.isMesh){child.geometry.computeBoundingBox();hull.union(child.geometry.boundingBox)}
 });
 return {liner:get('Death Star'),craft:get('Aster 04'),cargo,hull,trip,scene,camera,sun,jobs,
   rings:[get('First ring'),get('Second ring')]}
}

test('Aster 04 clears the cargo lane at full bank and keeps the camera in the bay',()=>{
 const {craft,liner,trip,camera,sun,cargo,hull,rings,jobs}=fixture();
 const eye=new T.Vector3(),mid=new T.Vector3(),v=new T.Vector3(),inv=new T.Matrix4();
 // An 8.74 m sphere contains the entire courier from tail fins to
 // nose. Include the camera itself when checking against the gates.
 craft.updateMatrixWorld();
 const center=new T.Vector3(0,2.3,0),radius=8.74;
 craft.traverse(node=>{
   if(!node.isMesh)return;
   const local=craft.matrixWorld.clone().invert().multiply(node.matrixWorld);
   const p=node.geometry.attributes.position;
   for(let i=0;i<p.count;i++)assert.ok(v.fromBufferAttribute(p,i).applyMatrix4(local).distanceTo(center)<radius)
 });
 for(const aspect of [16/9,390/844])for(const x of [-1,0,1])for(const z of [-1,0,1]){
   camera.aspect=aspect;
   let cargoGap=Infinity,ringGap=Infinity,wall=0,floor=Infinity,screen=0,t=0;
   trip.toggle();
   while(trip.active&&t<36){
     t+=1/60;trip.update(1/60,t,{x,z},false,true);
     if(!trip.active)break;
     camera.updateMatrixWorld();craft.updateMatrixWorld();cargo.updateMatrixWorld();
     inv.copy(cargo.matrixWorld).invert();
     mid.copy(center).applyMatrix4(craft.matrixWorld);
     eye.copy(camera.position);
     // The bridge lift runs between the landing lanes. Its twin steel
     // uprights stand all the way from the deck to the ceiling.
     const mast=2.77,gateZ=-37.95;
     const dx=Math.max(0,Math.abs(mid.x)-mast),dz=Math.max(0,Math.abs(mid.z-gateZ)-.4);
     assert(Math.hypot(dx,dz)>radius+.22,'clipped the bridge lift');
     if((eye.z-gateZ)*(mid.z-gateZ)<=0){
       const u=(gateZ-eye.z)/(mid.z-eye.z);
       assert(eye.x+u*(mid.x-eye.x)>mast+1,'lost sight behind the lift')
     }
     for(const p of [eye,mid]){
       if(p.z>=-44){
         wall=Math.max(wall,Math.abs(p.x));
         floor=Math.min(floor,p.y)
       }
       cargoGap=Math.min(cargoGap,hull.distanceToPoint(v.copy(p).applyMatrix4(inv))-(p===mid?radius:0));
       for(const [i,ring] of rings.entries()){
         const r=ring.position;
         const radial=Math.hypot(p.x-r.x,p.y-r.y);
         const distance=Math.hypot(Math.max(0,Math.abs(radial-(i?26:23))-3.2),Math.max(0,Math.abs(p.z-r.z)-3.2));
         ringGap=Math.min(ringGap,distance-(p===mid?radius:0))
       }
     }
     v.copy(mid).project(camera);
     screen=Math.max(screen,Math.abs(v.x),Math.abs(v.y))
   }
   const mode=[aspect,x,z].join(' ');
   assert(cargoGap>10&&ringGap>1,mode+' crossed another hull or a ring');
   assert(wall<22&&floor>2,mode+' left the hangar');
   assert(screen<.61,mode+' lost sight of the plane');
   assert(t>12&&t<29);
   assert.equal(trip.active,false);assert.equal(camera.far,660);assert.equal(liner.visible,false);
   assert.deepEqual(craft.position.toArray(),[13.6,0,14]);assert.deepEqual(sun.position.toArray(),[-16,22,-68]);
   assert.equal(jobs.pop(),'liner-flight')
 }
 trip.toggle();trip.update(8,8,{x:1,z:1},false,true);trip.stop();
 assert.equal(jobs.length,0);assert.equal(camera.far,660);
 assert.equal(craft.getObjectByName('feet').visible,true)
});
