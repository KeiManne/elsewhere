import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {createFieldCamera,ROLL_KEY,PREFS_KEY,LAST_PRINT_KEY,MAX_ROLL,isIndoorWorld} from './fieldCamera.js';
import {readPrint,writePrint,deletePrint} from './prints.js';
import {players} from './players.js';
import {cues} from './foley.js';
import sprites from './sfx/sprites.json' with {type:'json'};

function makeStorage(seed={}){
 const map=new Map(Object.entries(seed));
 return {
   map,
   getItem:k=>map.get(k)??null,
   setItem:(k,v)=>map.set(k,String(v))
 }
}

function makeMockCanvas(tracked){
 const c={
   width:0,
   height:0,
   getContext(){
     return {
       drawImage(){},
       getImageData:(_,__,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(128)}),
       putImageData(){},
       save(){},
       restore(){},
       fillText(){}
     }
   }
 };
 tracked.push(c);
 return c
}

function makeRig({id='dunes',level={},storage=makeStorage(),player='Guest',reduced=false,motionAmount=1,ioOverrides}={}){
 const camera=new T.PerspectiveCamera(58,16/9,0.05,1000);
 camera.position.set(10,3,-5);
 camera.quaternion.setFromEuler(new T.Euler(0.12,0.8,0,'YXZ'));

 const foleyCalls=[];
 const notes=[];
 let beepCalled=false;
 let stopVoiceCalls=0;
 let freeCalls=0;
 let photoModeLog=[];
 let cancelPhotoCalls=0;
 let onCloseCalls=0;

 const activeLevel={
   ...level,
   photoMode(on){photoModeLog.push(on)},
   cancelPhoto(){cancelPhotoCalls++;return true}
 };

 const classes=new Set();
 const worldEl={style:{filter:''},focus(){}};
 const rootEl={
   dataset:{place:id},
   classList:{
     add:(...xs)=>xs.forEach(x=>classes.add(x)),
     remove:(...xs)=>xs.forEach(x=>classes.delete(x)),
     toggle:(x,on)=>on?classes.add(x):classes.delete(x),
     contains:x=>classes.has(x)
   }
 };

 const storeMap=new Map();
 const deletedKeys=[];
 const io=ioOverrides||{
   async writePrint(k,b){storeMap.set(k,b)},
   async readPrint(k){return storeMap.get(k)},
   async deletePrint(k){deletedKeys.push(k);storeMap.delete(k)}
 };

 const createdCanvases=[];
 const ctxState={id,camera,level:activeLevel,cover:false,busy:false,crossing:false,arcade:false,guideActive:false,filmPlaying:false};

 const api={
   storage,
   get player(){return player},
   set player(v){player=v},
   reduced,
   motion:{amount:motionAmount,impacts:1,speed:1},
   root:rootEl,
   icons:{},
   mobile:()=>false,
   note:(text)=>notes.push(text),
   foley:(cue,strength)=>foleyCalls.push([cue,strength]),
   beep:()=>{beepCalled=true},
   stopVoice:()=>{stopVoiceCalls++},
   openPanel:()=>({querySelector:()=>null,querySelectorAll:()=>[]}),
   closePanel:()=>{}
 };

 const inputs={free:()=>{freeCalls++}};
 const $=sel=>sel==='#world'?worldEl:null;

 const cam=createFieldCamera(T,$,api,inputs,{
   getContext:()=>ctxState,
   onClose:()=>{onCloseCalls++},
   io,
   createCanvas:()=>makeMockCanvas(createdCanvases),
   canvasToBlob:async (_,type)=>new Blob([new Uint8Array([1,2,3])],{type})
 });

 return {
   cam,camera,api,ctxState,storage,storeMap,deletedKeys,createdCanvases,
   foleyCalls,notes,classes,worldEl,photoModeLog,
   get beepCalled(){return beepCalled},
   get stopVoiceCalls(){return stopVoiceCalls},
   get freeCalls(){return freeCalls},
   get cancelPhotoCalls(){return cancelPhotoCalls},
   get onCloseCalls(){return onCloseCalls}
 }
}

const mockGlCanvas={width:1280,height:720,getContext:()=>({isContextLost:()=>false})};

