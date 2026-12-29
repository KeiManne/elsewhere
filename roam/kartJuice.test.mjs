import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
 tier,tierProgress,sparkSpec,turboColour,turboCoreColour,backfireDuration,
 slipstreamState,slipstreamStep,slipstreamVisuals,startBoostGrade,revSweetSpot
} from './kartDrift.js';
import {trickPose,airTimeCallout,rivalSpacing} from './kartMotion.js';
import {lapBook,formatSplitDelta} from './circuitGhost.js';
import {startingLights} from './startingLights.js';
import {circuitSound} from './circuitSound.js';

test('drift wheel sparks escalate across Blue MT, Orange SMT and Magenta UMT with exhaust backfire and FOV punch',()=>{
 const pre=sparkSpec(.2,1);
 const mt=sparkSpec(.45,1);
 const smt=sparkSpec(.92,1);
 const umt=sparkSpec(1.45,1);

 assert.equal(pre.level,0);
 assert.equal(mt.level,1);assert.equal(mt.colour,turboColour[1]);assert.equal(mt.coreColour,turboCoreColour[1]);
 assert.equal(smt.level,2);assert.equal(smt.colour,turboColour[2]);assert.equal(smt.coreColour,turboCoreColour[2]);
 assert.equal(umt.level,3);assert.equal(umt.colour,turboColour[3]);assert.equal(umt.coreColour,turboCoreColour[3]);

 assert.ok(pre.count<mt.count&&mt.count<smt.count&&smt.count<umt.count);
 assert.ok(pre.intensity<mt.intensity&&mt.intensity<smt.intensity&&smt.intensity<umt.intensity);
 assert.ok(pre.size<mt.size&&mt.size<smt.size&&smt.size<umt.size);
 assert.ok(pre.length<mt.length&&mt.length<smt.length&&smt.length<umt.length);

 assert.equal(tierProgress(0),0);
 assert.ok(tierProgress(.16)>.49&&tierProgress(.16)<.51);
 assert.equal(tierProgress(.32),0);
 assert.equal(tierProgress(1.6),1);

 // Release backfire & dynamic camera FOV punch scale with turbo tier and decay smoothly.
 const out={};
 const bf1=sparkSpec(0,0,1,.04,out);
 const punch1=bf1.fovPunch,flare1=bf1.backfire;
 const bf3=sparkSpec(0,0,3,.04,out);
 assert.equal(bf3,out);
 assert.ok(bf3.backfire>flare1&&bf3.fovPunch>punch1);
 const expired=sparkSpec(0,0,3,backfireDuration+.01,out);
 assert.equal(expired.backfire,0);assert.equal(expired.fovPunch,0)
});

test('slipstream builds streaks behind a rival, chains across active boosts, snaps cleanly and clears on spin',()=>{
 const state=slipstreamState(),vis={};
 assert.equal(slipstreamVisuals(state,vis).visible,false);

 // Build charge while suppressing snap during an active Mini-Turbo.
 let evt='';
 for(let i=0;i<50;i++)evt=slipstreamStep(state,1/60,true,false,true);
 assert.equal(evt,'charging');
 assert.ok(state.slip>.74&&state.draft===0);
 slipstreamVisuals(state,vis);
 assert.ok(vis.visible&&vis.charge===1&&vis.active===0);

 // The moment the prior boost ends, slipstream snaps straight into draft boost.
 evt=slipstreamStep(state,1/60,true,false,false);
 assert.equal(evt,'snap');
 assert.ok(state.draft>1.1&&state.snap>.35&&state.slip===0);
 slipstreamVisuals(state,vis);
 assert.ok(vis.visible&&vis.active>0&&vis.snap>0&&vis.colour===0x5ef6ff);

 // Active phase decays cleanly to zero.
 for(let i=0;i<80;i++)slipstreamStep(state,1/60,false,false,false);
 assert.equal(state.draft,0);assert.equal(state.snap,0);
 assert.equal(slipstreamVisuals(state,vis).visible,false);

 // Spinning out or going airborne cancels charging immediately.
 for(let i=0;i<30;i++)slipstreamStep(state,1/60,true,false,false);
 assert.ok(state.slip>.4);
 assert.equal(slipstreamStep(state,1/60,true,true,false),'');
 assert.equal(state.slip,0)
});

