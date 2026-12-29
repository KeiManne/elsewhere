import {places,main} from './places.js';
import {discoveryProgress} from './post.js';
import {stills} from './departures.js';
import {melbourneStops} from './melbourneStops.js';
import {melbournePlan} from './melbournePlan.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const metres=(a,b)=>Math.round(distance(a,b))+' m';
const compass=`<svg class="rose" viewBox="0 0 48 48" aria-hidden="true">
 <g fill="none" stroke="currentColor"><circle cx="24" cy="24" r="18.5"/><circle cx="24" cy="24" r="16" stroke-dasharray=".8 3.39"/>
 <path d="M0 24h48M24 0v48M12 12l24 24M36 12 12 36"/></g>
 <g transform="rotate(27 24 24)"><path fill="currentColor" d="M19 24h10l-5 21z"/><path fill="var(--red)" d="M19 24h10L24 3z"/><circle cx="24" cy="24" r="2.5" fill="var(--paper)"/></g>
</svg>`;
const glass='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>';
const tram='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true"><rect x="5" y="6" width="14" height="13" rx="2.5"/><path d="M5 13h14M12 6V3M7 3h10M8 19l-3 3m11-3 3 3M8 16h2m4 0h2"/></svg>';
const pin='<svg class="ic pin-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z" fill="#ffda5f" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>';
const pointer='<svg class="you" viewBox="0 0 20 20" aria-hidden="true"><path d="M16 2 2 13l7-.7L12 19Z" fill="currentColor"/></svg>';
const listIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 5h2m5 0h11M3 12h2m5 0h11M3 19h2m5 0h11"/></svg>';
const optionsIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 6h5m4 0h9M3 12h12m4 0h2M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>';
const cameraIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v12H3Z"/><circle cx="12" cy="14" r="3.5"/></svg>';
const filmIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4"/></svg>';
const passportIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3.5"/><path d="M8 17h8"/></svg>';
const words=s=>s.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

function destinations(api,found){
 const garage=found.has('boss')||!found.has('altima')?'Lucky’s Garage':found.has('parcel')?'Volga Tower':'Afterglow Mart';
 const shortcuts={garage:[garage,'key'],ridge:['High Dunes','sun'],beach:['Ocean Drive','car'],cantina:['Cantina','vinyl']};
 const extra={dunes:'desert high dunes sirocco',city:'driving grand theft auto port nami',valley:'blocks crafting blossom vale',circuit:'racing karts harbour run salt',liner:'space station peregrine',nyc:'New York NYC broadway',gym:'boxing gym Phil integr8',jazz:'jazz bar Ren chiefs',melbourne:'Southbank yarra flinders',beach:'South Beach ocean drive',taqueria:'tacos dinner counter Melbourne',garage:'garage mission lucky altima',house:'home letter garden veranda'};
 function ticket(k){
   const [name,icon]=shortcuts[k]||[places[k].name,places[k].icon||'sun'];
   return {k,name,icon,find:extra[k]||''}
 }
 return [
   ['Worlds',main.map(ticket)],
   ['Cities',['melbourne','nyc',...(found.has('taqueria-supper')?['taqueria']:[])].map(ticket)],
   [places.city.name,['beach','garage','gym',...(found.has('jazz')?['jazz']:[])].map(ticket)],
   [places.dunes.name,['dunes','ridge',...(found.has('house')||api.post.ready?['house']:[])].map(ticket)],
   ['Station',[ticket('cantina')]]
 ]
}

