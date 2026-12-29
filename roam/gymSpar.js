// Pure timing and ring-rope spring physics for Integr8 MMA sparring.
const {abs,min,max}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));

export const PERFECT_GUARD_WINDOW=.26;
export const COUNTER_WINDOW=.95;
export const COMBO_DECAY=3.2;

export function createSparState(){
 let guarding=false,guardAge=Infinity,counterWindow=0,streak=0,streakTimer=0;
 let perfectCount=0,bestStreak=0;
 function reset(){
   guarding=false;guardAge=Infinity;counterWindow=0;
   streak=0;streakTimer=0;perfectCount=0;bestStreak=0
 }
 function tick(dt,guardActive){
   if(guardActive){
     guardAge=guarding?guardAge+dt:0;
     guarding=true
   }else{
     guarding=false;guardAge=Infinity
   }
   if(counterWindow>0)counterWindow=max(0,counterWindow-dt);
   if(streak>0&&streakTimer>0){
     streakTimer=max(0,streakTimer-dt);
     if(!streakTimer)streak=0
   }
 }
 function onIncoming(guardActive){
   if(guardActive&&guardAge<=PERFECT_GUARD_WINDOW){
     counterWindow=COUNTER_WINDOW;
     perfectCount++;
     if(streak>0)streakTimer=max(streakTimer,COMBO_DECAY);
     return {outcome:'perfect',counterWindow,perfectCount,streak}
   }
   if(guardActive){
     return {outcome:'blocked',counterWindow,perfectCount,streak}
   }
   streak=0;streakTimer=0;counterWindow=0;
   return {outcome:'hit',counterWindow:0,perfectCount,streak:0}
 }
 function onPlayerStrike({philBlocked=false}={}){
   const counter=counterWindow>0;
   if(!counter&&philBlocked){
     streak=0;streakTimer=0;
     return {landed:false,counter:false,points:0,multiplier:1,streak:0,bestStreak}
   }
   counterWindow=0;
   streak++;
   streakTimer=COMBO_DECAY;
   bestStreak=max(bestStreak,streak);
   const multiplier=counter?(streak>=3?3:2):1;
   return {landed:true,counter,points:multiplier,multiplier,streak,bestStreak}
 }
 return {
   reset,tick,onIncoming,onPlayerStrike,
   get guardAge(){return guardAge},
   get counterWindow(){return counterWindow},
   get counterRatio(){return counterWindow/COUNTER_WINDOW},
   get streak(){return streak},
   get perfectCount(){return perfectCount},
   get bestStreak(){return bestStreak}
 }
}

// Four damped harmonic springs for the south (+Z), east (+X), north (-Z) and
// west (-X) rope walls. Outward bow responds to fighters leaning or bouncing
// against the cables during a spar.
export function createRopeSprings(ring){
 const limit=ring.half-.68;
 const walls=Array.from({length:4},()=>({bow:0,vel:0,contact:0,target:0}));
 function reset(){
   for(const w of walls){w.bow=w.vel=w.contact=w.target=0}
 }
 function step(fighters,dt,reduced=false){
   const h=min(dt,.04),steps=max(1,Math.ceil(h/.016)),sub=h/steps;
   let active=false,twang=0;
   for(let face=0;face<4;face++){
     const w=walls[face];
     let target=0,contact=w.contact,impact=0;
     for(let i=0;i<fighters.length;i++){
       const f=fighters[i],dx=f.x-ring.x,dz=f.z-ring.z;
       // World delta into wall-local coordinates (rotation.y = face * PI/2).
       const lx=face===0?dx:face===1?-dz:face===2?-dx:dz;
       const lz=face===0?dz:face===1?dx:face===2?-dz:-dx;
       if(lz<=ring.half-.68)continue;
       const press=clamp((lz-(ring.half-.68))/.23);
       const push=f.push||0;
       const bow=min(.26,press*.15+push*.46);
       if(bow>target){
         target=bow;
         contact=clamp(lx,-limit,limit);
         impact=push
       }
     }
     if(impact>.06&&w.bow<.065&&w.vel<.6){
       w.vel+=min(2.4,impact*7.2);
       twang=max(twang,min(1,impact*3.2))
     }
     w.target=target;
     if(target>0)w.contact+=(contact-w.contact)*(reduced||!dt?1:min(1,dt*18));
     if(reduced||!dt){
       w.bow=target;w.vel=0
     }else{
       for(let s=0;s<steps;s++){
         w.vel+=(380*(target-w.bow)-14.5*w.vel)*sub;
         w.bow=max(-.03,min(.28,w.bow+w.vel*sub))
       }
       if(abs(w.bow-target)<.0004&&abs(w.vel)<.001){w.bow=target;w.vel=0}
     }
     if(abs(w.bow)>.0004||abs(w.vel)>.001)active=true
   }
   return {walls,active,twang}
 }
 return {walls,reset,step}
}
