// Use the shuttle escorts' baked geometry. The formation lives in world space
// so a pilot looking back sees the two wingmen cross behind the skiff.
export function interceptors(T,scene,model,site,foley){
 const group=new T.Group(),normal=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 const origin=new T.Vector3(),ahead=new T.Vector3();
 const ships=[0,-1,1].map(side=>{
   const ship=model.clone();
   ship.scale.setScalar(side?1.12:1.38);group.add(ship);return ship
 });
 scene.add(group);group.visible=false;
 function approach(p,age){
   if(!group.visible){
     normal.subVectors(p,site).normalize();
     right.set(normal.z,0,-normal.x).normalize();up.crossVectors(normal,right);
     origin.copy(site).addScaledVector(normal,site.r+2);
     group.visible=true
   }
   const gap=origin.distanceTo(p);
   for(const [i,ship] of ships.entries()){
     const side=i===1?-1:1,t=Math.max(0,age-i*.39);
     const u=Math.min(1,t/(i?2.3:3.8)),arc=Math.sin(u*Math.PI);
     const advance=i?t*16:Math.min(1,t/3.8)*(gap-14.5);
     // As the wingmen pass, the leader banks across the bow. Keep that
     // arc moving through the last two seconds of the interception.
     const bank=i?0:Math.max(0,age-3.8);
     const drift=side*(2.1+(i?5.2:4)*u+arc*(i?8:1.8))-bank*bank*1.48;
     if(i&&!ship.userData.passed&&advance>=gap-4){
       ship.userData.passed=true;foley('flyby',.92,side*.81)
     }
     ship.position.copy(origin).addScaledVector(normal,advance)
       .addScaledVector(right,drift).addScaledVector(up,(i===2?-1:1)*(1+arc*4+u*1.55)+1.37*bank);
     // Keep flying forward when abreast of the player. A lookAt here would
     // turn the fighter around in a single frame.
     if(i)ship.lookAt(ahead.copy(ship.position).addScaledVector(normal,12).addScaledVector(right,-side*arc*4));
     else ship.lookAt(p);
     ship.rotateZ(side*(.19+arc*.67+.14*Math.sin(t*3))-.28*bank)
   }
 }
 return {approach,hide(){if(group.visible){group.visible=false;for(const o of ships)o.userData.passed=false}},lead:ships[0]}
}
