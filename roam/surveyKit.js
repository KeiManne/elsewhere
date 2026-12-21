const {PI,cos,sin,exp,min,max}=Math;

// The same dial is used for temperature and pressure. The Venus needle
// knocks the stop loose as it passes the red end of the scale.
export function dial(T,{box,tube,put,weld,black,gold,alloy,white},valve){
 const scarlet=0xc42514;
 const x=.7,y=1.13,z=.39;
 const pipe=new T.CatmullRomCurve3([new T.Vector3(.35,1.35,0),
    new T.Vector3(x,1.35,0),new T.Vector3(x,y+.038,.117),new T.Vector3(x,y,z-.024)]);
 put(new T.TubeGeometry(pipe,12,.043,8,false),gold,0,0,0);
 tube(.21,.134,black,x,y,z,PI/2);tube(.222,.069,gold,x,y,z+.063,PI/2);
 tube(.196,.02,black,x,y,z+.098,PI/2);tube(.181,.019,white,x,y,z+.103,PI/2);
 for(let i=-12;i<=12;i++){
   const a=i*.201;
   box(i%3?.007:.014,i%3?.021:.043,.009,i>=9?scarlet:black,x+.151*sin(a),y+.151*cos(a),z+.116,0,0,-a)
 }
 box(.14,.019,.012,black,x,y-.077,z+.116);
 tube(.031,.054,alloy,x,y,z+.127,PI/2);
 weld();
 const a=2.56;
 tube(.014,.036,black,0,0,0,PI/2);
 const stop=weld();
 stop.position.set(x+.139*sin(a),y+.139*cos(a),z+.126);
 box(.019,.185,.013,scarlet,0,.054,0);
 tube(.018,.012,black,0,0,.008,PI/2);
 const hand=weld();
 hand.position.set(x,y,z+.139);
 return (u,age,reduced)=>{
   const kick=max(0,age-.816);
   const snapped=valve&&u>(2.29+a)/6.72;
   hand.rotation.z=2.29-u*(valve?6.72:4.61);
   if(!reduced&&u===1)hand.rotation.z-=.091*sin(35*kick)*exp(-6*max(0,age-1.25));
   stop.visible=!snapped||(!reduced&&kick<.59);
   if(stop.visible&&valve){
     const t=snapped?kick:0;
     stop.position.set(x+.139*sin(a)+.42*t,y+.139*cos(a)+.53*t-4.435*t*t,z+.126+.46*t);
     stop.rotation.x=13*t
   }
 }
}

export function exhaust(T,{rig}){
 const shape=new T.BufferGeometry(),mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{elapsed:{value:0}},
   vertexShader:`uniform float elapsed;attribute float seed;varying float density;
     void main(){
       float t=elapsed-seed*1.93;
       float f=clamp(t/.92,0.,1.);
       float r=.073+.42*f;
       vec3 at=position*r;
       at.y+=2.26*f;
       at.x-=f*f*.93;
       vec4 v=modelViewMatrix*vec4(at,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp((53.+211.*f)/max(.2,-v.z),1.,113.);
       density=.17*smoothstep(.0,.069,t)*(1.-smoothstep(.19,.91,f))*(1.-smoothstep(.6,1.,seed));
     }`,
   fragmentShader:`varying float density;
     void main(){
       vec2 p=gl_PointCoord-.5;
       gl_FragColor=vec4(2.19,1.835,1.307,density*max(0.,1.-dot(p,p)*4.));
       #include <colorspace_fragment>
     }`
 });
 const p=[],seeds=[];
 for(let i=0;i<129;i++){
   const a=i*2.39996,r=.52+.44*sin(i*1.76);
   p.push(cos(a)*r,sin(i*2.87),sin(a)*r);seeds.push(i/129)
 }
 shape.setAttribute('position',new T.Float32BufferAttribute(p,3));
 shape.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
 shape.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.5);
 const plume=new T.Points(shape,mat);rig.add(plume);
 plume.position.set(-.79,1.945,0);plume.visible=false;
 return (age,done,reduced)=>{
   plume.visible=done&&!reduced&&age>.24&&age<3.1;
   mat.uniforms.elapsed.value=age-.24
 }
}

export function anemometer(T,{put,tube,box,weld,black,white,alloy,gold}){
 tube(.038,.169,alloy,0,0,0);tube(.043,.026,gold,0,.048,0);
 for(let i=0;i<3;i++){
   const a=i*PI*2/3;
   box(.016,.018,.181,alloy,.094*sin(a),0,.094*cos(a),0,a);
   const x=.211*sin(a),z=.211*cos(a);
   const cup=new T.SphereGeometry(.062,12,6,0,PI).rotateY(PI/2);
   put(cup,i?white:0xb73b19,x,0,z,0,a);
   tube(.061,.004,black,x,0,z,PI/2,a+PI/2)
 }
 const rotor=weld();
 rotor.position.set(-.34,2.277,.058);
 return rotor
}

// The front witness prisms glow in sequence during the return pulse.
// The back of the array faces Earth across the local -Z horizon.
export function prisms(T,frame){
 const mesh=new T.InstancedMesh(new T.CircleGeometry(.062,6),new T.MeshBasicMaterial(),45);
 const m=new T.Matrix4(),light=new T.Color(),indigo=new T.Color(0x486785),ice=new T.Color(0xd5edff);
 for(let i=0;i<45;i++){
   m.makeTranslation(.18*(i%9-4),.19*(Math.floor(i/9)-2),.129);
   mesh.setMatrixAt(i,m);mesh.setColorAt(i,indigo)
 }
 frame.add(mesh);
 let previous=-1;
 return (age,active)=>{
   const phase=active?age:0;
   if(phase===previous)return;
   previous=phase;
   for(let i=0;i<45;i++){
     const d=phase-1.24-(i%9)*.071-Math.floor(i/9)*.028;
     const strength=d>0?min(1,d*12)*exp(-2.39*d):0;
     light.copy(indigo).lerp(ice,.11+.076*sin(i*2.89)+strength).multiplyScalar(1+strength*3.34);
     mesh.setColorAt(i,light)
   }
   mesh.instanceColor.needsUpdate=true
 }
}
