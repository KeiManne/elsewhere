import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {staticGroups} from './staticGroups.js';
import {deckWindow} from './linerWindows.js';

test('splitting a street keeps each instance, colour and shadow flag exactly once',()=>{
 const geo=new T.BoxGeometry(),mat=new T.MeshStandardMaterial();
 const items=[[-1,-1],[0,-1],[1,0],[2,0],[2,-1],[13,5]].map(([x,z],i)=>[
   new T.Matrix4().makeRotationY(i*.7).setPosition(x,i,z),new T.Color().setRGB(1-i*.1,.5,i*.1)
 ]);
 function street(width){
   const scene=new T.Scene();
   staticGroups(T,scene,geo,mat,items,width,false,true);
   assert.equal(scene.children.length,width?4:1);
   const placed=[];
   for(const mesh of scene.children){
     assert.equal(mesh.geometry,geo);assert.equal(mesh.material,mat);
     assert.equal(mesh.castShadow,false);assert.equal(mesh.receiveShadow,true);
     mesh.computeBoundingSphere();
     for(let i=0;i<mesh.count;i++){
       const m=new T.Matrix4(),c=new T.Color();
       mesh.getMatrixAt(i,m);mesh.getColorAt(i,c);
       assert.ok(mesh.boundingSphere.containsPoint(new T.Vector3().setFromMatrixPosition(m)));
       placed.push([...m.elements,...c.toArray()])
     }
   }
   return placed.sort((a,b)=>a[13]-b[13])
 }
 assert.deepEqual(street(10),street(0))
});

test('touch shadows initialise once, rest behind the viewer and refresh before a turn',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(60,.5,.05,200);
 const {aimDeck}=deckWindow(T,scene,new T.DirectionalLight());
 const lights=scene.children.filter(c=>c.isDirectionalLight);
 const renderer={shadowMap:{autoUpdate:true}};
 function flags(){
   eye.updateMatrixWorld();aimDeck(eye,true);
   scene.onBeforeRender(renderer,scene,eye);
   return lights.map(l=>l.shadow.autoUpdate)
 }
 scene.userData.touchAuto=true;
 assert.deepEqual(flags(),[true,true]);
 for(const lamp of lights)lamp.shadow.map={};
 assert.deepEqual(flags(),[false,false]);
 eye.lookAt(0,0,75);
 assert.deepEqual(flags(),[true,true]);
 eye.position.set(0,8,58);eye.lookAt(0,8,10);
 assert.deepEqual(flags(),[false,true]);
 eye.position.set(13,8,44);eye.lookAt(-10,8,44);
 assert.deepEqual(flags(),[true,true]);
 eye.position.set(0,0,0);eye.lookAt(0,0,-5);
 scene.userData.touchAuto=false;
 assert.deepEqual(flags(),[true,true])
});
