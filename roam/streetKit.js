import {streetActions} from './streetActions.js';
import {slots} from './weaponWheel.js';

// These streets can switch to an eye-level view. Keep their own cameras,
// transit and photo controls and use the same wheel, shots and timing.
export function streetKit(T,scene,camera,api,id,hero,p,road,residents,cars,free){
 const kit=streetActions(T,scene,camera,api,hero,p,road,null,residents,cars);
 let shown='';
 function action(name){
   if(!free())return false;
   if(/^digit[0-4]$/.test(name)){
     kit.pick(slots[Number(name.at(-1))]);return true
   }
   if(kit.armed&&(name==='primary'||name==='swing')){
     kit.trigger();return true
   }
   return false
 }
 function update(dt,input,feet){
   const usable=free(),armed=kit.armed&&usable;
   const controls=armed?kit.id==='bat'?'streetBat':'streetFire':id;
   if(shown!==controls){
     shown=controls;api.buttons(controls);
     api.vehicle('',armed?(kit.id==='bat'?'X Swing':'X Fire')+'  ·  0 Unarmed  ·  V View':'WASD Walk  ·  V View  ·  Tab Weapons')
   }
   if(usable)kit.update(dt,input.firing,feet);
   else kit.suspend()
 }
 return {action,update,kit,get armed(){return kit.armed&&free()},get available(){return free()?kit:null}}
}
