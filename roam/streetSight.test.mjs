import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streetSight} from './streetSight.js';
import {passingLight} from './crossLight.js';

function view(x,y,z,toward){
 const camera=new T.PerspectiveCamera(59,1.78,.064,100);
 camera.position.set(x,y,z);camera.lookAt(x,y,toward);
 camera.updateMatrixWorld();
 return camera
}

test('The main eye and both mirrors see independent poses and matching colours',()=>{
 const group=new T.InstancedMesh(new T.BoxGeometry(.2,.2,.2),new T.MeshBasicMaterial(),6);
 const matrix=group.instanceMatrix.array;
 const folds=new T.InstancedBufferAttribute(new Float32Array([.5,0,.25,1,.75,0]),1);
 group.geometry.setAttribute('reef',folds);
 const poses=[[0,1,-1],[0,1,4],[0,1,-9],[0,5,5],[10,1,5],[90,1,0]];
 poses.forEach((v,i)=>group.setMatrixAt(i,new T.Matrix4().makeTranslation(...v)));
 const sight=streetSight(T,[group],{x:0,z:0});
 // Some wardrobe batches acquire their colour stream on the first wet day.
 poses.forEach((_,i)=>group.setColorAt(i,new T.Color(i+1,0,0)));
 const colour=group.instanceColor.array;
 const source=matrix.slice(),tint=colour.slice();
 const visible=()=>Array.from({length:group.count},(_,i)=>group.instanceColor.getX(i)-1);
 sight.start();sight.select(view(0,1,-5,0));
 assert.deepEqual(visible(),[0,3,4]);
 assert.deepEqual([...folds.array.slice(0,3)],[.5,1,.75]);
 assert.equal(group.instanceMatrix.array[14],-1);
 sight.select(view(0,1,2,-5));assert.deepEqual(visible(),[0,2]);
 sight.select(view(0,-1,-5,2));assert.deepEqual(visible(),[0,4]);
 sight.restore();
 assert.equal(group.count,poses.length);assert.equal(group.instanceMatrix.array,matrix);
 assert.equal(group.instanceColor.array,colour);
 assert.deepEqual([...folds.array],[.5,0,.25,1,.75,0]);
 assert.deepEqual(matrix,source);assert.deepEqual(tint,colour);
 group.count=0;sight.start();sight.select(view(0,1,2,-5));sight.restore();
 assert.equal(group.count,0)
});

test('a walker seen only in glass keeps their pose for a second mirror without replacing the main cast',()=>{
 const bodies=new T.InstancedMesh(new T.BoxGeometry(.2,.2,.2),new T.MeshBasicMaterial(),3);
 bodies.count=0;
 const eye=view(0,1,0,-1),a=view(0,1,0,1),b=view(0,-1,0,1);
 const sight=streetSight(T,[bodies],{x:50,z:50});
 const queue=new Set([-8,8,12]);
 const pose=clip=>{
   for(const z of queue){
     if(!clip.containsPoint(new T.Vector3(0,1,z)))continue;
     bodies.setMatrixAt(bodies.count,new T.Matrix4().makeTranslation(0,1,z));
     bodies.setColorAt(bodies.count++,new T.Color(Math.abs(z),0,0));
     queue.delete(z)
   }
 };
 const visible=()=>Array.from({length:bodies.count},(_,i)=>bodies.instanceMatrix.array[16*i+14]);
 sight.start(eye,pose);
 assert.deepEqual(visible(),[-8],'direct view without the HDR passes');
 for(const cam of [a,b]){
   sight.select(cam);
   assert.deepEqual(visible(),[8,12]);
   assert.equal(bodies.instanceColor.getX(1),12)
 }
 sight.select(eye);
 assert.deepEqual(visible(),[-8]);
 sight.restore();
 assert.deepEqual(visible(),[-8,8,12]);
 assert.equal(queue.size,0)
});

test('Skip the paving reflection only while the whole frame fits over the counter',()=>{
 const {inside}=streetSight(T,[],{x:0,z:0});
 assert.ok(inside(view(0,1.6,-1,0)));
 assert.ok(!inside(view(6.4,1.6,-1,0)));
 assert.ok(!inside(view(0,1.6,-5,0)));
 assert.ok(!inside(view(0,1.6,-1,-5)));
 const down=view(0,1.6,-1,0);down.lookAt(0,0,-.6);down.updateMatrixWorld();
 assert.ok(!inside(down))
});

test('A brake light follows the cab and dies before another cab uses its beam',()=>{
 const {step,uniforms:{lenses:{value:positions},spill:{value:energy}}}=passingLight();
 const cars=Array.from({length:5},(_,i)=>({x:i+1,z:7,dx:0,dz:-1,yaw:0,height:.02,pitch:.01,brake:0}));
 const tick=()=>step(1/60,cars,{x:0,z:0});
 for(let i=0;i<14;i++)tick();
 assert.deepEqual([0,4,8,12].map(i=>positions[i]),[1,2,3,4]);
 assert.ok(Math.abs(energy[0]-.5524)<.001);
 cars[3].brake=1;cars[3].x=38;tick();
 assert.equal(positions[12],38);assert.equal(energy[14],1);assert.ok(energy[15]>.8&&energy[15]<1);
 for(let i=0;i<15;i++)tick();
 assert.equal(positions[12],5);assert.equal(energy[14],0);assert.ok(energy[15]>.25&&energy[15]<1);
 cars.length=0;
 for(let i=0;i<17;i++)tick();
 assert.deepEqual([3,7,11,15].map(i=>energy[i]),[0,0,0,0])
});
