import test from 'node:test';
import assert from 'node:assert/strict';
import {melbourneStops as stops} from './melbourneStops.js';
import {blocksFoot,elevation,here,port} from './riverWalk.js';
import {alongLine} from './tramLine.js';

test('Melbourne drops a standing player clear of walls, waiting diners and trams in either direction',()=>{
 assert.equal(new Set(stops.map(p=>p.id)).size,stops.length);
 assert.equal(new Set(stops.map(p=>p.name)).size,stops.length);
 for(const {x,z,name,yaw,pitch} of stops){
   assert.ok(Number.isFinite(yaw+pitch+elevation(x,z)),name);
   assert.ok(Math.abs(x)>3.33||z>65,name+' on tracks');
   assert.ok(z>=-818||x<117.8,name+' inside queue');
   for(const i of [-.32,0,.32])for(const j of [-.32,0,.32]){
     assert.equal(blocksFoot(x+i,z+j),false,name+' at '+[x+i,z+j])
   }
 }
});

test('The quay, train and tram arrive inside their use zones, facing the right way',()=>{
 const {southbank,station,tram}=Object.fromEntries(stops.map(p=>[p.id,p]));
 assert.ok(Math.hypot(southbank.x-port.x,southbank.z-port.z)<2.75);
 const [u,v]=here(station.x,station.z);
 assert.ok(Math.abs(u)<5.85&&v>.645&&v<5.491&&Math.cos(station.yaw-Math.PI*.75)>.452);
 assert.equal(alongLine(tram).s,-1);
 assert.equal(alongLine(tram).j,0)
});
