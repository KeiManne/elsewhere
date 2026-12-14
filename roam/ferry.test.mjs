import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ferryGuest,landing} from './ferry.js';
import {lanes,overlap} from './lanes.js';
import {human} from './cityPeople.js';

function between(side=-1,rate=60){
 const zia=human(T,0,false),p=new T.Vector3(-1.68,0,-59);
 const history=[],sounds=[],windows=[];
 const ride={root:new T.Group(),side,width:1.04,length:2.145,seatHeight:.63,roof:1.36,
   lowerGlass:(s,value)=>windows.push([s,value]),door:(s,open,seat,guest)=>history.push({s,open,seat,guest})};
 ride.root.position.copy(p);
 zia.root.position.set(p.x+side*2.38,0,p.z-.23);
 const cars=[ride],road=lanes(()=>false,cars);
 const api={foley:kind=>sounds.push(kind),motion:{amount:1},note:()=>{}};
 const traveller=ferryGuest(zia,road,api);
 let time=0,tickets=0;
 function advance(duration,car=ride,driver=null,speed=0){
   for(let i=0;i<Math.round(duration*rate);i++){
     const dt=1/rate;
     if((!tickets||traveller.walking)&&traveller.tick(dt,time,p,car,speed,.11,driver))tickets++;
     time+=dt;
     if(traveller.walking&&!traveller.busy){
       const {x,z}=zia.root.position;
       assert.equal(overlap(x,z,0,.26,0,ride),false,'clear the bumper')
     }
   }
   return tickets
 }
 return {p,ride,cars,zia,traveller,sounds,history,windows,advance}
}

test('Zia takes the opposite seat, then walks clear of both ends of the car to North Pier',()=>{
 for(const rate of [30,60,120])for(const side of [-1,1]){
   const {ride,zia,traveller,history,advance,sounds}=between(side,rate);
   traveller.driver({car:ride,side});
   assert.equal(traveller.busy,true);
   assert.equal(advance(.56),0);
   assert.ok(zia.root.position.z<ride.root.position.z-2.35,'both occupants have their own route');
   assert.equal(advance(4),0);
   assert.equal(traveller.aboard,ride);
   assert.ok(zia.root.userData.seated);
   assert.equal(traveller.drop(),true);
   assert.equal(advance(.52),0);
   assert.equal(advance(1),1);
   assert.equal(traveller.aboard,null);
   assert.equal(advance(12),1);
   assert.equal(!!traveller.walking,false);
   assert.ok(history.every(d=>d.guest&&d.s===-side));
   assert.ok(history.some(d=>d.open>.9));
   assert.equal(history.at(-1).open,0);
   assert.deepEqual(zia.root.scale.toArray(),[.88,.93,.93]);
   assert.ok(zia.root.position.distanceTo(new T.Vector3(landing.x,0,landing.z))<.09);
   assert.equal(sounds.filter(k=>k==='car-shut').length,2)
 }
});

test('a blocked door keeps the ticket with Zia until the driver moves clear',()=>{
 const {ride,traveller,advance,cars,p}=between();
 traveller.seat(ride,1);advance(.1);
 const truck={x:p.x+2.45,z:p.z,yaw:0,width:1.04,length:2.2};
 cars.push(truck);
 assert.equal(traveller.drop(),false);
 assert.equal(advance(.5),0);
 assert.equal(traveller.aboard,ride);
 cars.pop();
 assert.equal(traveller.drop(),true);
 assert.equal(advance(2),1)
});

test('changing cars transfers the same passenger and closing a cancelled door keeps her with Keith',()=>{
 const {ride,cars,traveller,advance,zia,p}=between();
 const driver={car:ride,side:ride.side};
 traveller.driver(driver);
 advance(.3,null,driver);
 traveller.cancel();advance(1,null);
 assert.ok(!traveller.busy&&!traveller.aboard);
 traveller.driver(driver);advance(4);
 traveller.driver({...driver,exit:true});advance(1.6,null);
 assert.equal(traveller.aboard,null);
 const next={...ride,root:new T.Group(),side:1};
 next.root.position.copy(p);next.root.position.x+=4;cars.push(next);
 traveller.driver({car:next,side:1});p.copy(next.root.position);advance(5,next);
 assert.equal(traveller.aboard,next);
 assert.ok(zia.root.position.x<p.x&&zia.root.position.x>p.x-1)
})

test('the spare changes hands once at either passenger window, including an early departure',()=>{
 for(const rate of [30,60,120])for(const side of [-1,1])for(const early of [true,false]){
   const {p,ride,zia,traveller,advance,windows,sounds}=between(side,rate);
   traveller.seat(ride,-side);advance(.1);
   assert.ok(traveller.drop());
   assert.equal(advance(2.2),1);
   assert.equal(zia.ticket.visible,true);
   assert.deepEqual(windows.at(-1),[-side,1]);
   const tip=zia.ticket.localToWorld(new T.Vector3(0,-.117,0)).sub(p);
   assert.ok(tip.y>.722&&tip.y<ride.roof&&tip.z<.2&&tip.z>-.81,'ticket at passenger window');
   assert.ok(Math.abs(tip.x+side*.82)<.11);
   assert.equal(advance(early?.13:1.28,ride,null,early?2:0),1);
   assert.equal(zia.ticket.visible,false);
   assert.deepEqual(windows.at(-1),[-side,0]);
   assert.equal(advance(12),1);
   assert.equal(sounds.filter(k=>k==='paper').length,1);
   assert.equal(traveller.walking,false)
 }
})
