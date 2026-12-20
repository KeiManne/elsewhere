import {test} from 'node:test';
import assert from 'node:assert/strict';
import {express} from './express.js';
import {timesStreet,stair,bottom,footprint,subway} from './timesStreet.js';

const street=timesStreet();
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
