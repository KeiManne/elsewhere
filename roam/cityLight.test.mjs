import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sceneLight,linkStreet} from './cityLight.js';

for(const lowPower of [false,true]){
 test('without float targets the street draws directly on '+(lowPower?'Performance':'High'),()=>{
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(),calls=[];
   scene.userData.lowPower=lowPower;
   const renderer={extensions:{has:()=>false},render(s,c){
     assert.equal(s,scene);assert.equal(c,camera);calls.push('main')
   }};
   const light=sceneLight(T,scene,{draw:()=>calls.push('reflection'),dispose(){}});
   try{
     light.draw(renderer,camera,()=>calls.push('crossing'));
     assert.deepEqual(calls,['main','crossing'])
   }finally{light.dispose()}
 })
}

for(const [name,width,height,density,mode,expected,area] of [
 ['racing on Auto',1512,928,1.1,'automatic',0,'circuit'],
 ['racing on High',1512,928,1.1,'high',2,'circuit'],
 ['desktop',1280,720,1,'high',2],['performance',1280,720,1,'lowPower',0],
 ['balanced',1280,720,1,'balanced',0],['landscape phone',844,390,1.75,'high',0],
 ['portrait phone',390,844,1.75,'high',0],['touch tablet on Auto',1180,820,1.04,'touchAuto',0]
])test(name+' keeps the HDR passes and a stable sample count through a resize',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),calls=[];
 scene.userData[mode]=true;
 let target=null;
 const canvas={width:Math.floor(width*density),height:Math.floor(height*density),clientWidth:width,clientHeight:height};
 const renderer={domElement:canvas,extensions:{has:()=>true},
   getContext:()=>({getInternalformatParameter:()=>[2]}),
   setRenderTarget:t=>target=t,getRenderTarget:()=>target,
   render(s){
     if(s===scene){
       assert.equal(target.texture.type,T.HalfFloatType);
       assert.equal(target.samples,expected);
       assert.equal(target.width,canvas.width);
       calls.push('main')
     }else calls.push(target?'contact':'display')
   }
 };
 const light=sceneLight(T,scene,null,area);
 try{
   for(let i=0;i<2;i++){
     calls.length=0;light.draw(renderer,eye,()=>calls.push('crossing'));
     assert.deepEqual(calls,['main','crossing','contact','display']);
     assert.equal(target,null);
     scene.userData.lowPower=!scene.userData.lowPower;
     Object.assign(canvas,{width:1000,height:1080,clientWidth:1000,clientHeight:1080})
   }
 }finally{light.dispose()}
});

test('the first trip prepares each visible texture once and restores the renderer between steps',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const atlas=new T.Texture({width:1024}),hidden=new T.Texture({width:1024}),small=new T.Texture({width:32});
 const car=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:atlas}));
 const door=new T.Mesh(car.geometry,new T.MeshBasicMaterial({map:small}));
 car.add(door);
 const dark=new T.Mesh(car.geometry,new T.MeshBasicMaterial({map:hidden}));
 dark.visible=false;
 scene.add(car,new T.InstancedMesh(car.geometry,car.material,2),dark);
 const old={},calls=[];
 let target=old;
 const renderer={shadowMap:{enabled:false},info:{programs:[{}]},extensions:{has:()=>true},
   getRenderTarget:()=>target,setRenderTarget:t=>target=t,initTexture:t=>calls.push(t),
   compile(batch,eye,world){
     if(world!==scene)return;
     assert.equal(this.shadowMap.enabled,true);
     assert.deepEqual(batch.children,[car,door,scene.children[1]]);
     assert.deepEqual(car.children,[]);
     this.info.programs.push({isReady:()=>true,getUniforms:()=>calls.push('ready')},{isReady:()=>false},
       {isReady:()=>calls.includes(atlas),getUniforms:()=>calls.push('late')})
   }
 };
 const light=sceneLight(T,scene,null,'city');
 try{
   const warm=light.prime(renderer,camera);
   do{
     assert.equal(target,old);
     assert.equal(renderer.shadowMap.enabled,false);
     assert.equal(car.children[0],door)
   }while(!warm.next().done);
   assert.deepEqual(calls,['ready',atlas,'late'])
 }finally{light.dispose()}
})

