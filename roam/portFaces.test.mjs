import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {castMap,headShape,streetFace} from './portFaces.js';
import layout from './namiHeads.json' with {type:'json'};
import office from './pierHeads.json' with {type:'json'};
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

test('Lids meet in all three axes on each portrait and remain closed under a raised brow',()=>{
 for(const cast of [castMap(T),office,desert]){
   for(let face=0;face<cast.heads.length;face++){
     const geo=headShape(T,{cast,face,skin:0xaf7347,style:'tucked',hair:0x211f17},true);
     const {position:p,normal:n,lid,muscle:m}=geo.attributes;
     const shut=i=>new T.Vector3(p.getX(i)+lid.getZ(i),p.getY(i)+m.getY(i)+m.getZ(i),p.getZ(i)+lid.getW(i));
     for(const [upper,lower] of layout.openings.slice(0,2)){
       for(let j=0;j<upper.length;j++)assert.ok(shut(upper[j]).distanceTo(shut(lower[j]))<1e-6)
     }
     for(const i of geo.index.array)assert.ok(i<p.count);
     for(let i=0;i<p.count;i++)assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(n,i).lengthSq()-1)<1e-4);
     geo.dispose()
   }
 }
});

test('Kev rounds Look, closes up and releases on interruption even through the walk reset',()=>{
 const head=new T.Group(),cast=castMap(T),line='That’s the shot. Look up.';
 streetFace(T,{cast,face:0,skin:0x986543,hair:0x18171b,style:'bun'},head);
 assert.equal(head.children.length,1);
 const face=head.children[0],shader={vertexShader:'',fragmentShader:'',uniforms:{}};
 face.material.onBeforeCompile(shader);
 const {pose,lips}=shader.uniforms;
 function cue(time,volume){
   head.talk(0);
   head.express(1/60,line,time,volume)
 }
 for(let i=0;i<4;i++)cue(1.3+i/60,.74);
 assert.ok(lips.value.x>.8&&pose.value.x>.2);
 for(let i=0;i<4;i++)cue(1.63+i/60,.74);
 assert.ok(pose.value.x<.005&&lips.value.z>.85);
 for(let i=0;i<12;i++)cue(-1,0);
 assert.ok(pose.value.x<.001&&lips.value.length()<.001);
 head.express(.1,'No timing data',.31,.71);
 assert.ok(pose.value.x>.4);
 face.geometry.dispose();face.material.dispose();cast.map.dispose()
});