test('film roll ring buffer caps at 12, evicts oldest via deletePrint, preserves landmarks, and zeroes temp canvases',async ()=>{
 const storage=makeStorage({'km.print.yarra':'yarra-landmark-id'});
 const rig=makeRig({storage});
 rig.storeMap.set('yarra-landmark-id',new Blob([new Uint8Array([9])],{type:'image/jpeg'}));

 assert.equal(rig.cam.open(),true);
 const takenIds=[];
 for(let i=0;i<14;i++){
   assert.equal(rig.cam.shoot(),true);
   const entry=await rig.cam.expose(mockGlCanvas);
   assert.ok(entry&&entry.id.startsWith('roll-'));
   takenIds.push(entry.id)
 }

 assert.equal(rig.cam.count,MAX_ROLL);
 const raw=storage.getItem(ROLL_KEY);
 assert.ok(raw.length<2500,`roll metadata ${raw.length} bytes should stay < 2500`);
 const parsed=JSON.parse(raw);
 assert.equal(parsed.length,12);
 // Newest shot is first and mirrored into km.print.last for Keith's House cabinet.
 assert.equal(parsed[0].id,takenIds[13]);
 assert.equal(storage.getItem(LAST_PRINT_KEY),takenIds[13]);

 // Oldest 2 IDs + their thumbnails were evicted.
 assert.ok(rig.deletedKeys.includes(takenIds[0]));
 assert.ok(rig.deletedKeys.includes('thumb:'+takenIds[0]));
 assert.ok(rig.deletedKeys.includes(takenIds[1]));
 assert.ok(rig.deletedKeys.includes('thumb:'+takenIds[1]));
 assert.equal(rig.deletedKeys.includes('yarra-landmark-id'),false);
 assert.equal(storage.getItem('km.print.yarra'),'yarra-landmark-id');
 assert.ok(rig.storeMap.has('yarra-landmark-id'));

 // Eviction toast matches Keith-voice copy.
 assert.ok(rig.notes.includes('Saved to your film roll.'));
 assert.ok(rig.notes.includes('Saved to your film roll. Replaced the oldest shot.'));

 // Every temporary 2D canvas was zeroed in finally for iOS IOSurface hygiene.
 assert.equal(rig.createdCanvases.length,28);
 for(const c of rig.createdCanvases){
   assert.equal(c.width,0);
   assert.equal(c.height,0)
 }
 rig.cam.dispose()
});

test('profile isolation via players.js keeps independent film rolls and prefs per traveller',async t=>{
 const data=new Map();
 const origLS=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const origDoc=globalThis.document;
 Object.defineProperty(globalThis,'localStorage',{
   value:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))},
   configurable:true
 });
 globalThis.document={createElement:()=>({})};
 t.after(()=>{
   if(origLS)Object.defineProperty(globalThis,'localStorage',origLS);
   else delete globalThis.localStorage;
   if(origDoc)globalThis.document=origDoc;else delete globalThis.document
 });

 const field={value:''},button={},saved={},options=[];
 const nodes={'#traveller':field,'#saved':saved,'#start span':button,'#players':{append:v=>options.push(v.value)}};
 const prof=players(k=>nodes[k]);
 prof.select(prof.load()); // Guest (slot 0)

 const rig=makeRig({storage:prof.storage,player:prof.name});
 rig.cam.open();
 rig.cam.setStock('portra');
 rig.cam.shoot();
 await rig.cam.expose(mockGlCanvas);
 assert.equal(rig.cam.count,1);
 assert.equal(rig.cam.state.stock,'portra');
 rig.cam.close();

 // Switch to Aster (slot 1) and reload camera state.
 field.value='Aster';field.oninput();
 prof.select(prof.load());
 rig.api.player=prof.name;
 rig.cam.reload();
 assert.equal(rig.cam.count,0);
 assert.equal(rig.cam.state.stock,'natural');

 rig.cam.open();
 rig.cam.setStock('tungsten');
 rig.cam.shoot();
 await rig.cam.expose(mockGlCanvas);
 assert.equal(rig.cam.count,1);
 assert.equal(rig.cam.state.stock,'tungsten');
 rig.cam.close();

 // Switch back to Guest: original roll and Portra Warm stock are untouched.
 field.value='Guest';field.oninput();
 prof.select(prof.load());
 rig.api.player=prof.name;
 rig.cam.reload();
 assert.equal(rig.cam.count,1);
 assert.equal(rig.cam.state.stock,'portra');
 assert.equal(JSON.parse(prof.storage.getItem(PREFS_KEY)).stock,'portra');
 rig.cam.dispose()
});

test('IndexedDB write failure preserves session-only frame without throwing and emits fallback toast',async ()=>{
 const mem=new Map();
 const rig=makeRig({
   ioOverrides:{
     async writePrint(k,b){mem.set(k,b);throw new Error('QuotaExceededError')},
     async readPrint(k){return mem.get(k)},
     async deletePrint(k){mem.delete(k)}
   }
 });

 rig.cam.open();
 rig.cam.shoot();
 const entry=await rig.cam.expose(mockGlCanvas);
 assert.ok(entry);
 assert.equal(rig.cam.count,1);
 assert.ok(mem.has(entry.id));
 assert.ok(mem.has('thumb:'+entry.id));
 assert.equal(rig.notes.at(-1),'Saved to your roll for this session. Download it to keep it.');
 rig.cam.dispose()
});

