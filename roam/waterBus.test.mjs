import test from 'node:test';
import assert from 'node:assert/strict';
import {ferryPath} from './waterBus.js';
import {waterline} from './waterline.js';

test('the vestibule meets both landing ramps at rest',()=>{
 for(const [time,jetty] of [[0,-59],[1,19]]){
   const {x,z,yaw}=ferryPath(time);
   assert.ok(Math.abs(yaw)<1e-8);
   assert.ok(Math.abs(z+3.5-jetty)<.001);
   assert.ok(Math.abs(x+4.31+32.31+5.17*Math.cos(.277))<.05)
 }
});

test('the hull clears the sandbar and both piers in either direction',()=>{
 // Test the full beam at both ends, even where the bow narrows.
 for(let i=0;i<=600;i++){
   const {x,z,yaw}=ferryPath(i/600);
   for(let j=-78;j<=78;j++){
     const dx=4.36*Math.cos(yaw)+j*.2*Math.sin(yaw);
     const dz=j*.2*Math.cos(yaw)-4.36*Math.sin(yaw);
     assert.ok(x+dx < -33.6,'outer fenders');
     assert.ok(waterline(z+dz)-(x+dx)>1.1,'clearance at '+i)
   }
 }
});
