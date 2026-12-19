import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {reflection} from './reflections.js';
import {floodplain} from './valeWater.js';
import {lightGrid} from './valleyLight.js';
import {sunSpill} from './valeBounce.js';

test('a roof cuts out daylight and a moved lamp cannot shine through a wall',()=>{
 const n=12,at=(x,y,z)=>x+n*(z+n*y),blocks=new Uint8Array(n**3);
 for(let x=1;x<11;x++)for(let z=1;z<11;z++)blocks[at(x,7,z)]=8;
 const roof=at(6,7,6),floor=at(6,1,6),left=at(5,3,5),right=at(7,3,5);
 const {field,change}=lightGrid(blocks,n),put=(i,b)=>{blocks[i]=b;change(i)};
 const dark=field[floor*2];
 assert.ok(dark<135);
 put(roof,0);assert.equal(field[floor*2],255);
 put(roof,5);assert.equal(field[floor*2],187);
 put(roof,8);assert.equal(field[floor*2],dark);
 put(left,6);assert.ok(field[right*2+1]>0);
 for(let z=0;z<n;z++)for(let y=0;y<n;y++)put(at(6,y,z),8);
 assert.equal(field[right*2+1],0);
 put(left,0);put(right,6);assert.equal(field[left*2+1],0);
 put(right,0);assert.equal(field.some((v,i)=>i%2&&v),false)
});

test('incremental light survives edges, including the corners where chunks meet',()=>{
 const n=17,blocks=new Uint8Array(n**3);
 let seed=382;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {field,change}=lightGrid(blocks,n);
 for(let i=0;i<350;i++){
   const k=i<4?[0,n-1,n*n,blocks.length-1][i]:Math.floor(rand()*blocks.length);
   blocks[k]=[0,1,6,7,8][Math.floor(rand()*5)];change(k);
   if(i%23===0)assert.deepEqual(field,lightGrid(blocks,n).field);
 }
 assert.deepEqual(field,lightGrid(blocks,n).field)
});

test('cold light reaches around corners, stops at walls and disappears when the last crystal is mined',()=>{
 const w=13,blocks=new Uint8Array(w**3),at=(x,y,z)=>x+w*(z+w*y);
 const palette=Array.from({length:24},()=>({r:1,g:.7,b:.3}));
 const bleed=sunSpill(blocks,w,palette),grid=lightGrid(blocks,w,bleed.field);
 function place(i,b){blocks[i]=b;grid.change(i);bleed.change(i)}
 function check(){
   const fresh=sunSpill(blocks,w,palette),reset=lightGrid(blocks,w,fresh.field);
   assert.deepEqual(bleed.field,fresh.field);assert.deepEqual(grid.field,reset.field)
 }
 const left=at(5,4,6),right=at(7,4,6),value=()=>bleed.field[right*4+3];
 place(left,22);
 assert.equal(value(),157);
 place(at(6,4,6),1);assert.equal(value(),93);check();
 for(let z=0;z<w;z++)for(let y=0;y<w;y++)place(at(6,y,z),8);
 assert.equal(value(),0);check();
 place(at(6,4,6),6);assert.ok(grid.field[right*2+1]>0);assert.equal(value(),0);
 place(0,22);place(blocks.length-1,22);check();
 for(const i of [left,0,blocks.length-1])place(i,0);
 check();assert.ok(!bleed.field.some((v,i)=>i%4===3&&v))
});

test('a restored dam drains only the cut channel and keeps the stacked deck dry',()=>{
 const area=13*13,blocks=new Uint8Array(6*area),wet=new Uint8Array(area);
 const inside=(x,y,z)=>x>=-6&&x<=6&&z>=-2&&z<=10;
 const at=(x,y,z)=>x+6+(z+2)*13+y*area;
 const get=(x,y,z)=>blocks[at(x,y,z)];
 blocks.fill(3,5*area);
 for(let x=-6;x<=6;x++)blocks[at(x,5,6)]=Math.abs(x)<=2?2:0;
 const source=[[-6,6]],reflow=()=>floodplain(get,inside,at,wet,source);
 assert.equal(reflow().length,13);
 assert.equal(wet[at(0,0,6)],2);
 assert.equal(wet[at(6,0,6)],1);
 blocks[at(4,5,7)]=blocks[at(4,5,8)]=0;
 assert.equal(reflow().length,15);
 blocks[at(4,5,7)]=3;reflow();
 assert.equal(wet[at(4,0,8)],0);
 blocks[at(1,4,6)]=8;reflow();
 assert.equal(wet[at(2,0,6)],0);
 assert.equal(wet[at(-5,0,6)],1);
 blocks[at(1,4,6)]=blocks[at(1,5,6)]=0;reflow();
 assert.equal(wet[at(1,0,6)],1);
 assert.equal(wet[at(6,0,6)],1)
});