test('ramp jump-trick animation completes a clean 360 wheelie and formats clean air-time callouts',()=>{
 const start=trickPose(0,false,false);
 const midKart=trickPose(.5,false,false);
 const midBike=trickPose(.5,true,false);
 const midGold=trickPose(.5,true,true);
 const end=trickPose(1,true,true);

 assert.equal(start.spin,0);assert.equal(start.pitch,0);
 assert.ok(midKart.spin>Math.PI&&midKart.spin<Math.PI*2);
 assert.ok(midKart.pitch>0&&midBike.pitch>midKart.pitch&&midGold.pitch>midBike.pitch);
 assert.ok(Math.abs(end.spin-Math.PI*2)<1e-9);
 assert.ok(Math.abs(end.pitch)<1e-6&&Math.abs(end.roll)<1e-6&&Math.abs(end.lift)<1e-6);

 const calls=[
   airTimeCallout(1.12,true,false),
   airTimeCallout(1.48,true,true),
   airTimeCallout(.95,false,false),
   airTimeCallout(.45,false,false)
 ];
 assert.equal(calls[0],'Clean trick! 1.12 s air');
 assert.equal(calls[1],'Gold ramp trick! 1.48 s air');
 assert.equal(calls[2],'0.95 s air');
 assert.equal(calls[3],'');
 for(const text of calls)assert.ok(!/[—–‒―·]/.test(text),'banned punctuation in '+text)
});

test('countdown start-boost grades early, good and perfect windows and drives rev sweet-spot glow',()=>{
 assert.equal(startBoostGrade(1.4),null);
 assert.equal(startBoostGrade(.8)?.grade,'early');
 const good=startBoostGrade(.45);
 const perfect=startBoostGrade(.2);
 assert.equal(good?.grade,'good');
 assert.equal(perfect?.grade,'perfect');
 assert.ok(perfect.speed>good.speed&&perfect.boost>good.boost&&perfect.kick>good.kick);

 const sweet=revSweetSpot(.22,false,'');
 assert.ok(sweet.active&&sweet.inWindow&&!sweet.primed&&sweet.glow>.5);
 const locked=revSweetSpot(.18,true,'perfect');
 assert.ok(locked.primed&&locked.perfect&&locked.glow===1&&locked.colour===0x5effcb);

 // Gantry pulse brightens road spill in the amber window without dirtying instanceColor buffer.
 const scene=new T.Scene();
 const lamps=startingLights({T,scene,prop(){},terrain:{part(){},box(){}},road:()=>({v:new T.Vector3(),rot:new T.Quaternion()})});
 const signals=scene.children[0];
 const base=lamps(3,0).clone();
 const version=signals.instanceColor.version;
 const pulsed=lamps(3,1);
 assert.equal(signals.instanceColor.version,version);
 assert.ok(pulsed.r>base.r&&pulsed.g>base.g)
});

