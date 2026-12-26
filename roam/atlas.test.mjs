import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
