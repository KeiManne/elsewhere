// Zero-texture analytical soft elliptical contact shadow batch.
// Uses a single InstancedMesh draw call (~16 KiB buffers, 0 KiB textures)
// to keep mobile and low-power grounding crisp when shadow maps are paced or disabled.
export function contactShadows(T,parent,capacity,{tint=0x161219,softness=3.1,lift=.018}={}){
 const geo=new T.PlaneGeometry(1,1);
 geo.rotateX(-Math.PI/2);
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   uniforms:{tint:{value:new T.Color(tint)},softness:{value:softness}},
   vertexShader:`
attribute float aOpacity;
varying vec2 vUv;
varying float vOp;
void main(){
  vUv=uv*2.-1.;
  vOp=aOpacity;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`,
   fragmentShader:`
uniform vec3 tint;
uniform float softness;
varying vec2 vUv;
varying float vOp;
void main(){
  float r2=dot(vUv,vUv);
  if(r2>=1.)discard;
  float a=vOp*exp(-r2*softness)*(1.-smoothstep(.62,1.,r2));
  gl_FragColor=vec4(tint,a);
}`
 });
 const opAttr=new T.InstancedBufferAttribute(new Float32Array(capacity),1);
 geo.setAttribute('aOpacity',opAttr);
 const mesh=new T.InstancedMesh(geo,mat,capacity);
 mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=1;
 mesh.castShadow=false;mesh.receiveShadow=false;
 parent.add(mesh);
 const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0);
 let n=0;
 return {
   mesh,
   begin(){n=0},
   add(x,y,z,rx,rz,yaw=0,opacity=.42){
     if(n>=capacity||!(opacity>.01))return;
     p.set(x,y+lift,z);q.setFromAxisAngle(up,yaw);s.set(rx*2,1,rz*2);
     m.compose(p,q,s);mesh.setMatrixAt(n,m);opAttr.setX(n,opacity);n++
   },
   end(){
     mesh.count=n;
     if(n){mesh.instanceMatrix.needsUpdate=true;opAttr.needsUpdate=true}
   },
   dispose(){
     mesh.removeFromParent();
     geo.dispose();mat.dispose();mesh.dispose()
   }
 }
}