import {footing} from './grove.js';
test('the pasture checks all four hooves, water and headroom after a block edit',()=>{
 const holes=new Set(),bricks=new Set();
 const get=(x,y,z)=>y===4?!holes.has(x+','+z):bricks.has(x+','+y+','+z);
 const dry=()=>false,stand=()=>footing(get,dry,1,5,1);
 assert.equal(stand(),true);
 for(const key of ['0,0','0,1','1,0','1,1']){
   holes.add(key);assert.equal(stand(),false);holes.clear();
   const [x,z]=key.split(',');
   bricks.add(x+',6,'+z);assert.equal(stand(),false);bricks.clear()
 }
 assert.equal(footing(get,()=>true,1,5,1),false);
 assert.equal(stand(),true)
});

test('reflected red reaches a shaded face until the floor is covered, shaded or recoloured',()=>{
 const w=12,index=(x,y,z)=>x+w*(z+y*w),blocks=new Uint8Array(w**3);
 const palette=[null,{r:1,g:0,b:0},{r:0,g:1,b:0},{r:0,g:0,b:0}];
 const tile=index(5,2,5),wall=index(5,4,5);
 blocks[tile]=1;
 const {field,change}=sunSpill(blocks,w,palette);
 const put=(i,b)=>{blocks[i]=b;change(i)};
 const red=field[wall*4];
 assert.ok(red>0);
 assert.equal(field[index(5,7,5)*4],0);
 put(index(4,4,4),3);assert.equal(field[wall*4],0);
 put(index(4,4,4),0);assert.equal(field[wall*4],red);
 put(tile,2);assert.equal(field[wall*4],0);assert.equal(field[wall*4+1],red);
 put(index(5,3,5),3);assert.equal(field[wall*4+1],0)
});

test('local colour updates match a fresh cast at the edges, through foliage and after demolition',()=>{
 const w=13,n=w*w*17,blocks=new Uint8Array(n);
 let seed=9125;
 const pick=k=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%k);
 const palette=Array.from({length:9},()=>({r:pick(251)/250,g:pick(251)/250,b:pick(251)/250}));
 const {field,change}=sunSpill(blocks,w,palette);
 for(let k=0;k<920;k++){
   const i=k<6?[0,w-1,w*w-1,n-1,n-w,n-w*w][k]:pick(n);
   blocks[i]=pick(9);change(i);
   if(!(k%31)||k===919){
     const full=sunSpill(blocks,w,palette).field;
     const bad=field.findIndex((v,j)=>v!==full[j]);
     assert.equal(bad,-1,'Colour mismatch at '+bad+' after edit '+k)
   }
 }
});

test('the river keeps its last projection until an edit, camera cut or the next sample',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(76,16/9,.04,200);
 const river=reflection(T,scene,new T.PlaneGeometry(1,1),'river');
 river.updateMatrixWorld();eye.position.set(0,2,3);eye.lookAt(0,0,0);
 const view=river.material.uniforms.textureMatrix.value;
 let passes=0,target=null;
 const renderer={autoClear:true,getRenderTarget:()=>target,setRenderTarget:t=>target=t,
   shadowMap:{autoUpdate:true},xr:{enabled:false},extensions:{has:()=>true},
   state:{buffers:{depth:{setMask(){}}}},render(){passes++}};
 const draw=t=>{
   eye.updateMatrixWorld();river.userData.seconds=t;
   river.onBeforeRender(renderer,scene,eye);
   assert.equal(target,null)
 };
 const lens=eye.projectionMatrix.clone();
 for(let i=0;i<60;i++)draw(i/60);
 assert.equal(passes,24);assert(eye.projectionMatrix.equals(lens));
 draw(1.5);const drawn=view.clone(),count=passes;
 eye.position.x=.02;draw(1.51);assert(view.equals(drawn));assert.equal(passes,count);
 river.userData.revision=1;draw(1.512);assert(!view.equals(drawn));assert.equal(passes,count+1);
 eye.aspect=.45;eye.updateProjectionMatrix();draw(1.514);assert.equal(passes,count+2);
 eye.rotateY(Math.PI/4);draw(1.516);assert.equal(passes,count+3);
 eye.position.y=-1;draw(1.518);assert.equal(river.material.uniforms.strength.value,0);
 eye.position.y=1;scene.userData.lowPower=true;draw(2);assert.equal(passes,count+3);
 scene.userData.lowPower=false;draw(2);assert.equal(passes,count+4);
 river.geometry.dispose();river.dispose()
});
