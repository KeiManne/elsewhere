import {chartImage} from './portable.js';
import image from './surfaces/sol.webp';
import lunar from './surfaces/lroc_1k.jpg';
import {neighbours,earth,sun,courseNote} from './ephemeris.js';

// A route card and survey log share the same selection. The default
// destination is Earth, so the first jump takes one confirmation.
const atlas=[
 [13,512,1280,62],[11,0,1024,23],[12,512,1024,34],[4,0,0,39],[5,0,0,19],
 [6,1024,512,30],[7,0,512,58],[8,1024,1024,46],[9,1536,1024,38],[10,0,1280,36]
];
export function starChart(api,course,select){
 const first=course>=earth?course:earth;
 const count=neighbours.filter(b=>api.has('sol-'+b.key)).length;
 const root=api.openPanel('Star chart',`<div class="solar-head"><h2 id="heading">Solar system</h2><span>${count} / 10 surveyed</span></div>
 <div class="planet-grid">
 ${atlas.map(([i,x,y,size])=>{
    const b=neighbours[i-earth],q=y<1024?512:256;
    return `<button data-orbit="${i}" style="--diameter:${size}px;--u:${100*(x+q/2)/(2048-q)}%;--v:${100*y/(1536-q)}%;--sheet:${2048/q*100}% ${1536/q*100}%">
     <i></i><span>${b.name}${api.has('sol-'+b.key)?' <em aria-label="Surveyed">✓</em>':''}</span></button>`
 }).join('')}</div>
 <div class="solar-leg"><div><small></small><p aria-live="polite"></p></div><button class="plot"></button></div>
 <div class="home-leg"><span>Local flights</span>${['Arrakis','Alba','Vesper','Death Star'].map((label,i)=>`<button data-local="${[2,0,1,3][i]}">${label}</button>`).join('')}</div>`,'orrery');
 const route=root.querySelector('.solar-leg'),plot=root.querySelector('.plot'),nodes=[...root.querySelectorAll('[data-orbit]')];
 const dialog=root.closest('dialog');
 root.querySelector('.planet-grid').style.setProperty('--surface','url("'+chartImage(dialog,image)+'")');
 root.querySelector('[data-orbit="5"] i').style.backgroundImage='url("'+chartImage(dialog,lunar)+'")';
 const choose=i=>{api.closePanel();select(i)};
 function point(i){
   for(const node of nodes)node.setAttribute('aria-pressed',String(+node.dataset.orbit===i));
   const b=neighbours[i-earth];
   route.querySelector('small').textContent=(api.has('sol-'+b.key)?'Survey log':i===sun?'Heat warning':b.ground?'Surface landing':i===earth?'Two landing sites':'Orbital survey')+'  /  '+b.name;
   route.querySelector('p').textContent=courseNote(b,api);
   plot.innerHTML=(course===i?'Resume':course<earth?'Jump to ':'Fly to ')+(course===i?'':b.name)+api.icons.arrow;
   plot.onclick=()=>choose(i)
 }
 for(const node of nodes)node.onclick=()=>point(+node.dataset.orbit);
 for(const node of root.querySelectorAll('[data-local]'))node.onclick=()=>choose(+node.dataset.local);
 point(first)
}
export function earthPorts(api,land){
 const root=api.openPanel('Earth orbit',`<h2 id="heading">Where to land?</h2>
 <p>Take off again from either city to return to orbit.</p><div class="earth-ports">
 <button data-site="melbourne">Melbourne<small>Yarra River</small>${api.icons.arrow}</button>
 <button data-site="nyc">Times Square<small>Seventh Avenue</small>${api.icons.arrow}</button></div>`,'orrery');
 for(const el of root.querySelectorAll('[data-site]'))el.onclick=()=>{api.closePanel();land(el.dataset.site)}
}
