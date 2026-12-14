import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {noiseMap,noiseLayers} from '../src/sand.js';

test('the terrain texture and the next random placement match the original seed',()=>{
 let seed=82159;
 const map=noiseMap(T,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
 assert.equal(createHash('sha256').update(map.image.data).digest('hex'),'79047d1758c451ae5fed40d2c93e3165936e73646fdd5dd94b38fec48675ed8b');
 assert.equal(seed,2545745455);
 let deferred=82159;
 const layers=noiseLayers(T,()=>((deferred=Math.imul(deferred,1664525)+1013904223>>>0)/4294967296));
 for(let i=0;i<5;i++)assert.equal(layers.next().done,false);
 const ready=layers.next();
 assert.ok(ready.done);
 assert.deepEqual(ready.value.image.data,map.image.data);
 assert.equal(deferred,seed);
 ready.value.dispose();map.dispose()
});