test('checkpoint split deltas track ahead and behind saved personal-best ghosts across all four sectors',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const road=s=>({v:new T.Vector3(s,0,0),rot:new T.Quaternion()});
 const make=()=>lapBook({T,length:1024,scene:new T.Scene(),road},storage,()=>({body:new T.Group()}),7);

 // Seed a saved PB lap of 25.60 s (40 m/s steady pace -> 6.40 s per sector).
 const seed=make(),r={s:-1,x:0,lift:0,i:6,bike:false};
 for(let i=1;i<=513;i++){
   r.s=i*2;
   seed.cross(r,r.s-2,i*.05,.05,0)
 }
 assert.equal(seed.fastest,25600);
 assert.deepEqual(seed.pbSplits,[6400,12800,19200,25600]);

 // Race against saved PB: faster through S1 (-0.34 s), slower through S2 (+0.18 s).
 const race=make();
 const me={s:0,x:0,lift:0,i:6,bike:false};
 let clock=0;
 race.cross(me,-1,0,.05,0);
 // Sector 1: 0 -> 256 m in 6.06 s (PB is 6.40 s -> -0.34 s)
 for(let i=1;i<=128;i++){
   const dt=6.06/128;clock+=dt;me.s=i*2;
   race.cross(me,me.s-2,clock,dt,0)
 }
 assert.equal(race.latestSplit.lap,1);
 assert.equal(race.latestSplit.sector,1);
 assert.equal(formatSplitDelta(race.latestSplit.delta),'-0.34 s');
 assert.equal(formatSplitDelta(race.latestSplit.sectorDelta),'-0.34 s');

 // Sector 2: 256 -> 512 m in 6.92 s (total 12.98 s vs PB 12.80 s -> +0.18 s)
 for(let i=129;i<=256;i++){
   const dt=6.92/128;clock+=dt;me.s=i*2;
   race.cross(me,me.s-2,clock,dt,0)
 }
 assert.equal(race.latestSplit.sector,2);
 assert.equal(formatSplitDelta(race.latestSplit.delta),'+0.18 s');
 assert.equal(formatSplitDelta(race.latestSplit.sectorDelta),'+0.52 s');
 assert.equal(race.splits.length,2);

 // Format invariants: zero banned dashes or middle dots.
 assert.equal(formatSplitDelta(0),'0.00 s');
 assert.equal(formatSplitDelta(-341),'-0.34 s');
 assert.equal(formatSplitDelta(184),'+0.18 s');
 for(const ms of [-1250,-340,0,180,4920]){
   assert.ok(!/[—–‒―·]/.test(formatSplitDelta(ms)))
 }
});

test('rival spacing holds parallel wheel-to-wheel clearance and tucks into slipstream duels cleanly',()=>{
 const car=(i,s,x,speed,bike=false)=>({
   i,s,x,speed,bike,vx:0,lift:0,slow:0,passTime:0,slip:0,
   width:bike?.668:1.29
 });
 const out={};

 // Side-by-side battle: rival targeting the same line yields parallel clearance instead of clumping.
 const a=car(1,100,1.2,35),b=car(2,100.8,-0.9,35);
 rivalSpacing(a,-0.8,[a,b],1000,out);
 assert.equal(out.duelling,true);
 assert.ok(out.lane>=b.x+a.width+b.width+.57);

 // Slipstream pocket ahead: rival tucks smoothly behind the leader to charge tow.
 const chaser=car(1,100,1.4,34),leader=car(0,111,-0.2,33);
 rivalSpacing(chaser,1.5,[leader,chaser],1000,out);
 assert.equal(out.duelling,false);
 assert.equal(out.draftTarget,leader);
 assert.ok(out.lane<1.4&&out.lane>leader.x)
});

test('circuitSound supports ferryHorn and extended slipstream, shoulder and final-lap drive cues',()=>{
 const calls=[];
 const knob={setTargetAtTime(){},cancelScheduledValues(){}};
 const node=()=>({
   gain:knob,frequency:knob,Q:knob,delayTime:knob,pan:knob,connect(){},disconnect(){},
   start(){},stop(){this.onended?.()}
 });
 const context={
   currentTime:0,sampleRate:44100,createGain:node,createOscillator:node,createDelay:node,
   createBiquadFilter:node,createBufferSource:node,createStereoPanner:node,
   createBuffer:(ch,sz)=>({getChannelData:()=>new Float32Array(sz)})
 };
 const api={output:{context},audible:true,foley:(...args)=>calls.push(args)};
 const sound=circuitSound(api);
 sound.drive({v:36,skid:.2,tunnel:0,stand:.8,air:0,rev:0,boost:0,wet:0,bike:false,me:{x:5.8,s:10},draftCharge:.7,shoulder:.6,finalLap:true});
 sound.ferryHorn(.34,-.38);
 sound.horn();
 assert.deepEqual(calls,[['ferry',.34,-.38],['raceHorn',.83]]);
 sound.stop()
});