for(const cancel of [false,true]){
 test('a station map jump links the closed nursery and releases its fence on '+(cancel?'cancellation':'arrival'),()=>{
   const scene=new T.Scene(),eye=new T.PerspectiveCamera(),room=new T.Group();
   const map=new T.Texture({width:512}),plant=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map}));
   room.visible=false;room.add(plant);scene.add(room);
   const calls=[],fence={};
   let waiting=true;
   const gl={TIMEOUT_EXPIRED:1,fenceSync:()=>fence,flush:()=>calls.push('flush'),
     clientWaitSync(f,flags,wait){assert.equal(f,fence);assert.equal(wait,0);return waiting?1:2},
     deleteSync(f){assert.equal(f,fence);calls.push('release')}
   };
   const renderer={info:{programs:[]},getContext:()=>gl,shadowMap:{},extensions:{has:()=>true},
     getRenderTarget:()=>null,setRenderTarget(){},initTexture(tex){calls.push(tex)},
     compile(batch,camera,world){
       if(world!==scene)return;
       assert.deepEqual(batch.children,[plant]);
       this.info.programs.push({isReady:()=>true,getUniforms:()=>calls.push('ready')})
     }
   };
   const light=sceneLight(T,scene,null,'liner');
   try{
     const it=light.prime(renderer,eye,null,true);
     it.next();
     assert.equal(it.next().value,'linking');
     assert.deepEqual(calls,['flush']);
     waiting=false;
     if(cancel)it.return();else Array.from(it);
     assert.deepEqual(calls,cancel?['flush','release']:['flush','release','ready',map]);
     assert.equal(room.visible,false)
   }finally{light.dispose()}
 })
}

for(const interrupt of [false,true]){
 test('the flight warms before the hangar and restores the live shuttle '+(interrupt?'on failure':'after each step'),()=>{
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(),flight=new T.Scene();
   const mesh=()=>new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
   const ship=mesh(),gear=mesh(),floor=mesh();
   ship.add(gear);gear.visible=false;scene.add(floor);
   flight.children.push(ship); // reference, no reparenting
   const old={},calls=[];
   let target=old;
   const renderer={shadowMap:{enabled:true,autoUpdate:true},info:{programs:[]},
     extensions:{has:()=>true},getRenderTarget:()=>target,setRenderTarget:t=>target=t,
     compile(batch){if(batch===flight)assert.deepEqual(ship.children,[])},
     render(batch,eye){
       const [part]=batch.children;
       assert.equal(eye,camera);assert.notEqual(target,old);
       assert.equal(this.shadowMap.autoUpdate,false);
       assert.equal(part.frustumCulled,false);assert.deepEqual(part.children,[]);
       calls.push(part);if(interrupt)throw Error('lost context')
     }
   };
   const lights=sceneLight(T,scene,null,'liner');
   function intact(){
     assert.equal(target,old);assert.equal(renderer.shadowMap.autoUpdate,true);
     assert.equal(ship.children[0],gear);assert.equal(gear.parent,ship);
     assert.equal(ship.frustumCulled,true);assert.equal(floor.frustumCulled,true)
   }
   try{
     const advance=()=>{for(const _ of lights.prime(renderer,camera,flight))intact()};
     if(interrupt)assert.throws(advance,/lost context/);else advance();
     intact();assert.deepEqual(calls,interrupt?[ship]:[ship,floor])
   }finally{lights.dispose()}
 })
}

for(const float of [false,true]){
 test('Performance prepares '+(float?'the HDR scene and post passes':'only the direct shader without float targets'),()=>{
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(),calls=[];
   scene.userData.lowPower=true;
   let target=null;
   const renderer={info:{programs:[]},shadowMap:{enabled:true},extensions:{has:()=>float},
     getRenderTarget:()=>target,setRenderTarget:t=>target=t,
     compile(batch,eye,world){
       if(world){assert.equal(world,scene);assert.equal(eye,camera)}
       calls.push([world?'scene':'post',target?.texture?.type??null])
     }
   };
   const light=sceneLight(T,scene,null,'liner');
   try{
     Array.from(light.prime(renderer,camera));
     const hdr=T.HalfFloatType;
     assert.deepEqual(calls,float?[['post',null],['post',hdr],['post',hdr],['scene',hdr]]:[['scene',null]]);
     assert.equal(target,null)
   }finally{light.dispose()}
 })
}

test('the eight-bit street prepares both the reflected and the main view',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),targets=[];
 let current=null;
 const renderer={info:{programs:[]},shadowMap:{enabled:true},extensions:{has:()=>false},
   getRenderTarget:()=>current,setRenderTarget:t=>current=t,
   compile(batch,eye){assert.equal(eye,camera);targets.push(current?.texture.type??'screen')}
 };
 const light=sceneLight(T,scene,{dispose(){}});
 try{
   Array.from(light.prime(renderer,camera));
   assert.deepEqual(targets,[T.UnsignedByteType,'screen']);
   assert.equal(current,null)
 }finally{light.dispose()}
})

test('desert sunlight follows the moving shadow camera and leaves space clear',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),sun=new T.DirectionalLight();
 sun.castShadow=true;sun.shadow.map=new T.WebGLRenderTarget(16,16);scene.add(sun,sun.target);
 const light=sceneLight(T,scene,null,'dunes');
 const gl={getInternalformatParameter:()=>[2]};
 let current=null,pass;
 const renderer={domElement:{width:640,height:390},extensions:{has:()=>true},
   getContext:()=>gl,getRenderTarget:()=>current,setRenderTarget:t=>current=t,
   render(s){if(s.material?.uniforms?.sunMap)pass=s.material.uniforms}};
 try{
   sun.position.set(31,12,-54);sun.target.position.set(69,0,11);
   light.draw(renderer,eye);
   assert.ok(pass.scatter.value>0);
   const direction=new T.Vector3(-38,12,-65).normalize();
   assert.ok(pass.toSun.value.distanceTo(direction)<1e-6);
   sun.position.x+=250;sun.target.position.x+=250;
   eye.rotation.y=Math.PI/2;eye.updateMatrixWorld();
   light.draw(renderer,eye);
   assert.ok(pass.toSun.value.distanceTo(direction.transformDirection(eye.matrixWorldInverse))<1e-6);
   light.draw(renderer,eye,null,true);
   assert.equal(pass.sunMap.value,null);
   assert.equal(pass.scatter.value,0);
   assert.equal(current,null)
 }finally{sun.shadow.map.dispose();light.dispose()}
})

