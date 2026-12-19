import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,alongLine,arrival,departing,platform,carriageRide,railLength} from './tramLine.js';
import {blocksFoot,elevation} from './riverWalk.js';
import {lanes} from './lanes.js';
import {gate,littleBourke,northMast,interval} from './tramStreets.js';

const street=lanes(blocksFoot);

test('each wheelset crosses the same joint once, with no impacts on a skip or while stopped',()=>{
 for(const rate of [30,60,120])for(const s of [-1,1]){
   const car=departing(s),spring=carriageRide(),hits=[];
   const seam=-15*railLength;
   car.z=seam-s*6;
   spring(car,0);
   let peak=0;
   while((car.z-seam)*s<6){
     car.z+=s*car.speed/rate;spring(car,1/rate);
     if(car.strike!==null)hits.push(car.strike);
     peak=Math.max(peak,Math.abs(car.heave))
   }
   assert.equal(hits.length,4);
   for(const z of hits)assert.ok((z-seam)*s>=-1e-7&&(z-seam)*s<car.speed/rate+1e-6);
   assert.ok(peak>.001&&peak<.02);
   car.speed=0;spring(car,1/rate);
   assert.ok(car.trim<0);
   for(let i=0;i<rate*2;i++){
     spring(car,1/rate);assert.equal(car.strike,null)
   }
   assert.ok(Math.abs(car.trim)+Math.abs(car.heave)<1e-5);
   car.z=platform(1,s);car.speed=3.1;spring(car,1/rate);
   assert.deepEqual([car.strike,car.heave,car.trim],[null,0,0])
 }
});
test('both boards follow the car, its doors and the actual direction of travel',()=>{
 for(const s of [-1,1]){
   const car={...departing(s),at:0,z:platform(0,s)-31*s};
   const phases=new Set(),p={x:4.31*s,z:platform(0,s)};
   assert.equal(arrival({...car,speed:0},0),'Waiting');
   for(let n=0;n<1400;n++){
     advance(car,1/60,p,false);
     phases.add(arrival(car,0))
   }
   assert.deepEqual([...phases],['Arriving','Doors open','Closing','Departing',''])
 }
});
const walk=(x,z,u,v)=>{
 const count=Math.ceil(Math.hypot(u-x,v-z)*10);
 for(let i=0;i<=count;i++){
   const px=x+(u-x)*i/count,pz=z+(v-z)*i/count;
   assert.ok(street.safe(px,pz),'Obstruction at '+px.toFixed(2)+', '+pz.toFixed(2))
 }
};
test('Each tram stops at its own doors in route order and holds them open at rest',()=>{
 for(const direction of [-1,1])for(const hz of [30,60,120]){
   const car=departing(direction),visits=[],seconds=[0,0,0];
   for(let i=0;i<hz*166;i++){
     const prior=car.z;
     advance(car,1/hz,{x:17,z:0},false);
     assert.ok((car.z-prior)*direction>=0);
     if(!car.open){
       if(visits.length===3)break;
       continue
     }
     if(visits.at(-1)!==car.at)visits.push(car.at);
     assert.equal(car.z,platform(car.at,direction));
     assert.equal(car.speed,0);
     if(car.open>.99)seconds[car.at]+=1/hz
   }
   assert.deepEqual(visits,direction<0?[0,1,2]:[2,1,0]);
   for(const dwell of seconds)assert.ok(dwell>4.9&&dwell<5.3)
 }
});
test('Give way before the crossing and clear it when someone reaches a cab already alongside',()=>{
 for(const s of [-1,1]){
   const car=departing(s),p={x:car.x,z:-329};
   car.z=p.z-46*s;car.at=s<0?1:0;
   for(let i=0;i<600;i++)advance(car,1/60,p,false);
   assert.ok((p.z-car.z)*s>9);
   assert.equal(car.speed,0);
   // A pedestrian can take another step towards the bumper after the
   // tram stops. Keep the brakes on all the way to the collision hull.
   p.z=car.z+s*8.342;
   advance(car,1/60,p,false);
   assert.equal(car.speed,0);
   p.x=s*3.26;
   car.z=p.z-7.7*s;car.speed=9;
   for(let i=0;i<180;i++)advance(car,1/60,p,false);
   assert.ok((car.z-p.z)*s>8)
 }
});
test('The station ramp, both Town Hall platforms and Little Bourke Street are linked on foot',()=>{
 walk(-13,-160,-4.33,-160);
 walk(-4.33,-160,-4.33,-79);
 walk(4.21,-95,4.21,-72);
 walk(4.21,-72,12,-72);
 assert.equal(alongLine({x:-13,z:-131}),undefined);
 assert.equal(alongLine({x:4.22,z:platform(0,1)}),undefined);
 assert.equal(alongLine({x:-4.31,z:platform(2,-1)}),undefined);
 for(const s of [-1,1]){
   walk(s*4.272,-224,s*4.272,-818);
   walk(s*6.68,-224,s*6.68,-818);
   for(let j=0;j<3;j++){
     const z=platform(j,s),x=s*4.277;
     assert.ok(Math.abs(elevation(x,z)-10.706)<.001);
     if(j===1||j===0&&s<0||j===2&&s>0)assert.deepEqual(alongLine({x,z}),{j,s,z})
   }
   assert.equal(street.safe(s*10.499,northMast-interval*6),false);
   assert.equal(street.safe(gate,littleBourke+s*3.741),false)
 }
 walk(-11,-444,15,-444);
 walk(-10,littleBourke,116.96,littleBourke);
 walk(116.96,littleBourke,116.96,-856.1);
 walk(116.96,-822.95,135.5,-822.95);
 assert.equal(street.safe(115.86,-812.3),false);
 assert.equal(street.safe(120.72,-827.47),false)
});
