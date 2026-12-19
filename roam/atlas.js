import {places,main} from './places.js';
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
const words=s=>s.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

function destinations(api,found){
 const garage=found.has('boss')||!found.has('altima')?'Lucky’s Garage':found.has('parcel')?'Volga Tower':'Afterglow Mart';
 const shortcuts={garage:[garage,'key'],ridge:['High Dunes','sun'],beach:['Ocean Drive','car'],cantina:['Cantina','vinyl']};
 const extra={dunes:'desert high dunes',city:'driving grand theft auto port',valley:'blocks crafting',circuit:'racing karts harbour run',liner:'space station',nyc:'New York NYC',gym:'boxing gym Phil',jazz:'jazz bar Ren',melbourne:'Southbank',beach:'South Beach',taqueria:'tacos dinner counter Melbourne',garage:'garage mission'};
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
     b.onclick=()=>go(k);
     section.append(b);
     entries.push({...entry,find:entry.find+' '+title,action:b.onclick});
     if(k==='melbourne'){
       const stops=document.createElement('button');
       stops.id='see-stops';stops.innerHTML=tram+'<span>Melbourne stops</span>'+icons.arrow;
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
   list.replaceChildren();count.textContent='';
   if(!q)return;
   const score=({name})=>words(name)===q?0:words(name).startsWith(q)?1:words(name).includes(q)?2:3;
   const hits=entries.filter(p=>{
     const text=words(p.name+' '+p.find);
     return parts.every(w=>text.includes(w))
   }).sort((a,b)=>score(a)-score(b));
   count.textContent=hits.length?hits.length+(hits.length===1?' place':' places'):'No places found. Try another name.';
   for(const {name,where,action,k} of hits){
     const b=document.createElement('button');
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
   if(!['ArrowUp','ArrowDown'].includes(e.key)||!e.target.closest('#directory')||e.target.closest('[data-feedback]'))return;
   const buttons=[input,...(list.hidden?all:list).querySelectorAll('button')];
   e.preventDefault();
   buttons[(buttons.indexOf(e.target===clear?input:e.target)+(e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length].focus()
 }
}

// Reserve the player arrow and the entire hit area of every map pin. A fine
// leader line preserves the exact position of crowded points on a small map.
function groundPlan(map,s,render,icons,add){
 map.innerHTML='<canvas width="820" height="820"></canvas><b aria-hidden="true">N</b>';
 const c=map.querySelector('canvas').getContext('2d');
 const buttons=s.points.map(p=>{
   const b=add(p),face=document.createElement('span');
   if(icons[p.icon])face.innerHTML=icons[p.icon];else face.textContent=p.name.charAt(0);
   b.append(face);
   return b
 });
 let width;
 return ()=>{
   if(!map.clientWidth||map.clientWidth===width)return;
   width=map.clientWidth;
   const pos=render(c,s,false),[youX,youZ]=pos(s);
   const count=Math.floor(width/44),cell=100/count;
   const spots=[];
   for(let j=0;j<count;j++)for(let i=0;i<count;i++){
     if(j===0&&i===count-1)continue;
     const x=(i+.5)*cell,z=(j+.5)*cell;
     spots.push({x,z,clear:Math.hypot(x-youX,z-youZ)>cell*.7})
   }
   // Keep doors and landmarks closest to their actual coordinates.
   // Cars fill any remaining gaps on the Port Nami map.
   const order=s.points.map((_,i)=>i).sort((a,b)=>(s.points[a].icon==='car')-(s.points[b].icon==='car'));
   for(const i of order){
     const [px,pz]=pos(s.points[i]);
     function cost(q){return (q.clear?0:20000)+(q.x-px)**2+(q.z-pz)**2}
     const near=spots.reduce((a,b)=>cost(a)<cost(b)?a:b);
     spots.splice(spots.indexOf(near),1);
     const x=near.x,z=near.z;
     if(Math.hypot(x-px,z-pz)>2){
       c.beginPath();c.moveTo(x*8.2,z*8.2);c.lineTo(px*8.2,pz*8.2);
       c.lineWidth=4;c.strokeStyle='#fff2d7';c.stroke();c.lineWidth=2;c.strokeStyle='#321d1f';c.stroke()
     }
     buttons[i].style.left=x+'%';buttons[i].style.top=z+'%'
   }
 }
}

export function openAtlas(options){
 const {$,api,found,icons,id,level,page,inside,go,recover,local,target,render,mark}=options;
 const s=level.chart?.()||{x:0,z:2,yaw:0,points:[]};
 const melbourne=id==='melbourne',current=places[id].name+(id==='liner'?(s.deck?' · Bridge':' · Lower deck'):'');
 const guide=level.guide?.()||(level.airborne?'Drag to steer. The map shows where you took off.':api.mobile()?places[id].touch:places[id].guide);
 const clue=api.post.ready&&!found.has('coordinates')?'Your letter is waiting at Keith’s house.':!found.has('jazz')?'Look for the amber lanterns in GTA 5.5.':!found.has('house')?'Check the window table in the jazz bar.':'Keith’s house is southwest, beyond the high dunes.';
 page('Quick travel',`<div class="spread">
   <section id="local-map" class="leaf" aria-labelledby="district">
    <div class="charthead"><h2 id="district" tabindex="-1"></h2><div id="map-mode"></div></div>
    <div id="atlas"></div><div id="map-names"></div><output class="chartnote" aria-live="polite"></output>
   </section>
   <section id="directory" class="leaf" aria-label="Travel destinations">
    <div class="place-search">${glass}<input type="text" id="find-place" placeholder="Find a place" aria-label="Find a place" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button id="clear-place" aria-label="Clear search" hidden>${icons.close}</button><kbd>/</kbd></div>
    <div id="places"></div><output id="match-count" aria-live="polite"></output><div id="matches" hidden></div>
    <div class="return-mail"><span>Elsewhere beta</span><button data-feedback>Give feedback ${icons.arrow}</button></div>
   </section>
  </div>
  <div class="mapfoot"><button id="jobs" title="Missions">${icons.mail} Missions</button>
   <button id="cc">Subtitles</button><button id="records">Music</button><button id="rescue" title="${level.recover?'Recover':'Restart'}">${icons.reset}${level.recover?'Recover':'Restart'}</button>
   <details id="travel-help"><summary>Tips</summary><p></p><p>${clue}</p></details>
  </div>`,'atlas');
 $('#booktop').innerHTML=compass+'<span id="heading">Quick <i>travel</i></span><span class="location">'+pointer+current+'</span>'+
   '<span id="leaf-nav"><button aria-controls="local-map">Map</button><button aria-controls="directory">Places</button></span>';
 $('#travel-help p').textContent=guide||'';
 $('.mapfoot').insertAdjacentHTML('beforeend','<details id="camera-settings"><summary><span>Camera and graphics</span><span>Settings</span></summary><small>Applies across the game</small><div>'+
     '<label>Camera motion<select name="amount"><option value="1">Full</option><option value="0.4">Gentle</option><option value="0">Off</option></select></label>'+
     '<label>Impact camera<input type="checkbox" name="impacts"></label>'+
     '<label>Speed effects<input type="checkbox" name="speed"></label></div>'+
     '<div><label>Graphics<select id="graphics"><option value="auto">Auto</option><option value="high">High</option><option value="balanced">Balanced</option><option value="performance">Performance</option></select></label>'+
     '<output id="resolution"></output></div></details>');
 $('#rescue').onclick=recover;$('#jobs').onclick=api.post.open;
 const spread=inside.querySelector('.spread'),tabs=$('#leaf-nav').children,map=$('#atlas'),note=$('.chartnote'),mode=$('#map-mode');
 let leftPage=melbourne||!!local,layout;
 function selected(){
   const single=spread.scrollWidth>spread.clientWidth+1;
   if(single)leftPage=spread.scrollLeft<spread.clientWidth/2;
   for(const [i,b] of Array.from(tabs).entries()){
     const selected=leftPage===(i===0);
     b.setAttribute('aria-pressed',String(selected));
     spread.children[i].inert=single&&!selected
   }
 }
 function turn(left){
   for(const section of inside.querySelectorAll('details[open]'))section.open=false;
   leftPage=left;
   spread.scrollLeft=left?0:spread.scrollWidth-spread.clientWidth;
   selected()
 }
 tabs[0].onclick=()=>turn(true);tabs[1].onclick=()=>turn(false);
 spread.onscroll=selected;
 const resize=new ResizeObserver(()=>{
   if(!map.isConnected){resize.disconnect();return}
   selected();layout?.()
 });
 resize.observe(spread);resize.observe(map);
 function chart(rail){
   const preview=rail&&!melbourne;
   layout=null;
   let travel=rail;
   const nearest=melbourne&&s.points.reduce((a,b)=>distance(s,a)<distance(s,b)?a:b);
   $('#district').textContent=rail?'Melbourne':current;
   map.className=rail?'rail':'terrain';
   const index=$('#map-names');
   index.replaceChildren();
   mode.innerHTML=preview?'<button>'+icons.arrow+' Local map</button>':rail?
     '<button aria-pressed="true">Travel</button><button aria-pressed="false">Waypoint</button>':
     s.points.length?'<button aria-pressed="false">Show names</button>':pointer+' You';
   function caption(){
     if(travel){
       const cue=api.mobile()?'Tap a stop to travel.':'Choose a stop to travel.';
       if(!nearest){note.textContent=cue;return}
       const at=distance(s,nearest)<5?'You’re at '+nearest.name+'.':nearest.name+' is '+metres(nearest,s)+' away.';
       note.textContent=at+' '+cue
     }else note.textContent=target?'Waypoint · '+target.name+' · '+metres(s,target):s.points.length?'Choose a place to set a waypoint.':'The red arrow shows your position.'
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
     map.style.setProperty('--minimum',44*Math.ceil(Math.sqrt(s.points.length+2))+'px');
     layout=groundPlan(map,s,render,icons,add);layout()
   }
   if(preview)mode.firstChild.onclick=()=>{chart(false);mode.querySelector('button')?.focus()};
   else if(!rail&&s.points.length){
     const names=mode.firstChild;
     for(const p of [...s.points].sort((a,b)=>distance(a,s)-distance(b,s))){
       const b=add(p,index);
       b.innerHTML=(icons[p.icon]||icons.map)+'<span></span><small>'+metres(s,p)+'</small>'+pin;
       b.querySelector('span').textContent=p.name
     }
     names.onclick=()=>{
       const listing=map.classList.toggle('listing');
       names.textContent=listing?'Show map':'Show names';names.setAttribute('aria-pressed',String(listing));
       caption()
     }
   }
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
