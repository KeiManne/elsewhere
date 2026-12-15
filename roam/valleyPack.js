// A stack lives in exactly one slot. The first nine slots are the hotbar.
const inventoryKey='km.valley.inventory.v2';
function restore(api){
 const stock=Array(16).fill(0),slots=Array(18).fill(0),pack={stock,slots,active:0};
 const counts=a=>Array.isArray(a)&&a.length===16&&a.every(i=>Number.isSafeInteger(i)&&i>=0);
 try{
   const data=JSON.parse(api.storage.getItem(inventoryKey));
   if(data&&counts(data.stock)&&Array.isArray(data.slots)&&data.slots.length===18){
     Object.assign(stock,data.stock);
     if(Number.isInteger(data.active)&&data.active>=0&&data.active<9)pack.active=data.active;
     data.slots.forEach((b,i)=>{if(Number.isInteger(b)&&stock[b]&&b!==13&&!slots.includes(b))slots[i]=b});
     if(counts(data.reserve))pack.reserve=data.reserve
   }else{
     // The previous save mixed gathered items and free supplies. Keep that
     // ambiguous part recoverable, and leave the original save intact.
     const old=JSON.parse(api.storage.getItem('km.valley.pack'));
     if(counts(old)){
       const free=[0,18,24,12,10,6,3,8,9,8];
       pack.reserve=old.map((q,b)=>Math.min(q,free[b]||0));
       old.forEach((q,b)=>stock[b]=q-pack.reserve[b])
     }
   }
 }catch{}
 for(let b=1;b<stock.length;b++)if(stock[b]&&b!==13&&!slots.includes(b))slots[slots.indexOf(0)]=b;
 return pack
}
export function workshop(api,atlas,name,hold){
 const state=restore(api),{stock,slots}=state,tool=13;
 const belt=document.createElement('div');
 belt.className='valley-belt';
 belt.innerHTML='<style>'+style+'</style><output></output><div class="v-hint"></div>';
 api.hud.appendChild(belt);
 const recipes=[
   {product:3,cost:[[12,1]],count:2,tip:'Dig up the pale sandstone path.'},
   {product:2,cost:[[11,1]],count:4,tip:'Chop a log from a tree.'},
   {product:6,cost:[[2,2],[3,1]],count:2,tip:'Make planks and limestone first.'},
   {product:4,cost:[[5,1],[3,1]],count:4,tip:'Look for pink leaves on the cherry trees.'},
   {product:15,cost:[[2,2],[7,2],[6,1]],count:1,tip:'Find jade in the green treetops.'},
   {product:tool,cost:[[2,3],[8,2],[6,1]],count:1,tip:'Dig through the soil to reach slate.'}
 ];
 function swatch(b){
   const tile=document.createElement('canvas');tile.width=tile.height=40;
   const g=tile.getContext('2d');g.imageSmoothingEnabled=false;
   if(b===tool){
     g.translate(19,20);g.rotate(.72);
     const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
     box('#3d211a',-4,-14,8,33);box('#ce8248',-2,-14,4,30);
     box('#302928',-14,-13,28,8);box('#e48429',-14,-11,28,5);box('#ffe894',-12,-12,24,3);
     box('#ffe89d',-18,-9,5,5);box('#ffe89d',13,-9,5,5);box('#902c21',-3,-10,6,6);
     return tile
   }
   function face(a,c,d,e,x,y,shade,kind=b){
     g.setTransform(a,c,d,e,x,y);
     g.drawImage(atlas,kind*16,0,16,16,0,0,16,16);
     if(shade){g.fillStyle='rgba(31,13,12,'+shade+')';g.fillRect(0,0,16,16)}
   }
   const side=b===1?13:b;
   face(1,.5,0,1.23,4,10,.15,side);face(1,-.5,0,1.23,20,18,.38,side);
   face(1,.5,-1,.5,20,2,0);
   return tile
 }
 const label=belt.querySelector('output'),hint=belt.querySelector('.v-hint');
 const keys=Array.from({length:9},(_,i)=>{
   const el=document.createElement('button');el.dataset.slot=i+1;
   el.onclick=()=>{choose(i);el.blur()};belt.append(el);return el
 });
 function tile(el,i,active){
   const b=slots[i],old=Number(el.dataset.count);
   if(+el.dataset.block!==b){
     el.dataset.block=b;el.replaceChildren();
     if(b)el.append(swatch(b),document.createElement('small'))
   }
   el.dataset.count=stock[b];
   el.title=b?name(b)+' × '+stock[b]:'Empty';
   el.setAttribute('aria-label',(i<9?'Hotbar '+(i+1):'Inventory '+(i-8))+', '+el.title);
   el.setAttribute('aria-pressed',active);
   if(!b)return;
   el.lastChild.textContent=stock[b]>1?stock[b]:'';
   if(!api.reduced&&stock[b]>old&&el.isConnected)el.firstChild.animate([{transform:'translateY(-4px) scale(1.08)'},{transform:'none'}],{duration:190,easing:'cubic-bezier(.23,1,.32,1)'})
 }
 function draw(){
   const b=slots[state.active];
   keys.forEach((el,i)=>tile(el,i,state.active===i));
   label.textContent=b?name(b)+' × '+stock[b]:'';
   hold(b)
 }
 function save(){
   draw();
   try{api.storage.setItem(inventoryKey,JSON.stringify(state))}catch{}
 }
 function choose(i){
   const slot=(i+9)%9;
   if(slot===state.active)return;
   state.active=slot;api.foley('switch');save()
 }
 function swap(i,j){
   [slots[i],slots[j]]=[slots[j],slots[i]];
   if(j<9)state.active=j
 }
 function add(b,count,equip){
   stock[b]+=count;
   if(b===tool)return;
   let pos=slots.indexOf(b);
   if(pos<0){
     pos=!slots[state.active]?state.active:slots.indexOf(0);
     slots[pos]=b
   }
   if(equip&&pos>=9){swap(pos,state.active);pos=state.active}
   if(pos<9&&(equip||!slots[state.active]))state.active=pos
 }
 function take(b,count){
   stock[b]-=count;
   if(!stock[b])slots[slots.indexOf(b)]=0
 }
 function earn(b,equip=false){add(b,1,equip);save()}
 function spend(){take(slots[state.active],1);save()}
 function inventory(host,close){
   const touch=api.mobile();
   host.innerHTML='<div class="worktop"><div class="v-portrait"><canvas width="78" height="78"></canvas></div>'+
     '<div><h2 id="heading">Inventory</h2><output aria-live="polite"></output></div></div>'+
     '<div class="v-store"></div><h3>Hotbar <small>'+(touch?'Tap a block to select it':'Scroll or press 1 to 9')+'</small></h3><div class="v-quick"></div>'+
     '<div class="v-crafthead"><h3>Crafting</h3><small></small></div><div class="recipes"></div>'+
     '<div class="v-plan"><div><strong></strong><div class="v-cost"></div><small></small></div><button class="v-make">Craft</button></div>'+
     '<div class="v-foot"><span></span><button>Resume</button></div>';
   const find=s=>host.querySelector(s),preview=find('.v-portrait canvas'),output=find('output');
   const make=find('.v-make'),plan=find('.v-plan'),recipeList=find('.recipes');
   const owns=r=>r.product===tool&&stock[tool];
   const ready=r=>!owns(r)&&r.cost.every(([b,n])=>stock[b]>=n);
   let chosen=recipes.find(ready)||recipes[0],moving=-1;
   const buttons=slots.map((_,i)=>{
     const el=document.createElement('button');
     if(i<9)el.dataset.slot=i+1;
     el.onclick=()=>handle(i);
     el.ondragstart=e=>{moving=i;e.dataTransfer.setData('text/plain',String(i))};
     el.ondragover=e=>{if(moving>=0)e.preventDefault()};
     el.ondrop=e=>{e.preventDefault();handle(i)};
     el.ondragend=()=>{moving=-1};
     (i<9?find('.v-quick'):find('.v-store')).append(el);return el
   });
   function handle(i){
     const b=slots[i];
     if(moving>=0){
       if(i!==moving){swap(moving,i);api.foley('wood',.29)}
       moving=-1;save();refresh()
     }else if(b){
       if(i<9)choose(i);
       moving=i;refresh(name(b)+' × '+stock[b]+'. Choose another slot to move it.')
     }else if(i<9){choose(i);refresh()}
   }
   host.closest('dialog').onkeydown=e=>{
     if(!/^Digit[1-9]$/.test(e.code))return;
     e.preventDefault();const i=+e.code.slice(-1)-1;
     if(moving>=0)handle(i);else{choose(i);refresh()}
   };
   const cards=recipes.map(r=>{
     const button=document.createElement('button');
     button.dataset.product=r.product;
     button.setAttribute('aria-label',name(r.product)+' × '+r.count);
     button.innerHTML='<span>'+name(r.product)+'</span>';button.prepend(swatch(r.product));
     button.onclick=()=>{if(chosen!==r)api.foley('switch');moving=-1;chosen=r;refresh()};
     recipeList.append(button);return button
   });
   function refresh(message){
     const b=slots[state.active],empty=!slots.some(Boolean);
     output.textContent=message||(empty?(touch?'Aim at the path and hold Break. Walk up to collect the block.':'Aim at the path and hold X. Walk up to collect the block.'):b?name(b)+' × '+stock[b]+(touch?'. Tap Place to build.':'. Right-click to build.'):'Pick a stack and choose a hotbar slot.');
     portrait(preview,stock[tool]);
     buttons.forEach((el,i)=>{tile(el,i,i===(moving>=0?moving:state.active));el.draggable=!!slots[i]});
     cards.forEach((el,i)=>{
       el.setAttribute('aria-pressed',chosen===recipes[i]);
       el.classList.toggle('ready',ready(recipes[i]))
     });
     find('.v-crafthead small').textContent=recipes.filter(ready).length+' ready';
     find('.v-plan strong').textContent=name(chosen.product)+(chosen.count>1?' × '+chosen.count:'');
     const cost=find('.v-cost');cost.replaceChildren();
     for(const [id,n] of chosen.cost){
       const item=document.createElement('span');item.classList.toggle('missing',stock[id]<n);
       item.textContent=name(id)+' '+stock[id]+'/'+n;
       item.prepend(swatch(id));cost.append(item)
     }
     find('.v-plan small').textContent=owns(chosen)?'You use the pick whenever you dig.':ready(chosen)?chosen.product===tool?'Dig twice as fast.':chosen.product===15?'Step on it to bounce.':'Crafting puts the blocks on your hotbar.':chosen.tip;
     make.disabled=!ready(chosen);
     make.textContent=owns(chosen)?'Equipped':'Craft';
     find('.v-foot span').textContent=touch?'Select a recipe to see what it needs.':'Press E to return, then right-click to build.'
   }
   make.onclick=()=>{
     if(!ready(chosen))return;
     for(const [b,n] of chosen.cost)take(b,n);
     add(chosen.product,chosen.count,true);moving=-1;save();
     if(chosen.product===2)api.storage.setItem('km.vale.planks','1');
     api.foley(chosen.product===tool||chosen.product===15?'metal':chosen.product===6?'glass':chosen.product===3?'stone':'wood',.66);
     api.beep(678,.13);
     refresh(chosen.product===tool?'Brass pick equipped.':name(chosen.product)+' × '+chosen.count+' in slot '+(state.active+1)+'. '+(touch?'Tap Resume, then Place.':'Press E, then right-click to build.'))
   };
   if(state.reserve?.some(Boolean)){
     const claim=document.createElement('button');
     claim.className='v-claim';claim.textContent='Recover supplies from the previous version';
     claim.onclick=()=>{
       state.reserve.forEach((n,b)=>{if(n)add(b,n,false)});
       delete state.reserve;moving=-1;save();claim.remove();refresh('Previous supplies restored.')
     };host.append(claim)
   }
   find('.v-foot button').onclick=close;refresh()
 }
 return {belt,label,hint,inventory,draw,earn,spend,choose,get active(){return state.active},get pick(){return !!stock[tool]},get empty(){return !slots.some(Boolean)},get canCraft(){return recipes.some(r=>!(r.product===tool&&stock[tool])&&r.cost.every(([b,n])=>stock[b]>=n))}}
}

