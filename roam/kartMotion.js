// Metres above the spline. Each driver uses the same ramp for rendering,
// collision and timing. Only integrate the part of the tick past the lip.
const {abs,sqrt,min,max,round,sin,PI}=Math;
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

// Snappy 360 spin + skyward wheelie pose over a ramp jump trick.
// Progress runs from 0 (trigger) to 1 (touchdown), settling aligned to the road.
export function trickPose(progress,bike=false,express=false,out=null){
 const p=max(0,min(1,progress));
 const arc=sin(PI*p);
 const ease=1-(1-p)*(1-p)*(1-p);
 const res=out||{};
 res.spin=2*PI*ease;
 res.pitch=Math.pow(max(0,arc),.85)*(bike?.58:.34)*(express?1.15:1);
 res.roll=sin(2*PI*p)*(bike?.38:.22);
 res.lift=arc*(bike?.22:.16);
 res.cheer=arc;
 return res
}

export function airTimeCallout(airSeconds,didTrick,express=false){
 const t=max(0,airSeconds);
 if(didTrick)return (express?'Gold ramp trick! ':'Clean trick! ')+t.toFixed(2)+' s air';
 if(t>=.72)return (express?'Big air! ':'')+t.toFixed(2)+' s air';
 return ''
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

// Keep wheel-to-wheel battles crisp instead of bouncing into a clump.
// Gives rivals slipstream-tuck intent behind a nearby leader and clean
// parallel spacing whenever another racer is alongside.
export function rivalSpacing(r,baseLane,field,length,out=null){
 let lane=baseLane,draftTarget=null,draftDist=16.5,duelling=false;
 for(let j=0;j<field.length;j++){
   const other=field[j];
   if(other===r||abs(other.lift-r.lift)>1.44)continue;
   const d=other.s-r.s,gap=d-length*round(d/length);
   const margin=r.width+other.width+.58;
   if(gap>-3.6&&gap<3.8){
     const dx=lane-other.x,actual=r.x-other.x;
     if(abs(dx)<margin||abs(actual)<margin){
       const dir=actual!==0?(actual>0?1:-1):(r.i%2?1:-1);
       const cleared=other.x+dir*margin;
       lane=abs(cleared)<=5.72?cleared:max(-5.72,min(5.72,other.x-dir*margin));
       duelling=true
     }
   }else if(!r.passTime&&!r.slow&&!other.slow&&gap>=4.4&&gap<draftDist&&abs(other.x-r.x)<2.9&&r.speed>20){
     draftDist=gap;draftTarget=other
   }
 }
 let drafting=false;
 if(draftTarget&&!duelling&&r.slip<.68&&draftDist>6.8){
   const pull=min(1,(16.5-draftDist)/7);
   lane+=(draftTarget.x-lane)*.58*pull;
   drafting=abs(draftTarget.x-r.x)<1.9
 }
 const res=out||{};
 res.lane=max(-5.75,min(5.75,lane));
 res.drafting=drafting;
 res.duelling=duelling;
 res.draftTarget=draftTarget;
 return res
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
