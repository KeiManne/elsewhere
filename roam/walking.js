// One phase per *step*. The player and interaction tests stay on the unshifted path.
export function walking(foley){
 const {sin,cos,PI,min,max,exp}=Math;
 let phase,side,weight,rest,age,load;
 function reset(){
   phase=.5;side=1;weight=load=rest=0;age=1
 }
 reset();
 function step(dt,travel,camera,amount){
   if(!dt)return;
   const speed=travel/dt,run=min(1,max(0,(speed-1.63)/.92));
   const moving=speed>.065;
   rest=moving?0:rest+dt;
   if(rest>=.33){if(weight)reset();return}
   age+=dt;
   if(moving){
     const advance=travel/(.77+.15*run);
     phase+=advance;
     if(phase>=1){
       phase--;side=-side;age=phase*dt/advance;
       load=min(1,speed/1.63)*(.57+.32*run);
       foley('wood',load)
     }
   }
   weight+=((moving?min(1,speed/1.63)*(1+run):0)-weight)*(1-exp(-dt*17));
   if(!amount)return;
   // The heel takes the weight first. Compression peaks 50 ms later.
   const heel=age*20,compression=load*heel*exp(1-heel);
   const sway=side*sin(phase*PI)*weight*amount,yaw=camera.rotation.y;
   camera.position.y-=amount*(.0085*weight*cos(2*PI*phase)+.005*compression);
   camera.position.x+=.011*sway*cos(yaw);
   camera.position.z-=.011*sway*sin(yaw);
   camera.rotation.z-=sway*.0026
 }
 return {step,reset}
}