test('a shared opaque shadow cannot upload a retired room’s colour map again',()=>{
 const scene=new T.Scene(),box=new T.BoxGeometry(),grain=new T.Texture();
 const wood=new T.MeshStandardMaterial({map:grain}),board=new T.Mesh(box,wood);
 const curtain=new T.Mesh(box,new T.MeshPhongMaterial({map:grain,alphaTest:.5}));
 const trim=board.clone();trim.onBeforeShadow=()=>{};
 const custom=trim.onBeforeShadow,depth=new T.MeshDepthMaterial({map:grain});
 board.castShadow=curtain.castShadow=trim.castShadow=true;
 scene.add(board,curtain,trim);
 const light=sceneLight(T,scene,null,'house');
 try{
   board.onBeforeShadow(null,board,null,null,box,depth);
   assert.equal(depth.map,null);
   assert.equal(wood.map,grain);
   depth.map=grain;depth.alphaTest=.5;
   curtain.onBeforeShadow(null,curtain,null,null,box,depth);
   assert.equal(depth.map,grain);
   assert.equal(trim.onBeforeShadow,custom)
 }finally{light.dispose();box.dispose();grain.dispose();wood.dispose();curtain.material.dispose();depth.dispose()}
})

test('the first lap prepares hidden boosts and empty tyre smoke without waking either on the grid',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera();
 scene.userData.automatic=true;
 const shape=new T.PlaneGeometry(),paint=new T.MeshPhongMaterial();
 const reflection=new T.Texture({width:1024,height:512});
 paint.harbour=reflection;
 const kart=new T.Mesh(shape,paint),jet=new T.Mesh(shape,new T.MeshBasicMaterial());
 const smoke=new T.InstancedMesh(shape,new T.ShaderMaterial(),2);
 kart.add(jet);jet.visible=false;smoke.count=0;scene.add(kart,smoke);
 const light=sceneLight(T,scene,null,'circuit');
 const saved={},compiled=[],seen=[],uploads=[];
 let target=saved;
 const renderer={domElement:{},info:{programs:[]},extensions:{has:()=>true},shadowMap:{autoUpdate:true},
   getContext:()=>({fenceSync:()=>null}),
   getRenderTarget:()=>target,setRenderTarget:rt=>target=rt,initTexture:tex=>uploads.push(tex),
   compile(batch,camera,world){if(world===scene)compiled.push(...batch.children)},
   render(batch){
     assert.equal(target.width,1);assert.equal(target.height,1);
     assert.equal(this.shadowMap.autoUpdate,false);
     assert.equal(jet.visible,true);assert.equal(smoke.count,1);
     assert.deepEqual(uploads,[reflection]);
     seen.push(...batch.children)
   }
 };
 try{
   for(const _ of light.prime(renderer,eye,null,true)){
     assert.equal(target,saved);assert.equal(renderer.shadowMap.autoUpdate,true);
     assert.equal(jet.visible,false);assert.equal(smoke.count,0);
     assert.equal(kart.children[0],jet);assert.equal(smoke.frustumCulled,true)
   }
   assert.deepEqual(compiled,[kart,jet,smoke]);
   assert.deepEqual(seen,compiled)
 }finally{light.dispose();shape.dispose();paint.dispose();jet.material.dispose();smoke.material.dispose();reflection.dispose()}
})

