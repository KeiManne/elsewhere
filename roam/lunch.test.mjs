import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';

test('Lou reaches over the rail, catches the lid and releases it upright',async t=>{
 const {outputFiles}=buildSync({stdin:{resolveDir:import.meta.dirname,contents:`
   export {keepers,carts} from './pushcart.js';
   export {lunchRun} from './lunch.js';
   export {castMap} from './portFaces.js'`},
   bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.webp':'empty','.png':'empty'}});
 const {keepers,carts,lunchRun,castMap}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
 // Exercise the real skeleton and carton. The printed note needs no pixels.
 const ink=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
 globalThis.document={createElement:()=>({getContext:()=>ink})};
 globalThis.Path2D=class{};
 t.after(()=>{delete globalThis.document;delete globalThis.Path2D});
 let key='carrying',reply,time=0;
 const api={storage:{getItem:()=>key,setItem:(k,v)=>{key=v}},
   speak(name,line,action,run){this.speaker=name;this.spokenLine=line;reply=run},
   spokenTime:()=>time,note(){},foley(){},mouth:()=>0};
 const scene=new T.Group(),make=keepers(T,scene,castMap(T),api);
 let result=make.next();while(!result.done)result=make.next();
 const {step,cooks}=result.value,{x,z}=carts[1],player={x:x-1.875,z};
 const lunch=lunchRun(T,scene,api,cooks),lid=scene.children.at(-1).children[0];
 const {wrist,fingers}=cooks[1].limbs[1],dt=1/60;
 assert.equal(lunch.prompt(player),'Give Lou his lunch');lunch.use();
 let last=0;
 for(let i=-90;i<=60;i++){
   if(!i)reply();
   time=(i<0?90+i:i)*dt;
   step(dt,15+i*dt,player,1);lunch.pose(dt);
   const lip=lid.localToWorld(new T.Vector3(-.086,0,-.164));
   const pad=fingers.localToWorld(new T.Vector3(0,-.051,0));
   assert.ok(wrist.getWorldPosition(new T.Vector3()).y>1.044,'rail at '+i);
   if(i<0)assert.equal(lid.rotation.x,0);
   if(i>=-18&&i<=20)assert.ok(lip.distanceTo(pad)<.027,'grip at '+i);
   assert.ok(lid.rotation.x>=last&&lid.rotation.x-last<.09);
   last=lid.rotation.x
 }
 assert.ok(last>Math.PI/2);
 assert.equal(key,'opened')
});
