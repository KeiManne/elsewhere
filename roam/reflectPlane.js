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
   if(!clipMirror(eye,clip,q))return false;
   matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
   return true
 }
 return {eye,matrix,set}
}

export function clipMirror(eye,clip,q){
 const m=eye.projectionMatrix.elements,u=clip.normal;
 q.set((Math.sign(u.x)+m[8])/m[0],(Math.sign(u.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
 const dot=u.x*q.x+u.y*q.y+u.z*q.z+clip.constant*q.w;
 if(dot<.001)return false;
 const k=2/dot;
 m[2]=u.x*k;m[6]=u.y*k;m[10]=u.z*k+1;m[14]=clip.constant*k;
 eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
 return true
}

// Reuse the last image together with its projection. The spare border keeps
// a pan from revealing the edge. Repaint immediately on a cut or resize.
export function mirrorFrame(T,hz,margin,baseCadence=1){
 const wide=new T.Camera(),position=new T.Vector3(),direction=new T.Quaternion();
 let until=-1,revision,x=0,y=0;
 return (eye,time,change,cadenceScale)=>{
   const scale=cadenceScale??(typeof baseCadence==='function'?baseCadence():baseCadence)??1;
   const step=1/Math.max(4,hz*scale);
   const p=eye.projectionMatrix.elements;
   if(time<until-1e-6&&time>=until-step-1e-6&&revision===change&&
      Math.abs(p[0]-x)<.002&&Math.abs(p[5]-y)<.002&&
      position.distanceToSquared(eye.position)<.26*.26&&
      Math.abs(direction.dot(eye.quaternion))>.9984)return;
   until=(time>=until-1e-6&&time-until<step?until:time)+step;revision=change;
   position.copy(eye.position);direction.copy(eye.quaternion);
   wide.far=eye.far;wide.matrixWorld.copy(eye.matrixWorld);
   const m=wide.projectionMatrix.copy(eye.projectionMatrix).elements;
   x=p[0];y=p[5];m[0]=x/margin;m[5]=y/margin;
   return wide
 }
}

// Reflect just the moving cast on layer 2. Keep the source transparent so the
// empty space between people can carry the static reflection of the street.
export function actorPass(T,scene,actors){
 const colour=new T.Color(),ignore=()=>{};
 for(const actor of actors)actor.traverse(node=>{if(node.isMesh)node.layers.enable(2)});
 for(const node of scene.children)if(node.isLight)node.layers.enable(2);
 return (renderer,target,mirror)=>{
   const {background,onBeforeRender}=scene,old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.autoUpdate;
   renderer.getClearColor(colour);
   try{
     // Do not invoke the water reflection or consume the sun's shadow update.
     scene.background=null;scene.onBeforeRender=ignore;renderer.shadowMap.autoUpdate=false;
     renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.render(scene,mirror)
   }finally{
     renderer.setRenderTarget(old);renderer.setClearColor(colour,alpha);renderer.shadowMap.autoUpdate=shadows;
     scene.onBeforeRender=onBeforeRender;scene.background=background
   }
 }
}
