import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cloudDeck,occlusion} from './cloudDeck.js';
import {sceneLight} from './cityLight.js';
import {condensation} from './condensation.js';

test('a skiff receives shadow from the same side of the bank on both planets',()=>{
 const w=8,h=8,pixels=new Uint8Array(w*w*h*2);
 // Opaque on the east half. The other channel encodes light, not density.
 for(let i=0;i<pixels.length;i+=2){
   pixels[i]=i/2%w>=w/2?255:0;pixels[i+1]=255
 }
 const bank=new T.Data3DTexture(pixels,w,h,w),sun=new T.Vector3(0,1,0);
 for(const ice of [false,true]){
   const east=ice?-80:80;
   assert.equal(occlusion(bank,-east,39,0,sun,ice),0);
   assert.equal(occlusion(bank,east,39,0,sun,ice),1);
   assert.equal(occlusion(bank,east+352,39,-352,sun,ice),1);
   assert.equal(occlusion(bank,east,114,0,sun,ice),0);
   assert.ok(occlusion(bank,east,84,0,sun,ice)<.91)
 }
});

test('only the cloud layer is reduced, even on an odd phone buffer or an aborted draw',()=>{
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),sun=new T.Vector3(0,1,0);
 const sky=cloudDeck(T,scene,{value:sun}),origin=new T.Vector3();
 const light=sceneLight(T,scene,null,'dunes');
 const canvas={width:681,height:1477,clientWidth:390,clientHeight:844};
 let target=null,world,skyLayer,draws=0,fail=false,disposed=0;
 const renderer={domElement:canvas,extensions:{has:()=>true},
   getContext:()=>({getInternalformatParameter:()=>[2]}),
   setRenderTarget:t=>target=t,getRenderTarget:()=>target,
   render(obj){
     if(obj===scene){
       world=target;
       assert.equal(scene.userData.billows.visible,false);
       assert.deepEqual([world.width,world.height],[681,1477])
     }else if(obj===scene.userData.billows){
       assert.equal(obj.material.uniforms.surface.value,world.depthTexture);
       assert.equal(obj.material.blending,T.NoBlending);
       if(fail)throw Error('interrupted');
       skyLayer=target;draws++;
       assert.deepEqual([target.width,target.height,target.depthBuffer],[341,739,false])
     }else if(!target){
       const u=obj.material.uniforms;
       assert.equal(u.cloudColour.value,skyLayer.texture);
       assert.equal(u.insideBank.value,scene.userData.billows.visible?0:-1)
     }
   }};
 const draw=()=>light.draw(renderer,eye,()=>assert.equal(target,world),true);
 sky(1/60,1,origin,60,origin);
 const bank=scene.userData.billows;
 try{
   draw();
   assert.equal(draws,1);
   skyLayer.addEventListener('dispose',()=>disposed++);
   fail=true;
   assert.throws(draw,/interrupted/);
   assert.equal(target,null);
   assert.ok(bank.visible);
   assert.equal(bank.material.blending,T.NormalBlending);
   assert.equal(bank.material.uniforms.surface.value,null);
   assert.equal(bank.material.uniforms.clipPlanes.value.x,0);
   sky(1/60,2,origin,197,origin);
   draw();
   assert.equal(draws,1);
   light.park();
   assert.equal(skyLayer.width,1);
   assert.equal(disposed,1)
 }finally{light.dispose()}
 assert.equal(disposed,2)
});

test('condensation stays attached between ticks, then clears on a cut or a turn back',()=>{
 const mount=new T.Group(),eye=new T.PerspectiveCamera(),tips=[new T.Group(),new T.Group()];
 eye.position.z=12;tips[0].position.x=-3;tips[1].position.x=3;
 mount.add(...tips);
 const wake=condensation(T,mount,tips),mesh=mount.children.at(-1);
 for(let i=0;i<20;i++){
   mount.rotation.z+=.02;
   mount.position.y+=1;
   wake(1+i/60,eye,79,false)
 }
 assert.equal(mesh.visible,true);
 const pos=mesh.geometry.attributes.position;
 for(let i=0;i<2;i++){
   const start=new T.Vector3().fromBufferAttribute(pos,i*pos.count/2);
   assert.ok(start.distanceTo(tips[i].position)<.001)
 }
 mount.position.z-=160;
 wake(1+20/60,eye,79,true);
 assert.equal(mesh.geometry.attributes.wake.getY(2),0);
 wake(0);
 assert.equal(mesh.visible,false)
});
