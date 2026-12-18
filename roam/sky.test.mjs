import test from 'node:test';
import {buildSync} from 'esbuild';
import assert from 'node:assert/strict';
import * as T from 'three';

const {outputFiles}=buildSync({absWorkingDir:import.meta.dirname,entryPoints:['sky.js'],
 bundle:true,write:false,format:'esm',loader:{'.jpg':'empty'}});
const {firmament,landingFrame}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

test('Alba reuses the flight maps while keeping independent texture lifetimes',()=>{
 let loads=0;
 class Loader{
   load(){
     loads++;
     return new T.Texture({width:1024,height:512})
   }
 }
 const three={...T,TextureLoader:Loader};
 const dome=(frame,atlas)=>firmament(three,new T.Scene(),new T.Texture(),frame,atlas).sky.material.uniforms;
 const sky=dome(),frame=landingFrame(T);
 const orbit={albedo:sky.albedo,relief:sky.relief};
 assert.equal(loads,2);
 for(let i=0;i<3;i++){
   const landing=dome(frame,orbit);
   for(const name of ['albedo','relief']){
     const earth=sky[name].value,local=landing[name].value;
     assert.notEqual(earth,local);
     assert.equal(earth.source,local.source);
     assert.equal(local.wrapS,T.RepeatWrapping);
     const fail=()=>assert.fail('discarding an approach disposed the orbit texture');
     earth.addEventListener('dispose',fail);local.dispose();earth.removeEventListener('dispose',fail)
   }
 }
 assert.equal(loads,2);
 // A map jump or a late download can leave the landing with no source.
 const partial=dome(frame,{albedo:{value:new T.Texture()},relief:sky.relief});
 assert.equal(loads,3);
 assert.ok(partial.albedo.value.image);
 dome(frame);
 assert.equal(loads,5)
});
