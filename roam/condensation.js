// The wingtip lamps travel with the extension mechanism. Leave each
// sample in the air where the lamp passed it, including through a turn.
export function condensation(T,mount,lamps){
 const rows=24,points=2*rows*2;
 const pos=new T.BufferAttribute(new Float32Array(points*3),3).setUsage(T.DynamicDrawUsage);
 const state=new T.BufferAttribute(new Float32Array(points*2),2).setUsage(T.DynamicDrawUsage);
 const path=new T.BufferGeometry(),tri=[];
 path.setAttribute('position',pos);path.setAttribute('wake',state);
 for(let j=0;j<points;j+=2)if(j%(rows*2))tri.push(j-2,j-1,j,j,j-1,j+1);
 path.setIndex(tri);
 const vapour=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{colour:{value:new T.Color()}},
   vertexShader:`attribute vec2 wake;
     varying vec2 plume;
     void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       plume=vec2(wake.x,wake.y*smoothstep(.6,3.3,-v.z));
       gl_Position=projectionMatrix*v;
     }`,
   fragmentShader:`uniform vec3 colour;
     varying vec2 plume;
     void main(){
       float edge=max(0.,1.-abs(plume.x));
       gl_FragColor=vec4(colour,edge*edge*plume.y);
       #include <colorspace_fragment>
     }`
 });
 vapour.forceSinglePass=true;
 const mesh=new T.Mesh(path,vapour);
 mesh.frustumCulled=mesh.visible=false;mesh.renderOrder=2;mount.add(mesh);
 const local=new T.Matrix4(),centre=new T.Vector3();
 const tip=new T.Vector3(),last=new T.Vector3(),ray=new T.Vector3(),normal=new T.Vector3();
 const samples=lamps.map(()=>Array.from({length:rows},()=>new T.Vector4(0,0,0,0)));
 let index=0,count=0,previous=0;
 return (t,eye,h,ice)=>{
   const wet=T.MathUtils.smoothstep(h,31,54)*(1-T.MathUtils.smoothstep(h,94,130));
   if(!t||!eye||t-previous>.08||t<previous){count=0;mesh.visible=false}
   if(!t||!eye||!wet&&!count||t===previous)return;
   const reset=!count;
   previous=t;
   count=wet?rows:Math.max(0,count-1);
   index=(index+1)%rows;
   mesh.visible=!!count;
   if(!count)return;
   vapour.uniforms.colour.value.setRGB(ice?.92:1.32,ice?1.17:.91,ice?1.39:.72);
   // The display interpolates the skiff between fixed ticks. Express the
   // sampled trail in its frame so it always starts at the visible wingtip.
   mount.updateWorldMatrix(true,false);
   local.copy(mount.matrixWorld).invert();
   for(let i=0;i<2;i++){
     const history=samples[i],s=i?1:-1;
     lamps[i].getWorldPosition(tip);
     const active=history[(index+rows-1)%rows];
     // A cancelled landing can put the skiff in a different reference frame.
     if(reset||Math.hypot(active.x-tip.x,active.y-tip.y,active.z-tip.z)>12){
       for(const pt of history)pt.set(tip.x,tip.y,tip.z,0)
     }
     history[index].set(tip.x,tip.y,tip.z,wet);
     last.copy(tip);
     for(let k=0;k<rows;k++){
       const q=history[(index-k+rows)%rows],u=k/(rows-1);
       const angle=u*8.9+t*4.6+s;
       tip.set(q.x+u*u*(.23*Math.sin(angle)*s-.52),q.y+u*u*(.24*Math.cos(angle)-.74),q.z);
       if(k)normal.subVectors(tip,last).cross(ray.subVectors(tip,eye.position)).normalize();
       else normal.set(0,1,0);
       last.copy(tip);
       centre.copy(tip).applyMatrix4(local);
       normal.transformDirection(local);
       const width=k?.081+u*(.61+.12*Math.cos(angle)):0;
       for(let sign=-1;sign<=1;sign+=2){
         const j=2*(i*rows+k)+(sign+1)/2;
         const a=sign*width;
         pos.setXYZ(j,centre.x+a*normal.x,centre.y+a*normal.y,centre.z+a*normal.z);
         state.setXY(j,sign,q.w*Math.exp(-6*u)*.63)
       }
     }
   }
   pos.needsUpdate=state.needsUpdate=true
 }
}
