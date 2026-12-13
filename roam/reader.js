const pages=ARCHIVE;
const tabs={index:'Keith',writing:'Writing',gallery:'Gallery',letters:'Letters'};
const routes={index:'/#home',writing:'/writing',gallery:'/gallery',letters:'/assets/elsewhere/letters', 'essay-timespan':'/writing/timespan-a-holistic-frame-for-longevity-and-life'};

export function reader(start,page,inside,local){
 const file=location.protocol==='file:',bundle=file&&location.pathname.endsWith('/elsewhere.html');
 const nav=Object.entries(tabs).map(([id,label])=>'<button data-route="'+id+'">'+label+'</button>').join('');
 page('Keith’s computer','<div class="computer"><nav id="heading" aria-label="Site">'+nav+'</nav><div class="monitor"></div></div>','web');
 const screen=inside.querySelector('.monitor'),close=document.querySelector('#close');
 const offline=file&&!local&&!bundle;
 function select(id){
   for(const b of inside.querySelectorAll('[data-route]')){
     const here=b.dataset.route===(id.startsWith('essay-')?'writing':id);
     b.classList.toggle('here',here);
     if(here)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
   }
 }
 // A single detached HTML file can still read the saved essays offline.
 function archive(id){
   screen.innerHTML='<div class="reader">'+pages[id]+'</div>';screen.scrollTop=0;
   for(const link of screen.querySelectorAll('a')){
     const href=link.getAttribute('href')||'',match=href.match(/(?:^|\/)([\w-]+)\.html/);
     if(match&&Object.hasOwn(pages,match[1]))link.onclick=e=>{e.preventDefault();load(match[1])};
     else if(href.startsWith('#'))link.onclick=e=>{e.preventDefault();screen.querySelector(href)?.scrollIntoView()};
     else{link.target='_blank';link.rel='noopener'}
   }
 }
 function load(id){
   select(id);
   if(offline){archive(id);return}
   const frame=document.createElement('iframe');
   frame.title='Keith Menezes · '+(tabs[id]||'Timespan');
   frame.src=file?(local?'../../journey/':'./')+id+'.html'+(id==='index'?'#home':''):routes[id];
   frame.onload=()=>{
     const doc=frame.contentDocument;
     if(!doc)return;
     const url=doc.location.pathname;
     if(!file)select(url.startsWith('/writing')?'writing':url.includes('/letters')?'letters':url==='/gallery'?'gallery':'index');
     // The player is already in Elsewhere. Avoid nesting a second game.
     const launch=doc.querySelector('.launch[href*="elsewhere"]');
     if(launch){launch.firstChild.textContent='Return to the game ';launch.setAttribute('aria-label','Return to the game')}
     doc.addEventListener('click',e=>{
       const link=e.target.closest('a[href]');if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
       const target=new URL(link.href);
       if(link===launch||target.pathname==='/elsewhere'){
         e.preventDefault();e.stopImmediatePropagation();close.click()
       }else if(target.hostname==='letters.keithjmenezes.com'){
         e.preventDefault();e.stopImmediatePropagation();load('letters')
       }else if(target.origin!==location.origin){
         link.target='_blank';link.rel='noopener'
       }
     },true);
     doc.addEventListener('keydown',e=>{
       if(e.key==='Escape'&&!e.defaultPrevented&&!doc.querySelector('dialog[open]')){e.preventDefault();close.click()}
     })
   };
   screen.replaceChildren(frame)
 }
 for(const b of inside.querySelectorAll('[data-route]'))b.onclick=()=>load(b.dataset.route);
 load(start==='essay'?'essay-timespan':Object.hasOwn(tabs,start)?start:'index')
}

