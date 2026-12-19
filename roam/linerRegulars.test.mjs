import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {regulars} from './linerRegulars.js';

function booth(reduced=false){
 const group=new T.Group(),clinks=[];
 const api={reduced,mouth:()=>0,spokenTime:()=>-1,foley:name=>clinks.push(name)};
 const update=regulars(T,group,api,()=>{},()=>{},{});
 const tick=(i,x=-13,z=52)=>update(1/60,i/60,x,z,false,0);
 return {tick,api,clinks,at:(name,part)=>group.getObjectByName(name).getObjectByName(part)}
}

test('The pilots lift their cups from the coaster to the moving lip. Roz wipes the counter at its surface.',()=>{
 const {tick,clinks,at}=booth();
 const cloth=at('Roz','cloth');
 const drinks=['Kit','Ollo'].map(name=>({cup:at(name,'cup'),jaw:at(name,'jaw'),name,rest:0,drink:0}));
 for(let i=0;i<780;i++){
   tick(i);
   assert.equal(cloth.position.y,.148);
   for(const glass of drinks){
     const {cup,jaw,name}=glass;
     const gap=cup.position.y-.187-.105-.0185;
     assert.ok(gap>=-1e-6);
     if(gap<1e-5)glass.rest++;
     if(cup.rotation.x<-.908){
       const rim=cup.localToWorld(new T.Vector3(0,.187,-.089));
       const lip=jaw.localToWorld(new T.Vector3(0,-.009,name==='Kit'?.492:.315));
       assert.ok(rim.distanceTo(lip)<.005,name+' rim to lip');
       glass.drink++
     }
   }
 }
 for(const glass of drinks)assert.ok(glass.rest>120&&glass.drink>5,glass.name);
 assert.ok(clinks.length>0&&clinks.length<=2);
 assert.ok(clinks.every(k=>k==='glass'))
});

test('Interrupting the pilots mid-gesture releases the arm without dropping the cup in one frame',()=>{
 const {tick,at,api}=booth();
 const cups=['Kit','Ollo'].map(name=>at(name,'cup'));
 api.spokenTime=name=>name==='Kit'?3:1;
 for(let i=0;i<64;i++)tick(i);
 api.spokenTime=()=>-1;tick(64);
 for(const cup of cups)assert.ok(cup.position.y>.39);
 const steady=booth(true);
 for(let i=0;i<690;i++)steady.tick(i);
 assert.equal(Math.abs(steady.at('Kit','cup').rotation.x),0);
 assert.equal(steady.at('Ollo','cup').position.y,.3105);
 assert.deepEqual(steady.clinks,[])
});

test('Kit lifts her cup on a landing by her seat. Ollo keeps his down. Only one clink follows.',()=>{
 for(const reduced of [false,true]){
   const club=new T.Group(),clinks=[];
   const api={reduced,spokenTime:()=>-1,mouth:()=>0,foley:name=>clinks.push(name)};
   const update=regulars(T,club,api,()=>{},()=>{},{});
   const cup=name=>club.getObjectByName(name).getObjectByName('cup').position.y;
   const impact={x:-14,z:51.2,age:0,force:1};
   // Hold the performance clock between sips so the impulse is isolated.
   update(1/60,1.5,-14,51.2,false,0);
   const kit=cup('Kit'),ollo=cup('Ollo');
   for(let i=1;i<=14;i++){
     impact.age=i/60;update(1/60,1.5,-14,51.2,false,0,impact)
   }
   if(!reduced)assert.ok(cup('Kit')>kit+.055);
   else assert.equal(cup('Kit'),kit);
   assert.equal(cup('Ollo'),ollo);
   for(let i=0;i<160;i++)update(1/60,1.5,-14,51.2,false,0);
   assert.equal(cup('Kit'),kit);
   assert.deepEqual(clinks,reduced?[]:['glass'])
 }
});
