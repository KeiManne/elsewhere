import {landingFrame} from './sky.js';

// The last point on this arc is the first point in the landing scene.
// The local +Z axis looks past the post towards Sirocco.
export const entry={x:.96,y:114,z:-144.8,yaw:Math.PI-.01,pitch:-.27,bank:.19,curve:12,seconds:5.06};
export const lens=(narrow,speed)=>(narrow?71:60)+5*speed;
export const setback=narrow=>narrow?14:9.7;

export function lunarTurn(T,moon,ship,camera,speed,velocity){
 const {origin,axes}=landingFrame(T),centre=moon.centre;
 const north=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().setFromMatrix3(axes));
 const start=ship.position.clone().sub(centre),r0=start.length();
 const end=new T.Vector3(entry.x,entry.y,entry.z).applyMatrix3(axes).add(origin).sub(centre),r1=end.length();
 start.normalize();end.normalize();
 const arc=new T.Quaternion().setFromUnitVectors(start,end);
 const from=new T.Quaternion(),duration=Math.max(2.15,2.62*from.angleTo(arc));
 const spin=new T.Quaternion(),inverse=arc.clone().invert();
 // Carry the orientation with the curved path. Resolve only the difference
 // between the two headings in this moving frame.
 const level=inverse.multiply(north);
 const attitude=new T.Quaternion().setFromEuler(new T.Euler(entry.pitch,entry.yaw,entry.bank,'YXZ')).premultiply(level);
 const initial=ship.quaternion.clone(),view=camera.quaternion.clone(),fov=camera.fov;
 const offset=camera.position.clone().sub(ship.position).applyQuaternion(view.clone().invert());
 const eye=new T.Quaternion(),final=new T.PerspectiveCamera(),target=new T.Vector3(0,1.03,0);
 const v0=velocity.clone().multiplyScalar(speed/r0);
 // At the start of the local descent the sine curve moves towards +X.
 // Differentiate the landing slope at t=0, using pad height to the metre.
 const v1=new T.Vector3(Math.PI*entry.curve,1-2*entry.y,2*(-2.8-entry.z))
   .divideScalar(entry.seconds).applyMatrix3(axes);
 const rate=v1.dot(end);v1.projectOnPlane(end).divideScalar(r1);
 let elapsed=0;
 return function follow(dt,p,stretch){
   const u=Math.min(1,(elapsed+=dt)/duration),s=u*u*(3-2*u);
   // Preserve both tangents without cutting through the lunar surface.
   const a=duration*u*(1-u)*(1-u),b=-duration*u*u*(1-u);
   spin.slerpQuaternions(from,arc,s);
   p.copy(start).applyQuaternion(spin).addScaledVector(v0,a).addScaledVector(v1,b)
     .setLength(r0+(r1-r0)*s+rate*b).add(centre);
   ship.position.copy(p);
   ship.quaternion.slerpQuaternions(initial,attitude,s).premultiply(spin);
   const narrow=camera.aspect<.84;
   final.position.set(0,7.8,-setback(narrow));final.lookAt(target);
   final.position.applyQuaternion(eye.copy(final.quaternion).invert());
   camera.quaternion.slerpQuaternions(view,final.quaternion.premultiply(level),s).premultiply(spin);
   camera.position.lerpVectors(offset,final.position,s).applyQuaternion(camera.quaternion).add(p);
   camera.fov=fov+(lens(narrow,stretch)-fov)*s;camera.updateProjectionMatrix();
   return u===1
 }
}
