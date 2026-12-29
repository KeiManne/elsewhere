import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {buildSync} from 'esbuild';
import {recordShop,turntableStep} from './recordShop.js';
import {timesStreet} from './timesStreet.js';
import {surfaceWake} from './streetWater.js';

const {outputFiles}=buildSync({
 stdin:{contents:"export {puddleRing,rainfall} from './rainfall.js';export {cabSteamCurl,grates,stacks} from './broadwaySteam.js';",resolveDir:import.meta.dirname},
 bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.png':'empty','.webp':'empty'}
});
const {puddleRing,rainfall,cabSteamCurl,grates,stacks}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

function withMockCanvas(fn){
 const saved=globalThis.document;
 const noop=()=>{};
 const ctx=()=>({
   save:noop,restore:noop,translate:noop,scale:noop,rotate:noop,clip:noop,
   fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,rect:noop,
   moveTo:noop,lineTo:noop,quadraticCurveTo:noop,bezierCurveTo:noop,arc:noop,
   fill:noop,stroke:noop
 });
 globalThis.document={createElement:()=>({width:0,height:0,getContext:ctx})};
 try{return fn()}finally{if(saved)globalThis.document=saved;else delete globalThis.document}
}

test('Broadway puddle ripples expand smoothly, fade out, and respect reduced motion and low power',()=>{
 const start=puddleRing(.05,.6,.3);
 const mid=puddleRing(.3,.6,.3);
 const end=puddleRing(.6,.6,.3);
 assert.equal(start.active,true);
 assert.equal(mid.active,true);
 assert.ok(mid.radius>start.radius&&mid.radius<.3);
 assert.ok(start.alpha>0&&mid.alpha>0);
 assert.equal(end.active,false);
 assert.equal(end.alpha,0);
 assert.ok(surfaceWake.includes('echo'),'surfaceWake includes secondary capillary ring');

 const scene=new T.Scene(),light={shared:{clock:{value:0}}};
 const office={root:{position:{x:-19,z:-144}}};
 const taps=[],water={tap:(x,z,force,other)=>taps.push({x,z,force,other})};
 const street=timesStreet();
 // Reduced motion returns a quiet updater with a safe splash method.
 const quiet=rainfall(T,scene,light,office,water,{reduced:true},street);
 quiet(1/60,{x:0,y:-.131,z:0},0,null);
 quiet.splash(0,-.131,0,.9);
 assert.equal(taps.length,0);
 // Normal mode creates the puddle ripples instanced mesh and registers wet footsteps.
 const rain=rainfall(T,scene,light,office,water,{reduced:false,audible:false},street);
 const rippleMesh=scene.children.find(o=>o.name==='Broadway puddle ripples');
 assert.ok(rippleMesh,'puddle ripples mesh mounted in scene');
 rain.splash(0,-.131,10,.8);
 const state=rippleMesh.geometry.attributes.state.array;
 const footSlot=28*4;
 assert.ok(state[footSlot+2]>1,'footstep splash activates a ripple ring');
 assert.equal(state[footSlot+3],1,'footstep ripple tagged as kind=1');
 for(let i=0;i<60;i++)rain(1/60,{x:0,y:-.131,z:10},0,null);
 assert.ok(taps.length>0,'ambient rain feeds world-space puddle taps on open asphalt')
});

test('passing yellow cabs curl nearby Broadway steam plumes and decay cleanly after passing',()=>{
 assert.equal(stacks.length,2);
 assert.equal(grates.length,2);
 const plume={x:grates[0][0],z:grates[0][1]};
 const state=[0,0,0];
 // Parked or distant cabs do not disturb the steam.
 cabSteamCurl(plume,[{x:plume.x+1,z:plume.z,speed:.4,dx:0,dz:-1},{x:plume.x+20,z:plume.z,speed:10,dx:0,dz:-1}],state,1/60,false);
 assert.deepEqual(state,[0,0,0]);
 // A cab rushing past along -Z pulls the plume along its slipstream and raises swirl.
 const passing=[{x:plume.x-2.2,z:plume.z+.4,speed:9,dx:0,dz:-1}];
 for(let i=0;i<30;i++)cabSteamCurl(plume,passing,state,1/60,false);
 assert.ok(state[1]<-.15,'plume leans along cab travel direction');
 assert.ok(state[0]>.04,'plume curls outward from cab flank');
 assert.ok(state[2]>.35,'passing cab excites turbulent swirl');
 // After the cab leaves, the wake smoothly decays back to ambient drift.
 const peakSwirl=state[2];
 for(let i=0;i<90;i++)cabSteamCurl(plume,[],state,1/60,false);
 assert.ok(state[2]<peakSwirl*.25);
 // Reduced motion immediately clears slipstream distortion.
 cabSteamCurl(plume,passing,state,1/60,true);
 assert.deepEqual(state,[0,0,0])
});

test('The Lyrebird turntable spins at 33 1/3 rpm, pulses with footstep replies, and stays still in reduced motion',()=>{
 const glow=new Float32Array([0,1,0,0]);
 const oneRev=turntableStep(0,1.8,glow,false);
 assert.ok(Math.abs(oneRev.angle)<1e-6,'33 1/3 rpm completes one revolution in 1.8 s');
 assert.ok(oneRev.pulse>.6,'active lamp reply boosts warm turntable sheen');
 const quarter=turntableStep(0,.45,new Float32Array(4),false);
 assert.ok(Math.abs(quarter.angle-Math.PI/2)<1e-6);
 assert.equal(quarter.pulse,0);
 const still=turntableStep(1.25,.5,glow,true);
 assert.equal(still.angle,1.25);
 assert.equal(still.pulse,0);
 // Verify recordShop mounts the spinning vinyl disc inside the window.
 withMockCanvas(()=>{
   const scene=new T.Scene();
   const roof={x:34.63,z:118.65,nx:-Math.cos(.165),nz:Math.sin(.165),half:6.12,depth:2.646};
   const shop=recordShop(T,scene,roof,{clock:{value:0}},'vec3 onGlass(vec3 p,vec3 d,vec3 n,vec3 e,vec2 q){return e;}float noise(vec2 p){return 0.;}');
   const interior=scene.children.find(o=>o.children.length===1);
   assert.ok(interior,'record shop interior mounts spinning vinyl platter child');
   const disc=interior.children[0];
   assert.equal(disc.material.uniforms.spin.value,0);
   shop.step(.45,{x:roof.x+2*roof.nx,z:roof.z+2*roof.nz},0,0,0,{reduced:false,foley(){}},false);
   assert.ok(Math.abs(disc.material.uniforms.spin.value-Math.PI/2)<1e-6)
 })
});
