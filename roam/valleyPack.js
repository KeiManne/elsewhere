import {B} from './seams.js';
import {worn,equipment,icon,instruction,categories,owns} from './provisions.js';
import {EXTRA,STOCK_LENGTH,isExtraBlock,isSupply,isValidBag,tileSlot,extraInstruction,allRecipes as recipes,matchAll as match,readyAny as canMake} from './valleyCraft.js';

// A stack lives in exactly one slot. The first nine slots are the hotbar.
const inventoryKey='km.valley.inventory.v2';
const craftedKey='km.vale.crafted.v1';
const craftableIds=new Set(recipes.map(r=>r.product));
export function restoreCrafted(api,pack){
 const seen=new Set();
 try{
   const saved=JSON.parse(api?.storage?.getItem?.(craftedKey)||'null');
   if(Array.isArray(saved))for(const id of saved)if(Number.isInteger(id)&&craftableIds.has(id))seen.add(id)
 }catch{}
 const source=pack||restorePack(api);
 if(source?.stock){
   for(const id of craftableIds)if(source.stock[id]>0)seen.add(id)
 }
 if(Array.isArray(source?.bags)){
   for(const bag of source.bags)for(const [id,n] of bag.loot||[])if(n>0&&craftableIds.has(id))seen.add(id)
 }
 try{if(api?.storage?.getItem?.('km.vale.planks')==='1')seen.add(2)}catch{}
 return [...seen].sort((a,b)=>a-b)
}
export function restorePack(api){
 const stock=Array(STOCK_LENGTH).fill(0),slots=Array(36).fill(0),pack={stock,slots,active:0,bags:[]};
 const counts=a=>Array.isArray(a)&&(a.length===16||a.length===B.bat+1||a.length===stock.length)&&a.every(i=>Number.isSafeInteger(i)&&i>=0);
 try{
   const data=JSON.parse(api.storage.getItem(inventoryKey));
   if(data&&counts(data.stock)&&Array.isArray(data.slots)&&(data.slots.length===18||data.slots.length===slots.length)){
     data.stock.forEach((n,b)=>{if(isSupply(b))stock[b]=n});
     if(Array.isArray(data.bags))pack.bags=data.bags.filter(isValidBag);
     if(Number.isInteger(data.active)&&data.active>=0&&data.active<9)pack.active=data.active;
     data.slots.forEach((b,i)=>{if(Number.isInteger(b)&&stock[b]&&!worn.includes(b)&&!slots.includes(b))slots[i]=b});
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
 for(let b=1;b<stock.length;b++)if(stock[b]&&!worn.includes(b)&&!slots.includes(b))slots[slots.indexOf(0)]=b;
 return pack
}
const guide=(b,touch)=>extraInstruction(b,touch)||instruction(b,touch);
export function workshop(api,atlas,name,hold){
 const state=restorePack(api),{stock,slots}=state,tool=13;
 const crafted=new Set(restoreCrafted(api,state));
 if(crafted.size&&!api.storage.getItem(craftedKey)){
   try{api.storage.setItem(craftedKey,JSON.stringify([...crafted].sort((a,b)=>a-b)))}catch{}
 }
 const belt=document.createElement('div');
 belt.className='valley-belt';
 belt.innerHTML='<style>'+style+'</style><output></output><div class="v-hint"></div>';
 api.hud.appendChild(belt);
 function swatch(b){
   const tile=document.createElement('canvas');tile.width=tile.height=40;
   const g=tile.getContext('2d');g.imageSmoothingEnabled=false;
   if(b>=28&&!isExtraBlock(b)){icon(g,b);return tile}
   if(b===tool){
     g.translate(19,20);g.rotate(.72);
     const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
     box('#3d211a',-4,-14,8,33);box('#ce8248',-2,-14,4,30);
     box('#302928',-14,-13,28,8);box('#e48429',-14,-11,28,5);box('#ffe894',-12,-12,24,3);
     box('#ffe89d',-18,-9,5,5);box('#ffe89d',13,-9,5,5);box('#902c21',-3,-10,6,6);
     return tile
   }
   const tex=tileSlot(b);
   function face(a,c,d,e,x,y,shade,kind=tex){
     g.setTransform(a,c,d,e,x,y);
     g.drawImage(atlas,kind*16,0,16,16,0,0,16,16);
     if(shade){g.fillStyle='rgba(31,13,12,'+shade+')';g.fillRect(0,0,16,16)}
   }
   const side=b===1?13:tex;
   face(1,.5,0,1.23,4,10,.15,side);face(1,-.5,0,1.23,20,18,.38,side);
   face(1,.5,-1,.5,20,2,0,tex);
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
   if(worn.includes(b)){stock[b]=1;return}
   stock[b]+=count;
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
   if(!stock[b]&&slots.includes(b))slots[slots.indexOf(b)]=0
 }
 function earn(b,equip=false,n=1){add(b,n,equip);save()}
 function spend(){take(slots[state.active],1);save()}
 function consume(b){
   if(!stock[b])return false;
   take(b,1);save();return true
 }
 function drop(p){
   const loot=[];
   for(let b=1;b<stock.length;b++)if(stock[b]&&!worn.includes(b)){
     loot.push([b,stock[b]]);take(b,stock[b])
   }
   if(!loot.length)return;
   const bag={x:p.x,y:p.y,z:p.z,loot};
   state.bags.push(bag);save();return bag
 }
 function retrieve(bag){
   const i=state.bags.indexOf(bag);
   if(i<0)return;
   for(const [b,n] of bag.loot)add(b,n,false);
   state.bags.splice(i,1);save()
 }
 function trade(b,product,flag){
   if(!stock[b]||api.storage.getItem(flag))return false;
   take(b,1);
   if(product)add(product,1,false);
   save();api.storage.setItem(flag,'1');
   return true
 }
 function inventory(host,close){
   const touch=api.mobile();
   host.innerHTML='<section class="v-pack"><div class="worktop"><div class="v-portrait"><canvas width="78" height="78"></canvas></div>'+
     '<div><h2 id="heading">Inventory</h2><output aria-live="polite"></output></div></div>'+
     '<div class="v-store"></div><h3>Hotbar <small>'+(touch?'Tap a stack to move it':'Scroll or press 1 to 9')+'</small></h3><div class="v-quick"></div>'+
     '<div class="v-worn"></div></section>'+
     '<section class="v-work"><div class="v-crafthead"><h3>Crafting</h3><small></small></div><nav class="v-kinds"></nav><div class="recipes"></div>'+
     '<div class="v-plan"><div class="v-form"><div class="v-grid"></div><button type="button">Clear</button></div>'+
     '<div class="v-parts"><strong></strong><div class="v-cost"></div><small></small><button class="v-make">Craft</button></div></div></section>'+
     '<div class="v-foot"><span></span><button>Resume</button></div>';
   const find=s=>host.querySelector(s),preview=find('.v-portrait canvas'),output=find('output');
   const make=find('.v-make'),recipeList=find('.recipes');
   const ready=r=>canMake(stock,r);
   let chosen=recipes.find(ready)||recipes[0],moving=-1,group=chosen.category;
   const grid=Array(9).fill(0);
   function fill(r){
     grid.fill(0);chosen=r;
     if(r)r.pattern.forEach((b,i)=>grid[i]=b)
   }
   fill(chosen);
   function place(i){
     const id=slots[moving];
     if(id&&grid.filter(b=>b===id).length-(grid[i]===id?1:0)<stock[id]){
       grid[i]=id;
       if(grid.filter(b=>b===id).length===stock[id])moving=-1
     }else if(!id)grid[i]=0;
     else return refresh('You need another '+name(id).toLowerCase()+'.');
     chosen=match(grid);
     if(chosen)group=chosen.category;
     refresh();api.foley('timber',.26)
   }
   const matrix=grid.map((_,i)=>{
     const el=document.createElement('button');
     el.onclick=()=>place(i);
     el.ondragover=e=>{if(moving>=0)e.preventDefault()};
     el.ondrop=e=>{e.preventDefault();place(i);moving=-1};
     find('.v-grid').append(el);return el
   });
   find('.v-form>button').onclick=()=>{moving=-1;fill(null);refresh('Select an item and put it on the grid, or choose a recipe.')};
   const tabs=categories.map((title,i)=>{
     const tab=document.createElement('button');tab.textContent=title;
     tab.onclick=()=>{
       group=i;moving=-1;
       fill(recipes.find(r=>r.category===i&&ready(r))||recipes.find(r=>r.category===i));refresh()
     };
     find('.v-kinds').append(tab);return tab
   });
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
       if(i!==moving){swap(moving,i);api.foley('timber',.29)}
       moving=-1;save();refresh()
     }else if(b){
       if(i<9)choose(i);
       moving=i;refresh(name(b)+' × '+stock[b]+'. Choose a slot or add it to the grid.')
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
     button.onclick=()=>{
       if(chosen!==r)api.foley('switch');
       moving=-1;fill(r);refresh();
       find('.v-plan').scrollIntoView({block:'nearest'})
     };
     recipeList.append(button);return button
   });
   function refresh(message){
     const b=slots[state.active],empty=!slots.some(Boolean);
     output.textContent=message||(empty?(touch?'Aim at the path and hold Break. Walk up to collect the block.':'Aim at the path and hold X. Walk up to collect the block.'):b?name(b)+' × '+stock[b]+'. '+guide(b,touch):'Pick a stack and choose a hotbar slot.');
     portrait(preview,stock[tool]||stock[B.drill]);
     const kit=find('.v-worn');
     kit.replaceChildren();
     for(const id of worn){
       if(!stock[id]||id===13&&stock[B.drill])continue;
       const label=document.createElement('span');label.textContent=name(id);label.title=equipment[id];
       label.prepend(swatch(id));kit.append(label)
     }
     tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===group));
     matrix.forEach((el,i)=>{
       const id=grid[i];
       el.replaceChildren();
       el.classList.toggle('missing',stock[id]<grid.slice(0,i+1).filter(b=>b===id).length&&!!id);
       if(id)el.append(swatch(id));
       el.setAttribute('aria-label','Bench '+(i+1)+', '+(id?name(id):'empty'))
     });
     buttons.forEach((el,i)=>{tile(el,i,i===(moving>=0?moving:state.active));el.draggable=!!slots[i]});
     cards.forEach((el,i)=>{
       el.hidden=group!==recipes[i].category;
       el.setAttribute('aria-pressed',chosen===recipes[i]);
       el.classList.toggle('ready',ready(recipes[i]))
     });
     find('.v-crafthead small').textContent=recipes.filter(ready).length+' ready';
     find('.v-foot span').textContent=touch?'Select a recipe or add items to the grid.':'Choose a recipe or drag items onto the grid. E to return.';
     make.disabled=!ready(chosen);
     const have=chosen&&owns(stock,chosen.product);
     make.textContent=have?'Equipped':'Craft';
     const cost=find('.v-cost');cost.replaceChildren();
     if(!chosen){
       find('.v-plan strong').textContent=grid.some(Boolean)?'No match yet':'Craft by hand';
       find('.v-plan small').textContent='The order is up to you. Tap an ingredient to remove it.';
       return
     }
     find('.v-plan strong').textContent=name(chosen.product)+(chosen.count>1?' × '+chosen.count:'');
     for(const [id,n] of chosen.cost){
       const item=document.createElement('span');item.classList.toggle('missing',stock[id]<n);
       item.textContent=name(id)+' '+stock[id]+'/'+n;
       cost.append(item)
     }
     find('.v-plan small').textContent=have||ready(chosen)?guide(chosen.product,touch):chosen.needsBench&&!stock[B.bench]?'First make a workbench under Smith.':chosen.tip;
   }
   make.onclick=()=>{
     if(!ready(chosen))return;
     for(const [b,n] of chosen.cost)take(b,n);
     add(chosen.product,chosen.count,true);moving=-1;save();
     if(chosen.product===2)api.storage.setItem('km.vale.planks','1');
     if(craftableIds.has(chosen.product)){
       crafted.add(chosen.product);
       const list=[...crafted].sort((a,b)=>a-b);
       try{api.storage.setItem(craftedKey,JSON.stringify(list))}catch{}
       api.passport?.submit('vale_craft',list.length,{product:chosen.product,hasCrystalGear:Boolean(stock[B.drill]||stock[B.fang])})
     }
     api.foley(chosen.product===tool||chosen.product===15?'ratchet':chosen.product===6?'glass':chosen.product===EXTRA.lantern?'paper':chosen.product===EXTRA.chime?'deskBell':chosen.product===3?'rock':'timber',.82);
     const b=chosen.product;
     refresh(worn.includes(b)?name(b)+' equipped. '+guide(b,touch):name(b)+' × '+chosen.count+' in slot '+(state.active+1)+'. '+guide(b,touch))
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
 return {belt,label,hint,inventory,get selected(){return slots[state.active]},draw,earn,spend,choose,has:b=>stock[b]>0,amount:b=>stock[b],trade,consume,drop,retrieve,bags:state.bags,swatch,get active(){return state.active},get pick(){return stock[B.drill]?4:stock[tool]?2:1},get empty(){return !slots.some(Boolean)},get canCraft(){return recipes.some(r=>canMake(stock,r))},get crafted(){return [...crafted].sort((a,b)=>a-b)}}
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
#book.valleyPack{width:min(974px,calc(100% - 20px));border:4px solid var(--cut);background:#e6c18e;box-shadow:inset 0 0 0 3px #ffe2a9,inset 0 0 0 6px #a76739,0 7px 28px #1a11156b;padding:5px 23px 16px;color:#331f1d}
#book.valleyPack .bar{border:0;background:#613827;color:#ffefd0;margin:5px -13px 13px;padding:0 13px;font-size:13px}
#book.valleyPack .bar button{min-height:34px}
#book.valleyPack #inside{display:grid;gap:0 24px;grid-template-columns:1.12fr 1fr}
#book.valleyPack section{min-width:0}
#book.valleyPack .v-work{border-left:2px solid #ba824d;padding-left:20px}
#book.valleyPack .v-claim,#book.valleyPack .v-foot{grid-column:1/-1}
#book.valleyPack .worktop{display:flex;gap:14px;align-items:center;margin-bottom:10px}
#book.valleyPack .v-portrait{padding:4px;background:#774a32;box-shadow:inset 2px 2px #432718,inset -2px -2px #ffd89a}
#book.valleyPack .v-portrait canvas{display:block;width:69px;height:auto}
#book.valleyPack .v-store,#book.valleyPack .v-quick{display:grid;grid-template-columns:repeat(9,1fr);gap:3px}
#book.valleyPack #heading,#book.valleyPack h3{font:bold 17px/1.2 var(--mono);letter-spacing:0;margin:0}
#book.valleyPack #heading{font-size:21px}
#book.valleyPack .v-store+h3,#book.valleyPack .v-crafthead,#book.valleyPack .v-foot,#book.valleyPack .v-plan{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 0 6px}
#book.valleyPack .v-crafthead small,#book.valleyPack h3 small,#book.valleyPack .v-plan small,#book.valleyPack .v-foot span{font:13px/1.25 var(--mono);color:#553125}
#book.valleyPack .worktop output{font:14px/1.25 var(--mono);margin-top:3px}
#book.valleyPack .v-kinds{display:flex;align-items:stretch;gap:3px;margin:6px 0}
#book.valleyPack .v-kinds button,#book.valleyPack .v-form>button{font:bold 13px var(--mono);background:#c3925b;color:#422716;min-height:34px;flex:1;padding-inline:4px}
#book.valleyPack .v-kinds [aria-pressed=true]{background:#643a23;color:#ffeed4;box-shadow:inset 0 -3px #3c261f}
#book.valleyPack .v-worn{display:flex;flex-wrap:wrap;gap:0 10px;font:13px var(--mono);margin-top:6px}
#book.valleyPack .v-worn span{display:flex;gap:4px;align-items:center}
#book.valleyPack .v-worn canvas{width:24px;height:24px}
#book.valleyPack .v-crafthead{margin-top:0}
#book.valleyPack .recipes{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#book.valleyPack .recipes [hidden]{display:none}
#book.valleyPack .recipes button{position:relative;background:#efcf9f;box-shadow:inset 2px 2px #bc9169,inset -2px -2px #fff0b5;padding:4px 7px;gap:6px;font:13px/1.1 var(--mono);border:0}
#book.valleyPack .recipes button[aria-pressed=true]{background:#ffe6a3;box-shadow:inset 0 0 0 2px #633826}
#book.valleyPack .recipes button.ready:after{content:'';position:absolute;right:5px;top:5px;width:7px;height:7px;background:#37612d}
#book.valleyPack .recipes canvas{width:31px;height:31px;flex:none}
#book.valleyPack .v-plan{margin:8px 0 0;align-items:start;background:#ffdfa9;box-shadow:inset 2px 2px #bc9169;padding:11px;gap:15px}
#book.valleyPack .v-form{flex:0 0 min(39%,132px)}
#book.valleyPack .v-parts{flex:1}
#book.valleyPack .v-parts small{display:block}
#book.valleyPack .v-make{margin-top:6px;width:100%}
#book.valleyPack .v-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}
#book.valleyPack .v-grid button{background:#4d3831;padding:1px;min-width:0;aspect-ratio:1;box-shadow:inset 2px 2px #251919,inset -1px -1px #b89162}
#book.valleyPack .v-grid .missing{background:#87513b}
#book.valleyPack .v-grid .missing canvas{opacity:.63}
#book.valleyPack .v-grid canvas{width:100%;height:auto;image-rendering:pixelated}
#book.valleyPack .v-form>button{width:100%;margin-top:4px;min-height:31px}
#book.valleyPack .v-plan strong{font:bold 15px var(--mono)}
#book.valleyPack .v-cost,#book.valleyPack .v-cost span{display:flex;align-items:center;gap:4px;font:13px/1.25 var(--mono);color:#205830}
#book.valleyPack .v-cost{flex-wrap:wrap;gap:0 9px;margin:3px 0}
#book.valleyPack .v-cost .missing{color:#8f2817}
#book.valleyPack .v-cost span{flex-basis:100%}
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
 .valley-belt{bottom:calc(var(--low) + 116px);max-width:calc(100% - 12px);gap:2px;padding:4px}
 .valley-belt button{width:clamp(28px,9.6cqw,46px);aspect-ratio:auto;min-height:44px;height:clamp(44px,9.6cqw,46px)}
 .valley-belt canvas{width:84%;height:auto;aspect-ratio:1}
 .valley-belt output{bottom:calc(100% + 40px)}.v-hint{bottom:calc(100% + 8px);top:auto;font-size:12px}
 #stage[data-place=valley] #playing #conversation{top:calc(var(--top) + 80px);bottom:calc(var(--low) + 116px)!important}
 #stage[data-place=valley] #playing.choosing .valley-belt{visibility:hidden}
 #stage[data-place=valley] #conversation button{padding-inline:10px;font-size:17px}
 #stage[data-place=valley] #playing.choosing #radar{visibility:hidden}
 #stage[data-place=valley] #bag:after,#stage[data-place=valley] #where,.valley-belt button:before,#book.valleyPack [data-slot]:before{display:none}
}
@container(max-width:858px) and (min-width:681px){
 #book.valleyPack #inside{gap:0 12px;grid-template-columns:1fr 1fr}
 #book.valleyPack .v-work{padding-left:12px}
 #book.valleyPack .v-plan{gap:8px}
 #book.valleyPack .recipes button{font-size:12px}
 #book.valleyPack .recipes canvas{width:24px;height:24px}
}
@container(max-width:680px){
 #book.valleyPack #inside{display:block;max-width:470px;margin:auto}
 #book.valleyPack .v-work{margin-top:9px;border:0;padding:0}
 #book.valleyPack .v-work .v-plan{gap:10px}
 #book.valleyPack .v-portrait{flex:none}
 #book.valleyPack .v-grid button{min-height:0}
 #book.valleyPack .v-parts .v-make{min-height:36px}
 #book.valleyPack .v-foot{margin-top:6px}
 #book.valleyPack .v-cost span{font-size:11px}
 #book.valleyPack .v-worn{font-size:11px}
 #book.valleyPack .v-store+h3{margin-top:8px}
 #book.valleyPack .v-crafthead h3{font-size:16px}
 #book.valleyPack .v-form{flex-basis:35%}
 #book.valleyPack .v-kinds{margin-top:4px}
 #book.valleyPack{width:calc(100% - 12px);padding:5px 13px 13px;max-height:calc(100% - 8px)}
 #book.valleyPack .bar{margin:5px -3px 9px;padding-inline:9px}
 #book.valleyPack .worktop{gap:10px;margin-bottom:8px}
 #book.valleyPack .v-portrait canvas{width:49px}
 #book.valleyPack #heading{font-size:17px}
 #book.valleyPack .worktop output,#book.valleyPack .v-cost span{font-size:12px}
 #book.valleyPack .recipes{grid-template-columns:1fr 1fr;gap:4px}
 #book.valleyPack .v-store,#book.valleyPack .v-quick{gap:2px}
 #book.valleyPack .recipes button{font-size:12px;min-height:40px;padding:4px;gap:4px}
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
 #book.valleyPack .bar{position:sticky;top:-5px;z-index:4}
 #stage[data-place=valley] #playing #conversation{top:calc(var(--top) + 48px);bottom:var(--low)!important}
 #stage[data-place=valley] #subtitles b{display:none}
 #stage[data-place=valley] #playing.choosing .valley-belt{visibility:hidden}
}
@container(min-width:548px) and (max-height:500px){
 #book.valleyPack{padding:4px 12px 10px;max-height:calc(100% - 6px)}
 #book.valleyPack #inside{max-width:none;display:grid;grid-template-columns:1fr 1fr;gap:0 11px}
 #book.valleyPack #inside>*{min-width:0}
 #book.valleyPack .v-pack{align-self:start}
 #book.valleyPack .v-work{padding:0 0 0 10px;margin:0;border-left:1px solid #956944}
 #book.valleyPack .bar{margin:5px -3px 8px;top:-4px}
 #book.valleyPack .v-plan{padding:6px;gap:7px}
 #book.valleyPack .v-form{min-width:0;flex:0 0 36%}
 #book.valleyPack .worktop{gap:7px;margin-bottom:7px}
 #book.valleyPack .v-portrait canvas{width:45px}
 #book.valleyPack .v-kinds button{min-width:0;padding:3px 4px;font-size:12px}
 #book.valleyPack .v-kinds{gap:3px}
 #book.valleyPack .v-plan strong,#book.valleyPack .worktop output{font-size:12px}
 #book.valleyPack .recipes button{padding:3px 4px;gap:4px;font-size:12px;min-height:35px}
 #book.valleyPack .recipes canvas{width:22px;height:22px}
 #book.valleyPack .v-foot{margin-top:5px}
 #book.valleyPack .v-foot span{font-size:11px}
 #book.valleyPack .v-foot button{white-space:nowrap}
}
@media(max-height:450px){.valley-belt{bottom:17px;width:45%}.valley-belt button{width:10.5%;min-height:36px;height:auto;aspect-ratio:1}.valley-belt canvas{width:87%;height:87%}.v-hint{font-size:11px}.valley-belt output{display:none}}
`;
