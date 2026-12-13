// node proofs.cjs /path/to/captures
// Use roam/journeys.cjs for previous-full, final-full, mobile and optionally
// previous-mobile. Include before-intro and after-intro from roam/intro.cjs.
const fs=require('node:fs'), path=require('node:path');
const root=process.argv[2];
if(!root) throw Error('Pass the folder containing previous-full, final-full and mobile.');
const read=(...parts)=>fs.readFileSync(path.join(...parts));
const assets=path.join(__dirname,'../assets');
const logo=read(assets,'brand/icon-condensed.svg').toString().replace(/^[\s\S]*?<svg/,'<svg').replace('id="Layer_1"','aria-hidden="true"');
const font=file=>read(assets,'fonts',file+'.woff2').toString('base64');
const jpeg=(dir,file)=>'data:image/jpeg;base64,'+read(root,dir,file).toString('base64');
const captions={
 sirocco:'The dunes of Sirocco', street:'Zia in Port Nami', shop:'Afterglow Mart',
 stockroom:'The stockroom', parcel:'The Daydream cooler', suite:'Volga Tower',
 desk:'Boris at his desk', handoff:'The delivery', gym:'Integr8 MMA', chiefs:'Chiefs',
 ren:'Ren at the bar', record:'The turntable', valley:'Blossom Vale',
 grid:'The starting grid', race:'Salt Circuit', hangar:'The hangar', bridge:'The star chart',
 band:'The cantina band', house:'Keith’s house', garden:'The sunflower',
 flight:'The flight to Alba', alba:'Landing on Alba', paper:'The paper under the rock'
};
const oldPhone=fs.existsSync(path.join(root,'previous-mobile','shots.json'));
const shots=JSON.parse(read(root,'previous-full','shots.json')).map(({name})=>{
 const file=name+'.jpg';
 return {title:captions[name]||name, before:jpeg('previous-full',file), now:jpeg('final-full',file), phone:jpeg('mobile',file),oldPhone:oldPhone?jpeg('previous-mobile',file):undefined};
});
if(['before-intro','after-intro'].every(dir=>fs.existsSync(path.join(root,dir,'intro-phone.jpg')))){
 const opening=(dir,format)=>jpeg(dir+'-intro','intro-'+format+'.jpg');
 shots.unshift({title:'The first four choices',before:opening('before','desktop'),now:opening('after','desktop'),
   oldPhone:opening('before','phone'),phone:opening('after','phone')})
}
const extras=path.join(root,'extras');
if(fs.existsSync(extras)){
 for(const file of fs.readdirSync(extras).filter(f=>/\.jpg$/i.test(f)).sort()){
   shots.push({title:file.slice(0,-4).replaceAll('_',' '),now:jpeg('extras',file)});
 }
}
const arrow='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M1 12h21M14 4l8 8-8 8" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const html=`<!doctype html>
<html lang="en-AU">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f6f2e8">
<title>Elsewhere · Journeys</title>
<style>
@font-face{font-family:Bonum;src:url(data:font/woff2;base64,${font('bonum-web-regular')})}
@font-face{font-family:Bonum;font-style:italic;src:url(data:font/woff2;base64,${font('bonum-sloped-regular')})}
/*
${read(assets,'fonts/NOTICE.md')}
${read(assets,'fonts/GUST-FONT-LICENSE.txt')}
*/
:root{--paper:#f6f2e8;--ink:#211f1a;--red:#ad3824;--grey:#645f56;--edge:clamp(14px,3vw,56px)}
*{box-sizing:border-box}
::selection{background:#f1c8a3}
body{background:var(--paper);color:var(--ink);margin:0;font:16px/1.3 Bonum,Georgia,serif}
main{margin:auto;max-width:1680px;height:100vh;height:100dvh;display:grid;grid-template-rows:auto minmax(160px,1fr) auto auto;grid-template-columns:minmax(0,1fr);
 padding:max(6px,env(safe-area-inset-top)) max(var(--edge),env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(var(--edge),env(safe-area-inset-left))}
header,footer,h1,nav,#views{display:flex;align-items:center}
header,footer{justify-content:space-between;gap:12px;min-height:clamp(56px,8vh,82px)}
h1{font:italic clamp(24px,2.15vw,36px)/1 Bonum,Georgia,serif;letter-spacing:-.04em;margin:0;gap:14px}
h1 svg{width:1.46em;fill:var(--red)}
button,select{appearance:none;font:inherit;color:inherit;cursor:pointer;background:none;padding:0;border:none;touch-action:manipulation;min-height:44px;min-width:44px;-webkit-tap-highlight-color:transparent;user-select:none}
button:focus-visible,label:has(:focus-visible){outline:2px solid var(--red);outline-offset:2px}
#views{gap:clamp(12px,2.2vw,42px)}
#views button[aria-pressed=true]{color:var(--red);text-decoration:underline;text-underline-offset:.38em}
#hint{color:var(--grey);font-size:14px}
#photo{min-height:0;display:grid;place-items:center;grid-template:100%/100%;touch-action:manipulation}
#photo:disabled{cursor:default}
#photo img{max-width:100%;max-height:100%;width:auto;height:auto;display:block}
label{display:flex;position:relative;align-items:center;gap:10px;min-width:0;min-height:44px;font-size:clamp(18px,2vw,32px);line-height:1.15;letter-spacing:-.035em}
#title{overflow-wrap:anywhere;text-wrap:balance}
label svg{width:14px;flex:none;color:var(--red)}
select{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px}
nav{gap:6px}
nav button{display:grid;place-items:center;color:var(--red)}
#prev svg{transform:rotate(180deg)}
#count{font:13px/1.4 ui-monospace,Menlo,monospace;white-space:nowrap}
#roll{display:flex;gap:5px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:#a99d8a var(--paper);padding:4px}
#roll button{flex:1 0 44px;display:flex;align-items:center;scroll-margin:4px}
#roll img{display:block;width:100%;height:clamp(35px,4vw,72px);object-fit:cover}
#roll [aria-current] img{outline:2px solid var(--red);outline-offset:2px}
#roll button:focus-visible{outline-color:var(--ink)}
@media(hover:hover) and (pointer:fine){button:enabled:hover,label:hover{color:var(--red)}#roll button:hover img{outline:1px solid var(--ink);outline-offset:2px}}
button:enabled:active:not(#photo),label:active{opacity:.62}
@media(max-width:980px),(pointer:coarse){#hint{display:none}}
@media(max-width:620px){
 header{flex-wrap:wrap;gap:0;padding-block:5px}
 h1{font-size:24px;gap:8px}
 #views{gap:12px;font-size:14px}
 #count{font-size:12px}
 nav{gap:0}
 footer{min-height:62px;gap:6px}
 #roll button{flex-basis:62px}
 #roll img{height:40px}
}
@media(max-width:430px){header{justify-content:center}#views{width:100%;justify-content:space-evenly}}
@media(max-aspect-ratio:3/4) and (min-height:540px){
 main:not(.portrait) #roll{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));max-height:38dvh;overflow:auto;overscroll-behavior:contain}
 main:not(.portrait) #roll img{height:auto;aspect-ratio:1366/810}
}
@media(max-height:490px){#roll{display:none}header,footer{min-height:44px}main{padding-block:0}}
</style>
<main>
 <header>
  <h1>${logo} Elsewhere</h1>
  <span id="hint"></span>
  <div id="views" role="group" aria-label="View">
   <button id="before" aria-keyshortcuts="B">Before</button>
   <button id="now" aria-keyshortcuts="N">Now</button>
   <button id="phone" aria-keyshortcuts="P">Phone (emulated)</button>
  </div>
 </header>
 <button id="photo"><img alt="" draggable="false"></button>
 <footer>
  <label><span id="title" aria-live="polite"></span><svg viewBox="0 0 16 9" aria-hidden="true"><path d="m1 1 7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
   <select aria-label="Jump to a scene"></select>
  </label>
  <nav aria-label="Scenes">
   <button id="prev" aria-label="Previous scene" aria-keyshortcuts="ArrowLeft">${arrow}</button>
   <span id="count"></span>
   <button id="next" aria-label="Next scene" aria-keyshortcuts="ArrowRight">${arrow}</button>
  </nav>
 </footer>
 <div id="roll" role="group" aria-label="Film roll"></div>
</main>
<script>
const shots=${JSON.stringify(shots).replaceAll('<','\\u003c')};
const el=id=>document.getElementById(id);
const select=document.querySelector('select'), roll=el('roll'), photo=el('photo');
let index=0, phone=matchMedia('(max-aspect-ratio: 3/4)').matches, earlier=false;
const number=n=>String(n+1).padStart(2,'0');
shots.forEach(({title,now},i)=>{
 select.add(new Option(number(i)+'   '+title,i));
 const button=document.createElement('button'), image=new Image();
 button.title=title;
 button.tabIndex=-1;
 image.loading='lazy';
 image.alt=title;
 image.src=now;
 button.append(image);
 button.onclick=()=>show(i);
 roll.append(button);
});
function show(i,view){
 index=(i+shots.length)%shots.length;
 const shot=shots[index];
 if(view==='phone'&&shot.phone){
   phone=!phone;
   if(!shot.oldPhone)earlier=false;
 }
 if(view==='before'&&shot.before){
   earlier=true;
   if(!shot.oldPhone)phone=false;
 }
 if(view==='now'){
   earlier=false;
   if(!shot.oldPhone)phone=false;
 }
 const portrait=phone&&!!shot.phone;
 const before=earlier&&!!shot.before&&(!portrait||!!shot.oldPhone);
 const mode=portrait?(before?'oldPhone':'phone'):(before?'before':'now');
 document.querySelector('main').classList.toggle('portrait',portrait);
 el('title').textContent=shot.title;
 el('count').textContent=number(index)+' / '+shots.length;
 select.selectedIndex=index;
 for(const button of el('views').children){
   button.hidden=!shot[button.id];
   button.setAttribute('aria-pressed',button.id==='phone'?portrait:button.id===(before?'before':'now'));
 }
 photo.firstChild.src=shot[mode];
 photo.firstChild.alt=shot.title+', '+(before?'before':'now')+', '+(portrait?'emulated phone':'desktop');
 photo.disabled=!shot.before;
 const compare=before?'now':'before';
 photo.setAttribute('aria-label',shot.before?'Show '+el(compare).textContent+' for '+shot.title:shot.title);
 photo.onclick=()=>show(index,compare);
 el('hint').textContent=shot.before?'Click the photo to compare. Use ← and → to move.':'Only the current view was captured.';
 const previous=roll.querySelector('[aria-current]');
 previous?.removeAttribute('aria-current');
 if(previous) previous.tabIndex=-1;
 const thumb=roll.children[index];
 thumb.setAttribute('aria-current','true');
 thumb.tabIndex=0;
 if(previous===document.activeElement) thumb.focus({preventScroll:true});
 thumb.scrollIntoView({block:'nearest',inline:'nearest'});
}
for(const button of el('views').children) button.onclick=()=>show(index,button.id);
el('prev').onclick=()=>show(index-1);
el('next').onclick=()=>show(index+1);
select.onchange=()=>show(select.selectedIndex);
document.addEventListener('keydown',e=>{
 if(e.target===select||e.ctrlKey||e.altKey||e.metaKey) return;
 if(e.key==='ArrowLeft') show(index-1);
 else if(e.key==='ArrowRight') show(index+1);
 else if(e.key==='Home') show(0);
 else if(e.key==='End') show(shots.length-1);
 else if(e.key.toLowerCase()==='b') show(index,'before');
 else if(e.key.toLowerCase()==='n') show(index,'now');
 else if(e.key.toLowerCase()==='p') show(index,'phone');
 else return;
 e.preventDefault();
});
show(0);
</script>
</html>
`;
const output=path.join(__dirname,'Journeys.html');
fs.writeFileSync(output,html);
console.log(shots.length+' scenes in '+output);