// Small embroidered portrait of the courier on the inside cover.
function portrait(canvas,pick){
 const g=canvas.getContext('2d');
 function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 box('#83c5bb',0,0,78,78);box('#ffe9ad',48,10,16,16);box('#ffe9ad',50,8,12,20);
 for(let i=0;i<16;i++){const y=33+Math.floor(7*Math.sin(i*.58));box('#6d9480',i*5,y,5,50)}
 box('#83a442',0,54,78,24);box('#617e32',0,62,78,16);
 for(let j=0;j<9;j++){box('#476330',j*9,64+j%4,7,2)}
 const ink='#211c1c',wool='#17171b',jacket='#1b202a',skin='#c78052';
 box('#3c2627',23,67,32,4);box(wool,25,12,27,23);box(wool,28,9,21,3);
 box(skin,27,17,23,19);box('#e59d57',27,18,4,16);box('#2f3035',24,14,29,5);
 for(let i=25;i<53;i+=3)box('#222123',i,14,1,5);
 box(ink,25,23,27,1);
 for(const i of [29,40]){
   box(ink,i,21,8,8);box(ink,i-1,22,10,6);box(skin,i,22,8,6);
   box('#fff4df',i+1,24,6,3);box(ink,i+2,24,3,3)
 }
 box('#ffcb3e',24,28,2,4);box(ink,34,30,9,1);box('#fff4df',36,32,5,1);box(ink,34,34,9,2);
 box(jacket,28,36,22,18);box('#fff6e2',36,36,5,15);box(ink,29,50,20,4);box('#ffce61',36,50,5,4);
 for(const i of [0,1]){
   box('#313949',30+i*10,54,8,11);box('#2d2123',29+i*11,64,9,4);
   box(jacket,20+i*30,38,8,14);box('#373c44',28+i*13,36,8,4);box(skin,20+i*30,52,8,6)
 }
 if(pick){
   box('#7f4923',54,42,3,21);box('#4e302b',47,39,17,5);box('#ffd872',47,39,17,3);box('#ffd872',45,41,4,4);box('#ffd872',62,41,4,4)
 }
 box('#66392b',5,0,7,56);
 for(let i=0;i<12;i++){box(i%3?'#e48b97':'#f6b39f',Math.max(0,16*Math.cos(i*1.63)),i*2,14,5)}
 for(let i=0;i<10;i++)box('#ffe3ce',5+(i*37)%70,(i*31)%69,2,2)
}

