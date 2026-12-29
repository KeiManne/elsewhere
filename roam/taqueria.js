import {furnish,seats,tables} from './taqueriaRoom.js';
import {people} from './taqueriaPeople.js';
import {pendantLight} from './pendant.js';
import {supper} from './tortilla.js';
import {kitchenSound} from './taqueriaSound.js';
import {lens} from './graphics.js';

import {fetchPlates} from './streetPlate.js';
import kitchen from './surfaces/comal.webp';
import clay from './surfaces/fired.webp';
import steel from './surfaces/inox.webp';
import ice from './surfaces/ice-tea.webp';
import food from './surfaces/masa.webp';
import labels from './surfaces/tranvia.webp';
import hand from './surfaces/palm.webp';
import filling from './surfaces/filling.webp';
import twill from './surfaces/twill.webp';
import portraits from './surfaces/supper.webp';

export function bookRoom(){
 const entrance=fetchPlates([kitchen,portraits,clay,steel]);
 fetchPlates([labels,ice,twill,food,hand,filling]);
 return entrance
}

const {min,max,hypot,cos,sin,PI,exp,atan2}=Math;
const stool=seats[3],counter=-4.34,history='km.sin-nombre.order';
const clamp=x=>max(0,min(1,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)};
const blend=(a,b,x)=>a+(b-a)*x;
const turn=(a,b,x)=>a+x*atan2(sin(b-a),cos(b-a));

function clear(x,z){
 if(x< -3.454||x>4.793||z> -1.742||z< -4.58&&x<3.536||z< -7.984)return false;
 if(x< -1.129&&z> -2.334)return false;
 if(z< -3.84&&seats.some((u,i)=>hypot(x-u,z-(i===3?counter:-4.496))<.513))return false;
 return x<3.595||!tables.some(v=>Math.abs(z-v)<.971)
}

function menu(api,order){
 const card=document.createElement('div');
 card.className='supper';card.hidden=true;
 card.innerHTML='<button><kbd>1</kbd><span></span></button><button><kbd>2</kbd><span></span></button>';
 for(const [i,b] of [...card.children].entries()){
   b.onclick=()=>{order(i);api.root.querySelector('#world').focus({preventScroll:true})}
 }
 api.hud.append(card);
 return (first,second)=>{
   card.hidden=!first;if(!first)return;
   card.children[0].lastElementChild.textContent=first;
   card.children[1].lastElementChild.textContent=second;
   if(document.pointerLockElement)document.exitPointerLock?.()
 }
}

