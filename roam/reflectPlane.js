// Project a horizontal reflection from the playing camera, with a little
// overscan for waves, puddles and movement between reflection frames.
export function reflectPlane(T){
 const clip=new T.Plane(),q=new T.Vector4(),matrix=new T.Matrix4();
 const eye=new T.PerspectiveCamera(),forward=new T.Vector3();
 function set(cam,height=0){
   eye.position.copy(cam.position);eye.position.y=2*height-cam.position.y;
   cam.getWorldDirection(forward);forward.y*=-1;
   eye.up.set(0,1,0).applyQuaternion(cam.quaternion);eye.up.y*=-1;
   eye.lookAt(forward.add(eye.position));eye.updateMatrixWorld();
   eye.near=cam.near;eye.far=cam.far;
   eye.projectionMatrix.copy(cam.projectionMatrix);
   const m=eye.projectionMatrix.elements;m[0]*=.896;m[5]*=.896;
   // Reject everything below the waterline, even at grazing angles.
   clip.setComponents(0,1,0,-height-.012).applyMatrix4(eye.matrixWorldInverse);
   const u=clip.normal;
   q.set((Math.sign(u.x)+m[8])/m[0],(Math.sign(u.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
   const dot=u.x*q.x+u.y*q.y+u.z*q.z+clip.constant*q.w;
   if(dot<.001)return false;
   const k=2/dot;
   m[2]=u.x*k;m[6]=u.y*k;m[10]=u.z*k+1;m[14]=clip.constant*k;
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
   matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
   return true
 }
 return {eye,matrix,set}
}
