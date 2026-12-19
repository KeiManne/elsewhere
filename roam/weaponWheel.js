import {places} from './places.js';
// All three streets share one wheel for quick swaps. The travel pack stays on I and B.
export const slots=['none','glock','ak','shotgun','bat'];
const names=['Unarmed','Glock','AK-47','Shotgun','Baseball bat'];

// Screen-printed miniatures for the street HUD, including its narrow phone view.
const art=[
 '<path d="M39 16Q39 12 44 12H48V27H51V9Q52 5 56 5H60V26H63V7Q65 4 70 6L72 9V27H75V12Q84 10 84 19V33L76 47V55H47V48L36 37V23L41 20L59 22L64 30L57 34L49 30L48 34L54 39L48 47L48 42L43 37L41 41L49 48H73L79 34L66 36L62 20L39 18Z"/>',
 '<path d="M26 9H33V6H39V9H88V6H93V10H96V23H74L71 27H67L64 35H49L44 52H25L24 48L32 26L23 21Z"/><path fill="var(--shade)" d="M29 11H94V15H29ZM53 25H64L61 32H51ZM35 29H46L40 47H29Z"/><path fill="var(--trim)" d="M32 17H46V21H32Z"/>',
 '<path d="M4 25L29 18H43V14L72 13L76 16H90L93 12H96V16H112V20H97V24H78L73 28H69Q70 38 82 44L74 51Q59 43 58 30H48L46 42L36 41L39 29H27L5 38Z"/><path fill="var(--wood)" d="M6 26L28 20H34L31 27H26L6 35ZM74 18H93V23H74ZM41 31H45L44 40H38Z"/><path fill="var(--shade)" d="M38 18H69V21H38ZM62 30H66Q68 39 77 44L74 47Q64 41 62 30Z"/>',
 '<path d="M3 29L22 21H36L40 17H112V14H116V23H99V29H63V25H51L45 30H33L26 35L23 32L5 41Z"/><path fill="var(--wood)" d="M6 30L24 23H35L31 29H22L6 37ZM65 22H94V27H65Z"/><path fill="var(--shade)" d="M42 20H60V23H42ZM95 24H99V27H95Z"/>',
 '<g transform="rotate(-18 60 30)"><path d="M6 29H12V31L43 30Q61 29 78 25L107 23Q115 23 115 31Q115 39 107 39L79 37Q54 34 42 34L12 35V37H6Z"/><path fill="var(--wood)" d="M48 32L83 26L108 25Q113 25 113 31L84 33Z"/><path fill="var(--trim)" d="M30 29H35V36H30ZM82 25H86V37H82Z"/></g>'
];
const icon=i=>'<svg viewBox="0 0 120 60" fill="currentColor" aria-hidden="true">'+art[i]+'</svg>';
export function weaponHud(button,kit,stowed=false){
 button.hidden=!kit;
 if(!kit)return;
 if(button.hasAttribute('data-stowed')!==stowed)button.toggleAttribute('data-stowed',stowed);
 const i=slots.indexOf(kit.id);
 if(button.dataset.equipped!==kit.id){
   button.dataset.equipped=kit.id;
   button.innerHTML=(i?icon(i):'<i></i>')+'<span>'+(i?names[i]:'Weapons')+'</span><kbd>Tab</kbd>';
   button.setAttribute('aria-label','Weapon wheel. '+names[i]+' (Tab)')
 }
 if(button.dataset.uses!==String(kit.uses)){
   button.dataset.uses=kit.uses
 }
}

export function openWheel(kit,page,inside,close,api,held,stowed=false,place='city'){
 const current=slots.indexOf(kit.id);
 page(places[place].name,'<h2 id="heading">Weapons</h2><div class="dial">'+slots.map((id,i)=>
   '<button data-weapon="'+id+'" aria-pressed="'+(i===current)+'" aria-label="'+names[i]+'" style="--turn:'+((i-1)*90)+'deg">'+
   '<span>'+icon(i)+'<b>'+names[i]+'</b><kbd>'+i+'</kbd></span></button>'
 ).join('')+'</div><p>'+(stowed?'Your choice is ready on the street.':'Pick one or press a number. Esc to cancel.')+'</p>','armory');
 const book=inside.closest('dialog'),buttons=[...inside.querySelectorAll('[data-weapon]')];
 let selected=current,moved=false;
 function highlight(i){
   buttons[selected].classList.remove('chosen');
   if(selected!==i)api.foley('switch');
   buttons[i].classList.add('chosen');selected=i;
   buttons[i].focus({preventScroll:true})
 }
 function commit(i){
   if(!book.open||!inside.contains(buttons[i]))return;
   kit.pick(slots[i]);close()
 }
 highlight(current);
 buttons.forEach((b,i)=>{
   b.onpointermove=e=>{if(e.pointerType==='mouse'){moved=true;highlight(i)}};
   b.onclick=()=>commit(i)
 });
 book.onkeydown=e=>{
   const k=e.code||e.key,arrow=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(k);
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   // A held key repeats on the newly focused button before keyup.
   if(k==='Tab'&&e.repeat){e.preventDefault();e.stopPropagation();return}
   if(arrow>=0){moved=true;highlight(arrow+1)}
   else if(/^Digit[0-4]$/.test(k))commit(Number(k.at(-1)));
   else if(k==='Enter'||k==='Space')commit(selected);
   else if(k==='Tab'||k==='Escape')close();
   else return;
   e.preventDefault();e.stopPropagation()
 };
 // A quick tap leaves the wheel open. A held Tab selects on release.
 if(held){
   const start=performance.now();
   book.onkeyup=e=>{
     if((e.code||e.key)!=='Tab')return;
     book.onkeyup=null;
     if(moved&&performance.now()-start>155)commit(selected)
   }
 }
}
