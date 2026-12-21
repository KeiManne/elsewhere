const {sin,PI,min,max,exp}=Math;
const ease=x=>(x=max(0,min(1,x)),x*x*(3-2*x));

// At 33 1/3 rpm one revolution lasts 1.8 seconds. Integrate the motor
// over the actual elapsed time so a long frame cannot change the pitch.
export function motor(dt,power,speed){
 const drive=power?1:0,rate=power?13:3.3;
 const next=drive+(speed-drive)*exp(-dt*rate);
 return {speed:next,radians:(drive*dt+(speed-next)/rate)*2*PI/1.8}
}

export function stylus(cue,elapsed){
 const cut=ease((cue-.12)/.72);
 // Pivot to spindle = (.554, -.23). Project the diamond onto successively
 // smaller grooves, leaving a runout around the printed centre label.
 const radius=.315-.177*min(1,elapsed/206);
 const reach=Math.hypot(.554,.23);
 const yaw=Math.acos((reach*reach+.546**2-radius**2)/(2*reach*.546))-Math.atan2(.554,.23);
 return {yaw:-.029+(yaw+.029)*cut,lift:-.031*(1-cue)-.083*sin(PI*cue)}
}
