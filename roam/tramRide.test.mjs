import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,departing,platform} from './tramLine.js';
import {tramRide} from './tramRide.js';

function boarding(start,side,amount=1,reduced=false){
 const view=[],spoken=[],flags=new Set();
 flags.remove=name=>flags.delete(name);
 const hud={append:(...args)=>view.push(...args),classList:flags};
 const api={reduced,motion:{amount},hud,clear(){},note(){},speak(_,text){spoken.push(text)}};
 const p={x:4.29*side,z:platform(start,side),set(x,y,z){Object.assign(this,{x,y,z})}};
 const fleet=[departing(-1),departing(1)];
 const old=globalThis.document;
 globalThis.document={createElement:()=>({style:{},remove(){view.splice(view.indexOf(this),1)}})};
 const ride=tramRide(api,{fleet},p);
 assert.match(ride.prompt(),/Ride to/);
 ride.use();assert.ok(flags.has('riding'));
 if(old)globalThis.document=old;else delete globalThis.document;
 let time=0;
 function until(goal,max=104){
   const dt=1/60,limit=time+max;
   while(!goal()){
     assert.ok(time<limit,'Timed out at '+p.z+' waiting for '+goal.toString());
     time+=dt;
     for(const car of fleet)advance(car,dt,p,car===ride.car);
     const pose=ride.update(dt,time,{lookX:time>16&&time<18?23:0,lookY:0});
     if(pose)assert.ok(Number.isFinite(pose.yaw+pose.pitch))
   }
 }
 function arrive(at){
   until(()=>!ride.car);
   assert.ok(view.every(item=>item.hidden));
   assert.ok(!flags.size);
   assert.equal(p.z,platform(at,side));
   assert.equal(Math.sign(p.x),side);
   ride.dispose();
   assert.ok(!view.length)
 }
 return {ride,spoken,until,arrive,skip:view[0],flags}
}

test('Board either way, ask for Town Hall once, alight, board again or ride through',()=>{
 for(const side of [-1,1]){
   const start=side<0?0:2,end=2-start;
   const stop=boarding(start,side);
   stop.until(()=>!!stop.ride.prompt(),18);
   stop.ride.use();stop.ride.use();
   assert.ok(stop.ride.car.pull>0);
   assert.equal(stop.skip.textContent,'Skip to Town Hall');
   assert.equal(stop.ride.prompt(),'');
   stop.arrive(1);
   const onward=boarding(1,side);
   onward.until(()=>!onward.skip.hidden,18);
   assert.equal(onward.ride.prompt(),'');
   onward.arrive(end);
   const direct=boarding(start,side);
   direct.arrive(end);
   assert.ok(direct.spoken.some(line=>line.startsWith('Town Hall')));
   assert.match(direct.spoken.at(-1),side<0?/Chinatown/:/Flinders/)
 }
});

test('Express works with a moving camera, motion off, or reduced motion, and can be interrupted',()=>{
 for(const [amount,reduced] of [[1,false],[0,false],[.4,false],[1,true]]){
   for(const j of [0,1]){
     const via=boarding(j,-1,amount,reduced);
     via.until(()=>!via.skip.hidden,18);
     via.ride.express();via.ride.express();via.arrive(2)
   }
   const trip=boarding(2,1,amount,reduced);
   trip.until(()=>!!trip.ride.prompt(),18);
   trip.ride.use();trip.ride.express();trip.arrive(1);
   const abort=boarding(0,-1,amount,reduced);
   abort.until(()=>!abort.skip.hidden,18);
   abort.ride.express();abort.ride.clear();
   assert.ok(abort.skip.hidden&&!abort.ride.car&&!abort.flags.size)
 }
});
