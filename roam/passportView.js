// Tactile cream-paper Passport spread (#book.passport) and non-blocking
// PB / medal toast decoration (#toast.pb-toast). Safe to import in Node:
// touches document only inside runtime view calls.

const ESC_MAP={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>ESC_MAP[c]);

let toastObserver=null;
let activeToastText='';
let toastCleanupTimer=0;

function clearToastStyle(el){
 if(!el)return;
 el.classList.remove('pb-toast');
 delete el.dataset.medal;
 activeToastText=''
}

function watchToast(el){
 if(toastObserver||typeof MutationObserver==='undefined')return;
 toastObserver=new MutationObserver(()=>{
   if(!el.classList.contains('pb-toast'))return;
   if(el.hidden||el.textContent!==activeToastText)clearToastStyle(el)
 });
 toastObserver.observe(el,{attributes:true,attributeFilter:['hidden'],childList:true,characterData:true})
}

// Upgrade the shared #toast element briefly for a PB or medal unlock without
// stealing focus or cluttering exploration. Falls back cleanly to api.note().
export function showMedalToast(api,event){
 const message=typeof event==='string'?event:event?.message||'';
 if(!message)return false;
 const duration=event?.kind==='medal'?3.8:3.6;
 if(typeof api?.note==='function')api.note(message,duration);
 if(typeof document==='undefined')return true;
 const el=document.getElementById('toast');
 if(!el)return true;
 watchToast(el);
 const tier=Number(event?.newTier||0);
 const badge=tier===3?'gold':tier===2?'silver':tier===1?'bronze':'pb';
 activeToastText=message;
 if(el.textContent!==message)el.textContent=message;
 el.hidden=false;
 el.classList.add('pb-toast');
 el.dataset.medal=badge;
 if(toastCleanupTimer)clearTimeout(toastCleanupTimer);
 toastCleanupTimer=setTimeout(()=>{
   if(el.hidden||el.textContent!==activeToastText)clearToastStyle(el)
 },Math.round((duration+.4)*1000));
 return true
}

function renderPips(row){
 const names=['Bronze','Silver','Gold'];
 const parts=names.map((name,idx)=>{
   const level=idx+1;
   const earned=row.tier>=level;
   const target=row.tierTargets?.[idx]||'';
   const cls='pp-pip pp-'+name.toLowerCase()+(earned?' is-earned':'');
   const tip=name+(target?' ('+target+')':'')+(earned?': earned':': open');
   return '<span class="'+cls+'" title="'+esc(tip)+'" aria-hidden="true"><i>'+name[0]+'</i></span>'
 }).join('');
 const status=row.tier?names[row.tier-1]+' medal earned':'No medal earned yet';
 return '<div class="pp-pips" aria-label="'+esc(status)+'">'+parts+'</div>'
}

function renderMedalsTab(data,icons){
 const arrow=icons?.arrow||'';
 const cards=data.tracks.map(row=>{
   const action=row.destination
     ?'<button type="button" class="pp-go" data-go="'+esc(row.destination)+'" aria-label="Go to '+esc(row.group)+' for '+esc(row.shortTitle)+'"><span>Go</span>'+arrow+'</button>'
     :'<button type="button" class="pp-go pp-jump-tapes" data-jump-tab="tapes" aria-label="Open Lost Tapes tab"><span>Tapes</span>'+arrow+'</button>';
   const hint=row.nextTier?row.nextTier.hint:'All three medals stamped';
   const emptyClass=row.value==null&&row.tier===0?' is-empty':'';
   return '<article class="pp-track'+(row.tier===3?' is-gold':row.tier>0?' is-stamped':'')+'" data-track="'+esc(row.id)+'" data-tier="'+row.tier+'">'+
     '<div class="pp-track-top"><span class="pp-group">'+esc(row.group)+'</span>'+renderPips(row)+'</div>'+
     '<h3>'+esc(row.title)+'</h3>'+
     '<p class="pp-sub">'+esc(row.subtitle)+'</p>'+
     '<div class="pp-track-foot">'+
       '<div class="pp-mark"><strong class="pp-val'+emptyClass+'">'+esc(row.display)+'</strong><span class="pp-next">'+esc(hint)+'</span></div>'+
       action+
     '</div></article>'
 }).join('');
 return '<div class="pp-grid">'+cards+'</div>'
}