function directory({$,icons,id,api,found,go,mark,target},s,showStops,turn){
 const groups=destinations(api,found);
 const input=$('#find-place'),clear=$('#clear-place'),all=$('#places'),list=$('#matches'),count=$('#match-count');
 const progress=$('.atlas-progress'),resumeBar=$('.atlas-resume');
 const entries=[];
 for(const [title,items] of groups){
   const section=document.createElement('section');
   section.innerHTML='<h3>'+title+'</h3>';
   for(const entry of items){
     const {k,name,icon}=entry,b=document.createElement('button');
     b.dataset.go=k;
     b.innerHTML=(stills[k]?'<img class="viewprint" alt="" draggable="false" src="'+stills[k]+'">':icons[icon])+
       '<span>'+name+'</span>'+(id===k?pointer:icons.out);
     if(id===k)b.setAttribute('aria-current','location');
     if(found.has(k))b.dataset.visited='';
     b.onclick=()=>go(k);
     section.append(b);
     entries.push({...entry,find:entry.find+' '+title,action:b.onclick});
     if(k==='melbourne'){
       const stops=document.createElement('button');
       stops.id='see-stops';stops.setAttribute('aria-label','Melbourne stops');
       stops.innerHTML=tram+'<span><span>Melbourne </span>stops</span>'+icons.arrow;
       stops.onclick=showStops;section.append(stops)
     }
   }
   all.append(section)
 }
 for(const stop of melbourneStops)entries.push({...stop,find:stop.find+' Melbourne',where:'Melbourne',action:()=>go('melbourne',stop)});
 if(id!=='melbourne')for(const p of s.points){
   entries.push({...p,find:'waypoint '+places[id].name,where:'Waypoint',action:()=>mark(p)})
 }
 function filter(){
   const q=words(input.value),parts=q.split(' ');
   clear.hidden=!input.value;all.hidden=!!q;list.hidden=!q;
   if(progress)progress.hidden=!!q;
   if(resumeBar)resumeBar.hidden=!!q;
   list.replaceChildren();count.textContent='';
   if(!q)return;
   const score=({name})=>words(name)===q?0:words(name).startsWith(q)?1:words(name).includes(q)?2:3;
   const hits=entries.filter(p=>{
     const text=words(p.name+' '+p.find);
     return parts.every(w=>text.includes(w))
   }).sort((a,b)=>score(a)-score(b));
   count.textContent=hits.length?hits.length+(hits.length===1?' place':' places'):'No places found. Try another name.';
   for(const [idx,{name,where,action,k}] of hits.entries()){
     const b=document.createElement('button');
     if(idx===0)b.className='top-hit';
     const act=where==='Waypoint'?(name===target?.name?'Clear waypoint':'Mark on map'):where||(k===id?'Here':'Travel');
     b.innerHTML='<span></span><small>'+act+'</small>'+(where==='Waypoint'?pin:icons.out);
     b.querySelector('span').textContent=name;b.onclick=action;
     list.append(b)
   }
 }
 function reset(){input.value='';filter();input.focus()}
 input.oninput=filter;clear.onclick=reset;
 $('#book').onkeydown=e=>{
   if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,input[type=checkbox]'))return;
   if(e.key==='/'&&e.target!==input){e.preventDefault();turn(false);input.focus();input.select();return}
   if(e.key==='Escape'&&input.value&&e.target.closest('#directory')){e.preventDefault();reset();return}
   if(e.key==='Enter'&&e.target===input&&!list.hidden){e.preventDefault();list.querySelector('button')?.click();return}
   if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target.closest('#leaf-nav')){
     const nav=[...$('#leaf-nav').children],pos=nav.indexOf(e.target);
     if(pos>=0){e.preventDefault();nav[(pos+(e.key==='ArrowLeft'?-1:1)+nav.length)%nav.length].focus();return}
   }
   if(!['ArrowUp','ArrowDown'].includes(e.key)||!e.target.closest('#directory')||e.target.closest('[data-feedback]'))return;
   const extras=list.hidden?[progress,resumeBar].filter(b=>b&&!b.hidden):[];
   const buttons=[input,...extras,...(list.hidden?all:list).querySelectorAll('button')];
   e.preventDefault();
   buttons[(buttons.indexOf(e.target===clear?input:e.target)+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length].focus()
 }
}

