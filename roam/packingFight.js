import {walk,approach,passage,waypoint} from './packingFloor.js';

const {hypot,sin,cos,atan2,exp,min,max,PI}=Math;
const distance=(a,b)=>hypot(b.x-a.x,b.z-a.z);
const face=(a,b)=>atan2(a.x-b.x,a.z-b.z);
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;

export const lives=5;
const fighter=(x,z,yaw,hp)=>({x,z,yaw,hp,speed:0,wind:0,follow:0,rest:0,hurt:0,
  guard:0,side:1,stagger:0,vx:0,vz:0,down:null});

function fall(who){
 // The torso goes down behind the heels unless a bench is in the way.
 const space=sign=>passage(who,{x:who.x+sin(who.yaw)*sign*1.51,z:who.z+cos(who.yaw)*sign*1.51},.22);
 if(!space(1)&&!space(-1)){
   for(const s of [1,-1]){
     who.yaw+=s*PI*.5;
     if(space(1))break;
     who.yaw-=s*PI*.5
   }
 }
 who.down={time:0,fatal:true,side:who.side,toward:space(1)?1:-1,spread:.35};
 who.hp=who.wind=who.follow=who.guard=0
}

export function packingFight(person,cleared,sound){
 person.player=true;
 const guards=[fighter(2.39,.55,-PI/2,3),fighter(-.89,-.59,-PI/2,3)];
 guards[1].braced=true;
 const start={x:person.x,z:person.z};
 Object.assign(person,fighter(person.x,person.z,person.yaw,lives));
 if(cleared)for(const g of guards){fall(g);g.down.time=2}
 let engaged=false,lead=guards[0],next=.31,queued=0;
 const won=()=>guards.every(g=>!g.hp);
 function closest(){
   let target,dist=Infinity;
   for(const g of guards){
     if(!g.hp)continue;
     const r=distance(person,g);
     if(r<dist&&passage(person,g,.14)){target=g;dist=r}
   }
   return target
 }
 function hit(a,b,range){
   a.follow=.26;a.rest=a===person?.33:1.09;
   if(!b?.hp||distance(a,b)>range||!passage(a,b,.14))return;
   // The second coat expects a rush. His first block draws a counter.
   // The player can cover it, or move out of reach during the wind-up.
   const stop=b.guard>.43;
   if(stop&&b!==person){
     b.braced=false;b.wind=.452;next=1.38;b.side*=-1
   }
   const power=stop?1.06:b===person?3.18:2.34;
   const k=power/max(.02,distance(a,b));
   b.vx=(b.x-a.x)*k;b.vz=(b.z-a.z)*k;
   b.stagger=stop?.1:.286;
   if(!stop){
     b.hurt=.36;b.wind=0;b.follow=0;
     if(--b.hp===0)fall(b)
   }
   sound(stop?'leather':b.hp?'glove':'bagThud',b===person?1.23:.98,b)
 }
 function animate(w,dt){
   w.follow=max(0,w.follow-dt);w.rest=max(0,w.rest-dt);
   w.hurt=max(0,w.hurt-dt);w.stagger=max(0,w.stagger-dt);
   if(w.down)w.down.time+=dt;
   const drag=exp(-dt*8.48);
   walk(w,w.vx*(1-drag)/8.48,w.vz*(1-drag)/8.48);
   w.vx*=drag;w.vz*=drag
 }
 function guardStep(g,dt){
   if(!g.hp)return;
   const a=g.x,b=g.z;
   const r=distance(g,person);
   g.guard+=((g.braced&&r<2.62&&!g.wind?1:0)-g.guard)*(1-exp(-dt*13));
   g.yaw=turn(g.yaw,face(g,person),1-exp(-dt*10));
   if(g.wind>0){
     g.wind=max(0,g.wind-dt);
     if(!g.wind){g.braced=false;hit(g,person,1.494)}
   }else if(!g.stagger&&!g.follow){
     const go=g===lead;
     if(go&&r<1.284&&next<=0&&!g.rest&&passage(g,person,.14)){
       g.braced=false;g.wind=.51;g.side*=-1;next=1.26;
       sound('sleeve',.93,g)
     }else if(r>(go?1.087:2.36)){
       const target=waypoint(g,person);
       approach(g,target.x,target.z,dt*(go?2.56:1.7))
     }
   }
   for(const h of [person,...guards]){
     if(h===g||!h.hp)continue;
     const space=distance(h,g);
     if(space<.797){
       const f=(.797-space)/max(.001,space);
       walk(g,(g.x-h.x)*f,(g.z-h.z)*f)
     }
   }
   g.speed=hypot(g.x-a,g.z-b)/max(.001,dt)
 }
 function update(dt,dx,dz,defend,held){
   const a=person.x,b=person.z;
   animate(person,dt);
   for(const g of guards)animate(g,dt);
   if(!person.hp){person.speed=0;return}
   // Keep a shoulder's width clear. A held strike plants the lead foot
   // within reach instead of carrying the player through the other coat.
   const speed=person.stagger?.18:defend?.48:person.wind?.63:1;
   dx*=speed;dz*=speed;
   for(const g of guards){
     if(!g.hp)continue;
     const space=max(.001,distance(g,person));
     const nx=(g.x-person.x)/space,nz=(g.z-person.z)/space;
     const towards=nx*dx+nz*dz;
     if(towards<=0)continue;
     if((held||person.wind)&&space<1.206&&towards>hypot(dx,dz)*.51){
       dx=dz=0;break
     }
     const overlap=max(0,towards-max(0,space-.81));
     dx-=nx*overlap;dz-=nz*overlap
   }
   walk(person,dx,dz);
   person.speed=hypot(person.x-a,person.z-b)/max(.001,dt);
   if(!won()&&(distance(person,start)>1.42||queued||held))engaged=true;
   const opponent=engaged&&closest();
   if(opponent&&distance(person,opponent)<2.5){
     person.yaw=turn(person.yaw,face(person,opponent),1-exp(-dt*24))
   }else if(hypot(dx,dz)>.0001)person.yaw=turn(person.yaw,atan2(-dx,-dz),1-exp(-dt*17));
   if(!engaged||won())return;
   person.guard+=((defend&&!person.wind&&!person.follow?1:0)-person.guard)*(1-exp(-dt*20));
   queued=max(0,queued-dt);
   if(person.wind>0){
     person.wind=max(0,person.wind-dt);
     if(!person.wind)hit(person,opponent,1.648)
   }else if((queued||held)&&!defend&&!person.rest&&!person.stagger){
     person.wind=.143;person.side*=-1;queued=0;
     sound('sleeve',.65,person)
   }
   next-=dt;
   if(!lead.hp){lead=guards.find(g=>g.hp);next=.42}
   for(const g of guards)guardStep(g,dt)
 }
 return {guards,update,strike:()=>{queued=.226},get engaged(){return engaged},
   get won(){return won()},get lost(){return !person.hp}}
}
