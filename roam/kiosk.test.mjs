import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {kiosks} from './kiosk.js';
import {masonry} from './civic.js';

test('both approaches to each platform stall see the same blade sign',t=>{
 const previous=globalThis.document;
 t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document});
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const scene=new T.Scene(),stone=new T.MeshBasicMaterial(),glass=stone.clone();
 const platform=masonry(T,scene,stone);
 kiosks(T,scene,platform,glass);
 platform.finish();
 scene.updateMatrixWorld(true);
 const signs=scene.children.filter(m=>m.geometry.parameters?.width===1.188);
 assert.equal(signs.length,12);
 for(let i=0;i<signs.length;i+=2){
   assert.equal(signs[i].material.map,signs[i+1].material.map);
   for(const side of [-1,1]){
     const target=signs[i+(side>0?1:0)];
     const ray=new T.Raycaster(target.position.clone().add(new T.Vector3(0,0,side)),new T.Vector3(0,0,-side),0,1.1);
     assert.equal(ray.intersectObjects(scene.children)[0]?.object.id,target.id)
   }
 }
});