function renderTapesTab(data,icons){
 const arrow=icons?.arrow||'';
 const check=icons?.check||'';
 const cards=data.tapes.map(tape=>{
   const code='TAPE '+String(tape.number).padStart(2,'0');
   if(!tape.found){
     return '<article class="pp-tape is-locked" data-tape="'+esc(tape.id)+'">'+
       '<div class="pp-tape-head"><span class="pp-tape-code">'+esc(code)+'</span><span class="pp-tape-hub">'+esc(tape.hubName)+'</span><span class="pp-tape-state">Unfound</span></div>'+
       '<p class="pp-tape-clue">'+esc(tape.clue)+'</p>'+
       '</article>'
   }
   return '<article class="pp-tape is-found" data-tape="'+esc(tape.id)+'">'+
     '<div class="pp-tape-head"><span class="pp-tape-code">'+esc(code)+'</span><span class="pp-tape-hub">'+esc(tape.hubName)+'</span><span class="pp-tape-stamp" aria-label="Logged">'+check+'<span>Logged</span></span></div>'+
     '<div class="pp-cassette" aria-hidden="true"><i></i><span></span><i></i></div>'+
     '<h3>'+esc(tape.title)+'</h3>'+
     '<p class="pp-tape-note">'+esc(tape.note)+'</p>'+
     '</article>'
 }).join('');
 const reward=data.goldUnlocked
   ?'<section class="pp-reward" aria-labelledby="pp-reward-title">'+
       '<div class="pp-reward-top">'+
         '<div><span class="pp-reward-kicker">Eight of eight logged</span><h3 id="pp-reward-title">Golden Skiff Hull Trim</h3>'+
         '<p>Burnished gold livery for collecting all eight Lost Tapes. Switch back to classic red whenever you like.</p></div>'+
         '<button type="button" id="passport-gold-toggle" class="pp-switch" role="switch" aria-checked="'+String(data.goldActive)+'">'+
           '<span class="pp-switch-track" aria-hidden="true"><i></i></span>'+
           '<span class="pp-switch-label">'+(data.goldActive?'Golden trim: On':'Classic red: Off')+'</span>'+
         '</button>'+
       '</div>'+
       '<div class="pp-reward-actions">'+
         '<button type="button" id="passport-postscript-btn" class="pp-postscript-btn"><span>Read Alba’s postscript</span>'+arrow+'</button>'+
       '</div>'+
       '<article id="alba-postscript" class="pp-postscript" tabindex="-1">'+
         '<div class="pp-postscript-head">'+esc(data.postscript.heading)+'</div>'+
         '<p>'+esc(data.postscript.body)+'</p>'+
       '</article>'+
     '</section>'
   :'<p class="pp-tape-foot">Find all eight Lost Tapes to unlock the Golden Skiff hull trim and Alba’s postscript.</p>';
 return '<p class="pp-tape-intro">'+data.tapesFound+' of '+data.tapesTotal+' Lost Tapes logged across the eight worlds.</p>'+
   '<div class="pp-tapes-grid">'+cards+'</div>'+reward
}

