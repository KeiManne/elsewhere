import test from 'node:test';
import assert from 'node:assert/strict';
import {padDepth,shoal} from './pond.js';
import {cutFaces} from './valeGrain.js';

const level=5.74,away={x:30,y:10,z:2};
const channel=x=>5.5+2.1*Math.sin(.194*x)+1.12*Math.sin(.34*x);
const pool=()=>shoal(channel,()=>0,()=>true,level);

test('fish turn at a built wall, leave a drained pool and come back after it floods',()=>{
 let dam=false,wet=true;
 const swim=shoal(channel,(x,h)=>dam&&x===-8&&h===5,()=>wet,level);
 const first=swim(0,0,away,[],0)[0];
 assert.equal(first.way,1);
 dam=true;
 let turned=false;
 for(let frame=0;frame<480;frame++){
   const prev=first.x;
   swim(1/60,frame/60,away,[],1);
   assert.ok(first.valid&&first.x-.42>=-7);
   assert.ok(Math.abs(first.x-prev)<.022);
   if(first.way<0)turned=true
 }
 assert.ok(turned);
 wet=false;
 assert.ok(swim(0,8,away,[],2).every(f=>!f.valid));
 wet=true;dam=false;
 assert.ok(swim(0,8,away,[],3).every(f=>f.valid))
});

test('a splash travels to a fish, then its tail slows and it surfaces',()=>{
 const swim=pool(),f=swim(0,0,away,[],0)[0];
 const rings=[{x:f.x-1.2,y:f.z,z:0}],y=f.y;
 swim(1/60,.01,away,rings,0);
 assert.equal(f.burst,0);
 rings[0].z=.21;
 const tail=f.tail;
 swim(1/60,.02,away,rings,0);
 assert.ok(f.burst>.55&&f.y<y&&f.y>y-.05&&f.tail-tail>.19);
 for(let i=1;i<=8;i++)swim(1/60,.02+i/60,away,[],0);
 assert.ok(f.y<y-.08);

 for(let i=1;i<=180;i++)swim(1/60,.17+i/60,away,[],0);
 assert.ok(f.burst<.001&&f.y>y-.09)
});

test('a bridge overhead is quiet, a swimmer makes fish dive, a paused tick stays still',()=>{
 const swim=pool(),f=swim(0,0,away,[],0)[0],player={x:f.x,y:level+1,z:f.z};
 swim(.01,.01,player,[],0);
 assert.equal(f.burst,0);
 player.y=level-.3;
 const still={...f};
 swim(0,.01,player,[{x:f.x,y:f.z,z:.01}],0);
 assert.deepEqual(f,still);
 swim(.01,.02,player,[],0);
 assert.ok(f.burst>.65);
 for(let i=3;i<=16;i++)swim(.01,i*.01,player,[],0);
 assert.ok(f.y<still.y-.11&&f.y>5.16)
});

test('pads dip under a passing swimmer and ride the crest then trough of the same ring',()=>{
 assert.equal(padDepth(0,0,{x:0,z:0,y:level},[],level),.24);
 assert.equal(padDepth(0,0,{x:0,z:0,y:level+1},[],level),0);
 const wave=[{x:0,y:0,z:.25}];
 assert.ok(padDepth(.62,0,away,wave,level)<-.05);
 assert.ok(padDepth(.41,0,away,wave,level)>.03);
 wave[0].z=2;
 assert.equal(padDepth(.62,0,away,wave,level),0)
});

test('wood joints match the painted rows and the inlaid icons stay flat',()=>{
 const pixels=new Uint8ClampedArray(256*16*4).fill(180);
 const face=cutFaces(pixels);
 assert.deepEqual(face,cutFaces(pixels));
 const at=(tile,x,y)=>4*(y*1024+tile*64+x);
 for(let row=0;row<4;row++){
   const x=13+32*(row%2),y=55-16*row;
   assert.ok(face[at(2,x,y)+2]<99);
   assert.ok(face[at(2,x+1,y)+2]>104)
 }
 for(const tile of [6,14,15])for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const i=at(tile,x,y);
   assert.equal(face[i]+face[i+1]+face[i+2],384)
 }
});
