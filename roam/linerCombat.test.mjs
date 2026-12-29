import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {telegraphState,deflectCheck,createHitStop,combatFX} from './linerCombat.js';

test('telegraphState progresses cleanly from idle to tell, windup and imminent flash',()=>{
 const idle=telegraphState(0,.91);
 assert.equal(idle.active,false);
 assert.equal(idle.phase,'idle');
 assert.equal(idle.imminent,false);
 assert.equal(idle.fillScale,0);

 const tell=telegraphState(.82,.91);
 assert.equal(tell.active,true);
 assert.equal(tell.phase,'tell');
 assert.equal(tell.imminent,false);

 const windup=telegraphState(.52,.91);
 assert.equal(windup.phase,'windup');
 assert.equal(windup.imminent,false);
 assert.ok(windup.fillScale>tell.fillScale);

 const imminent=telegraphState(.18,.91);
 assert.equal(imminent.phase,'imminent');
 assert.equal(imminent.imminent,true);
 assert.equal(imminent.colour,0xfff0a3);
 assert.ok(imminent.fillScale>windup.fillScale&&imminent.fillScale<=1)
});

test('deflectCheck rewards timed counter-swings inside the windup window and rejects out-of-range or idle targets',()=>{
 // Target mid-to-late windup within saber reach.
 const ok=deflectCheck(0,0,1.5,2,.28,.91,3.75);
 assert.equal(ok.deflected,true);
 assert.ok(ok.bonusStagger>0);
 assert.ok(Math.abs(ok.midX-.825)<1e-6&&Math.abs(ok.midZ-1.1)<1e-6);
 assert.ok(Math.abs(ok.yaw-Math.atan2(1.5,2))<1e-6);

 // Target idle (not winding up).
 const idle=deflectCheck(0,0,1,1,0,.91,3.75);
 assert.equal(idle.deflected,false);
 assert.equal(idle.bonusStagger,0);

 // Target too early in windup (just started telegraph).
 const early=deflectCheck(0,0,1,1,.85,.91,3.75);
 assert.equal(early.deflected,false);

 // Target out of saber reach.
 const far=deflectCheck(0,0,5,5,.2,.91,3.75);
 assert.equal(far.deflected,false)
});

test('createHitStop briefly cushions combat dt on full motion and stays zero under reduced motion',()=>{
 const stop=createHitStop();
 assert.equal(stop.active,false);

 // Reduced motion must never trigger or stall combat dt.
 assert.equal(stop.trigger(.055,true,1),0);
 assert.equal(stop.active,false);
 const reducedStep=stop.step(1/60,true,1);
 assert.equal(reducedStep.frozen,false);
 assert.equal(reducedStep.dt,1/60);

 // Impact motion disabled also bypasses hit-stop completely.
 assert.equal(stop.trigger(.055,false,0),0);
 assert.equal(stop.active,false);

 // Full motion triggers a brief capped hit-stop that releases cleanly.
 const dur=stop.trigger(.05,false,1);
 assert.ok(dur>.04&&dur<=.075);
 assert.equal(stop.active,true);
 const first=stop.step(1/60,false,1);
 assert.equal(first.frozen,true);
 assert.ok(first.dt<1/60);

 // After enough frames the freeze finishes cleanly.
 let finalStep;
 for(let i=0;i<6;i++)finalStep=stop.step(1/60,false,1);
 assert.equal(stop.active,false);
 assert.equal(finalStep.frozen,false);
 assert.equal(finalStep.dt,1/60)
});

test('combatFX emits impact sparks and directional deflect arcs cleanly in full and reduced motion',()=>{
 for(const reduced of [false,true]){
   const scene=new T.Scene();
   const fx=combatFX(T,scene,null,reduced);
   fx.emit({x:-10,y:1.2,z:45,floor:.05,yaw:.7,colour:0x45e8ff,deflect:true,heavy:true});
   for(let i=0;i<30;i++)fx.update(1/60);
   // Confirm all spark buffer vertices remain finite after ballistic bounces.
   const sparkLines=scene.children.find(o=>o.isLineSegments);
   assert.ok(sparkLines,'spark line pool attached to scene');
   const arr=sparkLines.geometry.attributes.position.array;
   for(let i=0;i<arr.length;i++)assert.ok(Number.isFinite(arr[i]));
   if(reduced)assert.equal(sparkLines.visible,false,'reduced motion skips ballistic spark spray');
   fx.dispose();
   assert.equal(scene.children.length,0,'dispose removes all combat FX objects from scene')
 }
});
