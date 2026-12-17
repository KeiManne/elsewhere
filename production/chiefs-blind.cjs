// node production/chiefs-blind.cjs <original> <new> <output>
// Randomise locally on each pass. No account, storage or data collection.
const fs=require('node:fs'),path=require('node:path');
const [past,now,out]=process.argv.slice(2).map(file=>path.resolve(file));
const films=[past,now].map(file=>'data:video/mp4;base64,'+fs.readFileSync(path.join(file,'wide','walk.mp4')).toString('base64'));
function test(){
 const el=id=>document.getElementById(id),videos=[...document.querySelectorAll('video')];
 const order=crypto.getRandomValues(new Uint8Array(1))[0]&1;
 const name=i=>i?'Room B':'Room A';
 let active,run=0;
 const actions=(line,buttons)=>{
   el('line').textContent=line;
   const nav=el('actions');
   nav.replaceChildren();
   for(const [text,task] of buttons){
     const b=document.createElement('button');b.textContent=text;
     b.onclick=task;nav.append(b)
   }
   nav.firstChild?.focus({preventScroll:true})
 };
 function stop(){
   run++;
   if(active){active.pause();active.hidden=true;active.controls=false}
   el('still').hidden=false
 }
 function full(i){
   play(i,false);
   const label=name(i)+(i===order?' was the original.':' was the rebuild.');
   actions(label,[[name(1-i),()=>full(1-i)],['Start again',()=>location.reload()]])
 }
 function reveal(answer){
   el('hint').textContent='Think about one detail you remember.';
   actions('What made you pick '+name(answer)+'?',[['Reveal the rooms',()=>full(answer)]])
 }
 function vote(){
   stop();
   el('hint').textContent='You can watch both in full after you choose.';
   actions('Which room felt more real?',[[name(0),()=>reveal(0)],[name(1),()=>reveal(1)],['Too close to call',()=>full(0)],['Watch again',()=>play(0,true)]])
 }
 async function play(i,short){
   stop();
   const n=run,videoslot=order^i,v=active=videos[videoslot];
   v.currentTime=0;v.controls=!short;
   el('still').hidden=true;v.hidden=false;
   if(short)actions(name(i),[]);
   try{await v.play()}catch{
     if(n===run)actions('Press play to continue.',[['Play',()=>play(i,short)]]);
     return
   }
   if(!short)return;
   const check=()=>{
     if(n!==run)return;
     if(v.currentTime<3&&!v.ended){requestAnimationFrame(check);return}
     if(i===0){
       stop();
       el('hint').textContent='You’ve seen Room A. Room B is next.';
       actions('Ready for the second room?',[['Play Room B',()=>play(1,true)]])
     }else vote()
   };
   check()
 }
 actions('Which room feels more real?',[['Play Room A',()=>play(0,true)]])
}
const doc=`<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chiefs · A blind viewing</title>
<style>
*{box-sizing:border-box}
body{margin:0;color:#f9edd8;background:#100d0b;font:15px system-ui;display:grid;place-items:center;min-height:100svh}
main{width:min(100%,1600px,calc((100svh - 134px)*16/9));max-width:100%}
header,footer{padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{font-size:13px;color:#dcbf91}
h1{font:bold italic 26px Georgia;margin:0}
section{position:relative;aspect-ratio:16/9;background:#040302}
video{width:100%;height:100%;position:absolute;inset:0}
#still{position:absolute;inset:0;align-content:center;text-align:center}
#still strong{font:italic min(10vw,12svh,118px) Georgia;letter-spacing:-.04em}
#still p{margin:12px 0 0;color:#c5b39b;font-size:14px}
#line{font:normal 22px Georgia}
nav{display:flex;flex-wrap:wrap;gap:6px}
button{padding:0 16px;border:1px solid #8e7550;background:transparent;color:inherit;cursor:pointer;font:550 14px system-ui;border-radius:4px;min-height:44px}
button:only-child,button:hover{color:#1b1209;background:#f2dbb6}
button:focus-visible{outline:2px solid #d9a151;outline-offset:3px}
@media(max-width:690px){main{width:100%}button{font-size:13px;padding:0 11px}#line{width:100%}}
@media(max-height:480px) and (orientation:landscape){header{display:none}main{width:100%}section{max-height:calc(100svh - 96px);margin:auto}footer{padding:7px 9px;gap:6px}#line{font-size:17px}button{font-size:13px;padding:0 8px;min-height:36px}}
</style>
<main>
<header><h1>Elsewhere</h1><span>A blind viewing</span></header>
<section>
<div id="still"><strong>Chiefs</strong><p id="hint">You’ll see each room for three seconds.</p></div>
${films.map(src=>'<video hidden muted playsinline preload="auto" src="'+src+'"></video>').join('')}
</section>
<footer><span id="line" aria-live="polite"></span><nav id="actions"></nav></footer>
</main>
<script>(${test})()</script></html>`;
fs.mkdirSync(out,{recursive:true});
const file=path.join(out,'Elsewhere-Chiefs-Blind.html');
fs.writeFileSync(file,doc);console.log(file,Math.round(doc.length/1024),'KiB');
