// Local coordinates. A decelerating car moves the observer forward (-Z).
// The camera spring is visual only. Its state never feeds the drive controls.
const {min,max,abs,sin,cos,exp}=Math;
export function driveView(camera,motion){
 let longitudinal=0,vertical=0,lateral=0,zRate=0,yRate=0,xRate=0;
 let previous=0,dive=0,fore=0,bank=0;
 function reset(speed=0){
   previous=speed;dive=fore=bank=0;
   longitudinal=vertical=lateral=zRate=yRate=xRate=0
 }
 function kick(force,side,forward){
   if(!motion.impacts)return;
   zRate-=forward*force*(7.5-abs(side)*2.8);
   yRate-=2.9*force;
   xRate+=side*force*4.1
 }
 function surface({jolt,bleed},speed){
   if(!motion.impacts||abs(jolt)<.006)return;
   const load=min(1,abs(speed)/10.5);
   yRate+=min(.55,max(-.55,jolt*14))*load;
   xRate+=min(.26,max(-.26,bleed*6.5))*load
 }
 function update(dt,speed,roll){
   const weight=motion.amount;
   if(!motion.impacts)longitudinal=vertical=lateral=zRate=yRate=xRate=0;
   if(dt){
     if(!weight)fore=dive=bank=0;
     const push=max(-1,min(1,(speed-previous)/(dt*24)));
     const smooth=1-exp(-dt*10);
     dive+=(push*weight-dive)*smooth;
     fore+=(dive-fore)*(1-exp(-dt*14));
     bank+=(roll*weight-bank)*smooth;
     // Semi-implicit integration runs at 60 Hz. The first compression is largest.
     zRate-=(longitudinal*287+zRate*21)*dt;longitudinal+=zRate*dt;
     yRate-=(vertical*406+yRate*23)*dt;vertical+=yRate*dt;
     xRate-=(lateral*252+xRate*20)*dt;lateral+=xRate*dt
   }
   previous=speed
 }
 function apply(angle,clearance){
   const impulse=motion.impacts;
   const z=fore*.21+longitudinal*impulse;
   const x=bank*.073+lateral*impulse;
   const y=vertical*impulse;
   // No spring can pull the camera through a wall behind the car.
   const dz=min(z,clearance);
   camera.position.x+=sin(angle)*dz;
   camera.position.z+=cos(angle)*dz;
   camera.position.y+=y;
   camera.rotation.x+=z*.082;
   camera.rotation.y-=x*.118;
   camera.rotation.z-=x*.105
 }
 return {kick,surface,update,apply,reset}
}
