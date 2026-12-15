import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';
import portraits from './volgaHeads.json' with {type:'json'};

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['gymFighters.js'],
 bundle:true,write:false,format:'esm',loader:{'.webp':'empty'}});
const {fighter}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

function coach(t){
 // The geometry tests run without the browser, lettering or textures.
 const noop=()=>{};
 const pen={save:noop,restore:noop,translate:noop,scale:noop,fill:noop,fillRect:noop,
   createRadialGradient:()=>({addColorStop:noop})};
 globalThis.document={createElement:()=>({getContext:()=>pen})};
 globalThis.Path2D=class {};
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D});
 return fighter(T,true,false,{heads:portraits.heads,map:new T.Texture(),ready:{value:0}})
}

test('Phil can wait at the ropes without skating or floating either glove',t=>{
 const actor=coach(t),hands=[];
 actor.root.traverse(o=>{if(o.material?.userData.leather)hands.push(o.parent)});
 assert.equal(hands.length,2);
 let soles;
 for(let i=0;i<30;i++){
   actor.pose('idle',0,i/6,0,0,{ropes:1});
   const points=actor.feet.map(f=>f.position.clone());
   if(soles)for(let j=0;j<2;j++)assert.ok(points[j].distanceTo(soles[j])<.003);
   soles=points;
   for(const glove of hands){
     const p=new T.Vector3(0,-.342,0).applyQuaternion(glove.quaternion).add(glove.position);
     // Back rope centre measured above the platform under the glove.
     const height=.931+3*.309-.04-.03-.64;
     const gap=Math.hypot(p.z-.219,p.y-height)-.028-.102;
     assert.ok(Math.abs(gap)<.017,`glove to cord ${gap} m`)
   }
 }
});

test('the bare arms and legs follow the gloves and feet through every gym pose',t=>{
 const actor=coach(t),meshes=[];
 actor.root.traverse(o=>{if(o.geometry?.attributes.position.version)meshes.push(o.geometry)});
 assert.equal(meshes.length,4);
 const v=new T.Vector3();
 for(const action of ['walk','run','kick','punch','block','hit','grab','win']){
   for(let i=0;i<=18;i++){
     actor.pose(action,i/18,i/18,action==='run'?5:1);
     for(const g of meshes){
       const {position,normal}=g.attributes;
       for(let j=0;j<position.count;j++){
         assert.ok(g.boundingSphere.containsPoint(v.fromBufferAttribute(position,j)),action);
         assert.ok(v.fromBufferAttribute(normal,j).lengthSq()>.99,action)
       }
     }
   }
 }
});
