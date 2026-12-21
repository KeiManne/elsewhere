import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {carryCooler} from './garage.js';
import {cityHero} from './cityHero.js';

test('the palm clears the top, takes the handle and lifts the Daydream cooler clear of the bench',()=>{
 const ctx=new Proxy({},{get:()=>()=>{}});
 let hero;
 try{
   globalThis.document={createElement:()=>({getContext:()=>ctx})};
   globalThis.Path2D=class {};
   hero=cityHero(T,false)
 }finally{delete globalThis.document;delete globalThis.Path2D}
 const parcel=carryCooler(T,hero),p=hero.root.position;
 const s=T.MathUtils.smoothstep,caseAt=new T.Vector3(),handle=new T.Vector3(),hand=new T.Vector3();
 const elbow=hero.limbs.find(l=>l.s===1).elbow;
 for(const hz of [30,60,120]){
   p.z=0;
   for(let i=1;i<=hz*1.15;i++){
     const age=i/hz,last=p.z;
     p.z=.519*s(age,.46,.803);
     const grip=s(age,.051,.418)*(1-s(age,.597,1.033));
     const load=grip*.59;
     const lift=.57*grip+.106*s(age,.422,.58)*(1-s(age,.58,.811));
     hero.update(1/hz,age+.18,Math.abs(p.z-last)*hz,0,0,0,0,load);
     parcel.hold(load,lift,age);
     parcel.box.getWorldPosition(caseAt);
     parcel.box.localToWorld(handle.set(0,.515,0));
     elbow.localToWorld(hand.set(0,-.354,0));
     if(age>=.41&&age<=.76)assert.ok(handle.distanceTo(hand)<.0005);
     if(age>.3&&age<.396)assert.ok(hand.y>1.292);
     if(age>=.41&&age<.422)assert.ok(caseAt.distanceTo(new T.Vector3(.386,.777,-.685))<.0015);
     if(age>=.422&&caseAt.z<-.18)assert.ok(caseAt.y>.775,'lift clear before lowering');
     if(age>1.1)assert.ok(caseAt.z>.15&&caseAt.y<.52,'settles at the hip')
   }
 }
});
