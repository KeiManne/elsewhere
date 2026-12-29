import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MOODS,MOOD_LABELS,OUTDOOR_WORLDS,MOOD_PRESETS,atmosphereSettings} from './atmosphere.js';

function memoryStorage(initial={}){
 const map=new Map(Object.entries(initial));
 return {
   getItem:k=>map.has(k)?map.get(k):null,
   setItem:(k,v)=>map.set(k,String(v)),
   dump:()=>Object.fromEntries(map)
 }
}

test('atmosphereSettings persists km.atmosphere.v1 per profile and rejects invalid values',()=>{
 const guestStore=memoryStorage();
 const asterStore=memoryStorage({'km.atmosphere.v1':'sunset'});
 const guest=atmosphereSettings(guestStore);
 const aster=atmosphereSettings(asterStore);

 assert.deepEqual(MOODS,['default','golden','blue','night']);
 assert.equal(guest.mode,'default');
 assert.equal(aster.mode,'default');

 assert.equal(guest.select('sunset'),false);
 assert.equal(guest.mode,'default');
 assert.equal(guestStore.getItem('km.atmosphere.v1'),null);

 assert.equal(guest.select('golden'),true);
 assert.equal(guest.mode,'golden');
 assert.equal(guestStore.getItem('km.atmosphere.v1'),'golden');
 assert.equal(guest.select('golden'),false);

 // Profile isolation: Aster stays independent of Guest.
 assert.equal(aster.mode,'default');
 assert.equal(aster.select('night'),true);
 assert.equal(asterStore.getItem('km.atmosphere.v1'),'night');
 assert.equal(guest.mode,'golden');

 // Reload picks up stored valid preference and recovers from corrupt storage.
 const reloaded=atmosphereSettings(guestStore);
 assert.equal(reloaded.mode,'golden');
 guestStore.setItem('km.atmosphere.v1','');
 assert.equal(reloaded.load(),'default');
 assert.equal(reloaded.mode,'default')
});

test('supports() matches only the five outdoor worlds and excludes indoor or fixed-mood rooms',()=>{
 const atmo=atmosphereSettings(memoryStorage());
 const outdoor=['dunes','city','circuit','valley','melbourne'];
 const unsupported=['house','jazz','gym','taqueria','liner','moon','nyc'];
 assert.equal(OUTDOOR_WORLDS.size,5);
 for(const id of outdoor)assert.equal(atmo.supports(id),true,id);
 for(const id of unsupported)assert.equal(atmo.supports(id),false,id)
});

test('default presets match authored lighting baselines and night presets preserve readability floors',()=>{
 // Arrakis baseline (basin.js:23-31)
 assert.equal(MOOD_PRESETS.dunes.default.sunColor,0xffdeb2);
 assert.equal(MOOD_PRESETS.dunes.default.sunIntensity,4.04);
 assert.equal(MOOD_PRESETS.dunes.default.fillIntensity,1.28);
 assert.equal(MOOD_PRESETS.dunes.default.fogColor,0xb99575);
 assert.equal(MOOD_PRESETS.dunes.default.twilight,0);

 // Port Nami baseline (coast.js:435-439)
 assert.equal(MOOD_PRESETS.city.default.keyColor,0xffcd92);
 assert.equal(MOOD_PRESETS.city.default.keyIntensity,6.25);
 assert.equal(MOOD_PRESETS.city.default.fillColor,0x82abf9);
 assert.equal(MOOD_PRESETS.city.default.fillIntensity,.48);
 assert.equal(MOOD_PRESETS.city.default.skyIntensity,1.23);
 assert.equal(MOOD_PRESETS.city.default.fogColor,0xb6a698);

 // Salt Circuit baseline (harbour.js:10-13)
 assert.equal(MOOD_PRESETS.circuit.default.sunColor,0xffdfb0);
 assert.equal(MOOD_PRESETS.circuit.default.sunIntensity,5.24);
 assert.equal(MOOD_PRESETS.circuit.default.hemiIntensity,1.68);
 assert.equal(MOOD_PRESETS.circuit.default.fogColor,0xffe3c6);

 // Blossom Vale baseline (grove.js:32-33, valley.js:485)
 assert.equal(MOOD_PRESETS.valley.default.override,false);
 assert.equal(MOOD_PRESETS.valley.default.sunIntensity,4.77);
 assert.equal(MOOD_PRESETS.valley.default.domeIntensity,1.51);
 assert.equal(MOOD_PRESETS.valley.default.fogColor,0xc9d9e9);

 // Melbourne baseline (yarraLight.js:89-90)
 assert.equal(MOOD_PRESETS.melbourne.default.keyColor,0xffd3a1);
 assert.equal(MOOD_PRESETS.melbourne.default.keyIntensity,3.84);
 assert.equal(MOOD_PRESETS.melbourne.default.fillIntensity,1.41);

 // Readability guards on night/blue moods (hemisphere fill never collapses to black)
 assert.ok(MOOD_PRESETS.dunes.night.fillIntensity>=.52);
 assert.ok(MOOD_PRESETS.city.night.skyIntensity>=.52);
 assert.ok(MOOD_PRESETS.circuit.night.hemiIntensity>=.85);
 assert.ok(MOOD_PRESETS.valley.night.domeIntensity>=.52);
 assert.ok(MOOD_PRESETS.melbourne.night.fillIntensity>=.52)
});