const style=`
.valley-belt,#book.valleyPack{--cut:#351f16;--oak:#955b36;--stitch:#e8ac63;--text:#ffefd0;--selected:#ffe69d;font-family:var(--mono)}
.valley-belt{position:absolute;bottom:calc(var(--low) + 29px);left:50%;translate:-50% 0;display:flex;gap:3px;padding:5px;pointer-events:auto;background:var(--oak);box-shadow:inset 0 2px var(--stitch),inset 0 -3px #593524,0 0 0 2px var(--cut),0 4px 12px #14080840;max-width:94%}
.valley-belt button,#book.valleyPack [data-block]{position:relative;display:grid;place-items:center;padding:0;min-width:0;min-height:0;aspect-ratio:1;border:0;background:#48342d;box-shadow:inset 2px 2px #21181b,inset -2px -2px #c99265;color:#fffceb;touch-action:manipulation}
.valley-belt button{width:clamp(24px,8.6cqw,46px)}
.valley-belt button[aria-pressed=true],#book.valleyPack [data-block][aria-pressed=true]{background:#70533b;outline:3px solid var(--selected);outline-offset:-1px;z-index:1}
.valley-belt canvas,#book.valleyPack [data-block] canvas{image-rendering:pixelated;width:87%;height:87%}
.valley-belt small,#book.valleyPack [data-block] small{position:absolute;bottom:2px;right:4px;font:bold clamp(11px,1.2cqw,14px)/1 monospace;text-shadow:1px 2px #160f0f,-1px -1px #160f0f}
.valley-belt button:before,#book.valleyPack [data-slot]:before{content:attr(data-slot);position:absolute;top:3px;left:4px;color:#dfccae;font:11px monospace;text-shadow:1px 1px #281619}
.valley-belt output,.v-hint{position:absolute;left:50%;translate:-50% 0;text-align:center;color:white;text-shadow:1px 2px #211723,0 0 4px #130c12;pointer-events:none;width:max-content;max-width:96cqw}
.valley-belt output{bottom:calc(100% + 9px);font:bold 14px var(--mono)}
.v-hint{top:calc(100% + 10px);font:14px/1.3 var(--mono);background:#241413c4;padding:4px 9px}
.v-hint:empty{display:none}
#stage[data-place=valley] #bag span{display:inline}
#stage[data-place=valley] #bag{gap:6px}
#stage[data-place=valley] #playing:has(#conversation:not([hidden])) #toast{visibility:hidden}
#stage[data-place=valley] #playing #conversation{
 top:calc(var(--top) + 54px);bottom:calc(var(--low) + 100px)!important;
 align-content:start;pointer-events:none
}
#stage[data-place=valley] #conversation .answers{position:absolute;bottom:0}
#stage[data-place=valley] #bag:after{content:"E";border:1px solid #fff9;padding:1px 4px;font-size:12px}
#book.valleyPack{width:min(624px,calc(100% - 20px));border:4px solid var(--cut);background:#e6c18e;box-shadow:inset 0 0 0 3px #ffe2a9,inset 0 0 0 6px #a76739,0 7px 28px #1a11156b;padding:5px 23px 16px;color:#331f1d}
#book.valleyPack .bar{border:0;background:#613827;color:#ffefd0;margin:5px -13px 13px;padding:0 13px;font-size:13px}
#book.valleyPack .bar button{min-height:34px}
#book.valleyPack .worktop{display:flex;gap:14px;align-items:center;margin-bottom:10px}
#book.valleyPack .v-portrait{padding:4px;background:#774a32;box-shadow:inset 2px 2px #432718,inset -2px -2px #ffd89a}
#book.valleyPack .v-portrait canvas{display:block;width:69px;height:auto}
#book.valleyPack .v-store,#book.valleyPack .v-quick{display:grid;grid-template-columns:repeat(9,1fr);gap:3px}
#book.valleyPack #heading,#book.valleyPack h3{font:bold 17px/1.2 var(--mono);letter-spacing:0;margin:0}
#book.valleyPack #heading{font-size:21px}
#book.valleyPack .v-store+h3,#book.valleyPack .v-crafthead,#book.valleyPack .v-foot,#book.valleyPack .v-plan{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 0 6px}
#book.valleyPack .v-crafthead small,#book.valleyPack h3 small,#book.valleyPack .v-plan small,#book.valleyPack .v-foot span{font:13px/1.25 var(--mono);color:#553125}
#book.valleyPack .worktop output{font:14px/1.25 var(--mono);margin-top:3px}
#book.valleyPack .recipes{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#book.valleyPack .recipes button{position:relative;background:#efcf9f;box-shadow:inset 2px 2px #bc9169,inset -2px -2px #fff0b5;padding:4px 7px;gap:6px;font:13px/1.1 var(--mono);border:0}
#book.valleyPack .recipes button[aria-pressed=true]{background:#ffe6a3;box-shadow:inset 0 0 0 2px #633826}
#book.valleyPack .recipes button.ready:after{content:'';position:absolute;right:5px;top:5px;width:7px;height:7px;background:#37612d}
#book.valleyPack .recipes canvas{width:31px;height:31px;flex:none}
#book.valleyPack .v-plan{margin-top:6px;background:#ffdfa9;box-shadow:inset 2px 2px #bc9169;padding:10px;min-height:90px}
#book.valleyPack .v-plan strong{font:bold 15px var(--mono)}
#book.valleyPack .v-cost,#book.valleyPack .v-cost span{display:flex;align-items:center;gap:4px;font:13px/1.25 var(--mono);color:#205830}
#book.valleyPack .v-cost{flex-wrap:wrap;gap:0 9px;margin:3px 0}
#book.valleyPack .v-cost .missing{color:#8f2817}
#book.valleyPack .v-cost canvas{width:21px;height:21px}
#book.valleyPack .v-make,#book.valleyPack .v-foot button{background:#31583f;color:#fff4d5;box-shadow:inset 0 2px #698f5c,inset 0 -3px #153a2c;padding:8px 14px;font:bold 14px/1.3 var(--mono);min-height:39px}
#book.valleyPack .v-make:disabled{opacity:1;color:#faeacd;background:#846351;box-shadow:inset 0 2px #b08c64,inset 0 -3px #624333}
#book.valleyPack .v-foot{margin:9px 0 0}
#book.valleyPack .v-foot button{background:#653d2c;box-shadow:inset 0 2px #966448,inset 0 -3px #43251d}
#book.valleyPack .v-claim{font-size:12px;text-decoration:underline}
@media(hover:hover) and (pointer:fine){#book.valleyPack button:not(:disabled):hover,.valley-belt button:hover{filter:brightness(1.21)}}
#book.valleyPack .recipes button:focus-visible,#book.valleyPack .v-make:focus-visible{outline:2px solid #452718;outline-offset:1px}
#book.valleyPack button[data-block]:focus-visible,.valley-belt button:focus-visible{outline:2px dotted #fff8db;outline-offset:-5px}
#book.valleyPack .recipes button:active,#book.valleyPack .v-make:not(:disabled):active{box-shadow:inset 0 3px #32191470}
@media(pointer:coarse),(max-width:650px){
 .valley-belt{bottom:calc(var(--low) + 116px)}.valley-belt button{width:8.9cqw}
 .valley-belt output{bottom:calc(100% + 40px)}.v-hint{bottom:calc(100% + 8px);top:auto;font-size:12px}
 #stage[data-place=valley] #playing #conversation{top:calc(var(--top) + 80px);bottom:calc(var(--low) + 116px)!important}
 #stage[data-place=valley] #playing.choosing .valley-belt{visibility:hidden}
 #stage[data-place=valley] #conversation button{padding-inline:10px;font-size:17px}
 #stage[data-place=valley] #playing.choosing #radar{visibility:hidden}
 #stage[data-place=valley] #bag:after,#stage[data-place=valley] #where,.valley-belt button:before,#book.valleyPack [data-slot]:before{display:none}
}
@container(max-width:530px){
 #book.valleyPack{width:calc(100% - 12px);padding:5px 13px 13px;max-height:calc(100% - 8px)}
 #book.valleyPack .bar{margin:5px -3px 9px;padding-inline:9px}
 #book.valleyPack .worktop{gap:10px;margin-bottom:8px}
 #book.valleyPack .v-portrait canvas{width:55px}
 #book.valleyPack #heading{font-size:17px}
 #book.valleyPack .worktop output,#book.valleyPack .v-cost span{font-size:12px}
 #book.valleyPack .recipes{grid-template-columns:1fr 1fr;gap:4px}
 #book.valleyPack .v-store,#book.valleyPack .v-quick{gap:2px}
 #book.valleyPack .recipes button{font-size:12px;min-height:40px;padding:4px}
 #book.valleyPack .recipes canvas{width:25px;height:25px}
 #book.valleyPack .v-plan{padding:7px}
 #book.valleyPack .v-plan small,#book.valleyPack .v-foot span,#book.valleyPack h3 small{font-size:11px}
 #book.valleyPack .v-make,#book.valleyPack .v-foot button{padding:8px 10px;font-size:13px}
 #book.valleyPack [data-block] small{right:2px;bottom:1px;font-size:11px}
}
#stage[data-place=valley] #playing.choosing #thumbs :is([data-control=primary],[data-control=secondary]){visibility:hidden}
@container(max-width:355px) or ((max-height:500px) and (max-width:640px)){
 #stage[data-place=valley] #reply svg{display:none}
}
@container(max-width:355px){
 #stage[data-place=valley] #subtitles{font-size:16px;padding-inline:7px}
}
@container(max-height:500px){
 #stage[data-place=valley] #playing #conversation{top:calc(var(--top) + 48px);bottom:var(--low)!important}
 #stage[data-place=valley] #subtitles b{display:none}
 #stage[data-place=valley] #playing.choosing .valley-belt{visibility:hidden}
}
@media(max-height:450px){.valley-belt{bottom:17px;width:45%}.valley-belt button{width:10.5%}.v-hint{font-size:11px}.valley-belt output{display:none}}
`;
