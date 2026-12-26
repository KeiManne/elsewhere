// Distances are along the road spline. Steering controls the rate of
// travel across it, so countersteering must not flip the sign of the arc.
const {abs,min,max,sign}=Math;
export const hopTime=.26;
export const tier=q=>q>=1.27?3:q>=.77?2:q>=.32?1:0;
export const turboSeconds=[0,.86,1.39,2.04];
export const turboColour=[0,0x49caff,0xff9828,0xff64df];
export const turboName=['','Mini-Turbo','Super Mini-Turbo','Ultra Mini-Turbo'];

export function driftArc(side,steer,bike){
 const depth=max(-1,min(1,side*steer)),neutral=bike?.35:.27;
 return side*(neutral+depth*(depth<0?neutral-.025:bike?.65:.67))
}

export function kartDrift(){
 const d={side:0,charge:0,hop:0,pressed:false,step,cancel,rail};
 let down=false,coast=0;
 // Keep the button latch through a collision. A held button must not
 // generate another hop on the next tick or on landing.
 function cancel(){
   d.side=d.charge=d.hop=coast=0;d.pressed=false
 }
 function rail(severity){
   if(severity>.41)cancel();
   else d.charge*=1-.77*severity;
   return severity>.41
 }
 function step(dt,input,bend,blocked){
   const press=d.pressed||input.jump&&!down;
   down=input.jump;d.pressed=false;
   coast=input.z>.05||!d.side?0:coast+dt;
   if(blocked||input.cancelJump||input.z<-.05||coast>.24){cancel();return 0}
   d.hop=max(0,d.hop-dt);
   if(press)d.hop=hopTime;
   if(!down){
     // Coasting is a valid release. Braking, spinning or flying isn't.
     const reward=tier(d.charge);
     d.side=d.charge=0;
     return reward
   }
   if(!d.side&&d.hop>0&&abs(input.x)>.14)d.side=sign(input.x);
   if(d.side&&d.hop<=.15){
     const inside=max(0,min(1,input.x*d.side));
     const corner=max(0,min(1,bend*d.side*34));
     d.charge=min(1.6,d.charge+dt*(.42+.46*inside+.53*corner))
   }
   return 0
 }
 return d
}
