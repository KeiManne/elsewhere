import {places} from './places.js';
import {ALBA_POSTSCRIPT} from './keepsakes.js';
// A stamp records a first interaction. The longer jobs are for anyone who stays.
export const routes=[
 {id:'liner',keys:['liner-blade','liner-pin','liner-swing','liner-amber'],title:places.liner.name,ink:'#194f66',art:'blade',job:'Pick up the blue saber on the ramp.',after:'Gale called off the storm.',extra:'Visit the cantina and ask about the night shift.',done:'liner-storm',destination:'cantina'},
 {id:'valley',keys:['valley-block','valley-letter'],title:places.valley.name,ink:'#526348',art:'blocks',job:'Break a block on the garden path.',after:'You found Keith’s letter and kept the flower.',extra:'Find the letter beneath the cherry trees.',done:'valley-letter'},
 {id:'circuit',keys:['circuit-box','podium'],title:places.circuit.name,ink:'#a03d25',art:'race',job:'Drive through an item box on the first straight.',after:'Your time is in the record book.',extra:'Finish both laps. Sixth still counts.',done:'podium'},
 {id:'city',keys:['altima'],title:places.city.name,ink:'#80415e',art:'key',job:'Steal the battered Altima from Lucky’s Garage.',after:'Boris has his cooler. You still have his car.',done:'boss',destination:'garage'}
];
export const KEEPSAKES=[
 ['water-run','Ama’s tea'],['liner-storm','Night shift'],['phil-spar','Phil’s scorecard'],['phil-chase','Gym ban'],
 ['coordinates','Alba coordinates'],['answer','Folded paper'],['alba','Alba rock'],['vesper','Vesper basalt'],
 ['ice-log','Vesper weather log'],['liner-pin','Sparring pin'],['sand-song','Song of the dunes'],['grove-fox','Fox friend'],
 ['soda','Pacific pass'],['valley-letter','Pressed blossom'],['pier','Ferry ticket'],['record','Jazz record'],
 ['coffee','Coffee ring'],['orrery','Pocket planet'],['sunflower','Sunflower'],['port-orbit','Orbit token'],['port-jack','Mox’s token'],
 ['desert-chimes','Wind chime key'],['water-store','Saltwell cistern'],['sol-comet','Passing comet'],['sol-convoy','Saturn mail convoy']
];
export const WORLD_KEYS=['dunes','valley','city','circuit','liner','melbourne','nyc','moon'];
export function discoveryProgress(found){
 const earned=q=>q.keys.some(k=>found.has(k));
 const stampStates=routes.map(q=>({id:q.id,title:q.title,ink:q.ink,earned:earned(q)}));
 const stamps=stampStates.filter(s=>s.earned).length;
 const keepsakes=KEEPSAKES.filter(([k])=>found.has(k)).length;
 const worlds=WORLD_KEYS.filter(k=>found.has(k)).length;
 const placesVisited=Object.keys(places).filter(k=>found.has(k)).length;
 return {stamps,stampsTotal:routes.length,keepsakes,keepsakesTotal:KEEPSAKES.length,worlds,worldsTotal:WORLD_KEYS.length,placesVisited,stampStates}
}
const coords='8°19′ S &nbsp; 31°12′ E';
// The existing profile already keeps its discoveries in insertion order.
export function stampOrder(found){
 const list=[];
 for(const key of found){
   const route=routes.find(q=>q.keys.includes(key));
   if(route&&!list.includes(route))list.push(route)
 }
 return list
}
export function post($,api,found,remember,page,go,close){
 const button=$('#post'),status=button.querySelector('span');
 const earned=q=>q.keys.some(k=>found.has(k));
 const total=()=>routes.filter(earned).length;
 function render(){
   const count=total(),name=found.has('answer')?'Delivered':found.has('coordinates')?'Alba':count===4?'Mail':'Stamps';
   status.innerHTML='<span>'+name+' </span>'+(count===4?'✓':count+'/4');
   button.setAttribute('aria-label','Open missions. '+count+' of 4 stamps. '+name);
   button.classList.toggle('waiting',count===4&&!found.has('answer'))
 }
 function receipt(key,text){
   const fresh=!found.has(key),n=total();
   if(fresh)remember(key)
   const count=total();
   if(count===n){if(fresh)api.foley('journal',.58);api.note(text,5);return}
   render();api.foley('stamp');
   const route=routes.find(q=>q.keys.includes(key));
   const title=count===4?'You’ve got all four stamps. Check the mail at Keith’s house.':route.title+' stamp · '+count+' of 4';
   api.note(title,key==='altima'?2.55:3.8);
   if(api.reduced)return;
   // The stamp arrives in the same spot on the envelope regardless of HUD layout.
   const seal=document.createElement('i'),rect=button.getBoundingClientRect();
   seal.className='stamp earned';seal.style.setProperty('--stamp',route.ink);seal.innerHTML=api.icons[route.art];
   button.appendChild(seal);
   // Keep the training floor clear during the first exchange in Bay 02.
   const onDuty=key==='liner-swing'&&api.root.classList.contains('nightwatch');
   const dx=(onDuty?.8:.5)*innerWidth-rect.x-rect.width/2,dy=onDuty?47:Math.min(240,api.root.clientHeight*.31);
   const at=(x,y,k,r)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+k+')';
   const press=seal.animate([
     {transform:at(dx,dy,1.5,-14),opacity:0},
     {transform:at(dx,dy,.92,-7),opacity:1,offset:.13},
     {transform:at(dx,dy,1,-7),opacity:1,offset:.53},
     {transform:at(dx*.38,dy*.28,.83,6),opacity:.99,offset:.79},
     {transform:at(0,0,.3,0),opacity:0}
   ],{duration:1060,easing:'ease-in-out'});
   press.onfinish=()=>seal.remove()
 }
 function city(){
   return found.has('parcel')?'Take the lift at the Volga. Give Boris the pink cooler.':found.has('holdup')?'The pink cooler is downstairs behind the fridges.':'Hold up Afterglow Mart. Look for the cold room.'
 }
 function landing(){
   const address=found.has('coordinates');
   return '<div class="postmark">'+(found.has('answer')?'Delivered':address?'Ready for collection':'Delivery address')+'</div>'+
     '<h3>'+(found.has('answer')?'You found the answer.':address?'Alba &nbsp; <small>'+coords+'</small>':'Keith’s house')+'</h3>'
 }
 function open(){
   const count=total(),ready=count===4,located=found.has('coordinates'),done=found.has('answer');
   const here=api.root.dataset.place,local=here==='moon'||!located&&here==='house';
   const message=done?'In memory of Douglas Adams.':located?'Fly to Alba. Your letter’s under a rock.':ready?'Your letter’s on the little table at Keith’s house.':'Do one job in each world. Take all four stamps to Keith’s house for the coordinates, then fly to the moon.';
   const dest=done?'answer':local?'resume':located?'launch':'house';
   const label=done?'Read again':local?(located?'Find the letter':'Check the mail'):located?'Fly to Alba':'Visit Keith’s house';
   const lines=routes.map(q=>{
     const got=earned(q),extra=got&&!found.has(q.done);
     const duel=found.has('liner-watch')?'Challenge Gale in Bay 02.':found.has('liner-cantina')?'Beat the four sentries in Bay 02.':q.extra;
     const task=!got?q.job:!extra?q.after:q.id==='city'?city():q.id==='liner'?duel:q.extra;
     const link=q.id==='city'||got&&q.destination&&!found.has('liner-cantina')?q.destination:q.id;
     return '<button data-job="'+link+'" class="'+(got?'stamped':'')+'" style="--stamp:'+q.ink+'">'+
       '<span class="stamp">'+api.icons[q.art]+'</span><span><strong>'+q.title+'</strong><small>'+(extra?'Optional · ':'')+task+'</small></span>'+
       (got?'<i aria-label="Stamp collected">'+api.icons.check+'</i>':api.icons.out)+'</button>'
   }).join('');
   const progress=discoveryProgress(found);
   const pips=progress.stampStates.map(s=>'<i class="'+(s.earned?'on':'')+'" style="--stamp:'+s.ink+'" title="'+s.title+(s.earned?': collected':': open')+'"></i>').join('');
   const stampLabel=progress.stamps===progress.stampsTotal?'All 4 stamps':progress.stamps+' of '+progress.stampsTotal+' stamps';
   const summary='<div class="post-progress" aria-label="Journey progress"><span class="pips" aria-hidden="true">'+pips+'</span><span>'+stampLabel+'</span><span>'+progress.keepsakes+' of '+progress.keepsakesTotal+' keepsakes</span><span>'+progress.worlds+(progress.worlds===1?' world visited':' worlds visited')+'</span></div>';
   page('Arrakis Post  /  '+count+' of 4 stamps',
     '<h2 id="heading">What’s the meaning of <em>life?</em></h2>'+
     (ready?'<section class="parcel">'+landing()+'<p>'+message+'</p><button class="action" data-job="'+dest+'">'+label+' '+api.icons.arrow+'</button></section>':'<p>'+message+'</p>')+
     summary+
     '<div class="postlist">'+lines+'</div><div class="postlinks"><button id="portrait">Player '+api.icons.arrow+'</button><button id="destinations-link">Worlds '+api.icons.arrow+'</button><button id="passport-link">Passport '+api.icons.arrow+'</button><button id="roll">Credits '+api.icons.arrow+'</button><button data-feedback>Feedback '+api.icons.arrow+'</button></div>','postbook');
   $('#booktop').textContent=api.player+'  /  '+count+' of 4 stamps';
   $('#destinations-link').onclick=()=>{close();api.showWorlds()};
   const passLink=$('#passport-link');if(passLink)passLink.onclick=()=>api.passport?.open('medals');
   $('#roll').onclick=api.credits;$('#portrait').onclick=api.portrait;
   for(const b of document.querySelectorAll('[data-job]'))b.onclick=()=>{
     const key=b.dataset.job;
     if(key==='answer')answer();
     else if(key==='resume')close();
     else go(key)
   }
 }
 function delivery(){
   if(total()!==4||api.root.dataset.place!=='house')return;
   remember('coordinates');render();api.foley('paper');
   page('Arrakis Post  /  Delivery',
    '<div class="letterhead">'+api.icons.rocket+' ALBA</div><h2 id="heading">Sorry we missed you.</h2>'+
    '<p>We knocked once. You can pick up your answer at the nearest post office.</p>'+
    '<div class="address">Alba, the larger moon<br><small>'+coords+'</small></div>'+
    '<p>Look under the rock.</p><button class="action">Fly to Alba '+api.icons.arrow+'</button>','notice');
   $('.notice .action').onclick=()=>go('launch')
 }
 function answer(){
   if(!found.has('coordinates')||!found.has('answer')&&api.root.dataset.place!=='moon')return;
   if(!found.has('answer')){remember('answer');render();api.foley('paper')}
   page('','<div class="scrap"><h2 id="heading"><svg viewBox="0 0 220 145" role="img" aria-label="42"><g fill="none" stroke="currentColor" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"><path d="M77 22 Q65 39 52 54 T24 84 Q44 86 92 76 M82 45 Q75 74 66 121"/><path d="M125 48 C141 15 183 17 177 44 C171 69 126 92 111 112 Q147 101 165 105 T193 102"/></g></svg></h2></div>','answer');
   $('#booktop').textContent='Delivered to '+api.player;
   const scrap=$('#inside .scrap'),paper=$('#heading');
   const trip=stampOrder(found);
   if(trip.length===4){
     const marks=trip.map(q=>'<span class="postmark" style="--ink:'+q.ink+'"><i>'+api.icons[q.art]+'</i>'+q.title+'</span>').join('');
     paper.insertAdjacentHTML('beforeend','<span class="reverse" hidden><small>ARRAKIS &nbsp; / &nbsp; POST</small><span class="routeMarks">'+marks+'</span><small>ALBA &nbsp; · &nbsp; '+coords+'</small></span>');
     const button=document.createElement('button'),face=paper.firstChild,back=paper.lastChild;
     button.className='turnNote';button.textContent='Turn over';button.setAttribute('aria-pressed','false');
     scrap.after(button);
     button.onclick=()=>{
       const show=back.hidden;
       back.hidden=!show;face.style.display=show?'none':'';
       button.setAttribute('aria-pressed',String(show));button.textContent=show?'See the answer':'Turn over';
       if(!api.reduced)paper.animate([{transform:'perspective(740px) rotateY('+(show?-84:84)+'deg)'},{transform:'perspective(740px) rotateY(0)'}],{duration:360,easing:'cubic-bezier(.16,.74,.23,1)'});
       api.foley('paper')
     }
   }
   if(api.keepsakes?.count?.()===8){
     scrap.insertAdjacentHTML('afterend','<section class="pp-postscript-card alba-answer-postscript"><h3>'+ALBA_POSTSCRIPT.heading+'</h3><p>'+ALBA_POSTSCRIPT.body+'</p></section>')
   }
   if(!api.reduced)scrap.animate([{transform:'translateY(43px) rotate(3deg) scale(.78)',opacity:0},{transform:'translateY(0) rotate(-4deg) scale(1)',opacity:1}],{duration:670,easing:'cubic-bezier(.15,.73,.21,1)'})
 }
 function intro(){
   if(found.has('answer'))return 'The post office says you can keep the paper.';
   if(found.has('coordinates'))return 'Fly to Alba to collect your answer.';
   if(total()===4)return 'Your letter is waiting at Keith’s house.';
   const how=api.mobile()?'Tap the envelope':'Press P';
   if(total())return total()+' of 4 stamps. '+how+' to choose the next job.';
   return 'Do one job in each world. Take all four stamps to Keith’s house for the coordinates. The answer’s on the moon. '+how+' to pick a job.'
 }
 render();
 return {open,render,receipt,delivery,answer,intro,get stamps(){return stampOrder(found).map(q=>q.id)},get ready(){return total()===4}}
}
