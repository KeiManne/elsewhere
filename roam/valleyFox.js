import {B} from './seams.js';

const {floor,abs,hypot,sin,cos,min,max,exp,PI}=Math;
const ORE_IDS=new Set([B.sunstone,B.copper,B.iron,B.core,B.coal]);

export function spotKey(x,z){
 return floor(x/4)+','+floor(z/4)
}

// Scan a bounded local ring for undiscovered exposed ore or cherry blossom clearings.
// Never scans the whole world; bounded to <= 120 sample points.
export function scanInterest(get,liquid,px,py,pz,visited){
 const bx=floor(px),by=floor(py),bz=floor(pz);
 let best=null,bestScore=Infinity;
 // Check exposed ore blocks nearby (especially near the west mine or exposed seams).
 for(let dx=-12;dx<=12;dx+=2)for(let dz=-12;dz<=12;dz+=2){
   const dist2=dx*dx+dz*dz;
   if(dist2<16||dist2>196)continue;
   const x=bx+dx,z=bz+dz;
   if(abs(x)>=38||abs(z)>=38)continue;
   if(visited.has(spotKey(x,z)))continue;
   for(let dy=-2;dy<=3;dy++){
     const y=by+dy;
     const b=get(x,y,z);
     if(!ORE_IDS.has(b))continue;
     // Must have adjacent air and a standable spot beside it.
     let stand=null;
     for(const [ox,oz] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const sx=x+ox,sz=z+oz;
       if(!get(sx,y,sz)&&get(sx,y-1,sz)&&!liquid(sx+.5,sz+.5)){stand={x:sx+.5,y,z:sz+.5};break}
       if(!get(sx,y-1,sz)&&get(sx,y-2,sz)&&!liquid(sx+.5,sz+.5)){stand={x:sx+.5,y:y-1,z:sz+.5};break}
     }
     if(!stand)continue;
     const score=hypot(stand.x-px,stand.z-pz)*.7;
     if(score<bestScore){bestScore=score;best={...stand,kind:'ore',block:b}}
     break
   }
 }
 // Also check cherry blossom groves overhead on the surface.
 if(by>=4&&by<=16){
   for(let dx=-14;dx<=14;dx+=3)for(let dz=-14;dz<=14;dz+=3){
     const dist2=dx*dx+dz*dz;
     if(dist2<20||dist2>225)continue;
     const x=bx+dx,z=bz+dz;
     if(abs(x)>=37||abs(z)>=37||visited.has(spotKey(x,z)))continue;
     let ground=by+3;
     while(ground>4&&!get(x,ground-1,z))ground--;
     if(ground<5||ground>13||get(x,ground-1,z)!==1||get(x,ground,z)||liquid(x+.5,z+.5))continue;
     let hasBlossom=false;
     for(let cy=ground+2;cy<=ground+8;cy++)if(get(x,cy,z)===5){hasBlossom=true;break}
     if(!hasBlossom)continue;
     const score=hypot(x+.5-px,z+.5-pz);
     if(score<bestScore){bestScore=score;best={x:x+.5,y:ground,z:z+.5,kind:'blossom',block:5}}
   }
 }
 return best
}

export function createFoxState(){
 return {
   mode:'idle', // 'idle' | 'follow' | 'sit' | 'scout' | 'hop'
   sit:0,       // 0..1 smooth sitting blend
   tilt:0,      // inquisitive head tilt angle (rad)
   hop:0,       // 0..1 parabolic hop arc progress
   hopHeight:0, // vertical hop offset
   perchTimer:0,
   hopTarget:null, // {x,y,z,b,landed}
   scoutTarget:null,
   scanCooldown:0,
   visited:new Set(),
   lookBack:false
 }
}

export function notifyFoxPlaced(fox,foxPos,x,y,z,b,get,liquid){
 if(!fox||!foxPos)return false;
 const tx=x+.5,ty=y+1,tz=z+.5;
 if(hypot(tx-foxPos.x,tz-foxPos.z)>10.5||abs(ty-foxPos.y)>2.4)return false;
 if(get(x,y+1,z)||get(x,y+2,z)||liquid(tx,tz))return false;
 fox.hopTarget={x:tx,y:ty,z:tz,bx:x,by:y,bz:z,b,landed:false,jumping:false};
 fox.hop=0;fox.hopHeight=0;fox.perchTimer=2.3;
 return true
}