test('the hangar prepares the distinct opaque shadows without changing the cast',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),sun=new T.DirectionalLight();
 sun.castShadow=true;
 const box=new T.BoxGeometry(),paint=new T.MeshPhongMaterial();
 const crate=new T.Mesh(box,paint),stack=new T.InstancedMesh(box,paint,3);
 stack.setColorAt(0,new T.Color('red'));
 crate.castShadow=stack.castShadow=true;
 crate.add(stack);
 const cloth=new T.Texture(),cape=new T.Mesh(box,new T.MeshPhongMaterial({map:cloth}));
 cape.castShadow=true;
 scene.add(sun,crate,crate.clone(false),cape);
 const light=sceneLight(T,scene,null,'liner');
 const old={},passes=new Set();
 let target=old,released=0,draws=0;
 const renderer={info:{programs:[]},shadowMap:{enabled:false},extensions:{has:()=>true},
   getRenderTarget:()=>target,setRenderTarget:t=>target=t,
   compile(batch){
     if(!batch.children.includes(sun))return;
     assert.equal(this.shadowMap.enabled,true);
     assert.equal(target,scene.userData.mainView);
     const variants=batch.children.filter(o=>o.isMesh);
     assert.equal(variants.length,2);
     assert.equal(variants[1].instanceColor,stack.instanceColor);
     assert.equal(cape.material.map,cloth);
     assert.equal(variants[0].material.map,null);
     for(const o of variants){
       assert.equal(o.children.length,0);
       assert.equal(o.material.depthPacking,T.RGBADepthPacking);
       assert.equal(o.material.side,T.BackSide);
       passes.add(o.material)
     }
     ++draws
   }
 };
 try{
   Array.from(light.prime(renderer,eye));
   assert.equal(draws,1);assert.equal(passes.size,1);
   for(const p of passes)p.addEventListener('dispose',()=>released++);
   assert.equal(target,old);assert.equal(renderer.shadowMap.enabled,false);
   assert.equal(crate.children[0],stack);assert.equal(stack.parent,crate);
   assert.equal(crate.material,paint);assert.equal(stack.material,paint)
 }finally{light.dispose();stack.dispose();box.dispose();paint.dispose()}
 assert.equal(released,1)
})

for(const direct of [false,true])test('a hidden room gets its own lights and keeps the active view intact '+(direct?'without HDR':'with HDR'),()=>{
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(),room=new T.Group(),actor=new T.Group();
 stage.add(room,actor,new T.DirectionalLight());
 stage.fog=new T.Fog(0x888888,10,100);
 const bulb=new T.PointLight(),shelf=new T.Mesh(),label=new T.Mesh(),sleeve=new T.Mesh();
 room.visible=false;room.add(bulb,shelf);shelf.add(label);actor.add(sleeve);
 const previous={},calls=[];
 let target=previous;
 const renderer={extensions:{has:()=>!direct},shadowMap:{autoUpdate:true},info:{programs:[]},
   getRenderTarget:()=>target,setRenderTarget:t=>target=t,
   compile(batch){
     assert.equal(target===null,direct);
     assert.equal(batch.fog,null);assert.ok(batch.children.includes(bulb));
     if(direct)batch.traverse(o=>{if(o.isMesh)calls.push(o)})
   },
   render(batch){
     assert.equal(batch.fog,null);
     assert.equal(renderer.shadowMap.autoUpdate,false);
     assert.equal(target===null,direct);
     assert.ok(batch.children.includes(bulb));
     batch.traverse(o=>{if(o.isMesh)calls.push(o)})
   }};
 const light=sceneLight(T,stage);
 try{
   const pending=light.interior(renderer,camera,room,actor);
   while(!pending.next().done){
     assert.equal(room.visible,false);assert.equal(label.parent,shelf);assert.equal(shelf.children[0],label);
     assert.equal(target,previous);assert.equal(renderer.shadowMap.autoUpdate,true)
   }
   assert.deepEqual(calls,[shelf,label,sleeve])
 }finally{light.dispose()}
});

test('the lift shares lighting across frames and never claims street programs',()=>{
 const stage=new T.Scene(),eye=new T.PerspectiveCamera(),room=new T.Group(),actor=new T.Group();
 const light=sceneLight(T,stage),lamp=new T.PointLight(),parent=new T.Mesh(),prior={};
 room.visible=false;room.add(lamp,parent);stage.add(room,actor);
 for(let i=0;i<30;i++)parent.add(new T.Mesh());
 const parts=[parent,...parent.children],drawn=[],linked=[];
 let target=prior;
 const renderer={extensions:{has:()=>false},info:{programs:[]},
   getRenderTarget:()=>target,setRenderTarget:t=>target=t,
   compile(batch){
     assert.equal(target,null);
     assert.equal(batch.children.filter(o=>o===lamp).length,1);
     const n=drawn.length;
     batch.traverse(o=>{if(o.isMesh)drawn.push(o)});
     assert.ok(drawn.length-n<=12);
     renderer.info.programs.push({isReady:()=>true,getUniforms:()=>linked.push(n)})
   }
 };
 try{
   const build=light.interior(renderer,eye,room,actor);
   while(!build.next().done){
     assert.equal(target,prior);
     assert.equal(room.visible,false);
     assert.equal(parent.children.length,30);
     renderer.info.programs.push({isReady:()=>assert.fail('street program queried by hidden suite')})
   }
   assert.deepEqual(drawn,parts);assert.deepEqual(linked,[0,12,24])
 }finally{light.dispose()}
});

test('South Gate starts only the new street programs and releases the scratch target, even on failure',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),prior={},street={};
 for(const fail of [false,true]){
   let target=prior,freed=0,submitted=0;
   const renderer={
     info:{programs:[{}]},
     getRenderTarget:()=>target,setRenderTarget:t=>target=t,
     getContext:()=>({flush(){submitted++}}),
     compile(s,c){
       assert.equal(s,scene);assert.equal(c,eye);assert.notEqual(target,prior);
       target.addEventListener('dispose',()=>freed++);
       if(fail)throw Error('interrupted');
       this.info.programs.push(street)
     }
   };
   if(fail)assert.throws(()=>linkStreet(T,renderer,scene,eye),/interrupted/);
   else assert.deepEqual(linkStreet(T,renderer,scene,eye),[street]);
   assert.equal(target,prior);assert.equal(freed,1);assert.equal(submitted,fail?0:1)
 }
});

