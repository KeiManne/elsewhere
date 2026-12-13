// Metres above the spline. Each driver uses the same ramp for rendering,
// collision and timing. Only integrate the part of the tick past the lip.
const {abs,sqrt,min,max,round}=Math;
export const rampRise=gap=>gap<0&&gap>=-6.4?.08+(gap+6.4)*.1175:0;
export function jumpStep(r,before,lip,dt){
 const launch=before<lip&&r.s>=lip;
 if(launch){
   dt*=(r.s-lip)/(r.s-before);
   r.lift=.832;
   r.vy=7.8+min(48,r.speed)*.116;
   r.air=(r.vy+sqrt(r.vy*r.vy+54*r.lift))/27
 }
 if(!r.air){r.lift=rampRise(r.s-lip);return}
 r.air=max(0,r.air-dt);
 if(!r.air){
   r.lift=r.vy=0;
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
