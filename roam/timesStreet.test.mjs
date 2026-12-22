import {test} from 'node:test';
import assert from 'node:assert/strict';
import {express} from './express.js';
import {timesStreet,stair,bottom,footprint,subway,awning,nearestAwning,roofHit,umbrella,shelter} from './timesStreet.js';

const street=timesStreet();
test('shelter, runoff and the camera use the same edge on Broadway’s diagonal',()=>{
 const nx=-Math.cos(.16),nz=Math.sin(.16);
 const [roof]=awning(1022610,0,30.5,93.8,nx,nz,43.9,6.299);
 assert.equal(roof.name,'THE LYREBIRD');
 const {x,z,depth,half}=roof;
 const a=x+nx*depth,b=z+nz*depth;
 assert.equal(nearestAwning([roof],a,b),roof);
 assert.equal(nearestAwning([roof],a+13*nx,b+13*nz),null);
 assert.equal(shelter(null,a,b),0);
 assert.equal(shelter(roof,a+nx,b+nz),0);
 assert.ok(shelter(roof,a,b)>0&&shelter(roof,a,b)<1);
 assert.equal(shelter(roof,a-nx,b-nz),1);
 assert.equal(shelter(roof,x+nz*(half+.4),z-nx*(half+.4)),0);
 assert.ok(!roofHit(roof,a,2.19,b));
 assert.ok(roofHit(roof,a,3.54,b));
 assert.ok(!roofHit(roof,a+nx,3.54,b+nz));
 assert.ok(roofHit(roof,x+nz*half,2.82,z-nx*half));
 assert.ok(!roofHit(roof,x+nz*half,5,z-nx*half));
 assert.deepEqual(awning(1022610,0,0,0,nx,nz,18,6.299),[])
});

test('a walker raises the shaft before the umbrella opens at the gutter',()=>{
 const roof={x:5,z:-1,nx:0,nz:1,depth:2,half:6};
 for(const hz of [30,60,120]){
   const n={x:3,z:0,yaw:-Math.PI/2,speed:1.5};
   for(let i=0;i<hz;i++){
     umbrella(n,roof,1/hz);
     assert.ok(n.reef>=n.tuck)
   }
   assert.equal(n.reef,1);assert.equal(n.tuck,1);
   n.x=10;
   for(let i=0;i<hz;i++){
     umbrella(n,roof,1/hz);
     if(i===Math.round(.4*hz))assert.ok(n.tuck<.01&&n.reef>.65)
   }
   assert.equal(n.reef,0);assert.equal(n.tuck,0)
 }
});

test('A camera clears low boxes and people while boots have to walk around them',()=>{
  const road=timesStreet(),actor={};
  road.box(0,14,.7,.42,1.13);
  road.post(0,16,.2,actor);
  assert.equal(road.blocked(0,14),true);
  assert.equal(road.blocked(0,14,1.129),true);
  assert.equal(road.blocked(0,14,1.13),false);
  assert.equal(road.blocked(0,16,.7),false);
  assert.equal(road.blocked(.4,16.4),false);
  assert.equal(road.blocked(.32,16.32),true);
  actor.down={fatal:true};
  assert.equal(road.blocked(.32,16.32),false)
});

test('Broadway plaza and Seventh Avenue follow the city survey',()=>{
  assert.ok(street.towers.length>600);
  assert.equal(street.squares.length,5);
  assert.equal(street.ground(34,209.78),0);
  assert.ok(street.squares.some(p=>footprint(p,34,209.78)));
  for(let z=-174;z<252;z++){
    assert.equal(street.ground(0,z),-.131);
    assert.equal(street.blocked(0,z),false)
  }
  for(const z of [-153,-74,5,85,165,248]){
    for(let x=-82;x<=80;x++)assert.equal(street.ground(x,z),-.131)
  }
});

test('Walk all 27 steps, stay inside the rails and stop at the top',()=>{
  const {toe,back,count,height,right}=stair;
  for(let i=0;i<count;i++){
    const z=toe-i*(toe-back)/count;
    assert.ok(Math.abs(street.ground(-21,z)-height*i/count)<1e-5);
    if(i>1){
      assert.equal(street.blocked(bottom(z),z),true);
      assert.equal(street.blocked(right,z),true)
    }
    if(i<count-1)assert.equal(street.blocked(-21,z),false)
  }
  assert.equal(street.blocked(-21,back),true)
});

test('Walk through the 42nd Street opening and come back at pavement height',()=>{
  const {x,z,run,length,count,depth}=subway;
  for(const direction of [1,-1])for(let i=0;i<=count;i++){
    const f=direction>0?i/count:1-i/count;
    assert.ok(Math.abs(street.ground(x,z+f*run)+depth*f)<1e-5);
    assert.equal(street.ground(x-2.7,z+f*run),0);
    assert.equal(street.ground(x+2.7,z+f*run),0)
  }
  assert.equal(street.ground(x,z+length-.1),-depth);
  assert.equal(street.ground(x,z-.5),0)
});

test('No part of the express resets in sight or leaves with a door open',()=>{
  let last=express(0);
  for(let i=1;i<=24*60;i++){
    const s=express(i/60);
    if(s.doors>0)assert.equal(s.speed,0);
    if(Math.abs(s.x)<17||Math.abs(last.x)<17)assert.ok(Math.abs(s.x-last.x)<.16);
    last=s
  }
  assert.deepEqual(last,express(0));
  assert.equal(express(4).doors,1)
});