export function* taqueria(T,scene,camera,api){
 const {root,light}=yield* furnish(T);
 scene.background=new T.Color(0x2d1710);scene.add(root);
 camera.near=.032;camera.far=38;camera.updateProjectionMatrix();
 pendantLight(T,scene,[-1.82,1.871,-5.249],[-.826,1.389,-5.818],0xffe5cb,6.2);
 light.air(root,tables);
 const shift=yield* people(T,root,light,api);
 const serve=supper(T,root,light.paint,light.served);yield;
 const room=kitchenSound(api),choose=menu(api,pick);
 const p=new T.Vector3(),focalPoint=new T.Vector3();
 const speak=text=>api.speak('Marisol',text);
 let yaw=0,pitch=0,walked=0,last='',seat=0,close=0,down=0,look=0,tilt=0,duck=0,sizzle=0;
 let mode='walk',age=0,waiting=false,order='',dressing='',slide=0,season=0,bite=0,impact=2;
 let previous=api.storage.getItem(history),welcome=true;
 function to(next){
   age=0;mode=next;
   if(mode==='order')choose('Al pastor','Mushrooms');
   else if(mode==='dress')choose('Squeeze lime','Salsa roja');
   else choose()
 }
 function stand(){
   if(mode==='walk')return;
   api.clear();api.stopVoice();api.vehicle('');
   if(mode==='done')speak('See you tomorrow?');
   to('walk')
 }
 function recover(){
   stand();api.stopVoice();
   p.set(.803,1.566,-2.019);yaw=.335;pitch=-.083;walked=0;
   seat=close=down=look=tilt=duck=0;
   api.clear()
 }
 recover();
 function atDoor(){return hypot(p.x-1.698,p.z+1.395)<.963}
 function atSeat(){return hypot(p.x-stool,p.z-counter)<1.293}
 function sit(){
   api.clear();api.stopVoice();room.action('sit');
   waiting=true;welcome=false;
   order=dressing='';slide=season=bite=look=tilt=0;
   api.vehicle('Stand up');to('sit')
 }
 function pick(i){
   if(api.root.inert)return;
   if(mode==='order'){
     order=i?'mushroom':'pork';to('prep');
     speak(i?'Mushrooms! Good choice.':'Pineapple on top. Trust me.')
   }else if(mode==='dress'){
     dressing=i?'red':'lime';to('season');
     room.action(dressing);if(i)speak('Go easy on the red one.')
   }
 }
 function service(dt,input){
   const motion=!api.reduced&&api.motion.amount;
   age+=dt;impact+=dt;
   if(mode==='walk'){
     if(welcome&&age>.456){
       welcome=false;speak(previous?'Hey, you’re back! Same seat?':'Hola, welcome! Just you? I’ve got one at the counter. Come in.')
     }
     return
   }
   const moving=input.x||input.z;
   if(!moving)waiting=false;
   if(moving&&!waiting){stand();return}
   if(mode==='sit'&&age>(motion?.72:.085)){
     to('ask');
     speak(previous==='pork'?'Pork again? Or do you want to try the mushrooms?':
       previous==='mushroom'?'You had the mushrooms last time, didn’t you?':'So, what are you having?')
   }else if(mode==='ask'&&(age>.431||!api.speaking)){
     to('order')
   }else if(mode==='prep'&&age>.86&&!api.speaking){
     to('serve')
   }else if(mode==='serve'){
     const before=slide;
     slide=motion?clamp(age/1.315):1;
     if(before<.357&&slide>=.357)speak(order==='pork'?'There you go. Use both hands.':'I got the edges nice and crispy for you.')
     if(slide>=.877&&before<.877){
       impact=motion?Math.max(0,age-.877*1.315):2;
       room.action('serve')
     }
     if(slide===1&&!api.speaking)to('dress')
   }else if(mode==='season'){
     season=motion?clamp(age/1.302):1;
     if(season===1&&!api.speaking)to('ready')
   }else if(mode==='bite'){
     const old=bite;
     bite=motion?clamp(age/1.318):1;
     if(old<.793&&bite>=.793){
       room.action('bite');
       previous=order;api.storage.setItem(history,order);
       api.remember('taqueria-supper')
     }
     if(bite===1)to('done')
   }
 }
 function position(dt,input,t){
   const motion=api.reduced?0:api.motion.amount;
   const seated=mode!=='walk',toward=seated?1:0;
   seat=motion?clamp(seat+(seated?1:-1)*dt/.729):toward;
   const mix=ease(seat);
   const u=motion?1-exp(-dt*4.747):1;
   const watch=mode==='serve'||mode==='dress'||mode==='season'||mode==='ready'||mode==='bite';
   const lean=mode==='serve'?ease((age+.044)/1.059):+watch;
   down+=((lean*(mode==='bite'?1-ease((bite-.472)*3.12):1))-down)*u;
   close+=((seated?1:0)-close)*u;
   if(seated){
     if((mode==='serve'||mode==='season'||mode==='bite')&&!input.lookX&&!input.lookY){
       const returnRate=motion?exp(-dt*5.8):0;
       look*=returnRate;tilt*=returnRate
     }
     look=max(-1.638,min(1.638,look-input.lookX*.0049));
     tilt=max(-.546,min(.531,tilt-input.lookY*.0036))
   }else{
     yaw-=input.lookX*.0049;
     pitch=max(-1.37,min(1.13,pitch-input.lookY*.0036));
     const speed=dt*1.926/max(1,hypot(input.x,input.z));
     const dx=speed*(input.x*cos(yaw)-input.z*sin(yaw));
     const dz=-speed*(input.z*cos(yaw)+input.x*sin(yaw));
     const x=p.x,z=p.z;
     if(clear(x+dx,z))p.x+=dx;
     if(clear(p.x,z+dz))p.z+=dz;
     const step=hypot(p.x-x,p.z-z);
     walked+=step;
     if(walked>.752){walked-=.752;api.foley('bluestone',.345)}
     duck+=(min(1,step*46)-duck)*(1-exp(-dt*17))
   }
   const bob=.012*duck*motion*sin(walked*2*PI/.752)*(1-mix);
   const h=turn(yaw,look,mix),v=blend(pitch,tilt-.028-.794*down,mix);
   camera.position.set(blend(p.x,stool,mix),blend(p.y,1.651-.126*down,mix)+bob-.041*motion*sin(mix*PI),blend(p.z,counter-.189-.145*down,mix));
   camera.rotation.set(v,h,0,'YXZ');
   const f=lens(camera.aspect,65,81)-close*lens(camera.aspect,32,30)+down*lens(camera.aspect,4.68,1.68);
   if(Math.abs(camera.fov-f)>.018){camera.fov=f;camera.updateProjectionMatrix()}
   // Pull focus from her eyes to the tortilla. Let the whole room
   // come back into focus if the player turns away to look around.
   const handoff=ease((slide-.167)*2.01)*(1-ease((bite-.527)*3.2));
   const face=1.401-.448*ease(2*slide)*(1-ease(2*slide-1));
   const dish=(camera.position.z-focalPoint.z)*cos(v)+(focalPoint.y-camera.position.y)*sin(v);
   scene.userData.focusDepth=blend(face,max(.21,dish),handoff);
   scene.userData.focusAmount=.974*mix*motion*(1-ease((Math.abs(look)+Math.abs(tilt)-.109)*3.45));
   room.listen(camera.position,h,t,sizzle)
 }
 function update(dt,t,input){
   service(dt,input);
   const reach=mode==='serve'?ease(slide*1.681)*ease((1-slide)*4.859):0;
   const prep=mode==='prep'?ease(age/.698):mode==='serve'?1-ease(age/.918):0;
   const wantSizzle=api.reduced||mode==='walk'?0:(mode==='prep'||mode==='serve'?1:.58)*seat;
   sizzle+=(wantSizzle-sizzle)*(1-exp(-dt*3.8));
   serve(order,slide,dressing,season,bite,bite>=1,focalPoint,impact);
   light.heat.value=api.reduced?0:ease(slide*6)*(1-ease((bite-.17)*4));
   light.sizzle.value=sizzle;
   position(dt,input,t);
   shift(dt,t,camera.position,prep,reach,mode!=='walk',slide);
   const prompt=mode==='ready'?'Eat the taco':mode==='walk'&&seat===0?(atDoor()?'Step outside':atSeat()?'Sit at the counter':''):'';
   if(prompt!==last){api.prompt(prompt);last=prompt}
 }
 function action(name){
   if(name==='switch'){stand();return}
   if(name==='digit1'||name==='digit2'){pick(name==='digit2'?1:0);return}
   if(name!=='use')return;
   if(mode==='walk'&&seat===0){
     if(atDoor())api.exit();
     else if(atSeat())sit()
   }else if(mode==='ready')to('bite')
 }
 function chart(){
   return {x:p.x,z:p.z,yaw,points:[{x:stool,z:counter,name:'Counter',icon:'shop'},{x:1.69,z:-1.4,name:'Celestial Avenue',icon:'city'}]}
 }
 function items(){return previous?[{
   id:'bill',name:'Taqueria Sin Nombre',icon:'ticket',description:'12-14 Celestial Avenue, Melbourne. '+(previous==='pork'?'Al pastor with roast pineapple, onion and coriander.':'Grilled mushrooms with crisp onions and coriander.')
 }]:[]}
 return {update,action,chart,recover,items,dispose:room.dispose}
}
