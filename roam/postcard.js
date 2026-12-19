import {places} from './places.js';

const rooms={shop:'Afterglow Mart',studio:'Fastlane',penthouse:'Volga',cantina:'Cantina',orbit:'In orbit',ice:'Vesper'};

// The book stays open and paused under the postcard. Keep unsent words
// in this document only. Never include a name or a session in the note.
export function postcards($,icons,trip){
 const card=$('#postcard'),letter=$('#letter'),field=$('#card-text'),sent=$('#sent-card');
 const post=$('#letter [type=submit]'),copy=$('#copy-card'),status=$('#post-status');
 const live=location.origin==='https://keithjmenezes.com';
 let detail,from,busy=false;
 post.hidden=!live;
 $('#post-privacy').textContent=live?'Your note and the details above stay private and expire in 60 days. Leave out personal info.':'Copy your note and send it to @keithjmenezes on X.';
 $('#book').addEventListener('click',e=>{
   const button=e.target.closest('[data-feedback]');
   if(!button||card.open)return;
   if(!busy&&!field.value.trim()){
     const {id,level,touch,graphics}=trip();
     const area=level.upstairs?'studio':level.soundArea;
     const place=Object.hasOwn(rooms,area)?area:id;
     detail={place,touch,graphics};
     from=(rooms[place]||places[id].name)+' · '+(touch?'Touch':'Keyboard')+' · '+graphics[0].toUpperCase()+graphics.slice(1)+' graphics';
     $('#post-from').textContent=from;
     $('.postage i').innerHTML=icons[places[id].icon]||icons.mail;
     status.textContent='';field.removeAttribute('aria-invalid')
   }
   button.focus({preventScroll:true});
   card.showModal();card.scrollTop=0;
   if(!detail.touch&&!busy)field.focus({preventScroll:true})
 });
 for(const b of card.querySelectorAll('.return'))b.onclick=()=>card.close();
 card.onkeydown=e=>e.stopPropagation();
 card.onclose=()=>{
   if(!sent.hidden){sent.hidden=true;letter.hidden=false;card.setAttribute('aria-labelledby','card-title')}
 };
 field.oninput=()=>{field.removeAttribute('aria-invalid');status.textContent=''};
 function message(){
   const note=field.value.trim();
   if(!note){
     field.setAttribute('aria-invalid','true');status.textContent='Write a note first.';field.focus()
   }
   return note
 }
 copy.onclick=async()=>{
   const note=message();if(!note)return;
   try{
     await navigator.clipboard.writeText('Elsewhere · '+from+'\n'+note);
     status.textContent='Copied.'
   }catch{
     field.focus();field.select();status.textContent='Use Copy on the selected text.'
   }
 };
 letter.onsubmit=async e=>{
   e.preventDefault();
   if(!live||busy)return;
   const note=message();if(!note)return;
   busy=post.disabled=field.readOnly=true;
   const request=new AbortController(),timer=setTimeout(()=>request.abort(),12000);
   status.textContent='Sending…';
   try{
     const response=await fetch('/api/postcard',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({...detail,note}),credentials:'omit',referrerPolicy:'origin',signal:request.signal});
     if(response.status===429){status.textContent='Too many notes. Try again in a minute.';return}
     if(response.status!==204)throw Error();
     field.value='';status.textContent='';
     if(card.open){
       letter.hidden=true;sent.hidden=false;card.setAttribute('aria-labelledby','sent-title');
       $('#sent-card h2').focus()
     }
   }catch{
     status.textContent='Couldn’t confirm delivery. Copy or retry.'
   }finally{
     clearTimeout(timer);busy=post.disabled=field.readOnly=false
   }
 }
}
