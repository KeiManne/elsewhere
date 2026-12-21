// Work in chassis coordinates. The hub owns the hands, the jacket owns
// the shoulders. One instance buffer holds both arms of the driver.
const {min,max,sqrt}=Math;
export function racingGloves(T,body,rider,controls,shape,material,bike,coat,trim){
 const white=0xfff9ed,leather=0x362b30;
 const colors=[coat,coat,trim,leather,white,0xe1d9cc,white,white,white,0xf1eee4,trim];
 const arms=new T.InstancedMesh(shape,material,colors.length*2);
 arms.receiveShadow=true;
 arms.instanceMatrix.setUsage(T.DynamicDrawUsage);
 arms.boundingSphere=new T.Sphere(new T.Vector3(0,1.38,-.34),1.61);
 const c=new T.Color();
 for(let i=0;i<arms.count;i++)arms.setColorAt(i,c.set(colors[i%colors.length]));
 body.add(arms);
 const shoulder=new T.Vector3(),elbow=new T.Vector3(),hand=new T.Vector3(),axis=new T.Vector3(),out=new T.Vector3();
 const wrist=new T.Quaternion(),raised=new T.Quaternion(),angle=new T.Euler();
 const forward=new T.Vector3(0,0,-1),part=new T.Object3D(),offset=new T.Vector3();
 let index;
 function draw(w,h,d){
   part.scale.set(w,h,d);part.updateMatrix();arms.setMatrixAt(index++,part.matrix)
 }
 function segment(a,b,r,at,depth){
   axis.subVectors(b,a);const length=axis.length();
   part.position.lerpVectors(a,b,at);
   part.quaternion.setFromUnitVectors(forward,axis.multiplyScalar(1/length));
   draw(r,r*.95,depth||length*.5+r*.47)
 }
 function glove(x,y,z,w,h,d){
   offset.set(x,y,z).applyQuaternion(wrist);
   part.position.copy(hand).add(offset);part.quaternion.copy(wrist);draw(w,h,d)
 }
 function pose(steer,wave,beat){
   if(bike)controls.rotation.set(0,steer,0);
   else controls.rotation.set(-.68,0,max(-1.06,min(1.06,steer*1.85)));
   index=0;
   for(let s=-1;s<=1;s+=2){
     shoulder.set(s*.398,.315,.016).applyQuaternion(rider.quaternion).add(rider.position);
     if(bike)hand.set(s*.513,.005,.037);
     else hand.set(s*.425,.125,0);
     hand.applyQuaternion(controls.quaternion).add(controls.position);
     angle.set(bike?-.07:.56,-s*.084,bike?0:s*1.285);
     wrist.setFromEuler(angle).premultiply(controls.quaternion);
     if(s<0&&wave){
       out.set(-.67-.112*beat,.541-.092*beat,.266).applyQuaternion(rider.quaternion).add(shoulder);
       hand.lerp(out,wave);
       raised.setFromEuler(angle.set(.18,-.08,.21+.43*beat));
       wrist.slerp(raised,wave)
     }
     // Solve a two-bone arm in the plane of the elbow pole. A deep
     // slide can pull a padded sleeve slightly beyond its resting length.
     axis.subVectors(hand,shoulder);
     const span=axis.length();
     axis.multiplyScalar(1/span);
     out.set(s*.79,-.74,.09);out.addScaledVector(axis,-out.dot(axis)).normalize();
     const half=max(span*.505,bike?.449:.435);
     elbow.lerpVectors(shoulder,hand,.495).addScaledVector(out,sqrt(half*half-span*span*.25));
     segment(shoulder,elbow,.191,.5);
     segment(elbow,hand,.169,.437);
     segment(elbow,hand,.168,.474,.037);
     segment(elbow,hand,.167,.568,.078);
     segment(elbow,hand,.165,.673,.066);
     segment(elbow,hand,.169,.711,.018);
     for(let j=-1;j<=1;j++)glove(j*.081,.004,-.071,.078,.158-.018*Math.abs(j),.113);
     glove(bike?-s*.106:0,bike?.083:.102,.013,.114,.098,.137);
     glove(0,0,.049,.158,.128,.082)
   }
   arms.instanceMatrix.needsUpdate=true
 }
 pose(0,0,0);
 return pose
}
