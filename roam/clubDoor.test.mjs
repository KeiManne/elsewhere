import test from 'node:test';
import assert from 'node:assert/strict';
import {clubDoor,pivot,setback,swing} from './clubDoor.js';

function leaf(side){
 const boxes=[];
 clubDoor(side,(...part)=>boxes.push(part));
 return boxes
}

test('both sides of the Chiefs door support their rails, plates and handles',()=>{
 for(const side of [-1,1]){
   const pieces=leaf(side),fixed=[pieces.shift()];
   const touches=(a,b)=>[0,1,2].every(i=>Math.abs(a[i]-b[i])<=(a[i+3]+b[i+3])/2+.0001);
   for(const post of fixed)for(let i=pieces.length-1;i>=0;i--){
     if(touches(post,pieces[i]))fixed.push(...pieces.splice(i,1))
   }
   assert.deepEqual(pieces,[])
 }
});

test('the Chiefs door sweep clears the kerb stop, the open aisle and the closing camera',()=>{
 for(const side of [-1,1])for(let i=0;i<=90;i++){
   const amount=i/90,angle=-Math.PI/2+side*swing*amount,c=Math.cos(angle),s=Math.sin(angle);
   for(const [x,,z,w,,d] of leaf(side)){
     // Distance from a point on Ocean Drive to the box in hinge coordinates.
     function clearance(street,along){
       const X=street-5.73,Z=along-side*pivot;
       return Math.hypot(Math.max(0,Math.abs(X*c-Z*s-x)-w/2),Math.max(0,Math.abs(X*s+Z*c-z)-d/2))
     }
     assert.ok(clearance(setback,0)>.3);
     assert.ok(clearance(setback+.98,-.34*Math.max(0,1-3*amount))>.1);
     if(i===90)for(let step=0;step<=30;step++)assert.ok(clearance(setback+step*.1,0)>.35)
   }
 }
});
