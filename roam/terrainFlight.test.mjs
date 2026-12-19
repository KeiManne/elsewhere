import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surveyTerrain,sites,suitStep} from './surveyTerrain.js';
import {terrainFlight} from './terrainFlight.js';

test('boots slide along a scarp, clear a low rim while airborne and fall off the lip',()=>{
 const cliff=x=>x*2;
 const step=suitStep(cliff,0,0,0,.12,.07,7,4);
 assert.ok(Math.abs(step.x)<.001&&Math.abs(step.vx)<.001);
 assert.equal(step.z,.07);assert.equal(step.vz,4);
 assert.equal(step.drop,false);
 assert.equal(suitStep(cliff,0,.49,0,.12,0,7,0).x,.12);
 assert.equal(suitStep(cliff,0,0,0,-.12,0,-7,0).drop,true);
 assert.equal(suitStep(x=>x*.7,0,0,0,-.12,0,-7,0).drop,false)
});

const rest={x:0,z:0,lookX:0,lookY:0};
for(const key of Object.keys(sites))test(key+' guides from either side of the ridge and lands on the same spot',()=>{
 const {height,site:{field}}=surveyTerrain(key);
 const dock={x:field.x,z:field.z+7.45,yaw:0};
 for(const [x,z,yaw] of [[0,0,0],[field.x,field.z-600,0],[100,260,3],[dock.x,dock.z,2]]){
   const pilot=terrainFlight(x,z,yaw,height,height),{p}=pilot;
   pilot.route(dock);
   let steps=0;
   for(;steps<2400;steps++){
     const landed=pilot.step(1/60,rest);
     assert.ok(p.y>=height(p.x,p.z)-.001,'below terrain');
     if(landed)break
   }
   assert.ok(steps<2400,JSON.stringify(p));
   assert.deepEqual([p.x,p.z,p.altitude,p.yaw],[dock.x,dock.z,0,0])
 }
});

test('manual steering overrides a signal, clears cliffs and holds a selected heading on touchdown',()=>{
 const {height}=surveyTerrain('mars');
 const pilot=terrainFlight(0,0,0,height,height),{p}=pilot;
 pilot.route({x:269,z:-583,yaw:0});
 for(let i=0;i<900;i++){
   pilot.step(1/60,i<56?rest:{...rest,z:1,boost:true,x:i<80?.67:0,jump:i>165&&i<208});
   assert.ok(p.y>=height(p.x,p.z));
   if(i>300)assert.ok(p.altitude>=1.16)
 }
 assert.equal(pilot.guide,null);
 assert.ok(Math.hypot(p.x,p.z)>1000&&p.speed>118);
 const approach={x:p.x,z:p.z,yaw:p.yaw};
 pilot.land(approach);
 for(let i=0;i<480;i++)if(pilot.step(1/60,{...rest,z:1}))break;
 assert.deepEqual([p.altitude,p.x,p.z],[0,approach.x,approach.z])
});

test('both swept tips and the nose stay above the ridge in a boosted bank',()=>{
 for(const key of Object.keys(sites)){
   const {height}=surveyTerrain(key);
   for(const yaw of [-2.34,-.78,1.56,2.34]){
     const pilot=terrainFlight(0,0,yaw,height,(x,z)=>height(x,z)+1.4);
     for(let i=0;i<1680;i++){
       pilot.step(1/60,{...rest,z:1,x:i>460?.58*Math.sin(i*.0071):0,boost:i<1100,lookY:i>1000?.4:0});
       if(i<96)continue;
       const {x,y,z,yaw:a,pitch,bank}=pilot.p;
       for(const w of [-3.42,0,3.42]){
         const u=w*Math.cos(bank),v=w?1.41:-1.42;
         const floor=height(x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v);
         assert.ok(y+(w?.72:.16)+Math.sin(bank)*w-Math.sin(pitch)*v>floor,key+' tip '+w+' tick '+i)
       }
     }
   }
 }
});
