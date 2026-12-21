import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lookout,rail,lookoutView} from './lifeguard.js';
import {cabanas} from './beachCanvas.js';
import {ferryPath,pitchAt,gangwayHeight} from './waterBus.js';
import {waterline} from './waterline.js';

test('the vestibule meets both landing ramps at rest',()=>{
 for(const [time,jetty] of [[0,-59],[1,19]]){
   const {x,z,yaw}=ferryPath(time);
   assert.ok(Math.abs(yaw)<1e-8);
   assert.ok(Math.abs(z+3.5-jetty)<.001);
   const boat=new T.Group();
   for(let frame=0;frame<=180;frame++){
     const t=frame/12;
     boat.position.set(x,.026*Math.sin(1.33*t),z);
     boat.rotation.set(.057*.026*Math.sin(.903*t),0,.084*.026*Math.sin(1.077*t),'YXZ');
     const pitch=pitchAt(boat,jetty);
     const tip=new T.Vector3(-5.13,.0815,0).applyAxisAngle(new T.Vector3(0,0,1),-pitch);
     tip.add(new T.Vector3(-32.31,.073,jetty));
     const local=boat.worldToLocal(tip.clone());
     assert.ok(local.x>=3.79&&local.x<=4.58,'tip over boarding tread');
     assert.ok(Math.abs(local.y-1.554)<.00015,'grille meets deck');
     for(const dx of [-.001,.001]){
       assert.ok(Math.abs(gangwayHeight(boat,tip.x+dx,jetty,pitch)-tip.y)<.0005)
     }
     assert.equal(gangwayHeight(boat,-30,jetty,pitch),.0275)
   }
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


test('the timber ramps connect the sand and both lookouts, keeping cars and umbrellas out',()=>{
 for(const [x,z] of [[-29,45],[-30,-39]]){
   let h=0;
   for(let i=0;i<=67;i++){
     const u=x+6.71-i*.084;
     const y=lookout(u,z);
     assert.ok(y>=h&&y-h<.036);
     assert.ok(!rail(u,z)&&rail(u,z,true));
     h=y
   }
   assert.equal(h,1.8);
   assert.ok(rail(x,z)&&rail(x-2.82,z)&&rail(x+1,z+2.55));
   for(const [,u,v] of cabanas){
     assert.ok(u>waterline(v)+1.2);
     assert.ok(Math.abs(x-u)>4.16||Math.abs(z-v)>3.91)
   }
 }
});

test('the ferry stays inside the frame at both lookouts. A movement releases the view without recalling it',()=>{
 const hero={root:{}},p=new T.Vector3(),shore={wake:new T.Vector4(),bells:{value:new T.Vector2()}};
 for(const [x,z] of [[-29,45],[-30,-39]])for(const aspect of [1280/720,390/844,320/568]){
   const camera=new T.PerspectiveCamera(61,aspect,.048,1800);
   camera.rotation.order='YXZ';
   let rings=0;
   const api={motion:{amount:1},foley(){rings++},clear(){}};
   const shuttle={crossing:false,remaining:13,hail(){if(this.crossing)return false;return this.crossing=true}};
   const v=lookoutView(T,camera,api,shore,shuttle,p);
   const step=input=>v.frame(1/60,input,hero,true,.82,Math.PI/2,-.16,61);
   p.set(x-2.39,1.8,z);
   assert.equal(v.prompt(),'Ring the pier bell');
   v.use();assert.equal(rings,1);
   for(let i=0;i<=780;i+=1){
     const {x:bx,z:bz,yaw}=ferryPath(i/780);
     shore.wake.set(bx,bz,yaw,1);shuttle.remaining=(780-i)/60;
     camera.fov=step({});camera.updateProjectionMatrix();camera.updateMatrixWorld();
     if(i<63||i>717||i%6)continue;
     for(const u of [-4.33,4.33])for(const w of [-15.6,15.6]){
       const point=new T.Vector3(u,0,w).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(new T.Vector3(bx,0,bz)).project(camera);
       assert.ok(Math.abs(point.x)<.99&&Math.abs(point.y)<1,'clipped float at '+[z,i,aspect,point.x,point.y])
     }
   }
   assert.equal(step({lookX:1}),0);
   assert.equal(v.prompt(),'Watch the ferry');
   v.use();assert.equal(rings,1);
   assert.equal(step({z:1}),0);
   api.reduced=true;shuttle.crossing=false;shuttle.remaining=13;
   v.use();assert.equal(step({}),0);assert.equal(rings,2);
   p.set(0,0,0);assert.equal(v.use(),false)
 }
});
