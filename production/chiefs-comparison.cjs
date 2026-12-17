// node production/chiefs-comparison.cjs <original> <new> <output> [--inline]
// Takes only game captures. Both halves share the same CSS pixel rectangle.
const fs=require('node:fs'),path=require('node:path');
const [before,after,out]=process.argv.slice(2,5).map(x=>path.resolve(x));
const inline=process.argv.includes('--inline');
// --counters <old dinner> <new dinner> adds a second room and two
// synchronised recordings. Use --film --pour for the two Chiefs takes.
// --handoffs <old mint> <new mint> uses street.cjs garage for the first
// two folders and sirocco.cjs --mint for the last two. Both use player views.
const at=process.argv.indexOf('--counters'),pair=at>0;
const walk=process.argv.indexOf('--handoffs'),stops=walk>0;
const tea=stops?[process.argv[walk+1],process.argv[walk+2]]:[];
const rooms=pair?[process.argv[at+1],process.argv[at+2]]:[];
const frames=stops?[
 ['tea','The pour',tea],['copy','Keep the receipt'],['lift','The kettle',tea],
 ['counter','At the till'],['ama','Ama',tea],['fridge','The clerk'],
 ['back-to-tea','From the garden',tea],['taxes','The third copy'],
 ['stream','Saltwell',tea],['mat','From the street']
]:pair?[
 ['pork','Al pastor',rooms],['stream','Ren pours'],['order','Marisol',rooms],
 ['eye','Ren'],['prep','The kitchen',rooms],['lime','A squeeze of lime',rooms],
 ['land','On the rocks'],['spoon','Red salsa',rooms],['deck','On the turntable',rooms],
 ['pass','The handoff',rooms],['mushroom','Mushrooms',rooms],['lift','First bite',rooms],
 ['room','Chiefs'],['line','Sin Nombre',rooms]
]:[
 ['room','Chiefs'],['drink','On the rocks'],['shelf','The back bar'],['eye-detail','Ren'],
 ['stream','The pour'],['band','On stage'],['booth','The window seat'],['note','The letter'],
 ['label','The turntable'],['hardware','The door'],['move820','Downstairs']
];
function gallery({pairs,inline,movies,split}){
 const get=id=>document.getElementById(id),plate=get('plate'),thumbs=get('stills'),bar=get('bar');
 const pct=n=>String(n).padStart(2,'0');
 let i=0,drag=null;
 function move(n){
   split=Math.max(0,Math.min(100,n));
   plate.style.setProperty('--point',split+'%');
   bar.setAttribute('aria-valuenow',Math.round(split));
   bar.setAttribute('aria-valuetext',Math.round(split)+'% original, '+Math.round(100-split)+'% new');
   bar.classList.toggle('edge',split===0||split===100);
   get('past').setAttribute('aria-pressed',split===100);
   get('now').setAttribute('aria-pressed',split===0)
 }
 const aim=e=>{
   const r=plate.getBoundingClientRect();
   move((e.clientX-r.left)*100/r.width)
 };
 bar.onpointerdown=e=>{
   if(e.button||drag!=null)return;
   drag=e.pointerId;bar.setPointerCapture(drag);aim(e)
 };
 bar.onpointermove=e=>{if(e.pointerId===drag)aim(e)};
 bar.onlostpointercapture=bar.onpointercancel=()=>{drag=null};
 bar.ondblclick=()=>move(50);
 bar.onkeydown=e=>{
   const keys={ArrowLeft:split-4,ArrowRight:split+4,ArrowUp:split+4,ArrowDown:split-4,Home:0,End:100,' ':50};
   if(e.key in keys){e.preventDefault();move(keys[e.key])}
 };
 get('past').onclick=()=>move(split===100?50:100);
 get('now').onclick=()=>move(split===0?50:0);
 const controls=get('playback');
 const [now,past]=plate.querySelectorAll('video');
 const play=get('play'),seek=get('seek'),shortcuts=document.querySelectorAll('[data-film]');
 function stop(){
   past.pause();now.pause();play.textContent='Play'
 }
 function start(){
   if(now.ended)past.currentTime=now.currentTime=0;
   play.textContent='Pause';
   Promise.all([now.play(),past.play()]).catch(e=>{
     if(e.name!=='AbortError'){
       stop();get('caption').textContent='Keep the films beside this page to play them.'
     }
   })
 }
 if(movies){
   for(const button of shortcuts)button.onclick=()=>select(pairs.findIndex(pair=>pair[3]===button.dataset.film));
   play.onclick=()=>now.paused?start():stop();
   now.onended=stop;
   now.ontimeupdate=()=>{
     if(now.hidden||!now.duration)return;
     if(Math.abs(past.currentTime-now.currentTime)>.045)past.currentTime=now.currentTime;
     seek.value=now.currentTime;
     seek.setAttribute('aria-valuetext',now.currentTime.toFixed(1)+' seconds')
   };
   now.onloadedmetadata=()=>{seek.max=now.duration};
   seek.oninput=()=>{past.currentTime=now.currentTime=+seek.value};
 }
 function select(index){
   i=(index+pairs.length)%pairs.length;
   const [name,a,b,film]=pairs[i];
   if(movies){
     stop();controls.hidden=now.hidden=past.hidden=!film;
     for(const button of shortcuts)button.setAttribute('aria-current',button.dataset.film===film);
     get('old').hidden=get('new').hidden=!!film;
   }
   if(film){
     seek.value=0;
     now.poster=b;past.poster=a;
     now.src=film+'.mp4';past.src=film+'-before.mp4';
     start()
   }else{
     get('old').src=a;get('old').alt=name+' before';
     get('new').src=b;get('new').alt=name+' after'
   }
   get('counter').textContent=pct(i+1)+' / '+pct(pairs.length);
   get('caption').textContent=name;
   for(const [n,button] of Array.from(thumbs.children).entries())button.setAttribute('aria-current',i===n);
   if(!inline){
     const current=thumbs.children[i];
     if(current.offsetLeft<thumbs.scrollLeft||current.offsetLeft+current.offsetWidth>thumbs.scrollLeft+thumbs.clientWidth)
       thumbs.scrollLeft=current.offsetLeft-(thumbs.clientWidth-current.offsetWidth)/2
   }
 }
 if(!inline)for(const [n,[title,,data]] of pairs.entries()){
   const b=document.createElement('button'),img=new Image();
   if(pairs[n][3])b.className='film';
   img.alt='';img.src=data;b.append(img);
   b.setAttribute('aria-label',title);b.title=title;
   b.onclick=()=>select(n);thumbs.append(b)
 }
 for(const d of [-1,1])get(d<0?'previous':'next').onclick=()=>select(i+d);
 document.addEventListener('keydown',e=>{
   if(e.target===bar||e.target===seek||e.ctrlKey||e.metaKey||e.altKey)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();select(i+(e.key==='ArrowLeft'?-1:1))}
 });
 select(0);move(split)
}
fs.mkdirSync(out,{recursive:true});
const movies=pair&&!inline;
const pairs=frames.slice(0,inline?pair||stops?6:4:frames.length).map(([key,title,dirs=[before,after]])=>{
 const images=dirs.map(dir=>{
   const file=stops?path.join(dir,'desktop-'+key+'.jpg'):path.join(dir,'wide',key+'.jpg');
   let bytes;
   if(inline&&(pair||stops)){
     const {execFileSync}=require('node:child_process');
     const thumb=path.join(out,'thumb-'+process.pid+'.jpg');
     try{
       execFileSync('sips',['-Z','900','-s','formatOptions','87',file,'--out',thumb]);
       bytes=fs.readFileSync(thumb)
     }finally{fs.rmSync(thumb,{force:true})}
   }else bytes=fs.readFileSync(inline?path.join(dir,'small',key+'.jpg'):file);
   return 'data:image/jpeg;base64,'+bytes.toString('base64')
 });
 return [title,...images]
});
if(movies)for(const [title,name,take,dirs,index] of [
 ['Dinner in motion','Dinner','supper',rooms,0],
 ['The pour in motion','Chiefs','serve',[before,after],1]
]){
 dirs.forEach((dir,n)=>fs.copyFileSync(path.join(dir,'wide',take+'.mp4'),path.join(out,name+(n?'':'-before')+'.mp4'),fs.constants.COPYFILE_FICLONE));
 pairs.push([title,...pairs[index].slice(1),name])
}
const arrow=(back=false)=>'<svg width="25" height="16" viewBox="0 0 25 16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><path '+(back?'transform="translate(25 16) rotate(180)"':'')+' d="M1 8h22m-7-7 7 7-7 7"/></svg>';
const doc=`<!doctype html>
<html lang="en-AU">
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${stops?'Afterglow and Red Steps':pair?'Two counters':'Chiefs'} · Elsewhere</title>
<style>
*{box-sizing:border-box}
body{margin:0;font:15px var(--font-sans,system-ui);color:var(--foreground)}
button{background:none;font:inherit;color:inherit;border:0;padding:0;cursor:pointer;touch-action:manipulation}
button:focus-visible,#bar:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
#plate{--point:39%;isolation:isolate;display:grid;position:relative;aspect-ratio:16/9;user-select:none;-webkit-user-select:none}
#plate img,#plate video{position:absolute;width:100%;height:100%;inset:0;pointer-events:none}
#old,#beforeFilm{clip-path:inset(0 calc(100% - var(--point)) 0 0)}
#bar{position:absolute;inset:0;touch-action:pan-y;cursor:ew-resize}
#bar:before,#bar:after{content:'';position:absolute;left:var(--point);background:#fdf4e3;top:0;bottom:0;width:2px;transform:translateX(-50%);box-shadow:0 1px 7px #190d0870}
#bar:after{width:38px;height:38px;border-radius:50%;top:50%;transform:translate(-50%,-50%);background:#fdf4e3 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 36'%3E%3Cpath d='M14 13l-5 5 5 5m8-10 5 5-5 5' fill='none' stroke='%232f241e' stroke-width='1.5'/%3E%3C/svg%3E")}
#bar.edge:before,#bar.edge:after{display:none}
.tag{position:absolute;top:0;min-height:44px;color:#fff7ed;font:500 13px var(--font-sans,system-ui);padding:0 15px;text-shadow:0 1px 5px #000}
.tag[aria-pressed=true]{text-decoration:underline;text-underline-offset:4px}
#past{left:0}#now{right:0}
#plate:after{content:'';position:absolute;inset:0 0 auto;pointer-events:none;height:67px;background:linear-gradient(#100906a3,transparent)}
.tag{z-index:2}
footer{display:flex;align-items:center;gap:18px;padding-top:9px}
#caption{font:italic clamp(21px,3vw,30px)/1.05 Georgia,serif;letter-spacing:-.035em}
#counter{font:12px var(--font-mono,monospace);opacity:.7}
nav{display:flex;gap:4px;margin-left:auto}
nav button{display:grid;place-items:center;min-height:44px;min-width:46px}
nav button:hover{color:var(--highlight,var(--muted-foreground))}
#stills{display:flex;gap:6px;position:relative;overflow-x:auto;padding:9px 0 6px;scrollbar-width:thin}
#stills button{position:relative;min-width:68px;flex:1;opacity:.56}
#stills button:hover,#stills button[aria-current=true],#stills button:focus-visible{opacity:1}
#stills button[aria-current=true]:after{content:'';position:absolute;inset:0;border:2px solid var(--highlight)}
#stills img{display:block;width:100%;aspect-ratio:16/9}
@media(max-width:520px){footer{gap:10px}#counter{font-size:10px}#bar:after{width:32px;height:32px}.tag{font-size:12px;padding:0 10px}nav{gap:0}}
${inline?'#stills{display:none}#plate img,#plate:after{border-radius:var(--radius)}':`
 :root{color-scheme:dark;--background:#100e0c;--foreground:#f6ecda;--highlight:#e7b77e;--ring:#e7b77e}
 body{background:var(--background);padding:clamp(14px,2.5vw,38px);min-height:100svh;display:grid;align-items:center}
 main{width:min(100%,1600px,max(820px,(100svh - 244px)*16/9));min-width:0;margin:auto}
 header{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:17px}
 header strong{font:italic 25px Georgia,serif;letter-spacing:-.034em}
 #playback:not([hidden]){display:flex;align-items:center;gap:14px}
 #play{min-width:60px;min-height:44px}
 #seek{flex:1;accent-color:var(--highlight);min-height:38px;cursor:pointer}
 #stills .film:before{content:'';position:absolute;top:50%;left:50%;width:0;height:0;border:solid transparent;border-width:8px 0 8px 13px;border-left-color:#fff;transform:translate(-40%,-50%);filter:drop-shadow(0 1px 3px #24180b)}
 header span{font-size:13px;opacity:.75}
 header div{display:flex;gap:18px;align-items:center}
 header button{font-size:14px;min-height:44px;color:var(--highlight)}
 header button:before{content:'';display:inline-block;border:5px solid transparent;border-left:8px solid currentColor;border-right:0;margin-right:7px}
 header button:is(:hover,[aria-current=true]){text-decoration:underline;text-underline-offset:4px}
 @media(max-width:720px){header:has(button) span{display:none}}
 @media(max-width:405px){header{padding-bottom:6px;gap:0}header div{width:100%;justify-content:space-between}footer{gap:9px}#caption{font-size:19px}}
 @media(max-width:550px){header span{font-size:12px}main{width:100%}#stills button{min-width:112px}}
 @media(max-height:540px) and (orientation:landscape){body{padding:0}main{max-width:calc((100svh - 57px)*16/9)}main:has(#playback:not([hidden])){max-width:calc((100svh - 101px)*16/9)}header,#stills{display:none}}
`}
</style>
<main>
 ${inline?'':'<header><strong>Elsewhere</strong><span>Drag across the frame to compare.</span>'+(movies?'<div><button data-film="Dinner">Watch dinner</button><button data-film="Chiefs">Watch the pour</button></div>':'')+'</header>'}
 <section id="plate" aria-label="Compare both versions">
  <img id="new" alt=""><img id="old" alt="">
  ${movies?'<video hidden muted playsinline aria-label="Revised game"></video><video id="beforeFilm" hidden muted playsinline aria-label="Original game"></video>':''}
  <div id="bar" role="slider" tabindex="0" aria-label="Show more of the original" aria-valuemin="0" aria-valuemax="100" aria-valuenow="39"></div>
  <button class="tag" id="past" title="Show the original">Before</button><button class="tag" id="now" title="Show the new room">After</button>
 </section>
 <footer>
  <span id="counter"></span><span id="caption" aria-live="polite"></span>
  <nav aria-label="Change view"><button id="previous" aria-label="Previous view">${arrow(true)}</button><button id="next" aria-label="Next view">${arrow()}</button></nav>
 </footer>
 ${movies?'<div id="playback" hidden><button id="play">Play</button><input type="range" min="0" step="0.0166667" value="0" id="seek" aria-label="Film position"></div>':''}
 <div id="stills"></div>
</main>
<script>(${gallery}) (${JSON.stringify({pairs,inline,movies,split:stops?46:39})})</script>
</html>`;
const file=path.join(out,stops?(inline?'Handoffs-inline.html':'Elsewhere-Afterglow-and-Red-Steps.html'):pair?inline?'Counters-inline.html':'Compare.html':inline?'Chiefs-inline.html':'Elsewhere-Chiefs-Comparison.html');
fs.writeFileSync(file,doc);
console.log(file,Math.round(doc.length/1024),'KiB');