test('apply() invokes level.atmosphere(preset, mode) and mutates rigs with zero shader recompiles',()=>{
 const store=memoryStorage();
 const atmo=atmosphereSettings(store);

 // 1. Custom level.atmosphere() hook path (exposes preset.mode for 1-arg level hooks)
 let seen=null;
 const customLevel={atmosphere(preset,mode){seen={preset,mode}}};
 atmo.select('golden');
 assert.equal(atmo.apply('dunes',customLevel),true);
 assert.equal(seen.mode,'golden');
 assert.equal(seen.preset.mode,'golden');
 assert.deepEqual(seen.preset,MOOD_PRESETS.dunes.golden);
 for(const world of OUTDOOR_WORLDS){
   for(const m of MOODS)assert.equal(MOOD_PRESETS[world][m].mode,m,world+'.'+m+'.mode')
 }

 // 2. Direct Three.js rig applier across all 5 outdoor worlds (zero material.needsUpdate!)
 const mat=new T.ShaderMaterial({uniforms:{twilight:{value:0},moodWarm:{value:0}}});
 const initialVersion=mat.version;

 const dunesRig={
   sky:{material:mat},
   sunDir:new T.Vector3(-38,12,-65),
   sun:new T.DirectionalLight(0xffdeb2,4.04),
   fill:new T.HemisphereLight(0xdbdef0,0xd39871,1.28),
   fog:new T.FogExp2(0xb99575,.00546)
 };
 atmo.select('night');
 assert.equal(atmo.apply('dunes',dunesRig),true);
 assert.equal(mat.version,initialVersion);
 assert.equal(mat.uniforms.twilight.value,.92);
 assert.equal(mat.uniforms.moodWarm.value,-.35);
 assert.equal(dunesRig.sunDir.y,14);
 assert.equal(dunesRig.sun.color.getHex(),0x8fb2e8);
 assert.equal(dunesRig.sun.intensity,.95);
 assert.equal(dunesRig.fog.color.getHex(),0x1e253d);

 const cityRig={
   mood:{uSunElev:{value:.205},uMoodSky:{value:new T.Vector3(1,1,1)},uMoodHorizon:{value:new T.Vector3(.94,.628,.414)},uNight:{value:0}},
   key:new T.DirectionalLight(0xffcd92,6.25),
   fill:new T.DirectionalLight(0x82abf9,.48),
   skyLight:new T.HemisphereLight(0xb8cff5,0xb57759,1.23),
   streetFog:new T.FogExp2(0xb6a698,.0054)
 };
 atmo.select('blue');
 assert.equal(atmo.apply('city',cityRig),true);
 assert.equal(cityRig.mood.uSunElev.value,-.02);
 assert.equal(cityRig.mood.uNight.value,.72);
 assert.equal(cityRig.key.intensity,1.75);
 assert.equal(cityRig.streetFog.color.getHex(),0x3b486e);

 const circuitSun=new T.DirectionalLight(0xffdfb0,5.24);
 circuitSun.position.set(254,102,149);
 circuitSun.target.position.set(51,0,0);
 circuitSun.shadow.needsUpdate=false;
 const circuitRig={
   sun:circuitSun,
   sunlight:new T.Vector3(),
   hemi:new T.HemisphereLight(0xc0e4ff,0xffbf88,1.68),
   fog:new T.FogExp2(0xffe3c6,.00375),
   uniforms:{uSkyTop:{value:new T.Color(0x0373d2)},uSkyGlow:{value:new T.Color(0xffefce)},uSeaFog:{value:new T.Color(0xe3e2c3)},uNight:{value:0}}
 };
 atmo.select('night');
 assert.equal(atmo.apply('circuit',circuitRig),true);
 assert.deepEqual(circuitSun.position.toArray(),[-140,118,-120]);
 assert.equal(circuitSun.shadow.needsUpdate,true);
 assert.ok(Math.abs(circuitRig.sunlight.length()-1)<1e-6);
 assert.equal(circuitRig.uniforms.uNight.value,1);
 assert.equal(circuitRig.fog.color.getHex(),0x1b2847);

 const valleyRig={
   light:{day:{value:1}},
   sun:new T.DirectionalLight(0xffe1b6,4.77),
   dome:new T.HemisphereLight(0xb2cff9,0xfac1a8,1.51),
   air:new T.FogExp2(0xc9d9e9,.0144),
   scene:{fog:new T.FogExp2(0x090b12,.05)}
 };
 atmo.select('golden');
 assert.equal(atmo.apply('valley',valleyRig),true);
 assert.equal(valleyRig.light.day.value,.42);
 assert.equal(valleyRig.air.color.getHex(),0xd99f77);
 // scene.fog (cave/underwater) is never overwritten directly.
 assert.equal(valleyRig.scene.fog.color.getHex(),0x090b12);

 const melbRig={
   shared:{uSkyTint:{value:new T.Vector3(1,1,1)},uMistTint:{value:new T.Vector3(1,1,1)},uNight:{value:0}},
   key:new T.DirectionalLight(0xffd3a1,3.84),
   fill:new T.HemisphereLight(0xb4d2fd,0xc1967f,1.41)
 };
 atmo.select('blue');
 assert.equal(atmo.apply('melbourne',melbRig),true);
 assert.equal(melbRig.shared.uNight.value,.72);
 assert.deepEqual(melbRig.shared.uSkyTint.value.toArray(),[.34,.45,.78]);
 assert.equal(melbRig.key.intensity,1.25)
});

