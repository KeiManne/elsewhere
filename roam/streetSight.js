// The main view and the two reflections each see a different subset of
// the *same* moving bodies. Keep the complete poses on the CPU. Compact
// only what we send to WebGL and restore the source arrays after the draw.
export function streetSight(T,actors,counter){
 const matrix=new T.Matrix4(),clip=new T.Frustum(),ball=new T.Sphere();
 const corner=new T.Vector3();
 const channel=attr=>({attr,source:attr.array,scratch:new Float32Array(attr.array.length)});
 const batches=actors.map(mesh=>{
   const g=mesh.geometry;
   if(!g.boundingSphere)g.computeBoundingSphere();
   const puts=[channel(mesh.instanceMatrix)];
   return {mesh,puts,local:g.boundingSphere,count:0}
 });
 let main,pose;
 function project(camera){
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   clip.setFromProjectionMatrix(matrix)
 }
 function start(camera,poseVisible){
   main=camera;pose=poseVisible;
   // Even the direct renderer (no float targets) needs the main cast.
   if(pose){project(camera);pose(clip)}
   snapshot()
 }
 function snapshot(){
   for(const batch of batches){
     batch.count=batch.mesh.count;
     // Three allocates the colour stream on the first setColorAt call.
     const colour=batch.mesh.instanceColor;
     if(colour&&batch.puts.length===1){
       batch.puts.push(channel(colour));
       for(const attr of Object.values(batch.mesh.geometry.attributes))
         if(attr.isInstancedBufferAttribute)batch.puts.push(channel(attr))
     }
   }
 }
 function restore(){
   for(const {mesh,count,puts} of batches){
     mesh.count=count;
     for(const {attr,source} of puts){
       attr.array=source;attr.clearUpdateRanges()
     }
   }
 }
 // Project a sphere against the four edges of the solid rear wall. A
 // walker partly visible beyond a jamb or above the roof must survive.
 function behind(eye,c,r){
   const back=counter.z+3.42;
   if(eye.z>=counter.z||c.z<=back+r)return false;
   const z=back-eye.z,d=c.z-eye.z;
   const x=eye.x-counter.x,u=x*d+(c.x-eye.x)*z,v=eye.y*d+(c.y-eye.y)*z;
   return (5.99*d-Math.abs(u))>r*(z+Math.abs(x)+5.99)&&
       v>r*(z+Math.abs(eye.y))&&2.92*d-v>r*(z+Math.abs(eye.y-2.92))
 }
 function select(camera){
   project(camera);
   if(pose&&camera!==main){
     // Append poses that only the mirror can see to the original arrays.
     restore();pose(clip);snapshot()
   }
   const eye=camera.position;
   for(const {mesh,puts,local,count} of batches){
     if(!count||!mesh.visible||!camera.layers.test(mesh.layers))continue;
     const source=puts[0].source;
     let n=0;
     for(let i=0;i<count;i++){
       matrix.fromArray(source,16*i);
       ball.copy(local).applyMatrix4(matrix);
       ball.radius+=.027;
       if(!clip.intersectsSphere(ball)||behind(eye,ball.center,ball.radius))continue;
       for(const {attr,source,scratch} of puts){
         const size=attr.itemSize;
         for(let j=0;j<size;j++)scratch[n*size+j]=source[i*size+j]
       }
       n++
     }
     mesh.count=n;
     for(const {attr,scratch} of puts){
       attr.array=scratch;
       attr.clearUpdateRanges();
       if(n){
         attr.addUpdateRange(0,n*attr.itemSize);
         attr.needsUpdate=true
       }
     }
   }
 }
 // All four corner rays meet the booth above its skirting. No part of
 // the wet plaza can appear through the wood or behind the counter.
 function inside(camera){
   const c=camera.position;
   if(c.z>=counter.z-.35||c.z<counter.z-7.6)return false;
   for(let i=0;i<4;i++){
     corner.set(i&1?1:-1,i&2?1:-1,.5).unproject(camera).sub(c);
     if(corner.z<=0)return false;
     const k=(counter.z-.133-c.z)/corner.z;
     if(Math.abs(c.x+corner.x*k-counter.x)>6.88)return false;
     const h=c.y+corner.y*k;
     if(h<.119||h>4.1)return false
   }
   return true
 }
 return {start,restore,select,inside}
}