test('prints.js writePrint/readPrint/deletePrint share cache and survive IndexedDB rejection',async t=>{
 const origIdb=globalThis.indexedDB;
 t.after(()=>{
   if(origIdb===undefined)delete globalThis.indexedDB;
   else globalThis.indexedDB=origIdb
 });

 // Simulate blocked/failing IndexedDB: writePrint caches in memory Map before rejecting.
 globalThis.indexedDB={
   open(){
     const req={};
     queueMicrotask(()=>{req.error=new Error('QuotaExceededError');req.onerror?.()});
     return req
   }
 };

 const key='roll-test-idb-fallback';
 const jpg=new Blob([new Uint8Array([0xff,0xd8,0xff,0xd9])],{type:'image/jpeg'});
 await assert.rejects(()=>writePrint(key,jpg),/QuotaExceededError/);
 const cached=await readPrint(key);
 assert.equal(cached,jpg);
 await deletePrint(key);
 assert.equal(await readPrint(key),undefined)
});

test('SFX contract uses only existing foley cues from the permanently warmed objects bank and never calls beep',async ()=>{
 const objectCuts=new Set(Object.keys(sprites.objects));
 const rig=makeRig();

 rig.cam.open();
 rig.cam.setStock('silver');
 rig.cam.setAspect('16:9');
 rig.cam.setFocal(50,true);
 rig.cam.setStamp(false);
 rig.cam.setGrid(false);
 rig.cam.setHudHidden(true);
 rig.cam.setHudHidden(false);
 rig.cam.resetFraming();
 rig.cam.shoot();
 const entry=await rig.cam.expose(mockGlCanvas);
 await new Promise(r=>setTimeout(r,200)); // let 170ms ratchet film advance fire
 rig.cam.openRoll(entry.id);
 rig.cam.removeFrame(entry.id);
 rig.cam.open();
 rig.cam.close();

 assert.equal(rig.beepCalled,false);
 const usedCues=new Set(rig.foleyCalls.map(([name])=>name));
 for(const expected of ['latch','escapement','switch','shutter','ratchet','paper','card','stow']){
   assert.ok(usedCues.has(expected),`missing expected foley cue: ${expected}`)
 }
 for(const cue of usedCues){
   assert.ok(Array.isArray(cues[cue]),`unknown foley cue: ${cue}`);
   for(const [cutName] of cues[cue]){
     assert.ok(objectCuts.has(cutName),`cue ${cue} uses non-objects cut ${cutName}`)
   }
 }
 rig.cam.dispose()
});

test('indoor vs outdoor tripod dolly clamp enforces 0.55m indoors and 2.2m outdoors',()=>{
 // Indoor worlds and Port Nami indoor rooms.
 const indoorCases=[
   ['house',{}],
   ['jazz',{}],
   ['gym',{}],
   ['taqueria',{}],
   ['liner',{}],
   ['city',{mart:{inside:true}}],
   ['city',{den:{inside:true}}],
   ['city',{studio:{active:true}}],
   ['city',{soundArea:'shop'}],
   ['city',{soundArea:'penthouse'}],
   ['city',{upstairs:true}]
 ];
 for(const [id,lvl] of indoorCases){
   assert.equal(isIndoorWorld(id,lvl),true,`${id} should be indoor`);
   const rig=makeRig({id,level:lvl,reduced:true});
   const start=rig.camera.position.clone();
   rig.cam.open();
   for(let i=0;i<60;i++){
     rig.cam.update(0.05,{x:1,z:1,lookX:0,lookY:0,crouch:false},rig.camera,id,rig.ctxState.level)
   }
   const d=rig.camera.position.distanceTo(start);
   assert.ok(d<=0.55+1e-6,`indoor ${id} offset ${d} exceeded 0.55m`);
   assert.ok(d>0.5,`indoor ${id} should reach near 0.55m bound, got ${d}`);
   // Check downward vertical clamp.
   rig.cam.resetFraming(true);
   for(let i=0;i<40;i++){
     rig.cam.update(0.05,{x:0,z:0,lookX:0,lookY:0,crouch:true},rig.camera,id,rig.ctxState.level)
   }
   assert.ok(rig.camera.position.y-start.y>=-0.35-1e-6);
   rig.cam.dispose()
 }

 // Outdoor worlds allow up to 2.2m, never exceeding 2.2m.
 for(const [id,lvl] of [['dunes',{}],['city',{soundArea:'city',upstairs:false}],['circuit',{}],['valley',{}],['melbourne',{}]]){
   assert.equal(isIndoorWorld(id,lvl),false,`${id} should be outdoor`);
   const rig=makeRig({id,level:lvl,reduced:true});
   const start=rig.camera.position.clone();
   rig.cam.open();
   for(let i=0;i<60;i++){
     rig.cam.update(0.05,{x:1,z:1,lookX:0,lookY:0,crouch:false},rig.camera,id,rig.ctxState.level)
   }
   const d=rig.camera.position.distanceTo(start);
   assert.ok(d<=2.2+1e-6,`outdoor ${id} offset ${d} exceeded 2.2m`);
   assert.ok(d>2.1,`outdoor ${id} should reach near 2.2m bound, got ${d}`);
   rig.cam.dispose()
 }
});