test('a distant figure stays hidden while the driver links the real desert lights',()=>{
 const scene=new T.Scene(),actor=new T.Group(),eye=new T.PerspectiveCamera(),prior={},fence={};
 actor.visible=false;scene.add(actor);
 for(const hdr of [false,true]){
   const light=sceneLight(T,scene,null,'dunes');
   const calls=[];
   let target=prior;
   const gl={fenceSync:()=>fence,flush(){},clientWaitSync:()=>0,TIMEOUT_EXPIRED:1,
     deleteSync:f=>{assert.equal(f,fence);calls.push('freed')}};
   const renderer={
     info:{programs:[]},extensions:{has:()=>hdr},getContext:()=>gl,
     getRenderTarget:()=>target,setRenderTarget:t=>target=t,
     compile(root,camera,world){
       assert.equal(root,actor);assert.equal(camera,eye);assert.equal(world,scene);
       assert.equal(!!target,hdr);assert.notEqual(target,prior);
       this.info.programs.push({isReady:()=>true,getUniforms:()=>calls.push('linked')})
     }
   };
   const work=light.firstFigure(renderer,eye,actor);
   assert.equal(work.next().done,false);assert.equal(target,prior);
   if(hdr)Array.from(work);
   else{
     gl.clientWaitSync=()=>gl.TIMEOUT_EXPIRED;
     assert.equal(work.next().value,'linking');
     work.return()
   }
   assert.deepEqual(calls,hdr?['freed','linked']:['freed']);
   assert.equal(actor.visible,false);assert.equal(actor.parent,scene);
   light.dispose()
 }
});

for(const hdr of [false,true])test('a cold station links its rooms over several slices without losing a variant '+(hdr?'in HDR':'on the deck and the screen'),()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),door=new T.Group();
 door.visible=false;scene.add(door);
 const surface=new T.BoxGeometry(),sheet=new T.Texture({width:1024});
 const panels=Array.from({length:340},()=>new T.Mesh(surface,new T.MeshBasicMaterial({map:sheet})));
 panels[0].isReflector=true;
 door.add(...panels);
 const regular=panels[0],rack=new T.InstancedMesh(surface,regular.material,2);
 regular.add(rack);
 const saved={},linear=[],screen=[],uploaded=[];
 let target=saved;
 const renderer={extensions:{has:()=>hdr},shadowMap:{enabled:false},info:{programs:[]},
   getContext:()=>({fenceSync:()=>null,flush(){}}),getRenderTarget:()=>target,setRenderTarget:t=>target=t,
   compile(batch,camera,world){
     if(world!==scene)return;
     assert.equal(this.shadowMap.enabled,true);
     for(const o of batch.children)assert.equal(o.children.length,0);
     (target?linear:screen).push(...batch.children)
   },
   initTexture:t=>uploaded.push(t)
 };
 const light=sceneLight(T,scene,null,'liner');
 try{
   let partial=false;
   const nextRoom=new T.Mesh(surface,new T.MeshBasicMaterial({map:sheet}));
   for(const _ of light.section(renderer,eye)){
     if(linear.length&&linear.length<panels.length)partial=true;
     assert.equal(target,saved);assert.equal(renderer.shadowMap.enabled,false);
     assert.equal(regular.children[0],rack)
   }
   assert(partial);
   assert.deepEqual(uploaded,[]);
   door.add(nextRoom);
   Array.from(light.prime(renderer,eye,null,true));
   const expected=[regular,rack,...panels.slice(1),nextRoom];
   assert.deepEqual(linear,expected);assert.deepEqual(screen,hdr?[]:expected);
   assert.deepEqual(uploaded,[sheet])
 }finally{light.dispose()}
});

