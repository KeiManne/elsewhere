import {melbourneStops} from './melbourneStops.js';

// Schematic spacing keeps platform, station and square separate at thumb size.
// Rows run north to south. Each point is also the centre of its button's ring.
const rows=[
 ['queue',80,true],['avenue',80,true],['gate',42,true],['town',42],
 ['station',42,true,'Flinders St Station'],['square',56],
 ['tram',42,true],['bridge',42],['terrace',28],['southbank',14]
];
// Fed Square sits across the street from the tram. Sharing that row
// preserves 44px targets even with the whole route on a small phone.
const trail=rows.map(([id,x,left,label],i)=>({
 p:melbourneStops.find(s=>s.id===id),x,y:(i+.5-(i>5?1:0))*100/9,left,label
}));
const line=trail.filter(({p})=>p.id!=='square').map(({x,y})=>x*4+','+y*4.6).join(' ');

// City blocks, the railway and the bend in the Yarra are registration marks for
// the route, independent of the live 3D district and the small navigation radar.
const plan=`<svg aria-hidden="true" viewBox="0 0 400 460" preserveAspectRatio="none">
 <defs>
  <pattern id="city-blocks" width="62" height="87" patternUnits="userSpaceOnUse" patternTransform="translate(13 31) rotate(-13)">
   <path fill="#e5d8bf" d="M2 3h57v35H2zM2 41h28v43H2zM32 41h27v43H32z"/>
   <path stroke="#d9c8ad" fill="none" d="M6 16h40v17M56 64H36M18 45v30H4M55 5v15"/>
  </pattern>
  <path id="river-bank" d="M-20 334 Q55 306 122 332 T271 356 Q351 347 418 301"/>
 </defs>
 <rect width="400" height="460" fill="url(#city-blocks)"/>
 <g stroke="#f9f1df" stroke-width="5" fill="#c4cba8">
  <path d="M-4 165l58-13 7 31-26 24-36 5ZM282 460l-12-69q86-5 148-51v124zM381 184l26-6v92l-59 14-9-38 51-13zM0 21L70 5 80 50 0 69Z"/>
  <path fill="none" d="M-5 128L405 33M-2 244L402 151M-5 262L406 167M105-4l70 307M243-4l80 344M-5 414l156-37"/>
 </g>
 <g fill="none" stroke="#ad9a7e" stroke-width="2">
  <path d="M-8 283C106 248 199 288 268 311S365 304 419 282"/>
  <path d="M-8 289C106 254 199 294 268 317S365 310 419 288"/>
  <path stroke-dasharray="1 5" stroke-width="10" d="M-8 286C106 251 199 291 268 314S365 307 419 285"/>
  <use href="#river-bank" stroke="#f8f0df" stroke-width="43"/>
  <use href="#river-bank" stroke="#91bdbe" stroke-width="33"/>
  <use href="#river-bank" stroke="#bed8d1" stroke-dasharray="12 7"/>
  <path stroke-width="13" d="M53 293l6 56m95-44 26 85m149-73 16 45"/>
  <path stroke="#f9f1df" stroke-width="10" d="M53 292l6 58m95-46 26 87m149-75 16 47"/>
 </g>
 <path stroke="#fcf7ea" stroke-width="8" d="M168 281H224"/>
 <path stroke="currentColor" stroke-width="3.5" stroke-dasharray="4 4" d="M168 281H224"/>
 <polyline points="${line}" stroke="#fcf7ea" stroke-width="9" stroke-linejoin="round" fill="none"/>
 <polyline points="${line}" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round" fill="none"/>
 </svg>`;

// Fold the line back on itself on short, wide screens. Both rows have the
// same five columns and share the same labelled controls with the tall map.
const folded=`<svg aria-hidden="true" viewBox="0 0 1000 210" preserveAspectRatio="none">
 <rect width="1000" height="210" fill="url(#city-blocks)"/>
 <path fill="#c4cba8" stroke="#fbf4e5" stroke-width="5" d="M0 125l47 17-22 68H0zM657 0l42 60 59-15-11-45zM976 210l24-71 8 83z"/>
 <g fill="none">
  <path stroke="#f8f0df" stroke-width="6" d="M0 119L504 2M510 95L1000 13M0 208L296 98M573-10l48 220"/>
  <path d="M-18 96C156 82 312 66 408 120Q464 144 500 145C565 148 586 177 608 231" stroke="#f7efdd" stroke-width="40"/>
  <path d="M-18 96C156 82 312 66 408 120Q464 144 500 145C565 148 586 177 608 231" stroke="#91bdbe" stroke-width="29"/>
  <path d="M499 116l2 58" stroke="#ad9a7e" stroke-width="23"/>
  <path d="M499 115l2 60" stroke="#fcf7ea" stroke-width="18"/>
  <path d="M95 144.9H900a39.9 39.9 0 0 0 0-79.8H95" stroke="#fcf7ea" stroke-width="10"/>
  <path d="M95 144.9H900a39.9 39.9 0 0 0 0-79.8H95" stroke="currentColor" stroke-width="5"/>
 </g>
 </svg>`;

export function melbournePlan(map,add){
 map.innerHTML=plan+folded+`<span class="river" aria-hidden="true">Yarra</span>
  <span class="north" aria-hidden="true">N<svg viewBox="0 0 16 20"><path fill="currentColor" d="M8 0 0 20l8-5 8 5Z"/></svg></span>
  <span class="street" aria-hidden="true">Swanston St</span>`;
 for(const [i,{p,x,y,left,label}] of trail.entries()){
   const b=add(p);
   b.classList.add(left?'west':'east');
   b.style.setProperty('--street',x+'%');b.style.setProperty('--row',y+'%');
   b.style.setProperty('--column',10+20*Math.min(i,9-i)+'%');
   const short={queue:'Sin Nombre',avenue:'Celestial Ave',station:'Flinders St'}[p.id];
   b.innerHTML=short?'<span class="long-name">'+(label||p.name)+'</span><span class="short-name">'+short+'</span>':'<span>'+(label||p.name)+'</span>'
 }
}
