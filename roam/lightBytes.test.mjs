import test from 'node:test';
import assert from 'node:assert/strict';
import {packLight,unpackLight} from './lightBytes.js';

test('Room light survives dark edges, saturated colours and long runs without drift',()=>{
 const source=new Uint8Array(45056);
 for(let j=0;j<source.length;j+=4){
   source[j]=j*73;
   source[j+1]=j%8?255:0;
   source[j+2]=(j>>3)%256;
   source[j+3]=j<16384?255:191
 }
 const file=Buffer.from(packLight(source)).toString('base64');
 assert.deepEqual(unpackLight(file),source);
 const original=Uint8Array.fromBase64;
 try{
   Uint8Array.fromBase64=undefined;
   assert.deepEqual(unpackLight(file),source)
 }finally{Uint8Array.fromBase64=original}
});
