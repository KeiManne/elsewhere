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
     this.info.programs.push({isReady:()=>true,getUniforms:()=>calls.push('ready')},{isReady:()=>false})
   }
 };
 const light=sceneLight(T,scene,null,'liner');
 try{
   const warm=light.prime(renderer,camera);
   do{
     assert.equal(target,old);
     assert.equal(renderer.shadowMap.enabled,false);
     assert.equal(car.children[0],door)
   }while(!warm.next().done);
   assert.deepEqual(calls,['ready',atlas])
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
