import {test} from 'node:test';
import assert from 'node:assert/strict';
import {driveBall} from './lunarPitch.js';
import {fieldItems,fieldRecord} from './fieldLog.js';
import {landingPad} from './surveyFlight.js';
import {surveyTerrain} from './surveyTerrain.js';

test('bat timing, gravity and the first collision with the crater decide the drive',()=>{
 const {site,height,fieldY}=surveyTerrain('luna');
 assert.equal(driveBall(.61,height,site,fieldY),null);
 const hit=t=>driveBall(t,height,site,fieldY);
 const best=hit(1.95),leg=hit(1.85),off=hit(2.05);
 assert.ok(best.carry>560&&best.carry<665);
 assert.ok(leg.carry<best.carry&&off.carry<best.carry&&leg.vx<0&&off.vx>0);
 for(const {span,arc,vx,vz} of [leg,best,off]){
   const delta=t=>arc(t)-height(site.field.x+t*vx,site.field.z-.79+t*vz);
   assert.ok(delta(span)<.066&&delta(span-.01)>.062)
 }
 const wall=(x,z)=>z<site.field.z-27?80:fieldY;
 assert.equal(driveBall(1.95,wall,site,fieldY).carry,26)
});

test('landing checks support for the feet and room to step off the bow',()=>{
 assert.equal(landingPad(0,0,0,x=>x*2,()=>false),null);
 const pad=landingPad(0,0,0,()=>0,(x,z,r)=>Math.hypot(x,z+3.76)<r+.57);
 assert.ok(pad&&Math.hypot(pad.x,pad.z)>1.44);
 assert.equal(landingPad(0,0,0,()=>0,()=>true),null)
});

test('survey souvenirs belong to the active traveller and first encounters remain replayable',()=>{
 const marks=new Set();
 const api={has:k=>marks.has(k),storage:{getItem:()=>604}};
 assert.equal(fieldItems(api).length,0);
 assert.match(fieldRecord('luna',api),/Play/);
 marks.add('sol-field-luna');marks.add('sol-field-venus');
 assert.match(fieldRecord('luna',api),/604/);
 assert.deepEqual(fieldItems(api).map(v=>v.id),['sol-field-luna','sol-field-venus'])
});