test('mobile lighting uses compact HDR where safe, scales post steps, releases static canvases, and paces pendant shadows',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera();
 scene.userData.touchAuto=true;
 const makeCanvas=()=>({tagName:'CANVAS',width:512,height:512});
 const staticCanvas=makeCanvas(),liveCanvas=makeCanvas(),sharedCanvas=makeCanvas();
 const staticTex=new T.CanvasTexture(staticCanvas);
 const liveTex=new T.CanvasTexture(liveCanvas);liveTex.userData.keepCanvas=true;
 const sharedTex=new T.CanvasTexture(sharedCanvas);sharedTex.userData.sharedCanvas=true;
 const box=new T.BoxGeometry();
 scene.add(
   new T.Mesh(box,new T.MeshBasicMaterial({map:staticTex})),
   new T.Mesh(box,new T.MeshBasicMaterial({map:liveTex})),
   new T.Mesh(box,new T.MeshBasicMaterial({map:sharedTex}))
 );
 const sun=new T.DirectionalLight();sun.castShadow=true;
 let shadowDisposed=0;
 sun.shadow.dispose=()=>{shadowDisposed++};
 scene.add(sun,sun.target);
 const pendant={autoUpdate:true,needsUpdate:false};
 scene.userData.pendantShadow=pendant;

 const light=sceneLight(T,scene,null,'dunes');
 assert.equal(scene.userData.mainView.texture.internalFormat,'R11F_G11F_B10F');
 staticTex.onUpdate(staticTex);
 assert.equal(staticCanvas.width,0);assert.equal(staticCanvas.height,0);
 assert.equal(liveCanvas.width,512);assert.equal(sharedCanvas.width,512);

 let uniforms;
 const canvas={width:588,height:1274,clientWidth:430,clientHeight:932};
 const renderer={domElement:canvas,extensions:{has:()=>true},
   getContext:()=>({getInternalformatParameter:()=>[2]}),
   getRenderTarget:()=>null,setRenderTarget(){},
   render(s){if(s.material?.uniforms?.aoSteps)uniforms=s.material.uniforms}
 };
 try{
   light.draw(renderer,eye,null,false,1/60);
   assert.equal(uniforms.aoSteps.value,8);
   assert.equal(uniforms.airSteps.value,6);
   assert.equal(uniforms.ssrSteps.value,8);
   assert.equal(pendant.autoUpdate,false);
   assert.equal(pendant.needsUpdate,true);
   assert.equal(scene.userData.shadowUpdated,true);

   pendant.needsUpdate=false;
   light.draw(renderer,eye,null,false,1/60);
   assert.equal(pendant.needsUpdate,false);
   assert.equal(scene.userData.shadowUpdated,false);

   scene.userData.lowPower=true;
   light.draw(renderer,eye,null,false,1/10);
   assert.equal(uniforms.aoSteps.value,6);
   assert.equal(uniforms.airSteps.value,0);
   assert.equal(uniforms.ssrSteps.value,0);
   assert.equal(pendant.needsUpdate,true);

   light.park();
   assert.equal(shadowDisposed,1);
 }finally{light.dispose();box.dispose();staticTex.dispose();liveTex.dispose();sharedTex.dispose()}
});

test('firstFigure slices multi-material desert groups on mobile and primes their opaque shadow depth shader once',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),sun=new T.DirectionalLight();
 sun.castShadow=true;scene.add(sun);
 scene.userData.touchAuto=true;
 const box=new T.BoxGeometry();
 const a=new T.Mesh(box,new T.MeshStandardMaterial({color:0xaa8866}));
 const morph=new T.Mesh(box,a.material);morph.morphTargetInfluences=[0];
 const b=new T.Mesh(box,new T.MeshStandardMaterial({color:0x664422,side:T.DoubleSide}));
 const c=new T.Mesh(box,new T.MeshBasicMaterial({color:0xffcc66}));
 a.castShadow=morph.castShadow=b.castShadow=true;
 const skyline=new T.Group();skyline.visible=false;skyline.add(a,morph,b,c);scene.add(skyline);
 const light=sceneLight(T,scene,null,'dunes');
 const slices=[],depthSides=[];
 const gl={fenceSync:()=>null,flush(){}};
 const renderer={
   info:{programs:[]},extensions:{has:()=>true},getContext:()=>gl,
   shadowMap:{enabled:false},getRenderTarget:()=>null,setRenderTarget(){},
   compile(batch,camera,world){
     if(world===scene){
       slices.push(batch.children.length);
       this.info.programs.push({isReady:()=>true,getUniforms(){}})
     }else{
       for(const o of batch.children)if(o.isMesh&&o.material?.depthPacking===T.RGBADepthPacking)depthSides.push(o.material.side)
     }
   }
 };
 try{
   Array.from(light.firstFigure(renderer,eye,skyline));
   assert.deepEqual(slices,[1,1,1,1]);
   assert.deepEqual(depthSides,[T.BackSide,T.BackSide,T.DoubleSide]);
   assert.equal(skyline.visible,false);
   assert.equal(renderer.shadowMap.enabled,false);
   // A second group with the same shadow sides must not compile depth passes again.
   depthSides.length=0;
   const second=new T.Group();second.add(new T.Mesh(box,new T.MeshStandardMaterial()));
   second.children[0].castShadow=true;
   let scratchTarget=null;
   renderer.render=()=>{scratchTarget=renderer.getRenderTarget()};
   let currentTarget=null;
   renderer.getRenderTarget=()=>currentTarget;
   renderer.setRenderTarget=t=>currentTarget=t;
   Array.from(light.firstFigure(renderer,eye,second,true));
   assert.deepEqual(depthSides,[]);
   assert.equal(scratchTarget.texture.format,T.RGBFormat);
   assert.equal(scratchTarget.texture.internalFormat,'R11F_G11F_B10F');
   assert.equal(currentTarget,null)
 }finally{light.dispose();box.dispose();a.material.dispose();b.material.dispose();c.material.dispose()}
});

