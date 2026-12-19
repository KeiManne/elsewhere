import {B,landings,stopAt,depth} from './seams.js';
import {meals} from './provisions.js';
import {knockout} from './knockout.js';

const {floor,cos,min,max,exp,abs,PI}=Math;
const saveKey='km.valley.trail.v1';
export const cycle=640;
export function sunlight(seconds){
 const k=max(0,min(1,(cos(2*PI*(seconds-50)/cycle)+.61)*2.56));
 return k*k*(3-2*k)
}
export function trauma(speed){
 return speed<=13.5?0:min(20,Math.round((speed-12)*1.54))
}

function meters(api,belt){
 const row=document.createElement('div');
 row.className='v-life';
 row.innerHTML='<style>'+style+'</style><div class="v-blood"></div>'+
   '<div class="v-bar" data-stat="health" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="20"><svg viewBox="0 0 13 12"><path fill="#ed5742" d="M1 2h2V1h2v1h1v1h1V2h1V1h2v1h2v5h-2v2H8v2H5V9H3V7H1z"/><path fill="#ffca92" d="M2 3h2v1H3v2H2z"/></svg><span><i></i></span><b></b></div>'+
   '<div class="v-level"></div>'+
   '<div class="v-bar" data-stat="food" role="meter" aria-label="Food" aria-valuemin="0" aria-valuemax="20"><svg viewBox="0 0 13 12"><path fill="#efb84e" d="M1 5h2V3h7v2h2v4h-2v2H3V9H1z"/><path fill="#ffeeaf" d="M3 5h4v1H4v2H3z"/><path fill="#b0d877" d="M6 4V2h1V1h3v2H7v1z"/></svg><span><i></i></span><b></b></div>';
 const blood=row.querySelector('.v-blood'),level=row.querySelector('.v-level'),warning=document.createElement('div');
 warning.className='v-threat';warning.hidden=true;
 api.hud.append(blood,warning);belt.prepend(row);
 const bars=[...row.querySelectorAll('.v-bar')];
 function set(b,n){
   const v=Math.ceil(n);
   if(b.value===v)return;
   b.value=v;b.setAttribute('aria-valuenow',v);
   b.querySelector('i').style.width=v*5+'%';
   b.lastChild.textContent=v;b.classList.toggle('faint',v<=5)
 }
 return {draw(s,p,air,hold){
   set(bars[0],s.hp);set(bars[1],s.food);
   const word=air<10?'Air '+Math.ceil(air):p.y<3?'↓ '+max(0,6-floor(p.y)):hold?'Night':'';
   if(level.textContent!==word)level.textContent=word
 },threat(a,p,yaw){
   if(warning.hidden===!!a)warning.hidden=!a;
   if(!a)return;
   const bearing=Math.atan2(a.x-p.x,p.z-a.z)+yaw;
   warning.style.transform='rotate('+bearing.toFixed(2)+'rad)';
   warning.style.opacity=(a.fuse||a.attack||a.wind>.28)?1:.62;
   warning.classList.toggle('fuse',a.fuse>0)
 },flash(amount){blood.style.opacity=amount},dispose(){blood.remove();warning.remove()}}
}

