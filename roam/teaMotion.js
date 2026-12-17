// Metres relative to the stones under Ama. Keep the cameras, fingers,
// spout and surface of the tea on the same clock, including at 30 Hz.
const {sin,cos,min,max}=Math;
export const rim=.735,seat=.791,front=.405;
export const pourEnd=3.46,sipEnd=3.94,swallow=1.78;
export const cupKey='km.ama.cup';
export function rise(t,start,end){
 const a=max(0,min(1,(t-start)/(end-start)));
 return a*a*(3-2*a)
}
export function pourPose(t){
 const ease=(a,b)=>rise(t,a,b);
 const hand=ease(.086,.501)-ease(2.92,3.36);
 const lift=ease(.53,1.07)-ease(2.39,2.92);
 const tilt=-.766*(ease(.96,1.37)-ease(2.21,2.54));
 const flow=ease(1.29,1.4)-ease(2.25,2.39);
 const x=.364+lift*(.427-.327*cos(tilt)+.134*sin(tilt)),y=.906+.162*lift;
 return {x,y,tilt,lift,flow,hand,filled:t?ease(1.37,2.38):1,
   tipX:x+.327*cos(tilt)-.134*sin(tilt),tipY:y+.327*sin(tilt)+.134*cos(tilt)}
}

// Drink from the near edge and set it on a clean patch of the tray.
// The cup begins and ends level. The liquid stays level as the rim tips.
export function drinkPose(t,empty){
 const ease=(a,b)=>rise(t,a,b);
 const off=t?ease(1.11,2.91):Number(empty);
 const grip=ease(.184,.798)-ease(3.33,3.845);
 const up=ease(.824,1.575)-ease(2.45,3.307);
 const sip=ease(1.482,1.89)-ease(2.106,2.54);
 const drift=up*(.035*sin(3.5*t)+.119);
 const x=seat+drift-.01*off,z=front+.353*up+.302*off*(1-up);
 const y=rim+.004*(1-off)+.365*up+.036*sip;
 const tilt=.402*sip-.021*sin(up*6.28);
 const drunk=t?ease(1.68,2.23):Number(empty);
 return {x,y,z,grip,up,tilt,drunk}
}