test('sceneLight dispose frees world depthTexture, is idempotent and survives a lost WebGL context',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera();
 const light=sceneLight(T,scene,null,'dunes');
 const mainView=scene.userData.mainView;
 let depthDisposed=0,worldDisposed=0;
 mainView.depthTexture.addEventListener('dispose',()=>{depthDisposed++});
 mainView.addEventListener('dispose',()=>{worldDisposed++});

 // A lost WebGL context or null internalformat parameter must never throw during draw.
 let renderCalls=0;
 const lostRenderer={
   domElement:{width:1280,height:720,clientWidth:1280,clientHeight:720},
   extensions:{has:()=>true},
   getContext:()=>({isContextLost:()=>true,getInternalformatParameter:()=>null}),
   getRenderTarget:()=>null,setRenderTarget(){},
   render(){renderCalls++}
 };
 light.draw(lostRenderer,eye);
 assert.equal(renderCalls,0);

 // A driver returning null for getInternalformatParameter falls back safely to 0 samples.
 const nullFormatRenderer={
   domElement:{width:1280,height:720,clientWidth:1280,clientHeight:720},
   extensions:{has:()=>true},
   getContext:()=>({isContextLost:()=>false,getInternalformatParameter:()=>null}),
   getRenderTarget:()=>null,setRenderTarget(){},
   render(){renderCalls++}
 };
 light.draw(nullFormatRenderer,eye);
 assert.ok(renderCalls>0);

 const beforeDispose=worldDisposed;
 light.dispose();
 light.dispose();
 assert.equal(depthDisposed,1);
 assert.equal(worldDisposed-beforeDispose,1);
 assert.equal(scene.userData.mainView,undefined);
 // Draw after dispose is a clean no-op.
 const before=renderCalls;
 light.draw(nullFormatRenderer,eye);
 assert.equal(renderCalls,before)
});

test('interior scratch render target uses compactHDR on mobile to avoid duplicate WebKit pipelines',()=>{
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(),room=new T.Group(),actor=new T.Group();
 stage.userData.touchAuto=true;
 const bulb=new T.PointLight(),shelf=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
 room.visible=false;room.add(bulb,shelf);stage.add(room,actor);
 let current=null,scratch=null;
 const renderer={
   extensions:{has:()=>true},shadowMap:{autoUpdate:true},info:{programs:[]},
   getRenderTarget:()=>current,setRenderTarget:t=>current=t,
   compile(){},
   render(){scratch=current}
 };
 const light=sceneLight(T,stage,null,'dunes');
 try{
   Array.from(light.interior(renderer,camera,room,actor));
   assert.ok(scratch,'interior rendered into 1x1 scratch target');
   assert.equal(scratch.width,1);assert.equal(scratch.height,1);
   assert.equal(scratch.texture.format,T.RGBFormat);
   assert.equal(scratch.texture.internalFormat,'R11F_G11F_B10F');
   assert.equal(current,null)
 }finally{light.dispose();shelf.geometry.dispose();shelf.material.dispose()}
});

test('lowPower enables R11F_G11F_B10F on city, circuit and melbourne while touchAuto keeps RGBAFormat for SSR',()=>{
 for(const area of [undefined,'circuit','melbourne']){
   const touchScene=new T.Scene();
   touchScene.userData.touchAuto=true;
   const touchLight=sceneLight(T,touchScene,null,area);
   try{
     assert.equal(touchScene.userData.mainView.texture.format,T.RGBAFormat);
     assert.equal(touchScene.userData.mainView.texture.internalFormat,null)
   }finally{touchLight.dispose()}

   const lowScene=new T.Scene();
   lowScene.userData.lowPower=true;
   const lowLight=sceneLight(T,lowScene,null,area);
   try{
     assert.equal(lowScene.userData.mainView.texture.format,T.RGBFormat);
     assert.equal(lowScene.userData.mainView.texture.internalFormat,'R11F_G11F_B10F')
   }finally{lowLight.dispose()}
 }
});

test('nyc and liner prime hidden meshes and zero-count InstancedBufferGeometry safely and restore on error',()=>{
 for(const [area,useDeparture] of [['nyc',false],['liner',true]]){
   for(const fail of [false,true]){
     const scene=new T.Scene(),eye=new T.PerspectiveCamera();
     const hidden=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
     hidden.visible=false;
     const instGeo=new T.InstancedBufferGeometry();
     instGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
     instGeo.instanceCount=0;
     const rain=new T.Mesh(instGeo,new T.ShaderMaterial());
     const sparks=new T.InstancedMesh(hidden.geometry,new T.MeshBasicMaterial(),4);
     sparks.count=0;
     scene.add(hidden,rain,sparks);
     const departure=useDeparture?new T.Scene():null;
     const drawn=[];
     let target=null;
     const renderer={
       domElement:{},info:{programs:[]},extensions:{has:()=>true},shadowMap:{enabled:true,autoUpdate:true},
       getContext:()=>({fenceSync:()=>null,flush(){}}),
       getRenderTarget:()=>target,setRenderTarget:t=>target=t,
       compile(){},
       render(batch){
         assert.equal(hidden.visible,true);
         assert.equal(instGeo.instanceCount,1);
         assert.equal(sparks.count,1);
         drawn.push(...batch.children);
         if(fail)throw Error('boom')
       }
     };
     const light=sceneLight(T,scene,null,area);
     try{
       const run=()=>{
         for(const _ of light.prime(renderer,eye,departure,!useDeparture)){
           assert.equal(hidden.visible,false);
           assert.equal(instGeo.instanceCount,0);
           assert.equal(sparks.count,0)
         }
       };
       if(fail)assert.throws(run,/boom/);else run();
       assert.equal(hidden.visible,false);
       assert.equal(instGeo.instanceCount,0);
       assert.equal(sparks.count,0);
       assert.equal(target,null);
       assert.deepEqual(drawn,[hidden,rain,sparks])
     }finally{
       light.dispose();hidden.geometry.dispose();hidden.material.dispose();
       instGeo.dispose();rain.material.dispose();sparks.material.dispose()
     }
   }
 }
});

