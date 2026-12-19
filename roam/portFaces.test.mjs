import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {castMap,headShape,streetFace} from './portFaces.js';
import desert from './siroccoHeads.json' with {type:'json'};

test('Photographed roots, temples and loose strands stay on their own portrait',()=>{
 for(const [cast,styles,swept] of [
   [castMap(T),['bun','wave','crop','bob','bun','curl','crop','curl','wave','wave','bob','crop','bun'],false],
   [castMap(T,null,desert.heads),['tucked','ridge','field','bun','crop'],true]
 ]){
   for(const [face,style] of styles.entries()){
     const geo=headShape(T,{cast,face,style,swept,spice:swept,hair:0x281b16,skin:0xbd7255});
     const {position,uv,surface,normal}=geo.attributes;
     let crown=0;
     for(let k=0;k<position.count;k++){
       assert.ok(Math.abs(position.getX(k))<.19&&Math.abs(position.getY(k))<.37&&Math.abs(position.getZ(k))<.21);
       assert.ok(new T.Vector3().fromBufferAttribute(normal,k).length()>.99);
       if(surface.getZ(k)>=0)continue;
       crown++;
       assert.equal(Math.floor(uv.getX(k)*4),face%4);
       assert.equal(Math.floor((1-uv.getY(k))*cast.rows),Math.floor(face/4))
     }
     assert.ok(crown>0);geo.dispose()
   }
   cast.map.dispose()
 }
});

test('A blink closes both eyes even while speaking, without moving the jaw',()=>{
 const cast=castMap(T),head=new T.Group();
 streetFace(T,{cast,face:0,style:'bun',skin:0xdb8466,hair:0x342115},head);
 const shader={vertexShader:'',fragmentShader:'',uniforms:{}};
 head.children[0].material.onBeforeCompile(shader);
 const pose=shader.uniforms.pose.value;
 head.talk(.6,.3,2,1);
 assert.deepEqual(pose.toArray(),[.6,1,.3,1]);
 head.talk(.6,.3,-2,0);
 assert.ok(pose.y>0&&pose.y<.18);
 assert.equal(pose.x,.6);assert.equal(pose.w,-1)
});