// Put the marker at its true position where possible. Reserve a 44px square
// for each stop before sliding pins off the grid towards a crowded doorway.
function groundPlan(map,s,points,render,add){
 map.innerHTML='<canvas width="820" height="820"></canvas><b aria-hidden="true">N</b>';
 const c=map.querySelector('canvas').getContext('2d');
 const buttons=points.map((p,i)=>{
   const b=add(p),label=document.createElement('small');
   b.innerHTML='<span>'+(i+1)+'</span>';
   label.textContent=p.name;b.append(label);
   return b
 });
 map.style.setProperty('--minimum',44*Math.ceil(Math.sqrt(points.length+2))+'px');
 let width;
 return ()=>{
   if(!map.clientWidth||map.clientWidth===width)return;
   width=map.clientWidth;
   const {xy,water}=render(c,s,false,width);
   const [youX,youY]=xy(s),count=Math.floor(width/44),cell=width/count;
   const spots=[];
   for(let j=0;j<count;j++)for(let i=0;i<count;i++){
     if(j===0&&i===count-1)continue;
     const x=(i+.5)*cell,y=(j+.5)*cell;
     spots.push({x,y,clear:Math.hypot(x-youX,y-youY)>cell*.7,sea:water?.(x,y)})
   }
   const pins=points.map((p,i)=>{
     const [px,py]=xy(p),b=buttons[i],label=b.lastChild;
     const cost=q=>(q.clear?0:2e6)+(q.sea?1e6:0)+(q.x-px)**2+(q.y-py)**2;
     const near=spots.reduce((a,b)=>cost(a)<cost(b)?a:b);
     spots.splice(spots.indexOf(near),1);
     return {...near,px,py,b,label,w:label.offsetWidth,h:label.offsetHeight}
   });
   const north={x:width-19,y:19};
   const clamp=x=>Math.max(22,Math.min(width-22,x));
   const blocked=[north,...pins];
   c.save();c.scale(820/width,820/width);
   for(const p of pins){
     const {px,py,b}=p;
     for(let step=0;step<12;step++){
       const x=clamp(px+(p.x-px)*step/12),y=clamp(py+(p.y-py)*step/12);
       if(water?.(x,y)||Math.hypot(x-youX,y-youY)<34||blocked.some(q=>q!==p&&Math.abs(q.x-x)<44&&Math.abs(q.y-y)<44))continue;
       p.x=x;p.y=y;break
     }
     if(Math.hypot(p.x-px,p.y-py)>13&&Math.hypot(youX-px,youY-py)>12){
       c.beginPath();c.moveTo(p.x,p.y);c.lineTo(px,py);
       c.lineWidth=2.5;c.strokeStyle='#fff2d7';c.stroke();c.lineWidth=1;c.strokeStyle='#39251d';c.stroke();
       c.beginPath();c.arc(px,py,2.3,0,Math.PI*2);c.fillStyle='#39251d';c.fill();c.strokeStyle='#fff2d7';c.stroke()
     }
     b.style.left=p.x+'px';b.style.top=p.y+'px'
   }
   c.restore();
   // The key always has every name. Print names directly on the map only
   // where they can be tapped without covering another stop or the player.
   const boxes=[...blocked,{x:youX,y:youY}].map(p=>({x:p.x-22,y:p.y-22,w:44,h:44,p}));
   for(const p of pins){
     const {w,h,x,y,label}=p;
     const choices=[[x+17,y-h/2],[x-17-w,y-h/2],[x-w/2,y+16],[x-w/2,y-16-h]];
     const spot=choices.find(([a,b])=>a>=4&&b>=4&&a+w<=width-4&&b+h<=width-4&&
       boxes.every(q=>q.p===p||a+w+2<=q.x||q.x+q.w+2<=a||b+h+2<=q.y||q.y+q.h+2<=b));
     label.style.visibility=spot?'visible':'hidden';
     if(!spot)continue;
     const [a,b]=spot;
     label.style.left=(22+a-x)+'px';label.style.top=(22+b-y)+'px';
     boxes.push({x:a,y:b,w,h})
   }
 }
}