// Compute the grove fox's target, mode and expressive animation cues for a frame.
export function stepFox(fox,dt,t,opts){
 const {pos,player,yaw,tame,crouch,holdingFruit,byBoots,stroking,get,liquid,onLand,isGroveFox=true}=opts;
 const distToPlayer=hypot(pos.x-player.x,pos.z-player.z);
 const samePlane=abs(pos.y-player.y)<3.5;

 // Record spots the player has already explored so scouting leads toward fresh ones.
 if(isGroveFox&&dt>0){
   fox.visited.add(spotKey(player.x,player.z));
   if(fox.visited.size>180){
     const first=fox.visited.values().next().value;
     fox.visited.delete(first)
   }
 }

 let target=null,pause=false,lookAtPlayer=false,speedScale=1,mode='idle';
 fox.lookBack=false;

 // 1. Playful hop onto a newly placed block (grove fox only, unless called to Yui's boots).
 if(isGroveFox&&fox.hopTarget&&!byBoots&&!stroking){
   const ht=fox.hopTarget;
   // Cancel if the block was broken or covered.
   if(!get(ht.bx,ht.by,ht.bz)||get(ht.bx,ht.by+1,ht.bz)){
     fox.hopTarget=null;fox.hop=0;fox.hopHeight=0
   }else{
     mode='hop';
     const d=hypot(pos.x-ht.x,pos.z-ht.z);
     if(!ht.landed){
       target={x:ht.x,z:ht.z};
       speedScale=1.22;
       if(d<1.35&&!ht.jumping){ht.jumping=true;fox.hop=.001}
       if(ht.jumping){
         fox.hop=min(1,fox.hop+dt*2.85);
         fox.hopHeight=sin(PI*fox.hop)*.62;
         if(fox.hop>=1||d<.22){
           ht.landed=true;fox.hop=0;fox.hopHeight=0;
           onLand?.(ht.bx,ht.by,ht.bz,ht.b)
         }
       }
     }else{
       target={x:ht.x,z:ht.z};
       pause=d<.28;lookAtPlayer=true;
       // Small celebratory bounce while perched.
       fox.hopHeight=max(0,sin(t*7.5))*.09*min(1,fox.perchTimer);
       fox.perchTimer-=dt;
       if(fox.perchTimer<=0||distToPlayer>12){fox.hopTarget=null;fox.hopHeight=0}
     }
   }
 }else{
   fox.hopHeight*=exp(-dt*14);
   if(fox.hopHeight<.002)fox.hopHeight=0
 }

 // 2. Sitting & inquisitive head-tilting when crouching or holding fruit nearby.
 const attentive=!byBoots&&samePlane&&((crouch&&distToPlayer<4.6)||(holdingFruit&&distToPlayer<5.6));
 if(mode==='idle'&&attentive){
   mode='sit';
   const ideal=holdingFruit?1.65:1.95;
   if(distToPlayer>ideal+.35){
     target={x:player.x-sin(yaw)*ideal,z:player.z-cos(yaw)*ideal};
     speedScale=.92
   }else{
     pause=true;
     target={x:pos.x,z:pos.z}
   }
   lookAtPlayer=true
 }

 // 3. Trotting ahead toward undiscovered ore or cherry blossoms when tame.
 if(mode==='idle'&&isGroveFox&&tame&&!byBoots&&player.y>-20){
   fox.scanCooldown=max(0,fox.scanCooldown-dt);
   if(fox.scoutTarget){
     const st=fox.scoutTarget;
     const playerAtSpot=hypot(player.x-st.x,player.z-st.z)<2.8;
     const tooFar=hypot(player.x-st.x,player.z-st.z)>18;
     const gone=st.kind==='ore'&&!ORE_IDS.has(get(floor(st.x),floor(st.y),floor(st.z)))&&
       !ORE_IDS.has(get(floor(st.x)+1,floor(st.y),floor(st.z)))&&!ORE_IDS.has(get(floor(st.x)-1,floor(st.y),floor(st.z)))&&
       !ORE_IDS.has(get(floor(st.x),floor(st.y),floor(st.z)+1))&&!ORE_IDS.has(get(floor(st.x),floor(st.y),floor(st.z)-1));
     if(playerAtSpot){
       fox.visited.add(spotKey(st.x,st.z));
       fox.scoutTarget=null;fox.scanCooldown=2.2
     }else if(tooFar||gone){
       fox.scoutTarget=null;fox.scanCooldown=.6
     }
   }
   if(!fox.scoutTarget&&fox.scanCooldown<=0&&distToPlayer<8){
     fox.scanCooldown=.9;
     fox.scoutTarget=scanInterest(get,liquid,player.x,player.y,player.z,fox.visited)
   }
   if(fox.scoutTarget){
     mode='scout';
     const st=fox.scoutTarget;
     const foxToSpot=hypot(st.x-pos.x,st.z-pos.z);
     if(distToPlayer>5.6&&foxToSpot<hypot(st.x-player.x,st.z-player.z)){
       // Fox is ahead of you: pause, turn back and wag waiting for you to catch up.
       pause=true;lookAtPlayer=true;fox.lookBack=true;
       target={x:pos.x,z:pos.z}
     }else if(foxToSpot<1.3){
       pause=true;lookAtPlayer=true;fox.lookBack=true;
       target={x:pos.x,z:pos.z}
     }else{
       // Trot 3 to 5 blocks ahead along the path toward the spot.
       target={x:st.x,z:st.z};
       speedScale=.96
     }
   }
 }

 const sittingNow=mode==='sit'&&pause;
 const sitGoal=sittingNow?1:0;
 const ease=dt>0?1-exp(-dt*9):1;
 fox.sit+=(sitGoal-fox.sit)*ease;
 if(fox.sit<.003&&!sitGoal)fox.sit=0;

 const tiltGoal=sittingNow?(holdingFruit?.34*sin(t*1.85)+.14:.26*cos(t*1.15)):fox.lookBack?.19:0;
 fox.tilt+=(tiltGoal-fox.tilt)*(dt>0?1-exp(-dt*7.5):1);
 fox.mode=mode;

 return {mode,target,pause,lookAtPlayer,speedScale,sit:fox.sit,tilt:fox.tilt,hopHeight:fox.hopHeight,lookBack:fox.lookBack}
}
