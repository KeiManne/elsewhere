import city from './departures/city.webp';
import liner from './departures/liner.webp';
import valley from './departures/valley.webp';
import circuit from './departures/circuit.webp';
import {inspirations} from './arrival.js';
import {routes} from './post.js';

export const stills={city,liner,valley,circuit};
const order=['city','valley','circuit','liner'];

// The first choice sends the same player to the same job as the stamp book.
// Only stills are loaded here. The four worlds don't need to run in parallel.
export function departures($,api,go,focus,start){
 const panel=$('#departures'),row=$('#destinations'),resume=$('#stay');
 const ui=$('#ui'),world=$('#world'),copy=$('#mission-copy'),brief=copy.textContent;
 let first=false;
 const active=()=>!panel.hidden;
 function close(){
   if(!active())return;
   api.clear();panel.hidden=true;ui.inert=false;world.inert=false;
   api.root.classList.remove('choosing');
   focus()
 }
 function choose(dest){
   close();
   if(first)start(dest);
   else if(dest)go(dest)
 }
 function show(opening){
   first=opening;api.clear();
   if(!row.firstChild)for(const id of order){
     const q=routes.find(item=>item.id===id);
     const item=document.createElement('button');
     item.dataset.depart=id;
     item.innerHTML='<span class="print"><img alt="" draggable="false" src="'+stills[id]+'"><span class="source">Inspired by '+inspirations[id]+'</span></span>'+
       '<strong>'+q.title+' '+api.icons.out+'</strong><span class="errand">'+q.job+'</span>';
     item.onclick=()=>choose(id===api.root.dataset.place?null:id==='city'?'garage':id);
     row.appendChild(item)
   }
   const stamps=api.post.stamps;
   copy.textContent=first?brief:api.post.ready?api.post.intro():
     'Choose your next stop. Take all four stamps to Keith’s house for the coordinates, then fly to Alba.';
   for(const item of row.children){
     const have=stamps.includes(item.dataset.depart);
     item.classList.toggle('earned',have);
     item.querySelector('.errand').textContent=have?'Stamp collected':routes.find(q=>q.id===item.dataset.depart).job
   }
   resume.innerHTML=(first?'Start in the dunes':'Back to the game')+' '+api.icons.arrow;
   $('#desert-credit').hidden=!first;
   ui.inert=true;world.inert=true;panel.hidden=false;
   api.root.classList.add('choosing');
   panel.scrollTop=0;
   panel.focus({preventScroll:true})
 }
 panel.onkeydown=e=>{
   if(e.key==='Escape'){e.preventDefault();choose();return}
   if(e.key==='Tab'){
     // macOS can omit buttons from the browser's default tab order.
     const choices=[...row.children,resume],i=choices.indexOf(e.target);
     const next=e.shiftKey?(i<=0?choices.length-1:i-1):(i+1)%choices.length;
     e.preventDefault();choices[next].focus()
     return
   }
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   const step=row.firstChild.offsetTop!==row.children[2].offsetTop&&/Up|Down/.test(e.key)?2:1;
   const i=[...row.children].indexOf(e.target);
   const next=i<0?0:(i+(/Up|Left/.test(e.key)?-step:step)+4)%4;
   e.preventDefault();row.children[next].focus()
 };
 resume.onclick=()=>choose();
 return {active,show,close}
}