export function openAtlas(options){
 const {$,api,found,icons,id,level,page,inside,go,recover,local,target,render,mark,resumeSpot,onResumeSpot}=options;
 const s=level.chart?.()||{x:0,z:2,yaw:0,points:[]};
 const melbourne=id==='melbourne';
 const guide=level.guide?.()||(level.airborne?'Drag to steer. The map shows where you took off.':api.mobile()?places[id].touch:places[id].guide);
 const clue=api.post.ready&&!found.has('coordinates')?'Your letter is waiting at Keith’s house.':!found.has('jazz')?'Look for the amber lanterns in GTA 5.5.':!found.has('house')?'Check the window table in the jazz bar.':'Keith’s house is southwest, beyond the high dunes.';
 const progress=discoveryProgress(found);
 const pips=progress.stampStates.map(st=>'<i class="'+(st.earned?'on':'')+'" style="--stamp:'+st.ink+'" title="'+st.title+(st.earned?': collected':': open')+'"></i>').join('');
 const stampText=progress.stamps===progress.stampsTotal?'All 4 stamps':progress.stamps+' of '+progress.stampsTotal+' stamps';
 const summary=`<button type="button" class="atlas-progress" title="Open missions"><span class="pips" aria-hidden="true">${pips}</span><span class="counts"><strong>${stampText}</strong><span>${progress.keepsakes} ${progress.keepsakes===1?'keepsake':'keepsakes'}</span><span>${progress.worlds} ${progress.worlds===1?'world':'worlds'}</span></span>${icons.arrow}</button>`;
 const resumeHtml=resumeSpot&&resumeSpot.id!==id&&places[resumeSpot.id]&&onResumeSpot?
   `<button type="button" class="atlas-resume"><span>Last visit</span><strong>Return to ${places[resumeSpot.id].name}</strong>${icons.arrow}</button>`:'';
 const pass=api.passport?.summary?.();
 const passTapes=pass?.tapesFound??pass?.tapes;
 const passCounts=pass&&Number.isFinite(pass.earned)&&Number.isFinite(pass.total)?
   `<span class="passport-count">${pass.earned}/${pass.total}</span>`+
   (Number.isFinite(passTapes)&&Number.isFinite(pass.tapesTotal)?`<span class="passport-tapes">${passTapes}/${pass.tapesTotal}</span>`:''):'';
 const rollCount=options.rollCount??api.fieldCamera?.count??0;
 const rollLabel=rollCount>0?`Film roll (${rollCount}/12)`:'Film roll';
 page('Quick travel',`<div class="spread">
   <section id="local-map" class="leaf" aria-labelledby="district">
    <div class="charthead"><h2 id="district" tabindex="-1"></h2><div id="map-mode"></div></div>
    <div id="atlas"></div><div id="map-names"></div><output class="chartnote" aria-live="polite"></output>
   </section>
   <section id="directory" class="leaf" aria-label="Travel destinations">
    <div class="place-search">${glass}<input type="text" id="find-place" placeholder="Find a place" aria-label="Find a place" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button id="clear-place" aria-label="Clear search" hidden>${icons.close}</button><kbd>/</kbd></div>
    ${summary}${resumeHtml}
    <div id="places"></div><output id="match-count" aria-live="polite"></output><div id="matches" hidden></div>
    <div class="return-mail"><span>Elsewhere beta</span><button data-feedback>Give feedback ${icons.arrow}</button></div>
   </section>
  </div>
  <div class="mapfoot">
   <div id="map-tools">
    <button id="jobs" title="Missions">${icons.mail} Missions</button>
    <button id="passport-btn" title="Passport">${icons.passport||passportIcon}<span>Passport</span>${passCounts}</button>
    <button id="open-camera" title="Field camera (O)">${icons.camera||cameraIcon} Camera</button>
    <button id="open-roll" title="Film roll">${icons.film||filmIcon} ${rollLabel}</button>
    <button id="cc">Subtitles</button><button id="records">${icons.vinyl} Music</button>
    <details id="travel-help"><summary>Tips</summary><p></p><p>${clue}</p></details>
   </div>
   <div id="leaf-nav" role="navigation" aria-label="Quick travel">
    <button aria-controls="local-map">${icons.map}Map</button>
    <button aria-controls="directory">${listIcon}Places</button>
    <button aria-controls="map-tools">${optionsIcon}More</button>
   </div>
   <button id="rescue" title="${level.recover?'Recover':'Restart'}">${icons.reset}${level.recover?'Recover':'Restart'}</button>
  </div>`,'atlas');
 $('#booktop').innerHTML=compass+'<span id="heading">Quick <i>travel</i></span><span class="location">'+pointer+places[id].name+'</span><button id="map-search" aria-label="Find a place">'+glass+'</button>';
 $('#travel-help p').textContent=guide||'';
 $('#map-tools').insertAdjacentHTML('beforeend','<details id="camera-settings"><summary>Camera and graphics</summary><small>Applies across the game</small><div>'+
     '<label>Camera motion<select name="amount"><option value="1">Full</option><option value="0.4">Gentle</option><option value="0">Off</option></select></label>'+
     '<label>Impact camera<input type="checkbox" name="impacts"></label>'+
     '<label>Speed effects<input type="checkbox" name="speed"></label></div>'+
     '<div><label>Graphics<select id="graphics"><option value="auto">Auto</option><option value="performance">Smooth</option><option value="high">Crisp</option></select></label>'+
     '<output id="resolution"></output></div>'+
     '<div><label>Atmosphere<select id="atmosphere"><option value="default">Original</option><option value="golden">Golden hour</option><option value="blue">Blue hour</option><option value="night">Late night</option></select></label>'+
     '<output id="atmosphere-note" aria-live="polite"></output></div></details>');
 $('#rescue').onclick=recover;$('#jobs').onclick=api.post.open;
 if(api.passport?.open)$('#passport-btn').onclick=()=>api.passport.open();
 const progressBtn=$('.atlas-progress');if(progressBtn)progressBtn.onclick=api.post.open;
 const resumeBtn=$('.atlas-resume');if(resumeBtn)resumeBtn.onclick=()=>onResumeSpot(resumeSpot);
 const spread=inside.querySelector('.spread'),tabs=$('#leaf-nav').children,map=$('#atlas'),note=$('.chartnote'),mode=$('#map-mode'),index=$('#map-names');
 let leftPage=melbourne||!!local,more=false,layout,gliding=0;
 function syncTabs(){
   const single=spread.scrollWidth>spread.clientWidth+1;
   if(!single)more=false;
   spread.inert=more;
   const active=more?2:leftPage?0:1;
   for(const [i,b] of Array.from(tabs).entries())b.setAttribute('aria-pressed',String(i===active));
   for(const [i,leaf] of Array.from(spread.children).entries())leaf.inert=single&&active!==i
 }
 function selected(){
   const single=spread.scrollWidth>spread.clientWidth+1;
   if(single&&performance.now()>=gliding)leftPage=spread.scrollLeft<spread.clientWidth/2;
   syncTabs()
 }
 function turn(left,smooth=false){
   for(const section of inside.querySelectorAll('details[open]'))section.open=false;
   more=false;
   leftPage=left;
   const dest=left?0:spread.scrollWidth-spread.clientWidth;
   if(smooth&&!api.reduced&&spread.scrollTo){
     gliding=performance.now()+360;
     spread.scrollTo({left:dest,behavior:'smooth'})
   }else{
     gliding=0;
     spread.scrollLeft=dest
   }
   syncTabs()
 }
 tabs[0].onclick=()=>turn(true,true);tabs[1].onclick=()=>turn(false,true);
 tabs[2].onclick=()=>{more=true;gliding=0;syncTabs();$('#map-tools').scrollTop=0};
 $('#map-search').onclick=()=>{turn(false);$('#find-place').focus()};
 spread.onscroll=selected;
 const resize=new ResizeObserver(()=>{
   if(!map.isConnected){resize.disconnect();return}
   selected();layout?.();
   // Fit complete rows between the chart and the thumb controls.
   if(tabs[0].clientWidth&&index.clientHeight){
     const h=index.clientHeight;
     index.style.setProperty('--row',h/Math.max(1,Math.floor(h/44))+'px')
   }else index.style.removeProperty('--row')
 });
 resize.observe(spread);resize.observe(map);resize.observe(index);
 $('#book').addEventListener('close',()=>resize.disconnect(),{once:true});
 function chart(rail){
   const preview=rail&&!melbourne;
   layout=null;
   let travel=rail;
   const nearest=melbourne&&s.points.reduce((a,b)=>distance(s,a)<distance(s,b)?a:b);
   const district=$('#district');
   district.textContent=rail?'Melbourne':places[id].name;
   if(!rail&&id==='liner')district.insertAdjacentHTML('beforeend',' <small>'+(s.deck?'Bridge':'Lower deck')+'</small>');
   map.className=rail?'rail':'terrain';
   index.replaceChildren();
   mode.innerHTML=preview?'<button>'+icons.arrow+' Local map</button>':rail?
     '<button aria-pressed="true">Travel</button><button aria-pressed="false">Waypoint</button>':
     s.points.length?'<button aria-pressed="false"></button>':pointer+' You';
   function caption(){
     if(travel){
       const cue=api.mobile()?'Tap a stop to travel.':'Choose a stop to travel.';
       if(!nearest){note.textContent=cue;return}
       const name=api.mobile()&&nearest.id==='station'?'Flinders St':nearest.name;
       const at=distance(s,nearest)<5?'You’re at '+name+'.':name+' · '+metres(nearest,s)+'.';
       note.textContent=at+' '+cue
     }else note.textContent=target?'Waypoint · '+target.name+' · '+metres(s,target):s.points.length?
       (api.mobile()?'Tap a pin or name to set a waypoint.':'Choose a place to set a waypoint.'):'The red arrow shows your position.'
   }
   function add(p,parent=map){
     const b=document.createElement('button');
     b.title=p.name;b.setAttribute('aria-label',p.name);
     if(p===nearest&&distance(s,p)<5)b.setAttribute('aria-current','location');
     if(rail)b.dataset.stop=p.id;
     if(!preview&&p.name===target?.name)b.classList.add('here');
     const show=()=>note.textContent=(travel?'Travel to ':p.name===target?.name?'Clear waypoint · ':'Set waypoint · ')+p.name+(preview?'':' · '+metres(s,p));
     b.onmouseover=b.onfocus=show;b.onmouseleave=b.onblur=caption;
     b.onclick=()=>travel?go('melbourne',p):mark(p);
     parent.append(b);return b
   }
   if(rail)melbournePlan(map,add);
   else{
     const cars=id==='city'&&s.points.some(p=>p.icon==='car');
     const names=mode.firstChild;
     let vehicles=cars&&target?.icon==='car';
     if(cars){
       mode.insertAdjacentHTML('afterbegin','<button>Landmarks</button><button>Cars</button>');
       for(const [i,b] of Array.from(mode.children).slice(0,2).entries())b.onclick=()=>{
         vehicles=i===1;drawKey();caption()
       }
     }
     function drawKey(){
       const points=s.points.filter(p=>!cars||(p.icon==='car')===vehicles).sort((a,b)=>distance(a,s)-distance(b,s));
       if(cars)for(const [i,b] of Array.from(mode.children).slice(0,2).entries())b.setAttribute('aria-pressed',String((i===1)===vehicles));
       index.replaceChildren();index.scrollTop=0;
       for(const [i,p] of points.entries()){
         const b=add(p,index);
         b.innerHTML='<b>'+(i+1)+'</b><span></span><small>'+(distance(s,p)<.5?'Here':metres(s,p))+'</small>'+pin;
         b.querySelector('span').textContent=p.name
       }
       layout=groundPlan(map,s,points,render,add);layout()
     }
     drawKey();
     if(s.points.length){
       names.className='full-list';
       names.innerHTML=listIcon+'List';
       names.onclick=()=>{
         const listing=map.classList.toggle('listing');
         names.innerHTML=listing?icons.map+'Map':listIcon+'List';
         names.setAttribute('aria-pressed',String(listing));index.scrollTop=0;caption()
       }
     }
   }
   if(preview)mode.firstChild.onclick=()=>{chart(false);mode.querySelector('button')?.focus()};
   else if(rail)for(const [i,b] of Array.from(mode.children).entries())b.onclick=()=>{
     travel=i===0;
     map.classList.toggle('marking',!travel);
     for(const button of mode.children)button.setAttribute('aria-pressed',String(button===b));
     caption()
   };
   caption()
 }
 chart(melbourne);
 directory(options,s,()=>{
   chart(true);turn(true);$('#local-map').scrollTop=0;$('#district').focus({preventScroll:true})
 },turn);
 turn(leftPage)
}
