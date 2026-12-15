import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stairs,floor,top,length,steps,clear,passage,waypoint,approach,walk,consignment} from './packingFloor.js';
import {lives,packingFight} from './packingFight.js';

const dt=1/60;
const home=stairs(length);
test('the top landing, stair treads and lower floor agree in both directions',()=>{
 assert.equal(stairs(-1).y,top);
 assert.equal(home.y,floor);assert.equal(home.step,steps);
 assert.ok(clear(home.x,home.z));
 let prev=stairs(0);
 for(let i=1;i<=800;i++){
   const p=stairs(i*length/800);
   assert.ok(p.y<=prev.y&&prev.y-p.y<.016);
   assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<.02);
   assert.ok(Math.abs(p.yaw-prev.yaw)<.035);
   prev=p
 }
});

test('both sides of each bench lead back to the foot of the stairs',()=>{
 assert.ok(!clear(consignment.x,consignment.z));
 assert.ok(!passage({x:-2.1,z:-4},{x:-2.1,z:-1}));
 let sites=0;
 for(let x=-5.3;x<7.6;x+=.57)for(let z=-4.5;z<4.6;z+=.64){
   if(!clear(x,z))continue;
   sites++;
   const p={x,z};
   for(let i=0;i<540;i++){
     const q=waypoint(p,home);
     approach(p,q.x,q.z,3.58*dt);
     assert.ok(clear(p.x,p.z));
     if(Math.hypot(p.x-home.x,p.z-home.z)<.14)break
   }
   assert.ok(Math.hypot(p.x-home.x,p.z-home.z)<.14,'return from '+x+', '+z)
 }
 assert.ok(sites>175);
 const p={x:-1.5,z:-1.1};
 for(let i=0;i<100;i++)walk(p,0,-.047);
 assert.ok(p.z>-1.45)
});

function start(won=false){
 const p={...home},sounds=[];
 const game=packingFight(p,won,type=>sounds.push(type));
 const tick=(n,walk=false,guard=false,strike=false)=>{
   for(let i=0;i<n;i++)game.update(dt,walk?-3.58*dt:0,0,guard,strike)
 };
 return {p,game,sounds,tick}
}
test('arrive safely, walk out of cover, see the wind-up, take damage and retry',()=>{
 const {p,game,tick}=start();
 tick(450);assert.equal(game.engaged,false);
 tick(34,true);assert.ok(game.engaged);tick(22);
 assert.equal(p.hp,lives);assert.ok(game.guards[0].wind>0);
 tick(26);assert.equal(p.hp,lives-1);assert.ok(p.stagger&&p.hurt);
 tick(460);assert.ok(game.lost&&!game.won&&p.down.fatal);
 const retry=start();
 assert.equal(retry.p.hp,lives);
 assert.ok(retry.game.guards.every(g=>g.hp===3&&!g.down))
});

test('a held guard takes the impact, both guards must fall and the shift stays clear on return',()=>{
 const {p,game,tick,sounds}=start();
 tick(40,true);tick(56,true,true);
 assert.equal(p.hp,lives);assert.ok(sounds.includes('leather'));
 let first=false;
 for(let i=0;i<400&&!game.won;i++){
   tick(1,true,false,true);
   if(game.guards.filter(g=>!g.hp).length===1){first=true;assert.equal(game.won,false)}
   assert.ok(clear(p.x,p.z))
 }
 assert.ok(first&&game.won&&!game.lost);
 tick(144);
 assert.ok(game.guards.every(g=>g.down.fatal&&g.down.time>1));
 const revisit=start(true);
 revisit.tick(570,true);
 assert.ok(revisit.game.won&&!revisit.game.engaged);
 assert.equal(revisit.p.hp,lives)
});

test('the second guard’s counter can be blocked on sight',()=>{
 for(const respond of [false,true]){
   const {p,game,tick,sounds}=start();
   let counter=false;
   for(let i=0;i<470&&!game.won;i++){
     const guard=game.guards[1];
     const exposed=!guard.braced&&guard.wind>0;
     if(exposed)counter=true;
     tick(1,true,respond&&exposed,!(respond&&exposed))
   }
   assert.ok(counter&&game.won);
   assert.equal(p.hp,lives-(respond?0:1));
   assert.equal(sounds.filter(s=>s==='leather').length,respond?2:1)
 }
});
