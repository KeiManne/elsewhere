import {neighbours} from './ephemeris.js';
const {sin,cos,min}=Math;
export const entryHeight=95,entryPitch=.86;

// Carry the orbital tangent to the actual east/up/back axes of the site.
// Quaternion interpolation also covers a start over the opposite pole.
// The final arc runs along local -Z and eases into the high descent.
export function entryPath(T,from,forward,axes){
 const spin=new T.Quaternion(),q=new T.Quaternion(),x=new T.Vector3(1,0,0);
 const approach=new T.Matrix4().lookAt(new T.Vector3(),forward,from);
 const start=new T.Quaternion().setFromRotationMatrix(approach);
 const end=new T.Quaternion().setFromRotationMatrix(approach.setFromMatrix3(axes));
 end.multiply(spin.setFromAxisAngle(x,.81));
 return (u,up,ahead)=>{
   const blend=min(1,u/.84);
   q.copy(start).slerp(end,blend*blend*(3-2*blend));
   q.multiply(spin.setFromAxisAngle(x,-.81*u*(2-u)));
   up.set(0,1,0).applyQuaternion(q);
   ahead.set(0,0,-1).applyQuaternion(q)
 }
}

// Match the lens offset and the optical axis in both coordinate systems.
export function entryEye(distance){
 return {back:cos(entryPitch)*distance,rise:3.8+sin(entryPitch)*distance,aim:1.57}
}

// An east/north tangent plane with the Sun, Earth and the terrain lit in
// one frame. Choose a sunlit ridge where Earth clears the lunar rim.
export function horizon(T,b){
 const v=(...a)=>new T.Vector3(...a),sun=b.centre.clone().negate().normalize();
 const mother=neighbours[0],earthward=v(mother.x,mother.y,mother.z).sub(b.centre).normalize();
 const up=v(0,1,0).projectOnPlane(sun).normalize();
 if(b.key==='luna')up.crossVectors(sun,earthward).normalize().addScaledVector(earthward,.15).addScaledVector(sun,.42);
 else up.addScaledVector(sun,b.key==='mercury'?.277:.74);
 up.normalize();
 const look=b.key==='luna'?earthward.clone():v().crossVectors(sun,up).normalize().addScaledVector(sun,-.38);
 look.projectOnPlane(up).normalize();
 const right=v().crossVectors(look,up),back=look.negate();
 const axes=new T.Matrix3().set(right.x,up.x,back.x,right.y,up.y,back.y,right.z,up.z,back.z);
 const inverse=axes.clone().transpose();
 return {axes,origin:b.centre.clone().addScaledVector(up,b.r),ray:earthward.applyMatrix3(inverse),sun:sun.applyMatrix3(inverse)}
}
