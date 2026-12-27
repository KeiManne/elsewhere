import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,departing,platform} from './tramLine.js';
import {tramRide} from './tramRide.js';
import recordings from './voices/lines.json' with {type:'json'};

function boarding(start,side,amount=1,reduced=false){
 const view=[],spoken=[],flags=new Set();
 flags.remove=name=>flags.delete(name);
 const hud={append:(...args)=>view.push(...args),classList:flags};
 const api={reduced,motion:{amount},hud,storage:{getItem(){}},clear(){},note(){},speak(_,text){assert.ok(recordings[text],text);spoken.push(text)}};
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
   const tram=stop.ride.car;
   assert.ok(tram.pull>0&&tram.requestStop);
   assert.equal(stop.skip.textContent,'Skip to Town Hall');
   assert.equal(stop.ride.prompt(),'');
   stop.arrive(1);assert.equal(tram.requestStop,false);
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

test('A wave belongs to the stopped driver, survives a skipped trip and gets one reply on board',()=>{
 const old=globalThis.document;
 globalThis.document={createElement:()=>({style:{},remove(){}})};
 try{
   for(const reduced of [false,true])for(const s of [-1,1]){
     const store=new Map(),calls=[],hud={append(){},classList:{add(){},remove(){}}};
     const api={hud,reduced,motion:{amount:1},clear(){},note(){},storage:{
       setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)
     },speak(name,line,button,run,radio,credit,delay,take){
       if(/chuck a left|rails|windscreen/.test(line)){
         assert.equal(take,s>0?'Flinders / '+line:line);
         assert.equal(radio,line.includes('windscreen'));
         assert.ok(recordings[take],take);
         assert.notEqual(recordings[line],recordings['Flinders / '+line])
       }
       const call={line};calls.push(call);this.speaker=name;
       return ()=>call.done
     },stopVoice(){this.speaker=null}};
     const p={set(x,y,z){Object.assign(this,{x,y,z})}};
     const t=departing(s),other=departing(-s),fleet=[t,other];
     const trip=tramRide(api,{fleet},p);
     const yaw=s>0?0:Math.PI;
     t.z=-333;t.at=1;p.set(t.x,10.45,t.z+s*10.4);
     assert.equal(trip.prompt(yaw),'');
     t.speed=0;
     assert.equal(trip.prompt(yaw+Math.PI),'');
     assert.match(trip.prompt(yaw),/Wave/);
     trip.use(yaw);trip.use(yaw);
     assert.equal(calls.length,1);
     assert.ok(t.ringing);
     const advanceTime=n=>{
       for(let i=0;i<n;i++){
         for(const car of fleet)advance(car,1/60,p,trip.car===car);
         trip.update(1/60,i/60,{lookX:0,lookY:0})
       }
     };
     advanceTime(48);
     const cam={position:{y:12},rotation:{y:yaw,x:0}};
     assert.equal(trip.frame(cam,true)>0,!reduced);
     assert.equal(trip.gesture>0,!reduced);
     assert.equal(t.palm>.5,!reduced);
     trip.update(.01,1,{x:1});advanceTime(42);
     assert.equal(trip.frame(cam,true),0);
     trip.clear();t.waved=false;t.wait=0;t.speed=0;t.z=p.z-s*10.4;
     trip.use(yaw);assert.equal(calls.at(-1).line,'Still on rails, mate.');
     function board(direction){
       trip.clear();
       p.set(4.29*direction,10.706,platform(direction<0?0:2,direction));
       trip.use();
       for(let i=0;i<600&&!api.speaker;i++)advanceTime(1)
     }
     board(-s);
     assert.doesNotMatch(calls.at(-1).line,/windscreen/);
     board(s);assert.match(calls.at(-1).line,/windscreen/);
     trip.express();advanceTime(190);board(s);
     assert.match(calls.at(-1).line,/windscreen/);
     calls.at(-1).done=true;advanceTime(1);
     const seen=calls.length;
     board(s);
     assert.ok(!calls.slice(seen).some(c=>c.line.includes('windscreen')));
     trip.dispose()
   }
 }finally{if(old)globalThis.document=old;else delete globalThis.document}
});
