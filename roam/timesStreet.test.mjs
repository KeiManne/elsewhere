import {test} from 'node:test';
import assert from 'node:assert/strict';
import {timesStreet,stair,bottom,footprint} from './timesStreet.js';

const street=timesStreet();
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