test('opening, orbiting, zooming to 85mm, tilting 12 deg, then closing restores exact camera pose',()=>{
 const rig=makeRig({reduced:true});
 const initPos=rig.camera.position.clone();
 const initQuat=rig.camera.quaternion.clone();
 const initFov=rig.camera.fov;

 assert.equal(rig.cam.open(),true);
 assert.equal(rig.cam.active,true);
 assert.equal(rig.freeCalls,1);
 assert.equal(rig.stopVoiceCalls,1);
 assert.equal(rig.notes[0],'');
 assert.equal(rig.cancelPhotoCalls,1);
 assert.deepEqual(rig.photoModeLog,[true]);
 assert.ok(rig.classes.has('field-cam'));

 rig.cam.setStock('tungsten');
 assert.ok(rig.worldEl.style.filter.includes('hue-rotate'));
 rig.cam.setFocal(85,true);
 rig.cam.setTilt(12,true);
 rig.cam.update(0.05,{x:1,z:-0.5,lookX:140,lookY:-65},rig.camera,'dunes',rig.ctxState.level);

 // Verify camera actually moved, zoomed, and tilted.
 assert.ok(rig.camera.position.distanceTo(initPos)>0.05);
 assert.ok(Math.abs(rig.camera.fov-initFov)>10);
 assert.ok(rig.camera.quaternion.angleTo(initQuat)>0.05);

 // Resize while active updates FOV cleanly.
 rig.cam.resize(390,844,rig.camera);
 assert.ok(Math.abs(rig.camera.aspect-390/844)<1e-6);

 assert.equal(rig.cam.close(),true);
 assert.equal(rig.cam.active,false);
 assert.equal(rig.camera.position.distanceTo(initPos)<1e-9,true);
 assert.equal(rig.camera.quaternion.angleTo(initQuat)<1e-9,true);
 assert.equal(rig.camera.fov,initFov);
 assert.equal(rig.worldEl.style.filter,'');
 assert.equal(rig.classes.has('field-cam'),false);
 assert.deepEqual(rig.photoModeLog,[true,false]);
 assert.equal(rig.onCloseCalls,1);

 // Resize while inactive does not overwrite camera.fov.
 rig.cam.resize(844,390,rig.camera);
 assert.equal(rig.camera.fov,initFov);
 rig.cam.dispose()
});

test('entry guards block Field Camera during unsafe states',()=>{
 const flags=['cover','busy','crossing','arcade','guideActive','filmPlaying'];
 for(const flag of flags){
   const rig=makeRig();
   rig.ctxState[flag]=true;
   assert.equal(rig.cam.open(),false,`should block when ${flag}=true`);
   assert.equal(rig.cam.active,false);
   rig.cam.dispose()
 }
 for(const lvlFlag of ['caught','locked','entering']){
   const rig=makeRig({level:{[lvlFlag]:true}});
   assert.equal(rig.cam.open(),false,`should block when level.${lvlFlag}=true`);
   rig.cam.dispose()
 }
});

test('WebGL context loss aborts expose cleanly without writing corrupt entries',()=>{
 const rig=makeRig();
 rig.cam.open();
 rig.cam.shoot();
 const lostCanvas={width:1280,height:720,getContext:()=>({isContextLost:()=>true})};
 assert.equal(rig.cam.expose(lostCanvas),false);
 assert.equal(rig.cam.count,0);
 assert.equal(rig.notes.at(-1),"Couldn't take that photo. Try again.");
 rig.cam.dispose()
});

