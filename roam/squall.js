// Bay 02. Split a moving arc into tapered channels and let it drain through
// the deck. The bright line and the haze share the same geometry and clock.
const {PI,sin,cos,max,min}=Math;
export function squall(T,scene,tex,reduced){
 const tube=new T.CylinderGeometry(1,1,1,5,1,true);
 const channels=new T.InstancedMesh(tube,new T.MeshBasicMaterial({color:0xe2faff,toneMapped:false}),116);
 const haze={depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false};
 const corona=new T.InstancedMesh(tube,new T.MeshBasicMaterial({...haze,color:0x8b7bff,opacity:.34}),116);
 const flash=new T.Sprite(new T.SpriteMaterial({...haze,map:tex,color:0xb6acff}));
 const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({...haze,map:tex,color:0x816eff}));
 pool.rotation.x=-PI*.5;
 const deck=new T.Mesh(new T.RingGeometry(.26,1,96),new T.ShaderMaterial({
   ...haze,side:T.DoubleSide,uniforms:{heat:{value:0},t:{value:0}},
   vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
     varying vec2 p;
     uniform float t,heat;
     void main(){
       float u=length(p),a=atan(p.y,p.x);
       float b=.52+.24*sin(8.*a+t)+.21*cos(17.*a-t*.68);
       float r=1.-u+.016*sin(43.*a+7.*t)*b;
       float arc=b*(exp(-abs(r-.081)*34.)+.42*exp(-abs(r-.219+.06*b)*27.));
       float vapour=max(0.,1.-2.1*r)*(.78+b);
       float amount=(arc+.35*vapour+.051)*smoothstep(.26,.67,u)*(1.-smoothstep(.95,1.,u));
       gl_FragColor=vec4(vec3(.427,.243,1.)+arc*.65,amount*heat);
     }`
 }));
 deck.rotation.x=-PI*.5;
 // A rim stands proud of the projected image so the wave reads from a low angle.
 const rim=new T.Mesh(new T.TorusGeometry(1,.013,5,96),new T.MeshBasicMaterial({...haze,color:0xd2c5ff}));
 rim.rotation.x=PI*.5;
 scene.add(channels,corona,flash,pool,deck,rim);
 channels.frustumCulled=corona.frustumCulled=false;
 const u=new T.Vector3(),v=new T.Vector3(),delta=new T.Vector3(),up=new T.Vector3(0,1,0),m=new T.Object3D();
 let index=0;
 function segment(w){
   m.position.lerpVectors(u,v,.5);delta.subVectors(v,u);
   m.scale.set(w,delta.length()+w,w);m.quaternion.setFromUnitVectors(up,delta.normalize());
   m.updateMatrix();channels.setMatrixAt(index,m.matrix);
   m.scale.x*=5.2;m.scale.z*=5.2;m.updateMatrix();corona.setMatrixAt(index++,m.matrix);
   u.copy(v)
 }
 function hide(){
   channels.visible=flash.visible=pool.visible=corona.visible=deck.visible=rim.visible=false
 }
 function draw(palm,t,charge,ground,x,z,age){
   index=0;
   const s=reduced?0:t,amp=ground?min(1,max(.01,1.3-2.35*age)):charge;
   const r=.23+.38*amp;
   const dx=ground?x:palm.x,dz=ground?z:palm.z,h=ground?.177:palm.y;
   channels.visible=flash.visible=pool.visible=corona.visible=true;
   flash.position.set(dx,h,dz);
   flash.scale.setScalar(ground?2.74:1.41+amp);
   flash.material.opacity=(.31+.69*amp)*(reduced?.76:1);
   pool.position.set(dx,.073,dz);pool.scale.setScalar(ground?7.31:2.61+amp*1.87);
   pool.material.opacity=ground?.32+.5*amp:.08+.24*amp;
   // The main discharge connects the actual hand to the marked spot. Both
   // endpoints stay attached as the shoulder comes down.
   if(ground){
     for(let i=0;i<2;i++){
       u.copy(palm);
       for(let j=1;j<=20;j++){
         const f=j/20,k=sin(PI*f)*(.13+.18*i);
         v.set(palm.x+(x-palm.x)*f+k*sin(j*48.51+i*2+s*22),
           palm.y+(h-palm.y)*f+k*cos(j*86.1-i+s*14),palm.z+(z-palm.z)*f+k*sin(j*36+i+s*18));
         segment((i?.013:.032)*amp*(1-.48*f))
       }
     }
   }
   // Streamers cling to his fingers during the warning, then spread over
   // the steel floor as the returning current fades.
   for(let i=0;i<6;i++){
     const angle=i*PI/3+s*(ground?.16:2.49)+.46*cos(i*7);
     u.set(dx,h,dz);
     for(let j=1;j<=12;j++){
       const f=j/12,b=angle+.13*sin(j*29.4+s*15+i)+.086*cos(j*89-s*11);
       const dist=ground?f*(1.42+.78*cos(i*5.93)):r*sin(f*PI*.87)*(.83+.27*cos(11*i));
       const y=ground?.142+.246*sin(PI*f)*(.62+.433*cos(j*27.88+i+s*15))
         :h+f*(.173+.21*cos(i)+amp*.71)+dist*.38*sin(j*6.52+s*9);
       v.set(dx+dist*cos(b),y,dz+dist*sin(b));
       segment((1.18-f)*(.004+amp*(ground?.021:.012)))
     }
   }
   channels.count=corona.count=index;
   channels.instanceMatrix.needsUpdate=corona.instanceMatrix.needsUpdate=true
 }
 function swell(x,z,r,t,heat){
   deck.visible=rim.visible=true;
   deck.position.set(x,.089,z);deck.scale.setScalar(r*1.085);
   deck.material.uniforms.heat.value=heat;deck.material.uniforms.t.value=reduced?0:t*3;
   rim.position.set(x,.252,z);rim.scale.set(r,r,min(5,r*2));
   rim.material.opacity=.56+.39*heat
 }
 return {hide,draw,swell}
}
