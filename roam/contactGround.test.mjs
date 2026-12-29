import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {contactShadows} from './contactGround.js';
import {disposeScene} from './graphics.js';

test('contactShadows uses zero textures, packs instances cleanly, and caps at capacity',()=>{
 const scene=new T.Scene();
 const batch=contactShadows(T,scene,3,{tint:0x361e12,softness:3.0,lift:.025});
 assert.equal(batch.mesh.count,0);
 assert.equal(batch.mesh.castShadow,false);
 assert.equal(batch.mesh.receiveShadow,false);
 assert.equal(batch.mesh.material.transparent,true);
 assert.equal(batch.mesh.material.depthWrite,false);
 // Verify zero Texture resources are created or referenced on the material.
 for(const val of Object.values(batch.mesh.material)){
   assert.ok(!val?.isTexture,'material property must not allocate textures')
 }
 for(const u of Object.values(batch.mesh.material.uniforms)){
   assert.ok(!u?.value?.isTexture,'uniform must not allocate textures')
 }

 batch.begin();
 batch.add(1,2,3,1.2,2.4,0,.46);
 batch.add(4,5,6,.5,.5,Math.PI/2,.005); // skipped: opacity <= 0.01
 batch.add(7,8,9,.9,1.8,Math.PI/4,.38);
 batch.add(10,11,12,1,1,0,.44);
 batch.add(13,14,15,1,1,0,.5); // over capacity (3), ignored
 batch.end();

 assert.equal(batch.mesh.count,3);
 const op=batch.mesh.geometry.getAttribute('aOpacity');
 assert.ok(Math.abs(op.getX(0)-.46)<1e-6);
 assert.ok(Math.abs(op.getX(1)-.38)<1e-6);
 assert.ok(Math.abs(op.getX(2)-.44)<1e-6);

 const mat=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3();
 batch.mesh.getMatrixAt(0,mat);
 mat.decompose(pos,quat,scale);
 assert.ok(Math.abs(pos.x-1)<1e-6);
 assert.ok(Math.abs(pos.y-2.025)<1e-6);
 assert.ok(Math.abs(pos.z-3)<1e-6);
 assert.ok(Math.abs(scale.x-2.4)<1e-6);
 assert.ok(Math.abs(scale.z-4.8)<1e-6);

 // Empty frame clears active count back to 0 without throwing.
 batch.begin();
 batch.end();
 assert.equal(batch.mesh.count,0);

 // Clean disposal via helper.
 batch.dispose();
 assert.equal(scene.children.length,0)
});

test('contactShadows disposes cleanly through disposeScene',()=>{
 const scene=new T.Scene();
 const batch=contactShadows(T,scene,8);
 let geoDisposed=0,matDisposed=0,meshDisposed=0;
 const origGeo=batch.mesh.geometry.dispose.bind(batch.mesh.geometry);
 const origMat=batch.mesh.material.dispose.bind(batch.mesh.material);
 const origMesh=batch.mesh.dispose.bind(batch.mesh);
 batch.mesh.geometry.dispose=()=>{geoDisposed++;origGeo()};
 batch.mesh.material.dispose=()=>{matDisposed++;origMat()};
 batch.mesh.dispose=()=>{meshDisposed++;origMesh()};

 const cleanup=disposeScene(scene);
 cleanup();
 assert.equal(geoDisposed,1);
 assert.equal(matDisposed,1);
 assert.equal(meshDisposed,1);
 assert.equal(scene.children.length,0)
});