// Render the tactile two-tab Elsewhere Passport spread inside #book.passport.
export function openPassport(api,passport,initialTab='medals'){
 if(typeof document==='undefined'||typeof api?.openPanel!=='function'||!passport)return null;
 let tab=initialTab==='tapes'?'tapes':'medals';
 const icons=api.icons||{};

 function render(focusTab=false){
   const data=passport.summary();
   const playerName=api.player||'Traveller';
   const topTitle=playerName+'  /  '+data.earned+' of '+data.total+' medals';
   const html=
     '<header class="pp-head">'+
       '<div class="pp-title-wrap"><h2 id="heading">Elsewhere <em>Passport</em></h2>'+
       '<div class="pp-tally" aria-label="Passport totals">'+
         '<span class="pp-pill"><strong>'+data.earned+'</strong> / '+data.total+' medals</span>'+
         '<span class="pp-pill"><strong>'+data.tapesFound+'</strong> / '+data.tapesTotal+' tapes</span>'+
         '<span class="pp-tier-counts" aria-label="Medal breakdown">'+
           '<span class="pp-mini pp-gold"><i></i>'+data.goldCount+'</span>'+
           '<span class="pp-mini pp-silver"><i></i>'+data.silverCount+'</span>'+
           '<span class="pp-mini pp-bronze"><i></i>'+data.bronzeCount+'</span>'+
         '</span>'+
       '</div></div>'+
       '<nav class="pp-tabs" role="tablist" aria-label="Passport sections">'+
         '<button type="button" role="tab" id="pp-tab-medals" data-tab="medals" aria-controls="pp-panel-medals" aria-selected="'+String(tab==='medals')+'">'+
           '<span>Records &amp; Medals</span><small>'+data.earned+'/'+data.total+'</small>'+
         '</button>'+
         '<button type="button" role="tab" id="pp-tab-tapes" data-tab="tapes" aria-controls="pp-panel-tapes" aria-selected="'+String(tab==='tapes')+'">'+
           '<span>Lost Tapes</span><small>'+data.tapesFound+'/'+data.tapesTotal+'</small>'+
         '</button>'+
       '</nav>'+
     '</header>'+
     '<section id="pp-panel-medals" class="pp-panel" role="tabpanel" aria-labelledby="pp-tab-medals"'+(tab==='medals'?'':' hidden')+'>'+
       renderMedalsTab(data,icons)+
     '</section>'+
     '<section id="pp-panel-tapes" class="pp-panel" role="tabpanel" aria-labelledby="pp-tab-tapes"'+(tab==='tapes'?'':' hidden')+'>'+
       renderTapesTab(data,icons)+
     '</section>';

   const host=api.openPanel(topTitle,html,'passport');
   if(!host)return;
   const tabButtons=[...host.querySelectorAll('[role="tab"]')];
   for(const btn of tabButtons){
     btn.onclick=()=>{
       const next=btn.dataset.tab==='tapes'?'tapes':'medals';
       if(next===tab)return;
       tab=next;
       api.foley?.('paper',.62);
       render(true)
     };
     btn.onkeydown=e=>{
       if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
       e.preventDefault();
       const dir=e.key==='ArrowRight'?1:-1;
       const nextBtn=tabButtons[(tabButtons.indexOf(btn)+dir+tabButtons.length)%tabButtons.length];
       tab=nextBtn.dataset.tab==='tapes'?'tapes':'medals';
       api.foley?.('paper',.62);
       render(true)
     }
   }
   for(const jump of host.querySelectorAll('[data-jump-tab]')){
     jump.onclick=()=>{
       tab=jump.dataset.jumpTab==='tapes'?'tapes':'medals';
       api.foley?.('paper',.62);
       render(true)
     }
   }
   for(const btn of host.querySelectorAll('[data-go]')){
     btn.onclick=()=>{
       const dest=btn.dataset.go;
       api.closePanel?.();
       api.go?.(dest)
     }
   }
   const toggle=host.querySelector('#passport-gold-toggle');
   if(toggle){
     toggle.onclick=()=>{
       const next=!passport.isGoldTrimActive();
       const active=passport.setGoldTrim(next);
       api.foley?.('switch',.75);
       toggle.setAttribute('aria-checked',String(active));
       const lbl=toggle.querySelector('.pp-switch-label');
       if(lbl)lbl.textContent=active?'Golden trim: On':'Classic red: Off'
     }
   }
   const postBtn=host.querySelector('#passport-postscript-btn');
   if(postBtn){
     postBtn.onclick=()=>{
       api.foley?.('paper',.68);
       if(api.has?.('answer')&&typeof api.answer==='function'){
         api.answer();
         return
       }
       const slip=host.querySelector('#alba-postscript');
       if(!slip)return;
       slip.classList.remove('is-reading');
       void slip.offsetWidth;
       slip.classList.add('is-reading');
       slip.scrollIntoView?.({behavior:api.reduced?'auto':'smooth',block:'nearest'});
       slip.focus?.({preventScroll:true})
     }
   }
   if(focusTab){
     host.querySelector('[data-tab="'+tab+'"]')?.focus?.({preventScroll:true})
   }
 }

 api.foley?.('unfold',.62);
 render(false);
 return {
   switchTab(next){
     tab=next==='tapes'?'tapes':'medals';
     render(true)
   }
 }
}
