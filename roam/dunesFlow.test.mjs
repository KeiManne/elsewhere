import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createFlow,resetFlow,crestLaunch,stepAir,landingFlow,targetSkiffSpeed} from './desertFlow.js';
import {makeSkiff} from '../sun/skiff.js';
import {buildDesertSkyLife} from './desertSkyLife.js';
import {height} from './terrain.js';

test('steep dune crests launch the skiff with extra boost pop while flat sand stays grounded',()=>{
 const flat=crestLaunch({pace:25,rise:.1,climb:.1,floorY:10,crestAheadY:10,ahead:2/25,dt:1/60,boost:true});
 assert.equal(flat,0);

 const slow=crestLaunch({pace:8,rise:4,climb:-2,floorY:10,crestAheadY:9.2,ahead:2/8,dt:1/60,boost:false});
 assert.equal(slow,0);

 const cruise=crestLaunch({pace:16,rise:5.2,climb:-1.4,floorY:20,crestAheadY:19.1,ahead:2/16,dt:1/60,boost:false});
 const boosted=crestLaunch({pace:26,rise:5.2,climb:-1.4,floorY:20,crestAheadY:19.1,ahead:2/26,dt:1/60,boost:true});
 assert.ok(cruise>4,'fast crest clears the lip');
 assert.ok(boosted>cruise,'boost adds crisp crest-jump pop');
 assert.ok(boosted<=9.6)
});

test('catching a downhill slip face carries flow momentum while flat landings compress harder',()=>{
 const flow=createFlow();
 // Simulate half a second of airtime peaking at 1.9 m.
 for(let i=0;i<30;i++){
   const t=i/60,alt=Math.max(.05,1.9*Math.sin(Math.PI*i/30));
   stepAir(flow,{alt,v:3-i*.2,turn:.6,pace:22,dt:1/60,reduced:false})
 }
 assert.ok(flow.airTime>.45);
 assert.ok(flow.peakAlt>1.8);
 assert.ok(flow.airBank<-.15,'steering banks the skiff in mid-air');
 assert.ok(flow.airView>.1);

 const clean=landingFlow(flow,{pace:22,v:-4.6,climb:-3.9,boost:true});
 assert.equal(clean.clean,true);
 assert.ok(clean.carryGain>1.5,'downhill catch awards momentum carry');
 assert.ok(clean.nextPace>23.5&&clean.nextPace<=31.5);
 assert.ok(targetSkiffSpeed(flow,1,0,true)>26,'top speed reflects active carry');

 // Carry decays smoothly once back on sand.
 for(let i=0;i<120;i++)stepAir(flow,{alt:0,v:0,turn:0,pace:20,dt:1/60,reduced:false});
 assert.ok(flow.carry<.05);
 assert.ok(Math.abs(flow.airBank)<.01);

 // Heavy flat landing should not award carry and should compress suspension harder.
 resetFlow(flow);
 for(let i=0;i<30;i++)stepAir(flow,{alt:1.5,v:-4,turn:0,pace:22,dt:1/60,reduced:false});
 const flat=landingFlow(flow,{pace:22,v:-8.5,climb:0,boost:true});
 assert.equal(flat.clean,false);
 assert.equal(flat.carryGain,0);
 assert.equal(flat.nextPace,22);
 assert.ok(flat.sinkImpulse>clean.sinkImpulse,'flat impact compresses suspension harder')
});

test('reduced motion keeps mid-air bank and camera breath steady',()=>{
 const flow=createFlow();
 for(let i=0;i<30;i++)stepAir(flow,{alt:2,v:2,turn:1,pace:24,dt:1/60,reduced:true});
 assert.equal(flow.airBank,0);
 assert.equal(flow.airView,0)
});

test('airborne skiff posture keeps gloves on the bars and trims mobile scarf shadows',()=>{
 const desk=new T.Scene(),mob=new T.Scene();
 mob.userData.touchAuto=true;
 const sDesk=makeSkiff(T,desk,()=>new T.Group(),{dust:false});
 const sMob=makeSkiff(T,mob,()=>new T.Group(),{dust:false});
 const [pilot]=sDesk.rider;
 const sleeves=pilot.children.filter(o=>o.name==='bracer');
 for(const air of [0,.5,1])for(const turn of [-1,0,1]){
   sDesk.update(1/60,4,25,turn,.18,-.12,air);
   for(const [i,cuff] of sleeves.entries()){
     const hand=cuff.localToWorld(new T.Vector3(0,-.346,0));
     const grip=new T.Vector3((2*i-1)*.324,1.253,-.378);
     assert.ok(pilot.parent.worldToLocal(hand).distanceTo(grip)<.001)
   }
 }
 const deskScarves=[],mobScarves=[];
 sDesk.root.traverse(o=>{if(o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.material?.side===T.DoubleSide)deskScarves.push(o)});
 sMob.root.traverse(o=>{if(o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.material?.side===T.DoubleSide)mobScarves.push(o)});
 assert.equal(deskScarves.length,2);
 assert.ok(deskScarves.every(m=>m.castShadow));
 assert.ok(mobScarves.every(m=>!m.castShadow))
});

test('desert sky life trims hawks on mobile and hides smoothly in space',()=>{
 const deskScene=new T.Scene(),lowScene=new T.Scene();
 lowScene.userData.lowPower=true;
 const area={ground:height,sky:{material:{uniforms:{twilight:{value:0}}}}};
 const desk=buildDesertSkyLife(T,deskScene,{reduced:false},area);
 const low=buildDesertSkyLife(T,lowScene,{reduced:false},area);
 assert.equal(desk.hawks.count,6);
 assert.equal(low.hawks.count,4);
 assert.equal(desk.hawks.castShadow,false);
 assert.equal(desk.contrails.castShadow,false);

 const p=new T.Vector3(0,0,0);
 desk.update(1/60,12,p,0);
 assert.equal(desk.root.visible,true);
 desk.update(1/60,13,p,.8);
 assert.equal(desk.root.visible,false)
});
