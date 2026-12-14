// This profile also sets the waterline in the ground shader. A gap
// around each working jetty keeps its landing and the ferry clear.
export function waterline(z){
  const ramp=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
  const roll=36*(ramp((z-24)/11)*(1-ramp((z-54)/15))+ramp((-z-22)/11)*(1-ramp((-z-43)/11)));
  const bay=ramp((roll-2)/28)*(1.23*Math.sin(.41*z)+1.52*Math.cos(.204*z));
  return -8.5-roll-bay
}
