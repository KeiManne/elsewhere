import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unpackMusic,chartImage} from './portable.js';

test('a portable record stays byte-for-byte intact over chunk boundaries',async()=>{
 const source=Buffer.alloc(1612321);
 for(let i=0;i<source.length;i++)source[i]=(i*71)^i>>9;
 const file=await unpackMusic('data:audio/mpeg;base64,'+source.toString('base64'),()=>true);
 assert.equal(file.type,'audio/mpeg');
 assert.deepEqual(Buffer.from(await file.arrayBuffer()),source)
});

test('leaving while unpacking a record cancels the remaining chunks',async t=>{
 let now=0;
 t.mock.method(performance,'now',()=>now+=4);
 let count=0;
 const src='data:audio/mpeg;base64,'+'AAAA'.repeat(560000);
 assert.equal(await unpackMusic(src,()=>++count<2),null);
 assert.equal(count,2)
});

test('only embedded star maps need a temporary URL and closing the chart releases it',async()=>{
 const dialog=new EventTarget(),site='/assets/elsewhere/surfaces/sol.webp';
 assert.equal(chartImage(dialog,site),site);
 const url=chartImage(dialog,'data:image/webp;base64,AQIDBAU=');
 assert.match(url,/^blob:/);
 const blob=await (await fetch(url)).blob();
 assert.equal(blob.type,'image/webp');
 assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())],[1,2,3,4,5]);
 dialog.dispatchEvent(new Event('close'));
 await assert.rejects(fetch(url),TypeError)
})