test('yield guards protect indoor rooms, airborne flight, caves and underwater states',()=>{
 const atmo=atmosphereSettings(memoryStorage());
 atmo.select('night');

 // Unsupported indoor/fixed worlds are skipped.
 let calls=0;
 const spy={atmosphere(){calls++}};
 for(const id of ['house','jazz','gym','taqueria','liner','moon','nyc']){
   assert.equal(atmo.apply(id,spy),false);
   assert.equal(atmo.noteFor(id,spy),'Applies in outdoor worlds.')
 }
 assert.equal(calls,0);

 // Arrakis airborne guard
 const airborne={airborne:true,atmosphere(){calls++}};
 assert.equal(atmo.apply('dunes',airborne),false);
 assert.equal(atmo.noteFor('dunes',airborne),'Applies back on the surface.');
 assert.equal(calls,0);

 // Port Nami indoor guards (mart, den, studio, upstairs)
 for(const state of [
   {mart:{inside:true}},
   {den:{inside:true}},
   {studio:{active:true}},
   {upstairs:true}
 ]){
   const indoorFog=new T.FogExp2(0x111111,.02);
   const level={...state,scene:{fog:indoorFog},streetFog:new T.FogExp2(0xb6a698,.0054),atmosphere(){calls++}};
   assert.equal(atmo.apply('city',level),false);
   assert.equal(indoorFog.color.getHex(),0x111111);
   assert.equal(level.streetFog.color.getHex(),0xb6a698);
   assert.equal(atmo.noteFor('city',level),'Applies when you step back outside.')
 }
 assert.equal(calls,0);

 // Blossom Vale cave & submerged guards
 for(const state of [{cave:true},{submerged:true}]){
   const level={...state,air:new T.FogExp2(0xc9d9e9,.0144),atmosphere(){calls++}};
   assert.equal(atmo.apply('valley',level),false);
   assert.equal(level.air.color.getHex(),0xc9d9e9);
   assert.equal(atmo.noteFor('valley',level),'Applies when you step back outside.')
 }
 assert.equal(calls,0);

 // Outdoor default copy
 assert.equal(atmo.noteFor('melbourne',{}),'Applies to outdoor worlds.');

 // Zero banned dashes or inline middle dots across labels and notes
 const strings=[
   ...Object.values(MOOD_LABELS),
   atmo.noteFor('dunes',{}),
   atmo.noteFor('dunes',{airborne:true}),
   atmo.noteFor('city',{mart:{inside:true}}),
   atmo.noteFor('house',{})
 ];
 for(const text of strings){
   assert.doesNotMatch(text,/[\u2012\u2013\u2014\u2015\u00b7]/)
 }
});
