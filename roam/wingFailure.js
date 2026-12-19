// Heat collects on the rolled spar and fin. The skin behind it stays dark
// enough to read the attitude of the skiff against a bright atmosphere.
export function wingFailure(T,skiff,mount,wings,lights,paint){
 paint.onBeforeCompile=s=>{
   s.vertexShader='varying float spar;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float edge=position.z+.81-.67*abs(position.x);
     spar=.055+.72*(1.-smoothstep(.03,.52,edge))+.33*smoothstep(.34,.95,position.y);
   `);
   s.fragmentShader='varying float spar;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance*=spar;
   `)
 };
 const count=84,geometry=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(count*9),3).setUsage(T.DynamicDrawUsage);
 const rgb=new T.BufferAttribute(new Float32Array(count*9),3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',pos);geometry.setAttribute('color',rgb);
 const chips=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 chips.frustumCulled=chips.visible=false;mount.add(chips);
 const motors=lights.concat(skiff.plumes||[]);
 const {root}=skiff;
 let exposure=0,broken;
 // One batch of cooling slivers. In flight the slipstream peels them off
 // the leading edges. On impact they radiate from the two hinges instead.
 function spray(t,q,burst){
   chips.visible=q>0;
   if(!chips.visible)return;
   const n=Math.ceil(count*q);
   geometry.setDrawRange(0,n*3);
   for(let i=0;i<n;i++){
     const s=i%2?1:-1,a=i*2.4,b=i*.41421356%1,spread=.46+1.19*(i*.73205%1);
     const u=burst?t:(t*(1.64+.9*b)+i*.677)%1;
     const span=burst?.33*b:2.39*b;
     const x=s*(.89+span+u*(burst?.21+3.44*b:.23+.41*b));
     const y=.81+.136*span+u*Math.sin(a)*spread*(burst?2.29:.58);
     const z=.67*span-.45+u*(burst?3.69*Math.cos(a)*spread:4.75);
     const r=(burst?.046:.031)*(.39+spread)*(1-u*.69),j=i*3;
     pos.setXYZ(j,x-r,y-r,z);
     pos.setXYZ(j+1,x+r,y-r*.51,z);
     pos.setXYZ(j+2,x+r*s*(burst?4.4*b:1.9),y+r*(1.9+2.2*Math.sin(a)),z+r*(burst?3:12));
     const hot=3.9*(1-u)**3*(.17+1.29*(i*.2361%1));
     for(let k=j;k<j+3;k++)rgb.setXYZ(k,.025+hot,.012+hot*.22,.009+hot*.033)
   }
   pos.needsUpdate=rgb.needsUpdate=true
 }
 function bake(q){
   paint.emissive.setRGB(6.6*q*q,1.31*q**4,.15*q**6)
 }
 function heat(t,q,moving){
   if(q===0&&!exposure)return;
   exposure=q;bake(q);
   spray(t,moving?Math.max(0,(q-.16)/.84):0,false)
 }
 function hit(age,moving){
   if(!broken){
     broken={
       pose:[root,...wings].map(mesh=>({mesh,p:mesh.position.clone(),q:mesh.quaternion.clone()})),
       lamps:motors.map(lamp=>lamp.visible)
     };
     for(const lamp of motors)lamp.visible=false
   }
   // The first fraction of a second plays at speed, then almost freezes.
   const v=moving?Math.min(1,.79*(1-Math.exp(-age*3.77))+.06*age):0;
   bake((.52+.48*exposure)*(1-v));
   spray(v,moving?1:0,true);
   rewind();
   root.translateZ(-v*3.63);root.rotateZ(-v*.95);root.rotateX(-v*.38);
   for(const [i,w] of wings.entries()){
     const s=i?1:-1;
     w.position.x+=s*v*1.06;w.position.z+=v*(i?1.27:2.58);
     w.position.y+=s*v*1.57;
     w.rotateZ(v*(i?2.66:1.19));w.rotateY(-s*v*1.39);w.rotateX(-v*2)
   }
 }
 function rewind(){
   for(const {mesh,p,q} of broken.pose){mesh.position.copy(p);mesh.quaternion.copy(q)}
 }
 function reset(){
   if(!broken&&!exposure)return;
   if(broken){
     rewind();
     motors.forEach((lamp,i)=>lamp.visible=broken.lamps[i]);
     broken=null
   }
   exposure=0;bake(0);chips.visible=false
 }
 return {heat,hit,reset}
}
