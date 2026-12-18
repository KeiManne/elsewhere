import {test} from 'node:test';
import assert from 'node:assert/strict';
import {traffic} from './seventh.js';
import {timesStreet} from './timesStreet.js';
import {overlap} from './lanes.js';

test('Cars follow surveyed roadbeds and yield to the opposing crossing',()=>{
  const street=timesStreet(),{fleet,lights,step}=traffic();
  const witness=fleet.map(car=>car.travel);
  const phases=new Set();
  for(let i=0;i<72*30;i++){
    step(1/30,i/30,{x:24,z:21});
    for(const b of lights){
      phases.add(b.ns+','+b.ew);
      assert.ok(!(b.ns&&b.ew));
      assert.ok(!(b.walk&&b.ns||b.go&&b.ew));
      assert.ok(!(b.horizontal&&b.vertical))
    }
    if(i%6)continue;
    for(const b of fleet){
      if(b.z>310||Math.abs(b.x)>140)continue;
      assert.ok(!street.under(b.x,b.z,b.width),'tyre on kerb at '+[b.x,b.z]);
    }
  }
  assert.equal(phases.size,5);
  for(const b of fleet)assert.ok(b.travel-witness[b.id]>32)
});

test('A pedestrian staying in the intersection holds traffic until the lane clears',()=>{
  const {fleet,step}=traffic(),p={x:.46,z:5.48};
  let stopped;
  for(let i=0;i<60*97;i++){
    if(i===60*55){p.x=10;p.z=-7}
    step(1/60,i/60,p);
    if(i%7)continue;
    for(const a of fleet){
      assert.ok(!overlap(p.x,p.z,0,.31,0,a));
      if(!stopped&&a.speed===0&&Math.hypot(a.x-p.x,a.z-p.z)<4)stopped={a,travel:a.travel};
      for(const b of fleet)if(a.id<b.id&&Math.abs(a.x-b.x)<4&&Math.abs(a.z-b.z)<5)
        assert.ok(!overlap(a.x,a.z,a.yaw,a.width,a.length,b))
    }
  }
  assert.ok(stopped&&stopped.a.travel-stopped.travel>12)
});

test('Braking dips the nose and the parked suspension goes still at each frame rate',()=>{
 for(const hz of [30,60,120]){
   const {step,fleet}=traffic(),stop=new Map();
   let dip=0,rise=0,rest=false;
   for(let f=0;f<12*hz;f++){
     step(1/hz,f/hz,{x:24,z:21});
     for(const car of fleet){
       if(car.brake>.5)dip=Math.min(dip,car.pitch);
       rise=Math.max(rise,car.pitch);
       assert.ok(Math.abs(car.steer)<.021&&Math.abs(car.height)<.03);
       if(car.speed)stop.delete(car);
       else if(!stop.has(car))stop.set(car,f);
       else if(f-stop.get(car)>hz*1.6){
         assert.ok(Math.abs(car.dive)+Math.abs(car.bounce)<.0001);
         rest=true
       }
     }
   }
   assert.ok(rest&&dip<-.03&&dip>-.054&&rise>.013&&rise<.03)
 }
});
