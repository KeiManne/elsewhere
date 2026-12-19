const {sin,cos,PI,hypot,min,max,abs}=Math;
// Condensate sampler above a fumarole. The lift impulse is calculated from
// local gravity. There is still lateral control in the plume.
export function steamWell(T,kit,site,base){
 const {put,box,tube,weld,rig,black,alloy,gold,white}=kit;
 const red=0xac3319,blue=0x365352;
 const blocks=[];
 for(const side of [-1,1]){
   const x=2.37*side;
   tube(.59,3.75,blue,x,1.88,0);
   tube(.53,1.51,alloy,x,4.15,0);
   for(let i=0;i<4;i++){
     tube(.614,.093,black,x,1.19+.83*i,0);
     tube(.56,.084,gold,x,4.21+.17*i,0);
     const d=x+.332*side;
     tube(.334,.37,red,d,1.417+i*.159,0,0,0,PI/2)
   }
   tube(.417,1.365,red,x,5.274,0);
   tube(.458,.19,black,x,5.946,0);
   for(let i=0;i<3;i++)tube(.118,.092,gold,x,2.83+.327*i,.586,PI/2);
   tube(.29,1.58,red,side*1.324,.59,0,0,0,PI/2);
   tube(.316,.106,alloy,side*1.409,.59,0,0,0,PI/2);
   tube(.136,22.43,blue,x,.33,-11.44,PI/2);
   for(let i=0;i<10;i++)tube(.162,.21,white,x,.33,-1.08-2.231*i,PI/2);
   blocks.push([x,0,.973])
 }
 const ringY=24;
 tube(1.025,.69,blue,0,.395,0);tube(1.274,.122,gold,0,.74,0);
 tube(.994,.132,black,0,.771,0);
 for(let i=0;i<10;i++){
   const a=PI*i*.2;
   tube(.042,.157,alloy,1.128*cos(a),.789,1.128*sin(a));
   box(.052,.028,.873,alloy,.482*sin(a),.857,.482*cos(a),0,a)
 }
 box(.8,.27,.54,black,0,.296,1.322);
 tube(.087,1.25,alloy,0,.76,1.322);
 tube(.278,.139,alloy,0,1.51,1.322,PI*.5);
 tube(.239,.143,white,0,1.51,1.326,PI*.5);
 for(let i=0;i<14;i++){
   const a=(i-6.5)*.28;
   box(.012,.052,.021,i>10?red:black,.209*sin(a),1.51+.209*cos(a),1.401,0,0,-a)
 }
 blocks.push([0,0,1.81]);
 weld();
 box(.016,.219,.024,red,0,.087,0);
 const needle=weld();needle.position.set(0,1.51,1.422);
 put(new T.TorusGeometry(3.03,.129,10,39),gold,0,0,0,PI*.5);
 put(new T.TorusGeometry(3.03,.097,10,39),black,0,.37,0,PI*.5);
 for(let i=0;i<6;i++){
   const a=i*PI/3,x=3.04*cos(a),z=3.04*sin(a);
   tube(.221,.82,blue,x,.082,z);
   tube(.273,.21,alloy,x,-.402,z);
   tube(.31,.136,black,x,.436,z)
 }
 const disc=weld();disc.position.y=ringY;
 const band=new T.Mesh(new T.TorusGeometry(2.861,.057,8,60),new T.MeshBasicMaterial({color:new T.Color(4,1.36,.24)}));
 band.rotation.x=PI*.5;disc.add(band);
 // Camera-facing translucent droplets. Stick to a fixed buffer while the
 // valve is open, including the little plumes at each relief pipe.
 const geometry=new T.BufferGeometry();
 const locations=new T.BufferAttribute(new Float32Array(3*351),3);
 geometry.setAttribute('position',locations);
 const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{pressure:{value:0}},
   vertexShader:`uniform float pressure;varying float alpha;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       gl_PointSize=clamp((237.+position.y*19.)/max(1.,-p.z),2.,102.);
       alpha=pressure*(1.-smoothstep(8.,32.,position.y))*.13*smoothstep(.88,3.52,-p.z);
     }`,
   fragmentShader:`varying float alpha;
     void main(){
       float d=dot(gl_PointCoord-.5,gl_PointCoord-.5)*4.;
       gl_FragColor=vec4(1.7,1.47,1.12,alpha*max(0.,1.-d));
       #include <colorspace_fragment>
     }`
 });
 const steam=new T.Points(geometry,m);steam.frustumCulled=false;rig.add(steam);
 function begin(api,camera,complete,done){
   let age=10,collected=done,attempt=false;
   function act(x,z){
     if(age<5.24)return;
     age=0;attempt=true;api.foley('pressure',.94);api.foley('releaseAir',.81);
     api.note('Ride the steam through the sampler.',2.34);
     const lift=Math.sqrt(2*site.gravity*29.14);
     const {field}=site;
     return {vy:lift,vx:(field.x-x)*.648,vz:(field.z-z)*.648}
   }
   function step(dt,t,ship,x,y,z){
     age=min(10,age+dt);
     const pressure=min(1,(age+.12)*3.14)*max(0,min(1,(4.5-age)*.81));
     needle.rotation.z=1.55-pressure*3.012;
     if(!api.reduced){
       disc.rotation.y=t*.17;disc.position.y=ringY+.245*sin(t*1.423)
     }
     if(attempt&&!ship&&abs(y+1.13-base-disc.position.y)<.28&&hypot(x-site.field.x,z-site.field.z)<2.86){
       attempt=false;collected=true;complete();
       api.foley('snapRing',.81);api.beep(955,.18);
       api.note('A vial of cloud from Venus. Keep it upright.',3.24)
     }
     if(attempt&&age>5.12){attempt=false;api.note('Missed the ring. Open the valve for another go.')}
     if(collected)band.material.color.setRGB(.145,3.22,1.73);
     steam.visible=pressure>0;
     if(!steam.visible)return;
     m.uniforms.pressure.value=api.reduced?.23:pressure;
     for(let i=0;i<locations.count;i++){
       const v=(i*.631+(api.reduced?0:age*.81))%1;
       const a=i*1.617+v*2;
       const r=(.129+(i%17)/17)*(.72+v*3.41);
       if(i<61)locations.setXYZ(i,(i%2?2.37:-2.37)+.46*r*cos(a),6+v*10,r*.46*sin(a));
       else locations.setXYZ(i,cos(a)*r,.84+v*30,sin(a)*r)
     }
     locations.needsUpdate=true
   }
   return {act,step,get plume(){return age<5.22?age:-1},get use(){return age>=5.24?site.field.use:''},
     get caption(){return age<5.22?'Sampler   24 m':collected?'Cloud sample sealed':'Pressure valve'}}
 }
 return {begin,blocks}
}