test('warmAlways bypasses melbourne frustum cull and governor aoScale scales mobile post steps smoothly',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.1,100);
 eye.position.set(0,0,0);eye.lookAt(0,0,-10);eye.updateMatrixWorld();
 const box=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
 const behind=new T.Mesh(box,mat);behind.position.set(0,0,50);
 const instGeo=new T.InstancedBufferGeometry();
 instGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
 instGeo.instanceCount=0;
 const warm=new T.Mesh(instGeo,mat);
 warm.position.set(0,0,50);warm.visible=false;warm.userData.warmAlways=true;
 scene.add(behind,warm);
 scene.userData.touchAuto=true;
 const light=sceneLight(T,scene,null,'melbourne');
 const drawn=[];
 let uniforms,target=null;
 const renderer={
   domElement:{width:588,height:1274,clientWidth:430,clientHeight:932},
   info:{programs:[]},extensions:{has:()=>true},shadowMap:{autoUpdate:true},
   getContext:()=>({fenceSync:()=>null,flush(){},getInternalformatParameter:()=>[2]}),
   getRenderTarget:()=>target,setRenderTarget:t=>target=t,
   compile(){},
   render(batch){
     if(batch.material?.uniforms?.aoSteps){uniforms=batch.material.uniforms;return}
     if(batch===scene||batch.isMesh)return;
     assert.equal(warm.visible,true);
     assert.equal(instGeo.instanceCount,1);
     drawn.push(...batch.children)
   }
 };
 try{
   Array.from(light.prime(renderer,eye,null,true,true));
   assert.deepEqual(drawn,[warm]);
   assert.equal(warm.visible,false);
   assert.equal(instGeo.instanceCount,0);

   scene.userData.perf={aoScale:1};
   light.draw(renderer,eye,null,false,1/60);
   assert.equal(uniforms.aoSteps.value,8);
   assert.equal(uniforms.airSteps.value,6);
   assert.equal(uniforms.ssrSteps.value,8);

   scene.userData.perf={aoScale:.5};
   light.draw(renderer,eye,null,false,1/60);
   assert.equal(uniforms.aoSteps.value,6);
   assert.equal(uniforms.airSteps.value,4);
   assert.equal(uniforms.ssrSteps.value,4)
 }finally{light.dispose();box.dispose();instGeo.dispose();mat.dispose()}
});

test('draw captures main scene drawCalls and triangles into a reused scene.userData.renderStats before post passes reset renderer.info.render',()=>{
 for(const [hdr,area] of [[true,null],[true,'nyc'],[false,null]]){
   const scene=new T.Scene(),eye=new T.PerspectiveCamera();
   const light=sceneLight(T,scene,null,area);
   let frame=0;
   const renderer={
     domElement:{width:816,height:376,clientWidth:852,clientHeight:393},
     info:{render:{calls:0,triangles:0},programs:[]},
     extensions:{has:()=>hdr},
     getContext:()=>({isContextLost:()=>false,getInternalformatParameter:()=>[2]}),
     getRenderTarget:()=>null,setRenderTarget(){},
     render(s){
       if(s===scene){
         this.info.render.calls=142+frame*10;
         this.info.render.triangles=245000+frame*1000
       }else{
         // Simulate Three.js resetting renderer.info.render on fullscreen post quads.
         this.info.render.calls=1;
         this.info.render.triangles=1
       }
     }
   };
   try{
     light.draw(renderer,eye);
     const statsRef=scene.userData.renderStats;
     assert.ok(statsRef,'renderStats populated after draw');
     assert.equal(statsRef.calls,142);
     assert.equal(statsRef.triangles,245000);
     if(hdr)assert.equal(renderer.info.render.calls,1,'post quad reset renderer.info.render');

     frame=1;
     light.draw(renderer,eye);
     assert.equal(scene.userData.renderStats,statsRef,'reuses the same mutable renderStats object with zero per-frame allocation');
     assert.equal(statsRef.calls,152);
     assert.equal(statsRef.triangles,246000)
   }finally{light.dispose()}
   assert.equal(scene.userData.renderStats,undefined,'dispose clears renderStats reference')
 }
});