export function trail(T,scene,api,pack,kit,get,p,reset){
 const hud=meters(api,pack.belt),s={hp:20,food:20,seconds:0,day:1};
 try{
   const data=JSON.parse(api.storage.getItem(saveKey));
   if(data&&data.hp>=1&&data.hp<=20&&Number.isFinite(data.hp)&&Number.isFinite(data.food)&&data.food>=0&&data.food<=20&&
      Number.isFinite(data.seconds)&&data.seconds>=0&&data.seconds<cycle&&Number.isInteger(data.day)&&data.day>0)Object.assign(s,{hp:data.hp,food:data.food,seconds:data.seconds,day:data.day})
 }catch{}
 let lost=null,guard=0,flash=0,breath=12,meal=0,regen=0,saveIn=4,entered=-1,started=false,seconds=0;
 const bags=new Map(),{joint,add,bind}=kit;
 function save(){
   if(!started)return;
   api.storage.setItem(saveKey,JSON.stringify(s));saveIn=4
 }
 function marker(q){
   const o=joint(scene,q.x,q.y,q.z);
   add(o,0x8d4b29,0,.35,0,.597,.578,.372);
   add(o,0x4a2720,0,.567,0,.64,.098,.404);
   add(o,0xd27028,0,.639,0,.648,.179,.437);
   add(o,0x673423,0,.782,0,.278,.144,.087);
   for(const a of [-1,1]){
     add(o,0x482e2c,a*.184,.361,0,.072,.692,.449);
     add(o,0xffbd51,a*.184,.52,0,.098,.099,.465)
   }
   bind(o);
   const lamp=joint(o,0,1.38,0);
   const shape=new T.Mesh(new T.OctahedronGeometry(.103),new T.MeshBasicMaterial({color:0xffda70,toneMapped:false}));
   lamp.add(shape);
   const halo=new T.Mesh(new T.OctahedronGeometry(.162),new T.MeshBasicMaterial({color:0xffab40,transparent:true,opacity:.28,depthWrite:false,toneMapped:false}));
   lamp.add(halo);
   bags.set(q,{o,lamp})
 }
 pack.bags.forEach(marker);
 function damage(amount,reason,direct=false){
   if(!amount||guard>0||lost)return false;
   const loss=direct||!pack.has(B.coat)?amount:Math.max(1,Math.round(amount*.55));
   s.hp=max(0,s.hp-loss);guard=.54;flash=api.reduced?.34:1;regen=0;
   api.foley(!direct&&pack.has(B.coat)?'metal':'smack',.63);
   if(!s.hp){
     api.stopVoice();api.note('');api.prompt('');
     const bag=pack.drop(p);
     if(bag)marker(bag);
     hud.threat(null);
     lost=knockout(api,reason);
     s.hp=s.food=20;
     reset(false)
   }
   save();return true
 }
 function eat(b){
   if(lost||!meals[b]||meal>0)return;
   if(s.food>=19.95&&s.hp>=20){api.note('You’re full.',1);meal=.85;return}
   if(!pack.consume(b))return;
   const [food,heal]=meals[b];
   s.hp=min(20,s.hp+heal);s.food=min(20,s.food+food);meal=.88;
   api.foley(b===B.tonic||b===B.stew?'sip':'fruit',.69);save()
 }
 function recover(){
   guard=3.2;flash=0;breath=12;hud.flash(0);
   if(lost){lost.dispose();lost=null}
 }
 function revive(dt){
   if(!lost)return false;
   if(lost.update(dt)){
     lost=null;recover();reset(true);
     api.note(bags.size?'You left a pack behind. It’s marked on your map.':'Back at the village.',3.2)
   }
   return true
 }
 function update(dt,t,speed,underwater,working){
   if(!dt||lost)return;
   started=true;
   guard=max(0,guard-dt);meal=max(0,meal-dt);regen+=dt;seconds+=dt;
   if(flash>0){flash=max(0,flash-dt*2.81);hud.flash(flash)}
   const oldSun=sunlight(s.seconds);
   s.seconds+=dt;
   if(s.seconds>=cycle){s.seconds-=cycle;s.day++}
   const sun=sunlight(s.seconds);
   if(p.y>=3&&!api.speaking){
     if(oldSun>=.3&&sun<.3)api.note('Nightfall. The village lanterns keep the hills quiet here.',3);
     if(oldSun<.3&&sun>=.3)api.note('Day '+s.day+' in the valley.',2)
   }
   s.food=max(0,s.food-dt*(.009+speed*.0062+(working?.047:0)));
   if(!s.food&&regen>=4){regen=0;damage(1,'You ran out of food.',true)}
   if(s.hp<20&&s.food>=14&&regen>3.35){
     s.hp++;s.food=max(0,s.food-.56);regen=0
   }
   breath=underwater?max(0,breath-dt):min(12,breath+dt*5);
   if(underwater&&!breath)damage(2,'You stayed under too long.',true);
   if(lost)return;
   const ix=floor(p.x),iy=floor(p.y+.01),iz=floor(p.z);
   if(get(ix,iy-1,iz)===B.cactus||get(ix,iy,iz)===B.cactus)damage(1,'Mind the spines.');
   const k=p.y<2?stopAt(p.y):-1;
   if(k!==entered){
     entered=k;
     if(k>0&&!api.speaking)api.note(landings[k][3]+' · '+(6-landings[k][1])+' blocks down',2.4)
   }
   for(const [bag,{o,lamp}] of bags){
     let y=floor(o.position.y);
     const x=floor(bag.x),z=floor(bag.z);
     while(y>-depth&&!get(x,y-1,z))y--;
     while(get(x,y,z))y++;
     o.position.y=y;
     if(bag.y!==y)bag.y=y;
     if(!api.reduced){lamp.rotation.y=t*2.4;lamp.position.y=1.33+.08*cos(t*3.8)}
     if(o.position.distanceTo(p)>1.39)continue;
     pack.retrieve(bag);bags.delete(bag);o.removeFromParent();
     o.children.find(n=>n.isInstancedMesh)?.dispose();
     lamp.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}});
     api.foley('bagThud',.57);api.note('Got your pack back.',1.7)
   }
   if((saveIn-=dt)<=0)save();
   hud.draw(s,p,breath,sun<.3)
 }
 function marks(){
   return pack.bags.map(({x,y,z},i)=>({x,y,z,name:'Lost pack'+(i?' '+(i+1):'')+(y<4?' · '+(6-floor(y))+' down':''),icon:'stash'}))
 }
 return {damage,update,revive,marks,recover,eat,threat:hud.threat,get lost(){return !!lost},get hp(){return s.hp},get food(){return s.food},
   get sun(){return sunlight(s.seconds)},get time(){return s.seconds},get day(){return s.day},get age(){return seconds},
   dispose(){save();lost?.dispose();hud.dispose()}}
}

