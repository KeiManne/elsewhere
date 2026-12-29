// Three independently hooded lenses per post. The head of the countdown
// is amber for the same 540 ms in which the driver can prime their boost.
export function startingLights({T,scene,road,terrain,prop,black,brass}){
 const {PI}=Math;
 const ink=new T.MeshBasicMaterial({toneMapped:false}),glow={value:1};
 ink.onBeforeCompile=shader=>{
   shader.uniforms.glow=glow;
   shader.vertexShader='varying vec2 lens;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     lens=uv*2.-1.;
   `);
   shader.fragmentShader='uniform float glow; varying vec2 lens;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float r=dot(lens,lens);
     vec2 grid=lens*5.5;
     float sharp=1.-smoothstep(.18,.56,max(fwidth(grid.x),fwidth(grid.y)));
     float diode=1.-smoothstep(.19,.47,length(fract(grid+.5)-.5));
     float rim=1.-smoothstep(.73,1.,r);
     float glint=1.-smoothstep(.015,.047,abs(lens.y-.63+.61*lens.x*lens.x));
     outgoingLight*=rim*mix(1.19,diode*2.45+.39,sharp)*glow;
     outgoingLight+=vec3(.098,.146,.203)*(.31+.61*glint)*rim*smoothstep(-.11,.47,lens.y);
     #include <opaque_fragment>`)
 };
 const signals=new T.InstancedMesh(new T.CircleGeometry(.375,24),ink,6);
 const chrome=new T.TorusGeometry(.403,.034,6,24);
 const hood=new T.CylinderGeometry(.443,.459,.381,18,1,true,-1.45,2.9).rotateX(-PI/2);
 const lamp=new T.Color(),matrix=new T.Matrix4();
 for(let i=0;i<6;i++){
   const x=i<3?-7.18:7.18,y=5.49-(i%3)*1.085;
   prop(-.48,x,y,1.12,1.13,.29,0x202138);
   for(const s of [-1,1]){
     prop(-.656,x+s*.511,y,.07,1.072,.077,0x5c5455);
     for(const h of [-.443,.443])prop(-.667,x+s*.461,y+h,.057,.057,.062,brass)
   }
   const p=road(-.665,x,y);
   terrain.part(chrome,0x756550,p.v.x,p.v.y,p.v.z,1,1,1,p.rot);
   const lip=road(-.833,x,y);
   terrain.part(hood,black,lip.v.x,lip.v.y,lip.v.z,1,1,1,lip.rot);
   signals.setMatrixAt(i,matrix.makeRotationFromQuaternion(p.rot).setPosition(p.v))
 }
 // A split truss carries the steel sign, its wiring tray and the five
 // downward-facing lamps. Use the existing straight's batches.
 for(const h of [6.779,8.037]){
   prop(0,0,h,15.69,.075,.914,0xa3a3a2);
   prop(0,0,h-.044,15.67,.048,.877,0x423634)
 }
 for(let j=-8;j<=8;j++){
   const x=j*.89;
   prop(0,x,8.238,.031,.418,.09,black);
   const p=road(.11,x,8.216);
   const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),j%2?1.129:-1.129);
   terrain.box(0x5a5657,p.v.x,p.v.y,p.v.z,.063,.951,.074,p.rot.multiply(turn))
 }
 prop(.11,0,8.445,15.28,.089,.102,black);
 for(let j=-2;j<=2;j++){
   prop(-.32,j*.94,6.673,.18,.258,.15,black);
   prop(-.346,j*.94,6.483,.754,.363,.322,0x514443)
 }
 for(const s of [-1,1]){
   prop(-.12,s*7.27,1.071,.875,2.123,1.209,0x2d303b);
   for(const y of [.17,1.99,2.19,6.36])prop(-.13,s*7.27,y,.957,.137,1.279,0x958574);
   for(let j=0;j<3;j++)prop(-.763,s*7.27,1.34-.16*j,.557,.062,.094,black)
 }
 scene.add(signals);
 let previous=-1;
 const spill=new T.Color(0),pulsed=new T.Color(0);
 return (light,pulse=0)=>{
   if(previous!==light){
     previous=light;
     const lit=light===4?0x32ffa1:light===3?0xffbc17:0xff2922;
     for(let j=0;j<6;j++)signals.setColorAt(j,lamp.set(j%3>=light?0x151520:lit));
     signals.instanceColor.needsUpdate=true;
     spill.setHex(lit).multiplyScalar(Math.min(3,light)*.126)
   }
   glow.value=light===3&&pulse>0?1+.48*pulse:1;
   if(light===3&&pulse>0)return pulsed.copy(spill).multiplyScalar(1+.36*pulse);
   return spill
 }
}