test('openRoll mints tracked ObjectURLs, Save PNG defers revocation, and revokeUrls cleans up',async t=>{
 const minted=[],revoked=[];
 const origCreateUrl=URL.createObjectURL,origRevokeUrl=URL.revokeObjectURL;
 const origDoc=globalThis.document;
 let downloadLink=null;
 URL.createObjectURL=blob=>{const u='blob:test-'+(minted.length+1);minted.push([u,blob]);return u};
 URL.revokeObjectURL=u=>revoked.push(u);
 globalThis.document={
   createElement(tag){
     const el={tag,click(){el.clicked=true},remove(){el.removed=true}};
     if(tag==='a')downloadLink=el;
     return el
   },
   body:{appendChild(){}}
 };
 t.after(()=>{
   URL.createObjectURL=origCreateUrl;
   URL.revokeObjectURL=origRevokeUrl;
   if(origDoc===undefined)delete globalThis.document;
   else globalThis.document=origDoc
 });

 const storage=makeStorage();
 const storeMap=new Map();
 const camera=new T.PerspectiveCamera(58,16/9,0.05,1000);
 let lastPanel=null;
 const saveBtn={onclick:null};
 const imgEl={src:''};
 const api={
   storage,
   player:'Guest',
   reduced:true,
   motion:{amount:0,impacts:0,speed:0},
   root:{dataset:{place:'dunes'},classList:{add(){},remove(){},toggle(){}}},
   icons:{},
   mobile:()=>false,
   note(){},
   foley(){},
   stopVoice(){},
   openPanel(title,html,kind){
     lastPanel={title,html,kind};
     return {
       querySelector:s=>s==='.fc-lightbox-img'?imgEl:s==='.fc-save-png'?saveBtn:null,
       querySelectorAll:()=>[]
     }
   },
   closePanel(){}
 };
 const cam=createFieldCamera(T,()=>null,api,{free(){}},{
   getContext:()=>({id:'dunes',camera,level:{}}),
   io:{
     async writePrint(k,b){storeMap.set(k,b)},
     async readPrint(k){return storeMap.get(k)},
     async deletePrint(k){storeMap.delete(k)}
   },
   createCanvas:()=>makeMockCanvas([]),
   canvasToBlob:async (_,type)=>new Blob([new Uint8Array([1,2,3])],{type}),
   jpegToPngBlob:async ()=>new Blob([new Uint8Array([137,80,78,71])],{type:'image/png'})
 });

 cam.open();
 cam.setStock('portra');
 cam.shoot();
 const entry=await cam.expose(mockGlCanvas);
 cam.openRoll(entry.id);
 await new Promise(r=>setTimeout(r,10));

 assert.equal(lastPanel.kind,'filmroll');
 assert.equal(lastPanel.title,'Film roll / 1 of 12');
 assert.match(lastPanel.html,/Arrakis \/ Portra Warm \/ 35mm/);
 assert.equal(imgEl.src,'blob:test-1');

 // Trigger Save PNG and confirm <a download> fires WITHOUT synchronous URL revocation.
 await saveBtn.onclick();
 assert.ok(downloadLink&&downloadLink.clicked&&downloadLink.removed);
 assert.equal(downloadLink.download,'Elsewhere-Arrakis-Portra-Warm-35mm.png');
 assert.equal(revoked.includes(downloadLink.href),false);

 // revokeUrls revokes the lightbox image ObjectURL immediately.
 cam.revokeUrls();
 assert.ok(revoked.includes('blob:test-1'));
 cam.dispose()
});

test('Field Camera modules satisfy Keith-voice hard invariants (zero banned dashes, zero middots, zero beep)',()=>{
 const dir=import.meta.dirname;
 for(const file of ['filmGrade.js','fieldCamera.js','fieldCamera.css']){
   const text=fs.readFileSync(path.join(dir,file),'utf8');
   assert.doesNotMatch(text,/[\u2012\u2013\u2014\u2015]/,file+' contains a banned dash');
   assert.doesNotMatch(text,/\u00b7/,file+' contains an inline middle dot');
   assert.doesNotMatch(text,/\bbeep\s*\(/,file+' calls beep()')
 }
 const css=fs.readFileSync(path.join(dir,'fieldCamera.css'),'utf8');
 assert.match(css,/#stage\.field-cam\[data-place\] #playing #toast/);
 assert.match(css,/#stage\.field-cam\.field-cam-clean #toast/);
 assert.match(css,/\.fc-stamp-preview\s*\{[^}]*right:\s*26px;[^}]*bottom:\s*22px;/);
 assert.match(css,/@container\s*\(max-height:\s*500px\)[\s\S]*\.fc-controls\s*\{[^}]*top:\s*52px;/)
});
