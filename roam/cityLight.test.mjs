import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sceneLight} from './cityLight.js';

for(const mode of ['low power','no float targets']){
 test('Port Nami draws one main view and the crossing in '+mode+' mode',()=>{
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(),calls=[];
   scene.userData.lowPower=mode==='low power';
   const renderer={extensions:{has:()=>mode!=='no float targets'},render(s,c){
     assert.equal(s,scene);assert.equal(c,camera);calls.push('main')
   }};
   const light=sceneLight(T,scene,{draw:()=>calls.push('reflection'),dispose(){}});
   try{
     light.draw(renderer,camera,()=>calls.push('crossing'));
     assert.deepEqual(calls,['main','crossing'])
   }finally{light.dispose()}
 })
}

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
       {isReady:()=>calls.includes('hud'),getUniforms:()=>calls.push('late')})
   }
 };
 const light=sceneLight(T,scene,null,'liner');
 try{
   const warm=light.prime(renderer,camera,r=>{assert.equal(r,renderer);calls.push('hud')});
   do{
     assert.equal(target,old);
     assert.equal(renderer.shadowMap.enabled,false);
     assert.equal(car.children[0],door)
   }while(!warm.next().done);
   assert.deepEqual(calls,['ready',atlas,'hud','late'])
 }finally{light.dispose()}
})

for(const mode of ['low power','no float targets']){
 test('prepare only the screen variant of the scene shaders in '+mode+' mode',()=>{
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(),targets=[];
   scene.userData.lowPower=mode==='low power';
   const renderer={info:{programs:[]},shadowMap:{enabled:true},extensions:{has:()=>mode!=='no float targets'},
     getRenderTarget:()=>null,setRenderTarget:t=>targets.push(t),
     compile(batch,eye,world){assert.equal(world,scene);assert.equal(eye,camera)}
   };
   const light=sceneLight(T,scene,null,'liner');
   try{
     Array.from(light.prime(renderer,camera));
     assert.deepEqual(targets,[null,null])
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

test('the hangar prepares the distinct opaque shadows without changing the cast',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),sun=new T.DirectionalLight();
 sun.castShadow=true;
 const box=new T.BoxGeometry(),paint=new T.MeshPhongMaterial();
 const crate=new T.Mesh(box,paint),stack=new T.InstancedMesh(box,paint,3);
 stack.setColorAt(0,new T.Color('red'));
 crate.castShadow=stack.castShadow=true;
 crate.add(stack);
 scene.add(sun,crate,crate.clone(false));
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
