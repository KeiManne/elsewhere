import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {discoveryProgress,KEEPSAKES} from './post.js';

test('container queries stay valid in shipping Safari (no comma lists or unparenthesised and/or)',()=>{
 const dir=import.meta.dirname;
 const files=fs.readdirSync(dir).filter(f=>/\.(css|js)$/.test(f)&&!f.endsWith('.test.mjs'));
 const hits=[];
 for(const file of files){
   const text=fs.readFileSync(path.join(dir,file),'utf8');
   for(const match of text.matchAll(/@container\b([^{;]+)\{/g)){
     const prelude=match[1].trim();
     if(prelude.includes(','))hits.push(file+': comma in @container '+prelude);
     // CSS Containment L3 forbids mixing `and` and `or` at the same parenthesis depth.
     let depth=0,hasAnd=false,hasOr=false;
     for(let i=0;i<prelude.length;i++){
       const ch=prelude[i];
       if(ch==='(')depth++;
       else if(ch===')')depth--;
       else if(depth===0){
         if(prelude.slice(i).match(/^\band\b/i))hasAnd=true;
         if(prelude.slice(i).match(/^\bor\b/i))hasOr=true
       }
     }
     if(hasAnd&&hasOr)hits.push(file+': unparenthesised and/or in @container '+prelude)
   }
 }
 assert.deepEqual(hits,[]);
 const atlas=fs.readFileSync(path.join(dir,'atlas.css'),'utf8');
 assert.match(atlas,/@container\s*\(max-width:735px\)\s+or\s+\(max-height:620px\)\{/);
 assert.match(atlas,/@container\s*\(max-height:620px\)\s+or\s+\(\(max-width:535px\)\s+and\s+\(max-height:710px\)\)\{/)
});

test('discoveryProgress tracks stamps, keepsakes and visited worlds accurately',()=>{
 const empty=discoveryProgress(new Set());
 assert.equal(empty.stamps,0);
 assert.equal(empty.stampsTotal,4);
 assert.equal(empty.keepsakes,0);
 assert.equal(empty.keepsakesTotal,KEEPSAKES.length);
 assert.equal(empty.worlds,0);

 const mid=discoveryProgress(new Set(['dunes','city','altima','liner-blade','water-run','soda','melbourne']));
 assert.equal(mid.stamps,2);
 assert.equal(mid.keepsakes,2);
 assert.equal(mid.worlds,3);
 assert.equal(mid.stampStates.find(s=>s.id==='city').earned,true);
 assert.equal(mid.stampStates.find(s=>s.id==='liner').earned,true);
 assert.equal(mid.stampStates.find(s=>s.id==='valley').earned,false);
 assert.equal(mid.stampStates.find(s=>s.id==='circuit').earned,false)
});

test('core UI modules contain zero banned dashes',()=>{
 const dir=import.meta.dirname;
 for(const file of ['main.js','players.js','post.js','atlas.js','field.js','graphics.js','input.js','dialogue.js']){
   const text=fs.readFileSync(path.join(dir,file),'utf8');
   assert.doesNotMatch(text,/[\u2012\u2013\u2014\u2015]/,file+' contains a banned dash')
 }
});
