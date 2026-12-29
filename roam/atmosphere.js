// World atmosphere and lighting mood presets for the five outdoor worlds.
// Zero shader recompiles and zero extra VRAM: switching moods only updates
// existing light colours, intensities, fog, and pre-bound uniform values.
const STORAGE_KEY='km.atmosphere.v1';

export const MOODS=['default','golden','blue','night'];
export const OUTDOOR_WORLDS=new Set(['dunes','city','circuit','valley','melbourne']);
export const MOOD_LABELS={
 default:'Original',
 golden:'Golden hour',
 blue:'Blue hour',
 night:'Late night'
};

export const MOOD_PRESETS={
 dunes:{
   default:{
     mode:'default',twilight:0,moodWarm:0,sunY:12,
     sunColor:0xffdeb2,sunIntensity:4.04,
     fillSky:0xdbdef0,fillGround:0xd39871,fillIntensity:1.28,
     fogColor:0xb99575,fogDensity:.00546
   },
   golden:{
     mode:'golden',twilight:.24,moodWarm:.45,sunY:6.5,
     sunColor:0xffa452,sunIntensity:3.65,
     fillSky:0x99a9dc,fillGround:0xd98650,fillIntensity:1.18,
     fogColor:0xd48e58,fogDensity:.0059
   },
   blue:{
     mode:'blue',twilight:.70,moodWarm:-.25,sunY:4.5,
     sunColor:0x7a96d4,sunIntensity:1.45,
     fillSky:0x4e6aa8,fillGround:0x6e545e,fillIntensity:.92,
     fogColor:0x4d5478,fogDensity:.0063
   },
   night:{
     mode:'night',twilight:.92,moodWarm:-.35,sunY:14,
     sunColor:0x8fb2e8,sunIntensity:.95,
     fillSky:0x2a3e6e,fillGround:0x3b3146,fillIntensity:.68,
     fogColor:0x1e253d,fogDensity:.0068
   }
 },
 city:{
   default:{
     mode:'default',sunElev:.205,moodSky:[1,1,1],moodHorizon:[.94,.628,.414],night:0,
     keyColor:0xffcd92,keyIntensity:6.25,
     fillColor:0x82abf9,fillIntensity:.48,
     skyColor:0xb8cff5,groundColor:0xb57759,skyIntensity:1.23,
     fogColor:0xb6a698,fogDensity:.0054
   },
   golden:{
     mode:'golden',sunElev:.09,moodSky:[.92,.80,.78],moodHorizon:[.98,.55,.30],night:.25,
     keyColor:0xff9b52,keyIntensity:5.6,
     fillColor:0x7a8ee0,fillIntensity:.62,
     skyColor:0x8ea9e6,groundColor:0xd17e52,skyIntensity:1.18,
     fogColor:0xd48e66,fogDensity:.0061
   },
   blue:{
     mode:'blue',sunElev:-.02,moodSky:[.36,.44,.76],moodHorizon:[.58,.44,.54],night:.72,
     keyColor:0x6f96dc,keyIntensity:1.75,
     fillColor:0xff8b52,fillIntensity:1.05,
     skyColor:0x4b6cb0,groundColor:0x6b4d63,skyIntensity:.98,
     fogColor:0x3b486e,fogDensity:.0066
   },
   night:{
     mode:'night',sunElev:-.16,moodSky:[.11,.16,.34],moodHorizon:[.18,.23,.38],night:1,
     keyColor:0x7ea2dc,keyIntensity:1.15,
     fillColor:0x4db5ff,fillIntensity:1.15,
     skyColor:0x2a3f72,groundColor:0x3e2d45,skyIntensity:.76,
     fogColor:0x19223b,fogDensity:.0074
   }
 },
 circuit:{
   default:{
     mode:'default',sunPos:[254,102,149],
     sunColor:0xffdfb0,sunIntensity:5.24,
     hemiSky:0xc0e4ff,hemiGround:0xffbf88,hemiIntensity:1.68,
     fogColor:0xffe3c6,fogDensity:.00375,
     skyTop:0x0373d2,skyGlow:0xffefce,seaFog:0xe3e2c3,night:0
   },
   golden:{
     mode:'golden',sunPos:[268,46,158],
     sunColor:0xffa458,sunIntensity:4.55,
     hemiSky:0x8eaee8,hemiGround:0xe08f56,hemiIntensity:1.42,
     fogColor:0xf2ab74,fogDensity:.0042,
     skyTop:0x1d4b96,skyGlow:0xffb36b,seaFog:0xe6a777,night:.25
   },
   blue:{
     mode:'blue',sunPos:[274,24,162],
     sunColor:0x7694d6,sunIntensity:1.85,
     hemiSky:0x4b6cb0,hemiGround:0x6b5163,hemiIntensity:1.08,
     fogColor:0x455a85,fogDensity:.0046,
     skyTop:0x162756,skyGlow:0x826378,seaFog:0x42537a,night:.72
   },
   night:{
     mode:'night',sunPos:[-140,118,-120],
     sunColor:0x86a8e0,sunIntensity:1.15,
     hemiSky:0x2c4478,hemiGround:0x38314a,hemiIntensity:.88,
     fogColor:0x1b2847,fogDensity:.0051,
     skyTop:0x070d20,skyGlow:0x223254,seaFog:0x192440,night:1
   }
 },
 valley:{
   default:{
     mode:'default',override:false,visualDay:null,
     sunColor:0xffe1b6,sunIntensity:4.77,
     domeSky:0xb2cff9,domeGround:0xfac1a8,domeIntensity:1.51,
     fogColor:0xc9d9e9,airColor:0xc9d9e9
   },
   golden:{
     mode:'golden',override:true,visualDay:.42,
     sunColor:0xffa457,sunIntensity:3.55,
     domeSky:0x889ed8,domeGround:0xe08d58,domeIntensity:1.25,
     fogColor:0xd99f77,airColor:0xd99f77
   },
   blue:{
     mode:'blue',override:true,visualDay:.16,
     sunColor:0x6d89cc,sunIntensity:1.10,
     domeSky:0x46639e,domeGround:0x4e425e,domeIntensity:.92,
     fogColor:0x2d3f69,airColor:0x2d3f69
   },
   night:{
     mode:'night',override:true,visualDay:.02,
     sunColor:0x7ca1de,sunIntensity:.62,
     domeSky:0x2d4375,domeGround:0x2b283d,domeIntensity:.72,
     fogColor:0x162038,airColor:0x162038
   }
 },
 melbourne:{
   default:{
     mode:'default',keyColor:0xffd3a1,keyIntensity:3.84,
     fillSky:0xb4d2fd,fillGround:0xc1967f,fillIntensity:1.41,
     skyTint:[1,1,1],mistTint:[1,1,1],night:0
   },
   golden:{
     mode:'golden',keyColor:0xff9d4d,keyIntensity:4.20,
     fillSky:0x8ea9e6,fillGround:0xd68558,fillIntensity:1.28,
     skyTint:[1.14,.90,.74],mistTint:[1.18,.88,.70],night:.15
   },
   blue:{
     mode:'blue',keyColor:0x6f94d6,keyIntensity:1.25,
     fillSky:0x4b6db0,fillGround:0x5c475c,fillIntensity:1.02,
     skyTint:[.34,.45,.78],mistTint:[.42,.52,.82],night:.72
   },
   night:{
     mode:'night',keyColor:0x7b9fd8,keyIntensity:.72,
     fillSky:0x293f6e,fillGround:0x3b2d42,fillIntensity:.78,
     skyTint:[.12,.17,.34],mistTint:[.20,.27,.46],night:1
   }
 }
};

