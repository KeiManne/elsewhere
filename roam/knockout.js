// The boundary has its own slow-motion camera. Share the card with the fights.
export function lossCard(){
 const el=document.createElement('div');
 el.id='loss';el.setAttribute('role','status');
 el.innerHTML='<div><strong>Wasted</strong><span></span></div>';
 return el
}
export function knockout(api,caption,title='Wasted'){
 // Arrakis keeps a card mounted for the worm and orbital patrol.
 const saved=api.root.querySelector('#loss[hidden]');
 const el=saved||lossCard(),world=api.root.querySelector('#world');
 el.querySelector('strong').textContent=title;
 el.querySelector('span').textContent=caption;
 if(saved)el.hidden=false;else api.root.append(el);
 api.root.classList.add('caught');api.clear();api.foley('loss');
 const clamp=u=>Math.max(0,Math.min(u,1));
 let age=0;
 function dispose(){
   if(saved)el.hidden=true;else el.remove();
   world.style.filter='';api.root.classList.remove('caught')
 }
 function update(dt){
   age+=dt;
   el.firstChild.style.opacity=clamp((age-.33)*5.5);
   el.style.opacity=clamp((2.85-age)*3.6);
   world.style.filter=api.reduced?'grayscale(1)':'grayscale('+clamp(age*3.1)+') contrast(1.21) brightness('+(1.22-.44*clamp(age*3))+')';
   if(age<2.85)return false;
   dispose();return true
 }
 return {update,dispose}
}
