// One close-range interior for the whole moving fleet. Coordinates are in
// metres from the middle of the wheelbase. The driver looks down -Z.
const {PI,cos,sin,min,max}=Math;
export function cabins(T,batch,count,side,night=false){
 const trim=batch(),{box,patch}=trim;
 const rubber=0x16171b,leather=0x37363a,seam=0x766957,chrome=0xb2aca5;
 const x=.39*side;
 function oval(tint,x,y,z,w,h,d,tag=0,n=9,m=6){
   patch(tint,n,m,(u,v)=>{
     const a=-u*2*PI,b=(v-.5)*PI;
     return [x+w*cos(a)*cos(b),y+h*sin(b),z+d*sin(a)*cos(b)]
   },tag)
 }
 function limb(tint,a,b,w,r,tag=0){
   const p=new T.Vector3(...a),dir=new T.Vector3(...b).sub(p);
   const e=new T.Vector3(0,0,1).cross(dir).normalize(),f=dir.clone().cross(e).normalize();
   patch(tint,7,1,(u,v)=>{
     const t=u*PI*2,s=w+(r-w)*v;
     return p.clone().addScaledVector(dir,v).addScaledVector(e,s*cos(t)).addScaledVector(f,s*sin(t)).toArray()
   },tag)
 }
 // Coaming, binnacle and rear shelf mask the blind areas below the windows.
 box(rubber,0,.632,-.834,1.611,.31,.473);
 box(0x332d29,0,.698,-.622,1.568,.037,.076);
 box(rubber,0,.624,1.243,1.59,.478,.667);
 box(0x373537,0,.853,1.214,1.535,.035,.565);
 for(const s of [-1,1]){
   box(rubber,s*.768,.59,.213,.076,.371,2.06);
   box(leather,s*.392,.685,.887,.686,.462,.135,.169);
   for(const z of [0,.879]){
     const f=z===0;
     const a=s*.39;
     if(f){
       box(leather,a,.748,.196,.464,.504,.145,.212);
       for(const i of [-1,1])oval(0x302e31,a+i*.204,.788,.127,.081,.219,.101,0,7,4)
     }
     for(const i of [-1,1])box(chrome,a+.088*i,.992,.208+z,.014,.133,.018);
     oval(leather,a,f?1.098:1.028,.219+z,.167,f?.137:.108,.079,0,10,5);
     box(seam,a,f?1.123:1.037,.299+z,.207,.005,.005)
   }
 }
 // Rear-view mirror and the driver's wheel, post and instrument hood.
 box(rubber,0,1.286,-.492,.022,.09,.028);
 box(rubber,0,1.237,-.49,.256,.068,.047);
 box(0x9f9d93,0,1.237,-.464,.245,.057,.005);
 oval(rubber,x,.766,-.675,.246,.152,.17);
 box(0x6abaac,x,.829,-.545,.209,.019,.025);
 box(0x7d9481,0,.813,-.595,.183,.098,.032);
 patch(rubber,22,5,(u,v)=>{
   const a=2*PI*u,b=2*PI*v,r=.172+.018*cos(b);
   return [x+cos(a)*r,.861+.963*r*sin(a),-.496-.268*r*sin(a)+.018*sin(b)]
 });
 box(rubber,x,.843,-.499,.241,.055,.029,.21);
 oval(0x373637,x,.856,-.502,.071,.066,.056);
 function person(px,pz,rider){
   const skin=0xd99a70,hair=0x271e1d;
   const face=rider?5:1,shirt=rider?6:2,limbs=rider?4:3;
   oval(0x798491,px,.804,pz+.036,.234,.226,.145,shirt);
   oval(0xb78063,px,.992,pz,.071,.095,.078,limbs);
   oval(skin,px,1.116,pz-.014,.103,.132,.109,face,12,8);
   oval(0xad714d,px,1.054,pz-.046,.082,.083,.084,face,9,5);
   oval(hair,px,1.186,pz-.001,.111,.081,.126,face);
   oval(hair,px,1.132,pz+.05,.106,.109,.079,face,8,5);
   oval(0xc38a65,px,1.097,pz-.122,.021,.028,.022,face,6,4);
   oval(0x4e2621,px,1.062,pz-.128,.032,.005,.005,face,7,3);
   for(const s of [-1,1]){
     oval(skin,px+s*.103,1.103,pz-.004,.016,.03,.019,face,6,4);
     oval(0x372627,px+s*.044,1.131,pz-.116,.029,.006,.009,face,6,3);
     oval(0x1d1616,px+s*.042,1.115,pz-.12,.016,.006,.007,face,6,3);
     const shoulder=[px+s*.189,.896,pz+.012];
     const elbow=[px+s*.226,rider?.674:.728,pz-.168];
     limb(0x606f80,shoulder,elbow,.069,.053,shirt);
     oval(0x657788,...shoulder,.071,.074,.071,shirt,7,4);
     if(!rider){
       const grip=[px+s*.143,.942,-.522];
       limb(0x9c684b,elbow,grip,.046,.032,limbs);
       oval(skin,...grip,.039,.049,.045,limbs,7,5)
     }
   }
   limb(0x272528,[px+Math.sign(px)*.203,.984,pz-.035],[px-Math.sign(px)*.188,.687,pz-.108],.022,.023,limbs)
 }
 person(x,-.105,false);
 person(-x,.655,true);
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{hand:{value:x},night:{value:night?1:0}},
   vertexShader:`
     attribute float part;
     uniform float hand,night;
     varying vec3 tint;
     void main(){
       vec3 a=position,n=normal;
       bool passenger=part>=4.;
       if(passenger&&instanceColor.z<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
       float seed=fract(instanceColor.y+(passenger?.425:0.));
       if(part==1.||part==5.){
         float turn=passenger?-.32:instanceColor.x;
         mat2 yaw=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
         vec2 centre=passenger?vec2(-hand,.655):vec2(hand,-.105);
         a.xz=centre+yaw*(a.xz-centre);n.xz=yaw*n.xz;
         a.y-=.026*seed;
       }
       vec3 col=color;
       if(part==2.||part==6.)col*=mix(vec3(.21,.36,.51),vec3(.97,.66,.43),seed);
       else if(part>0.)col*=.51+seed*.71;
       vec3 L=normalize(vec3(.53,1.,-.44));
       vec3 key=mat3(instanceMatrix)*n;
       float sky=.24+.73*max(0.,dot(L,key))+.29*abs(n.x);
       vec3 ambient=mix(vec3(1.08,.98,.87),vec3(.64,.687,.893),night);
       tint=col*ambient*sky+.008;
       tint+=night*(.004+.024*max(0.,dot(n,vec3(.28,-.6,-.78))))*vec3(.36,.91,1.);
       gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(a,1.);
     }`,
   fragmentShader:`
     varying vec3 tint;
     void main(){
       gl_FragColor=vec4(tint,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const mesh=new T.InstancedMesh(trim.geometry(),material,count);
 mesh.frustumCulled=false;mesh.count=0;
 const motion=new T.Color();
 mesh.setColorAt(0,motion);
 mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 function place(index,matrix,id,b,dt,observer){
   const dx=observer.x-b.x,dz=observer.z-b.z;
   const lead=-dx*sin(b.yaw)-dz*cos(b.yaw),across=dx*cos(b.yaw)-dz*sin(b.yaw);
   const stopped=(b.speed??b.pace)<1.2;
   const attention=b.yielding||stopped&&lead>-.4&&lead<6&&Math.abs(across)<4;
   const look=attention?-max(-.85,min(.85,Math.atan2(across-.39*side,max(.26,lead)))):0;
   b.glance=(b.glance||0)+(look-(b.glance||0))*(1-Math.exp(-dt*5));
   mesh.setColorAt(index,motion.setRGB(b.glance,((id*13+7)%31)/31,Number(b.cab?id%3!==0:id%4===2)));
   mesh.setMatrixAt(index,matrix);mesh.count=index+1
 }
 return {mesh,place}
}
