import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {railY,truck,behindCart} from './pitCart.js';
import {trackY} from './seams.js';

test('both wheelsets stay in contact on level rail and through both changes of grade',()=>{
 const segments=[-26,-21,-11,-4].map(x=>new T.Vector2(x,railY(x)+.059));
 const pose={};
 for(let i=0;i<=2000;i++){
   const x=-25.5+i*.01;
   truck(x,pose);
   for(const s of [-1,1]){
     const centre=new T.Vector2(x+s*.442*Math.cos(pose.angle),pose.height+s*.442*Math.sin(pose.angle));
     let touch=Infinity;
     for(let j=1;j<segments.length;j++){
       const a=segments[j-1],b=segments[j],d=b.clone().sub(a);
       const u=Math.max(0,Math.min(1,d.dot(centre.clone().sub(a))/d.lengthSq()));
       touch=Math.min(touch,centre.distanceTo(d.multiplyScalar(u).add(a)))
     }
     assert.ok(Math.abs(touch-.15)<.0002,[x,s,touch].join(' '))
   }
 }
});

test('both camera directions and the seated rider stay under the beams, including blocked sidings',()=>{
 const camera=new T.PerspectiveCamera();
 for(const dir of [-1,1])for(let i=0;i<=500;i++){
   const x=-25.5+i*.04,pose=truck(x,{});
   const rider=new T.Vector3(x,pose.height,17.5);
   rider.x+=.244*Math.sin(pose.angle)-1.825*Math.sin(.56*pose.angle);
   rider.y+=1.825*Math.cos(.56*pose.angle)-.244*Math.cos(pose.angle);
   for(const end of [true,false]){
     behindCart(camera,x,dir,1,()=>end);
     const eye=camera.position;
     if(!end)assert(eye.x>=-26&&eye.x<=-5);
     for(let j=0;j<=24;j++){
       const p=rider.clone().lerp(eye,j/24);
       assert(p.y>railY(p.x)&&p.y<trackY(Math.floor(p.x))+2.995,[dir,x,p.x,p.y].join(' '))
     }
   }
 }
});