function setHex(target,hex){
 if(target?.setHex)target.setHex(hex)
}
function setVec3(uniform,triple){
 if(!uniform||!triple)return;
 const v=uniform.value;
 if(v?.set)v.set(triple[0],triple[1],triple[2])
}
function setColorUniform(uniform,hex){
 if(uniform?.value?.setHex)uniform.value.setHex(hex)
}
function setScalar(uniform,value){
 if(uniform&&'value' in uniform)uniform.value=value
}

function insideCityBuilding(level){
 return Boolean(level?.mart?.inside||level?.den?.inside||level?.studio?.active||level?.upstairs||level?.inside)
}
function guarded(id,level){
 if(!level)return false;
 if(id==='dunes'&&level.airborne)return true;
 if(id==='city'&&insideCityBuilding(level))return true;
 if(id==='valley'&&(level.cave||level.submerged))return true;
 return false
}

// Direct light/fog/uniform applier used when a level exposes its outdoor
// rig without providing a custom level.atmosphere(preset, mode) hook.
function applyRig(id,level,preset){
 if(id==='dunes'){
   const u=level.sky?.material?.uniforms||level.uniforms;
   setScalar(u?.twilight,preset.twilight);
   setScalar(u?.moodWarm,preset.moodWarm);
   if(level.sunDir?.setY)level.sunDir.setY(preset.sunY);
   if(level.sun){setHex(level.sun.color,preset.sunColor);level.sun.intensity=preset.sunIntensity}
   if(level.fill){setHex(level.fill.color,preset.fillSky);setHex(level.fill.groundColor,preset.fillGround);level.fill.intensity=preset.fillIntensity}
   const fog=level.fog||level.scene?.fog;
   if(fog){setHex(fog.color,preset.fogColor);if(preset.fogDensity!=null)fog.density=preset.fogDensity}
   return true
 }
 if(id==='city'){
   const u=level.mood||level.uniforms;
   setScalar(u?.uSunElev,preset.sunElev);
   setVec3(u?.uMoodSky,preset.moodSky);
   setVec3(u?.uMoodHorizon,preset.moodHorizon);
   setScalar(u?.uNight,preset.night);
   if(level.key){setHex(level.key.color,preset.keyColor);level.key.intensity=preset.keyIntensity}
   if(level.fill){setHex(level.fill.color,preset.fillColor);level.fill.intensity=preset.fillIntensity}
   if(level.skyLight){setHex(level.skyLight.color,preset.skyColor);setHex(level.skyLight.groundColor,preset.groundColor);level.skyLight.intensity=preset.skyIntensity}
   // Mutate saved outdoor streetFog only; never overwrite an indoor scene.fog.
   const fog=level.streetFog||level.fog;
   if(fog){setHex(fog.color,preset.fogColor);if(preset.fogDensity!=null)fog.density=preset.fogDensity}
   return true
 }
 if(id==='circuit'){
   const u=level.uniforms;
   setColorUniform(u?.uSkyTop,preset.skyTop);
   setColorUniform(u?.uSkyGlow,preset.skyGlow);
   setColorUniform(u?.uSeaFog,preset.seaFog);
   setScalar(u?.uNight,preset.night);
   if(level.sun){
     if(level.sun.position?.set)level.sun.position.set(preset.sunPos[0],preset.sunPos[1],preset.sunPos[2]);
     setHex(level.sun.color,preset.sunColor);level.sun.intensity=preset.sunIntensity;
     if(level.sunlight?.copy&&level.sun.target?.position){
       level.sunlight.copy(level.sun.position).sub(level.sun.target.position).normalize()
     }
     if(level.sun.shadow)level.sun.shadow.needsUpdate=true
   }
   if(level.hemi){setHex(level.hemi.color,preset.hemiSky);setHex(level.hemi.groundColor,preset.hemiGround);level.hemi.intensity=preset.hemiIntensity}
   const fog=level.fog||level.scene?.fog;
   if(fog){setHex(fog.color,preset.fogColor);if(preset.fogDensity!=null)fog.density=preset.fogDensity}
   return true
 }
 if(id==='valley'){
   if(preset.override&&preset.visualDay!=null)setScalar(level.light?.day||level.uniforms?.day,preset.visualDay);
   const sun=level.sun||level.crowd?.kit?.sun;
   const dome=level.dome||level.crowd?.kit?.dome;
   if(sun){setHex(sun.color,preset.sunColor);sun.intensity=preset.sunIntensity}
   if(dome){setHex(dome.color,preset.domeSky);setHex(dome.groundColor,preset.domeGround);dome.intensity=preset.domeIntensity}
   // Modulate outdoor air fog only; leave cave and submerged scene.fog untouched.
   if(level.air)setHex(level.air.color,preset.fogColor);
   return true
 }
 if(id==='melbourne'){
   const u=level.shared||level.dusk?.shared||level.uniforms;
   setVec3(u?.uSkyTint,preset.skyTint);
   setVec3(u?.uMistTint,preset.mistTint);
   setScalar(u?.uNight,preset.night);
   if(level.key){setHex(level.key.color,preset.keyColor);level.key.intensity=preset.keyIntensity}
   if(level.fill){setHex(level.fill.color,preset.fillSky);setHex(level.fill.groundColor,preset.fillGround);level.fill.intensity=preset.fillIntensity}
   return true
 }
 return false
}

