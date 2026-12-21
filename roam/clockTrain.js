// A single flywheel drives the four orbits and the escapement. Integrate
// the coast exactly so a slow frame cannot advance one without the other.
export function clockTrain(){
 let rate=1;
 return {travel:0,beats:0,
   step(dt,wound,reduced){
     if(reduced&&!wound){rate=1;return false}
     const target=wound?28:1,drag=wound?5.28:3.37;
     const drop=(rate-target)*-Math.expm1(-dt*drag);
     rate-=drop;
     const distance=dt*target+drop/drag;
     this.travel+=distance;
     const last=Math.floor(this.beats);
     this.beats+=dt+(distance-dt)*6/27;
     return Math.floor(this.beats)!==last
   }
 }
}
