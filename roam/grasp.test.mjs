import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cradle} from './servingHands.js';
import {tortilla} from './masa.js';

// Sample the folded surface against the actual animated fingers. Partition
// along the length of the taco into 4 mm strips to keep this test cheap.
function contacts(hand,side,surface){
 const g=hand.children[0].geometry;
 const columns=Array.from({length:26},()=>[]);
 const bin=x=>Math.min(25,Math.max(0,Math.floor(x*side*250)));
 for(let i=0;i<surface.count;i++){
   const p=new T.Vector3().fromBufferAttribute(surface,i);
   if(side*p.x>.011)columns[bin(p.x)].push({p,near:Infinity,hit:-Infinity,inside:false})
 }
 const triangle=new T.Triangle(),{a,b,c}=triangle,tmp=new T.Vector3();
 const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
 const vertex=(v,j)=>v.fromBufferAttribute(g.attributes.position,g.index.getX(j)).add(hand.position);
 for(let i=0;i<g.index.count;i+=3){
   vertex(a,i);vertex(b,i+1);vertex(c,i+2);
   const x=bin(a.x),y=bin(b.x),z=bin(c.x);
   for(let j=Math.max(0,Math.min(x,y,z)-3);j<=Math.min(25,Math.max(x,y,z)+3);j++){
     for(const sample of columns[j]){
       const {p}=sample;
       triangle.closestPointToPoint(p,tmp);
       sample.near=Math.min(sample.near,p.distanceTo(tmp));
       // The hand has overlapping nail shells. Use the first downward
       // intersection's outward normal instead of counting crossings.
       ray.origin.copy(p);
       if(ray.intersectTriangle(a,b,c,false,tmp)&&tmp.y>sample.hit){
         sample.hit=tmp.y;sample.inside=triangle.getNormal(tmp).y<0
       }
     }
   }
 }
 const gaps=[Infinity,Infinity];
 for(const column of columns)for(const {p,near,inside} of column){
   const k=Number(p.z>0);
   gaps[k]=Math.min(gaps[k],inside?-near:near)
 }
 return gaps
}

test('thumb and fingers keep contact on both edges throughout the fold',()=>{
 const meal=new T.Group(),bend=tortilla(T,meal,null);
 const surface=meal.children[0].geometry.attributes.position;
 for(const side of [-1,1]){
   const hand=cradle(T,meal,null,side);
   for(let i=0;i<=10;i++){
     const t=i/10;
     bend(t);hand.place(t,1);
     contacts(hand,side,surface).forEach((gap,k)=>{
       assert.ok(gap>-.002&&gap<.0045,
         `hand ${side}, edge ${k}, fold ${t}, gap ${(gap*1000).toFixed(2)} mm`)
     })
   }
 }
});
