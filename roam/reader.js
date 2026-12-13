import {pages,bookmark,mark,titles} from './reading.js';
const tabs={index:'Keith',writing:'Writing',gallery:'Gallery',letters:'Letters'};
const routes={index:'/#home',writing:'/writing',gallery:'/gallery',letters:'/assets/elsewhere/letters', 'essay-timespan':'/writing/timespan-a-holistic-frame-for-longevity-and-life'};

export function reader(start,page,inside,local,storage){
 const file=location.protocol==='file:',saved=bookmark(storage);
 const nav=Object.entries(tabs).map(([id,label])=>'<button data-route="'+id+'">'+label+'</button>').join('');
 page('Keith’s computer','<div class="computer"><nav id="heading" aria-label="Site">'+nav+'</nav><div class="monitor" tabindex="0" aria-label="Reading pane"></div></div>','web');
 const screen=inside.querySelector('.monitor'),close=document.querySelector('#close');
 const offline=file&&!(local&&SITE_FILES);
 let save=null;
 function follow(id,node,path){
   if(!Object.hasOwn(titles,id))return;
   const read=bookmark(storage);
   if(read?.id===id)node.scrollTop=Math.round(read.offset*(node.scrollHeight-node.clientHeight));
   save=()=>mark(storage,id,node,path);
   save()
 }
 function select(id){
   for(const b of inside.querySelectorAll('[data-route]')){
     const here=b.dataset.route===(id.startsWith('essay-')?'writing':id);
     b.classList.toggle('here',here);
     if(here)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
   }
 }
 // A file iframe can't expose the open essay or its scroll position.
 // Use the same article markup here and keep internal links in the game.
 function archive(id){
   const essay=Object.hasOwn(titles,id);
   screen.innerHTML='<div class="reader">'+pages[id]+'</div>';screen.scrollTop=0;
   screen.querySelector('.toc')?.remove();
   for(const link of screen.querySelectorAll('a')){
     const href=link.getAttribute('href')||'',match=href.match(/(?:^|\/)([\w-]+)\.html/);
     if(match&&Object.hasOwn(pages,match[1])){
       const article=match[1];
       link.onclick=e=>{e.preventDefault();load(article)};
       if(!essay&&Object.hasOwn(titles,article)){
         const meta=document.createElement('small');
         const last=bookmark(storage);
         meta.textContent=last?.id===article?'Resume':pages[article].match(/\d+ min read/)?.[0]||'';
         link.append(meta)
       }
     }else if(href.startsWith('#')){
       link.onclick=e=>{
         e.preventDefault();
         const target=document.getElementById(href.slice(1));
         if(target&&screen.contains(target)){
           const fold=link.closest('details');if(fold)fold.open=false;
           target.scrollIntoView({block:'start'});screen.focus({preventScroll:true})
         }
       }
     }else{link.target='_blank';link.rel='noopener'}
   }
   if(essay){
     const back=document.createElement('button');
     back.className='shelf';back.textContent='← All writing';back.onclick=()=>load('writing');
     screen.firstChild.prepend(back);
     follow(id,screen)
   }
   if(id==='gallery'){
     for(const image of screen.querySelectorAll('.prints img')){
       const mount=document.createElement('button');
       mount.setAttribute('aria-expanded','false');image.replaceWith(mount);mount.append(image);
       mount.onclick=()=>{
         const open=mount.getAttribute('aria-expanded')!=='true';
         for(const other of screen.querySelectorAll('.prints button'))other.setAttribute('aria-expanded','false');
         mount.setAttribute('aria-expanded',String(open));mount.scrollIntoView({block:'nearest'})
       }
     }
   }
   screen.focus({preventScroll:true})
 }
 function load(id){
   save?.();save=null;select(id);
   const url=routes[id]||(id===saved?.id?saved.path:null);
   if(offline||file&&(id==='writing'||id.startsWith('essay-'))||!file&&!url){archive(id);return}
   screen.scrollTop=0;
   const frame=document.createElement('iframe');
   frame.title='Keith Menezes · '+(tabs[id]||titles[id]);
   frame.src=file?'../../journey/'+id+'.html'+(id==='index'?'#home':''):url;
   frame.onload=()=>{
     if(!frame.isConnected)return;
     const doc=frame.contentDocument;
     if(!doc)return;
     save=null;
     if(!doc.body?.childElementCount||doc.querySelector('#stage')){archive(id);return}
     const heading=doc.querySelector('.essay-title')?.textContent?.trim();
     const entry=Object.keys(titles).find(key=>titles[key]===heading);
     if(entry&&doc.scrollingElement){
       follow(entry,doc.scrollingElement,doc.location.pathname);
       doc.defaultView.addEventListener('pagehide',save,{once:true})
     }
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
 load(start==='resume'&&saved?saved.id:start==='essay'?'essay-timespan':Object.hasOwn(tabs,start)?start:'index');
 return ()=>save?.()
}

