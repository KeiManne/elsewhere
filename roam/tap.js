const {min,max,exp,cos}=Math;
// The last water leaves the nozzle at the closing clunk. At the neck
// the jet is already faster and narrower than it was at the tap.
export const fillTime=1.51;
export function tapState(fill,reduced,duration=fillTime){
 const t=fill*duration,fall=.135,close=duration-fall;
 const down=age=>{
   const u=min(1,max(0,age/fall));
   return u*(.906+.094*u)
 };
 const head=down(t),tail=down(t-close);
 const valve=min(1,t/.126,max(0,close-t)/.114);
 const level=min(1,max(0,(t-fall)/close));
 const pressure=x=>x>0?1-exp(-18*x)*(cos(32*x)+.5625*Math.sin(32*x)):0;
 const needle=pressure(t)-pressure(t-close+.029);
 return {head,tail,valve,level,needle:reduced?0:needle}
}
