import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {resident} from './cityPeople.js';
import {wristAt} from './streetHands.js';

const v=()=>new T.Vector3();
function take(i,hz,inspect){
 const actor=resident(T,new T.Scene(),0,0,i,false),{act,root,limbs}=actor;
 root.rotation.set(0,0,0);root.scale.setScalar(1);
 const cues=[],dt=1/hz;
 function hear(kind,gain,pan){
   assert.ok(gain>0&&Math.abs(pan)<=1);
   cues.push(kind)
 }
 for(let frame=0;frame<6*hz;frame++){
   assert.ok(act.play(dt,3,false,0,hear));
   actor.update(dt,frame*dt,0,0,0,act.load);
   act.pose();
   if(inspect){root.updateMatrixWorld(true);inspect(actor,frame*dt)}
 }
 assert.ok(act.aside());assert.equal(act.aside(),'');
 assert.equal(act.play(dt,2,true,0),false);
 assert.ok(limbs.every(({wrist})=>wrist.visible));
 assert.equal(act.play(dt,13,false,0),false);
 assert.ok(act.play(dt,4,false,.73));
 assert.equal(act.angle,.73);assert.equal(act.aside(),'');
 return cues
}

test('street sounds follow the contact beats on slow and fast machines, even after the last line',()=>{
 for(const i of [2,7,8]){
   const cues=take(i,60);
   assert.deepEqual(take(i,30),cues);
   assert.deepEqual(take(i,120),cues);
   assert.equal(cues.length,i===7?4:8);
   assert.equal(resident(T,new T.Scene(),0,0,i,true).act,null)
 }
});
test('walking out of earshot keeps the act going without sending silent hits to Web Audio',()=>{
 for(const distance of [13.9,14,16.9]){
   const {act}=resident(T,new T.Scene(),0,0,8,false),heard=[];
   assert.ok(act.play(1/60,9,false,0));
   for(let frame=0;frame<300;frame++){
     assert.ok(act.play(1/60,distance,false,0,(_,level)=>heard.push(level)))
   }
   assert.equal(heard.length,distance<14?8:0);
   assert.ok(heard.every(level=>level>0));
   assert.equal(act.play(1/60,18,false,0),false);
   assert.ok(act.play(1/60,3,false,0))
 }
});
function wrists(actor,obj,kind,count){
 const grips=obj.children.filter(m=>m.name==='grip');
 let bent=0;
 for(const [i,{wrist,s}] of actor.limbs.entries()){
   assert.notEqual(wrist.visible,grips[i].visible);
   if(wrist.visible)continue;
   const target=wristAt(T,kind,s).applyMatrix4(grips[i].matrixWorld);
   assert.ok(wrist.getWorldPosition(v()).distanceTo(target)<.001);
   bent++
 }
 assert.equal(bent,count)
}
test('Pia keeps the cone and the gull carries the ice cream at the tip of its bill',()=>{
 let lifted=0;
 take(7,60,actor=>{
   const cone=actor.root.getObjectByName('cone'),scoop=actor.root.getObjectByName('scoop');
   wrists(actor,cone,'cone',1);
   if(!scoop.visible)return;
   const base=cone.localToWorld(v().set(0,.114,0));
   if(base.distanceTo(scoop.position)<.001)return;
   const head=cone.parent.children.filter(m=>m.isInstancedMesh)[1],matrix=new T.Matrix4();
   head.getMatrixAt(0,matrix);
   const bill=v().set(.122,-.009,0).applyMatrix4(matrix);
   const bite=scoop.localToWorld(v().set(0,.116,0));
   assert.ok(bill.distanceTo(bite)<.001);lifted++
 });
 assert.ok(lifted>100)
});
test('Luka keeps both hands on the bar and each plate tips onto its flat side without sinking',()=>{
 const last=[];
 take(8,120,(actor,t)=>{
   const bar=actor.root.getObjectByName('barbell');
   wrists(actor,bar,'brolly',2);
   for(const [i,plate] of bar.parent.children.filter(m=>m.name==='weight').entries()){
     const a=plate.rotation.z,base=plate.position.y-.263*Math.abs(Math.cos(a))-.058*Math.abs(Math.sin(a));
     assert.ok(base>=-1e-5);
     if(last[i])assert.ok(last[i].distanceTo(plate.position)<7/120);
     if(t>4.8)assert.ok(Math.abs(base)<1e-5&&Math.abs(Math.cos(a))<1e-5);
     last[i]=plate.position.clone()
   }
 })
});
test('Idris touches the ball twice, takes the rebound on his chin and lets the ball roll clear',()=>{
 let touching=false,hits=0,chin=Infinity;
 take(2,120,({limbs,root,head},t)=>{
   const ball=root.getObjectByName('basketball');
   assert.ok(ball.position.y>=.123*ball.scale.y-1e-5);
   const d=head.localToWorld(v().set(0,0,-.117)).distanceTo(ball.position);
   chin=Math.min(chin,d);
   if(t<1.44){
     const {s,wrist}=limbs[ball.position.x>0?1:0];
     const near=wrist.localToWorld(v().set(-s*.022,-.059,0)).distanceTo(ball.position)<.152;
     if(near&&!touching)hits++;
     touching=near
   }
   if(t>5)assert.ok(ball.position.z< -1.5)
 });
 assert.ok(chin>.102&&chin<.126);assert.equal(hits,2)
});
