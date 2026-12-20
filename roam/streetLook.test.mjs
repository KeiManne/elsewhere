import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {streetLook} from './streetLook.js';

function cross(){
 const group=()=>new T.Group(),root=group(),head=group(),body=group();
 const limbs=[-1,1].map(()=>({arm:group(),elbow:group()}));
 const walker={root:group()},speaker={root:group()};
 speaker.root.position.set(.17,0,-3.17);walker.root.position.set(.62,0,-.33);
 const feet={speed:1.62,turn:0,alt:0};
 const look=streetLook(T,{root,head,body,limbs},[walker,speaker]);
 function tick(count){
   for(let i=0;i<count;i++){
     for(const joint of [body,head,...limbs.flatMap(l=>[l.arm,l.elbow])])joint.rotation.set(0,0,0);
     look.step(1/60,feet)
   }
   assert.equal(root.rotation.y,0);
   assert.equal(root.position.length(),0)
 }
 return {feet,tick,walker,speaker,head,body,limbs}
}

test('the forward shoulder slips past another walker, then the player looks ahead again',()=>{
 const {tick,walker,head,body,limbs}=cross();
 tick(16);
 assert.ok(head.rotation.y<-.42&&body.rotation.y<-.12);
 assert.ok(limbs[1].elbow.rotation.x>.19);
 assert.equal(limbs[0].elbow.rotation.x,0);
 walker.root.position.set(.2,0,1.4);tick(70);
 assert.ok(Math.abs(body.rotation.y)<.008&&Math.abs(head.rotation.y)<.005)
});
test('the player follows the prop in the actor’s frame, looks up when it flies, and ignores hidden actors',()=>{
 const {tick,speaker,head,body,walker,feet}=cross();
 feet.speed=0;
 speaker.act={focus:new T.Vector3(.3,.16,0)};
 speaker.root.rotation.y=Math.PI;
 tick(19);assert.ok(head.rotation.x<-.32&&head.rotation.y>0);
 speaker.act.focus.set(1.64,3.4,0);tick(59);
 assert.ok(head.rotation.x>.36&&head.rotation.y>.27&&body.rotation.y>.08);
 walker.down={};speaker.root.visible=false;tick(80);
 assert.ok(Math.abs(head.rotation.y)<.003&&Math.abs(head.rotation.x)<.003)
});
test('a passerby cannot hold the gaze forever, even at a standstill',()=>{
 const {tick,head,feet}=cross();
 feet.speed=0;tick(35);assert.ok(head.rotation.y<-.53);
 tick(83);assert.ok(Math.abs(head.rotation.y)<.047);
 feet.fall=true;tick(1);assert.equal(head.rotation.y,0)
});
