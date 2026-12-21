// Driving and footsteps advance in metres and seconds, independently of the display.
// Keep fractional input until a tick consumes it. Never replay a mouse delta on catch-up.
export const interval=1/60;
export function simulationClock(){
 let debt=0,x=0,y=0;
 function reset(){debt=x=y=0}
 function advance(dt,data,step){
   debt=Math.min(debt+dt,4*interval);
   x+=data.lookX;y+=data.lookY;
   const count=Math.floor(debt/interval+1e-8);
   if(count){
     data.lookX=x/count;data.lookY=y/count;x=y=0;
     for(let i=0;i<count;i++){
       debt=Math.max(0,debt-interval);
       if(step(interval,data,i===count-1)===false){reset();return 1}
     }
   }
   return debt/interval
 }
 return {advance,reset}
}

// Only the pose that goes to the renderer is interpolated. Gameplay queries,
// the atlas and collision checks always see the last completed simulation tick.
export function renderPoses(T){
 function sample(){
   const pos=new T.Vector3(),rot=new T.Quaternion(),end=new T.Vector3(),last=new T.Euler();
   let node=null,blended=false;
   return {
     capture(object){node=object;if(node){pos.copy(node.position);rot.copy(node.quaternion)}},
     draw(object,mix,distance=2){
       blended=node&&node===object&&mix<1&&pos.distanceToSquared(node.position)<distance*distance;
       if(!blended)return;
       end.copy(node.position);last.copy(node.rotation);
       node.position.lerpVectors(pos,end,mix);
       node.quaternion.slerp(rot,1-mix)
     },
     // Several actors change yaw alone. A quaternion round trip can put
     // half a turn on both other axes and flip their next stride.
     restore(){if(blended){node.position.copy(end);node.rotation.copy(last);blended=false}}
   }
 }
 const eye=sample(),person=sample(),vehicle=sample();
 return {
   capture(camera,level){eye.capture(camera);person.capture(level.character||level.portrait);vehicle.capture(level.vehicle)},
   draw(camera,level,mix){const limit=level.airborne?24:2;
     eye.draw(camera,mix,limit);person.draw(level.character||level.portrait,mix);vehicle.draw(level.vehicle,mix,limit)},
   restore(){eye.restore();person.restore();vehicle.restore()}
 }
}