const style=`
.v-life{position:absolute;display:flex;align-items:center;justify-content:space-between;bottom:calc(100% + 5px);left:0;right:0;gap:4px;pointer-events:none;text-shadow:1px 1px #130b09;font:700 13px/1 var(--mono);color:#fff6dc}
.v-bar{display:flex;gap:5px;align-items:center;background:#241715ed;box-shadow:0 2px #1a0c09;border-top:1px solid #fff5;padding:2px 4px;flex:0 1 42%}
.v-bar svg{width:17px;height:16px}
.v-bar span{width:0;flex:1;background:#493638}
.v-bar i{display:block;height:8px;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),#2c171799 calc(10% - 1px),#2c171799 10%),linear-gradient(#ff9b63 0 23%,#e74835 23% 78%,#a62e26 78%)}
.v-bar[data-stat=food] i{background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),#2615159c calc(10% - 1px),#2615159c 10%),linear-gradient(#ffe092 0 23%,#eda941 23% 78%,#b26b2d 78%)}
.v-bar b{min-width:2ch;text-align:center}
.v-level{background:#281812dc;color:#ffdc91;padding:4px;white-space:nowrap}
.v-level:empty{display:none}
.v-bar.faint{color:#ffae88;box-shadow:inset 0 0 0 1px #fc5b42}
.v-threat{position:absolute;left:50%;top:50%;translate:-50% -50%;width:clamp(112px,26vmin,221px);aspect-ratio:1;pointer-events:none}
.v-threat:after{content:"";position:absolute;width:36px;left:50%;translate:-50% 0;height:10px;background:#ff6747;clip-path:polygon(0 100%,50% 0,100% 100%,50% 62%)}
.v-threat.fuse:after{background:#ffcd51;width:52px;height:14px}
.v-blood{position:absolute;pointer-events:none;inset:0;opacity:0;background:radial-gradient(ellipse closest-side,transparent 45%,#9d100e61 94%,#720600cb)}
.valley-belt .v-life~output{bottom:calc(100% + 32px)}
#stage[data-place=valley] #playing.choosing .v-life{visibility:hidden}
@media(pointer:coarse),(max-width:650px){
 .valley-belt .v-life~output{bottom:calc(100% + 76px)}
 .valley-belt .v-life~.v-hint{bottom:calc(100% + 34px)}
 #stage[data-place=valley] #playing #interact{bottom:calc(var(--low) + 166px + min(9cqw,46px))}
}
@container(max-height:500px){
 .v-bar{padding-block:1px;gap:3px}
 .v-bar svg{width:14px;height:13px}
 .v-life{font-size:11px}
 .valley-belt .v-life~.v-hint{bottom:calc(100% + 25px);max-width:50cqw}
 #stage[data-place=valley] #playing #interact{bottom:calc(var(--low) + 77px)}
}
`;
