// Metres above the spline. Each driver uses the same ramp for rendering,
// collision and timing. Only integrate the part of the tick past the lip.
const {abs,sqrt,min,max,round}=Math;
export const rampRise=(gap,gold=false)=>gap<=0&&gap>=-6.4?.08+(gap+6.4)*(gold?.195625:.1175):0;
export const highLine=(second,x)=>second&&x< -1.63;
export function jumpStep(r,before,lip,dt,second=false){
 const high=highLine(second,r.x);
 const launch=before<lip&&r.s>=lip;
 if(launch){
   dt*=(r.s-lip)/(r.s-before);
   r.express=high&&r.speed>=18;
   r.lift=rampRise(0,high);
   r.vy=r.express?14.55:7.8+min(48,r.speed)*.116;
   r.air=(r.vy+sqrt(r.vy*r.vy+54*r.lift))/27
 }
 if(!r.air){r.lift=rampRise(r.s-lip,high);return}
 r.air=max(0,r.air-dt);
 if(!r.air){
   r.lift=r.vy=0;r.express=false;
   return 'land'
 }
 r.lift+=dt*(r.vy-13.5*dt);r.vy-=27*dt;
 if(launch)return 'launch'
}

// A single landing impulse goes through the sprung mass. The axle can
// follow the ground while the rider and the seat settle above it.
export function compression(r,impulse,dt){
 r.springV-=4.8*impulse;
 r.springV-=(390*r.spring+21*r.springV)*dt;
 return r.spring=max(-.137,min(.07,r.spring+r.springV*dt))
}

// Reserve enough lane for both sets of tyres. Look ahead on the lap
// seam too. If both sides are occupied, the driver has to lift.
export function passingLane(r,leader,field,length){
 const side=r.x<leader.x?-1:1;
 for(const dir of [side,-side]){
   const x=leader.x+dir*(leader.width+r.width+.49);
   if(abs(x)>5.88)continue;
   let room=true;
   for(const other of field){
     if(other===leader||other===r)continue;
     const d=other.s-r.s,gap=d-length*round(d/length);
     if(gap< -3.8||gap>12||abs(other.lift-r.lift)>1.44)continue;
     if(abs(other.x+other.vx*.16-x)<r.width+other.width+.24){room=false;break}
   }
   if(room)return x
 }
 return null
}

// Two racers can cross the stripe in one tick. Keep the time of the
// first crossing, even if a contact pushes a kart back over the paint.
export function crossingTime(r,line,clock,dt){
 if(r.finish==null&&r.s>=line){
   const q=r.s>r.previous?max(0,(line-r.previous)/(r.s-r.previous)):1;
   r.finish=clock-dt*(1-q)
 }
 return r.finish
}

export function finishCall(field,line,clock,dt,best){
 const player=field[0].finish;
 const fraction=max(0,min(1,1-(clock-player)/dt));
 let rank=1,leader=Infinity,margin=Infinity;
 for(let i=1;i<field.length;i++){
   const r=field[i];
   if(r.finish!=null&&r.finish<player){
     rank++;
     leader=min(leader,r.finish)
   }else margin=min(margin,line-(r.previous+(r.s-r.previous)*fraction))
 }
 // Use the distance still left at the instant the player crossed. The
 // simulation stops at the flag, so we don't invent a runner-up's time.
 const lineCall=rank===1&&margin<=1.5?'You won it by a whisker!':
   rank===2&&player-leader<=.1?'Oh, that was close.':
   best>0&&player<best?'That’s a new record!':
   rank===1?'First place!':'And that’s the finish.';
 return {rank,line:lineCall}
}