export function atmosphereSettings(storage){
 let mode='default';
 function load(){
   const saved=storage?.getItem?.(STORAGE_KEY);
   mode=MOODS.includes(saved)?saved:'default';
   return mode
 }
 load();
 function select(value){
   if(!MOODS.includes(value))return false;
   if(value===mode)return false;
   mode=value;
   storage?.setItem?.(STORAGE_KEY,value);
   return true
 }
 function supports(id){
   return OUTDOOR_WORLDS.has(id)
 }
 function noteFor(id,level){
   if(!OUTDOOR_WORLDS.has(id))return 'Applies in outdoor worlds.';
   if(id==='dunes'&&level?.airborne)return 'Applies back on the surface.';
   if(id==='city'&&insideCityBuilding(level))return 'Applies when you step back outside.';
   if(id==='valley'&&(level?.cave||level?.submerged))return 'Applies when you step back outside.';
   return 'Applies to outdoor worlds.'
 }
 function apply(id,level){
   if(!OUTDOOR_WORLDS.has(id)||!level)return false;
   if(guarded(id,level))return false;
   const preset=MOOD_PRESETS[id]?.[mode];
   if(!preset)return false;
   if(typeof level.atmosphere==='function'){
     level.atmosphere(preset,mode);
     return true
   }
   return applyRig(id,level,preset)
 }
 return {
   load,select,supports,noteFor,apply,
   get mode(){return mode},
   preset:id=>MOOD_PRESETS[id]?.[mode]||null
 }
}
