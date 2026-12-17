import lunarMap from './surfaces/lroc_1k.jpg';

// Only the inventory controls are common. Each location supplies its own gear.
const cityGroups=[
 ['Garage','car',/^car/],['Job','key',/^(garage|job|parcel|mini|invoice|napkin|martCopy)$/],['Sound','radio',/^radio$/],
 ['Arcades','jack',/^(arcade|orbit)$/],['Ferry','ticket',/^ticket$/],['Pier','wheel',/^wheel$/]
];
function wheel(icons){
 return '<div class="selector" role="group" aria-label="Quick access">'+cityGroups.map(([title,icon],i)=>{
   const a=i*Math.PI/3;
   return '<button data-section="'+i+'" style="left:'+(50+39.3*Math.sin(a))+'%;top:'+(50-39.3*Math.cos(a))+'%" aria-label="'+title+'">'+icons[icon]+'<span>'+title+'</span></button>'
 }).join('')+'</div>'
}
export function loadout(id,level,api,page,inside,close,keepsakes){
 const icons=api.icons,items=level.items(),timing=level.timing;
 const city=id==='city',race=id==='circuit',ship=id==='liner',space=id==='moon'||level.airborne;
 const radial=city&&items.some(q=>q.id==='car0');
 const name=city?'Port Nami':race?'Salt Circuit':ship?'Death Star':space?'Lunar survey':'Sirocco';
 const title=city?(radial?'Quick select':items[0].name):race?(timing.roaming?'Free ride':timing.watching?'Best lap':timing.finished?'Results':timing.started?'Power-ups':'Starting grid'):ship?'Flight deck':space?'Navigation':'Field kit';
 const slots=items.map((q,i)=>{
   const meta=q.locked?(race?'':'Locked'):q.count??(q.active?'Equipped':'');
   return '<button data-item="'+q.id+'" style="--paint:'+(q.paint||'inherit')+'" aria-pressed="false" class="'+(q.locked?'locked':'')+'">'+
     (q.art||icons[q.icon]||icons.stash)+'<span>'+q.name+'</span>'+(meta?'<small>'+meta+'</small>':'')+'</button>'
 }).join('');
 const time=race?(timing.roaming?'Untimed':timing.watching?timing.clock.toFixed(2)+' s':timing.started?timing.rank+' · '+timing.clock.toFixed(2)+' s':timing.best?'Best '+timing.best.toFixed(2)+' s':'2 laps'):'';
 const trace=ship?'<i class="axis"></i>':'';
 const group=radial?wheel(icons):'';
 const description='<div class="inspect"><div class="pick"><button aria-label="Previous item" class="before">'+icons.arrow+'</button><div><output></output><h3></h3></div><button aria-label="Next item" class="after">'+icons.arrow+'</button></div><p></p><button class="action"></button></div>';
 const art='<div class="projector">'+trace+'<div class="object"></div></div>';
 const relics=keepsakes.length?'<details class="keeps"><summary>Postbag · '+keepsakes.length+'</summary>'+keepsakes.map(q=>q[1]).join(' · ')+'</details>':'';
 page(name,'<header><h2 id="heading">'+title+'</h2><b>'+time+'</b></header>'+
   '<div class="kit"><div class="rail">'+slots+'</div><section class="display"><div class="showroom">'+group+art+'</div>'+description+'</section></div>'+relics,
   'loadout '+(radial?'motor':city?'street':ship?'hangar':race?'pits':space?'lunar':'desert'));
 const $=s=>inside.querySelector(s),thumbs=[...inside.querySelectorAll('[data-item]')],segments=[...inside.querySelectorAll('[data-section]')];
 const groups=radial?cityGroups.map(g=>items.filter(q=>g[2].test(q.id))):[items];
 const selected=groups.map(list=>Math.max(0,list.findIndex(q=>q.active)));
 const use=$('.inspect .action'),object=$('.object'),book=inside.closest('dialog');
 const headings=ship?['Bay 04','Equipment']:null;
 let section=0;
 function select(n,index,silent=false){
   const list=groups[n];if(!list?.length)return;
   section=n;selected[n]=(index+list.length)%list.length;
   const item=list[selected[n]],pos=items.indexOf(item);
   if(!silent)api.foley('switch');
   thumbs.forEach((b,i)=>b.setAttribute('aria-pressed',i===pos));
   segments.forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
   $('.pick h3').textContent=item.name;
   const tag=radial?cityGroups[n][0]:race?(item.art?item.locked?'Item guide':'In hand':item.paint?'Driver':'Ride'):ship?headings[Number(item.id!=='shuttle')]:space?'Flight log':'Equipment';
   $('.pick output').textContent=tag+(list.length>1?'  '+(selected[n]+1)+' / '+list.length:'');
   $('.inspect p').textContent=item.description;
   $('.before').disabled=$('.after').disabled=list.length===1;
   use.hidden=!item.action||!!item.locked;use.innerHTML=(item.action||'')+' '+icons.arrow;
   use.onclick=()=>{if(!use.hidden){close();level.equip(item.id)}};
   object.className='object '+item.id;
   if(item.model){
     object.innerHTML='<canvas aria-label="Rotate '+item.name+' by dragging"></canvas>';
     api.preview(object.firstChild,item.model,item.id==='shuttle'?2.56:item.paint||race?-.57:-.93);
   }else if(item.art)object.innerHTML=item.art;
   else if(item.id==='blade'||item.id==='amber')object.innerHTML='<i class="hilt"></i>';
   else if(item.id==='alba'||item.id==='vesper'||item.id==='dunes'){
     object.innerHTML='<i class="planet"></i>';object.firstChild.style.setProperty('--moonPhoto','url('+lunarMap+')')
   }
   else object.innerHTML=icons[item.icon]||icons.stash;
   if(radial)$('.showroom').style.setProperty('--angle',(n*60)+'deg')
 }
 function step(dir){select(section,selected[section]+dir)}
 thumbs.forEach((button,i)=>button.onclick=()=>{
   const section=groups.findIndex(list=>list.includes(items[i]));
   select(section,groups[section].indexOf(items[i]))
 });
 segments.forEach((b,i)=>b.onclick=()=>select(i,selected[i]));
 $('.before').onclick=()=>step(-1);$('.after').onclick=()=>step(1);
 book.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.code==='ArrowUp'||e.code==='ArrowDown'){
     const d=e.code==='ArrowUp'?-1:1,n=(section+d+groups.length)%groups.length;
     if(radial)select(n,selected[n]);else step(d)
   }else if(e.code==='ArrowLeft'||e.code==='ArrowRight')step(e.code==='ArrowLeft'?-1:1);
   else if(/^Digit[1-9]$/.test(e.code)){
     const i=+e.code.slice(-1)-1;
     (radial?segments:thumbs)[i]?.click()
   }else if(e.code==='KeyE'&&!e.repeat)use.click();
   else return;
   e.preventDefault()
 };
 const initial=ship?Math.max(0,items.findIndex(q=>q.id==='shuttle')):race&&!timing.started?0:selected[0];
 select(0,initial,true)
}
